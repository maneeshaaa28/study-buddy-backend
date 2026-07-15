/**
 * Timetable Builder (rule-based)
 * ------------------------------
 * Given a student's subjects, how many days/week and minutes/day they have,
 * and whatever performance signals we already have on them (quiz scores,
 * focus ratings from the Focus Timer), this builds a full weekly schedule.
 *
 * The core idea the student asked for:
 *   - a subject with a LOW average quiz score, or a LOW average focus
 *     rating during sessions, is treated as "harder" for that specific
 *     student -> it gets a bigger share of the total weekly time.
 *   - a subject they're already doing well in gets a smaller share.
 *
 * This is intentionally transparent/rule-based (matches the same style as
 * scheduler.js and recommender.js already in this codebase) rather than a
 * black-box model, so it's easy to explain and easy to extend later.
 */

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function addMinutesToTime(time, minutesToAdd) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutesToAdd;
  const hh = Math.floor((((total % (24 * 60)) + 24 * 60) % (24 * 60)) / 60);
  const mm = ((total % 60) + 60) % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Returns a 0 (easiest) - 1 (hardest) score for a subject, for this student,
// based on whatever data we actually have on them.
function computeDifficultyScore({ avgScorePercent, avgFocusRating }) {
  const signals = [];
  if (avgScorePercent !== undefined && avgScorePercent !== null) {
    signals.push((100 - avgScorePercent) / 100); // low quiz score -> harder
  }
  if (avgFocusRating !== undefined && avgFocusRating !== null) {
    signals.push((5 - avgFocusRating) / 5); // low focus rating -> harder
  }
  if (signals.length === 0) return 0.5; // no data yet -> treat as neutral
  return Math.min(1, Math.max(0, signals.reduce((a, b) => a + b, 0) / signals.length));
}

function difficultyLabel(score) {
  if (score >= 0.6) return 'hard';
  if (score <= 0.35) return 'easy';
  return 'medium';
}

/**
 * @param {Array} subjects - [{ subject, avgScorePercent, avgFocusRating, pendingMinutes }]
 * @param {Array} availableDays - e.g. ["Monday", "Wednesday", "Friday"]
 * @param {Number} dailyMinutes - minutes available per study day
 * @param {String} startTime - "18:00"
 */
function buildTimetable({ subjects, availableDays, dailyMinutes, startTime }) {
  const orderedDays = DAY_ORDER.filter((d) => availableDays.includes(d));
  if (orderedDays.length === 0 || subjects.length === 0 || dailyMinutes <= 0) {
    return { entries: [], subjectAllocations: [] };
  }

  const scored = subjects.map((s) => {
    const difficultyScore = computeDifficultyScore(s);
    return { ...s, difficultyScore, difficulty: difficultyLabel(difficultyScore) };
  });

  // Base weight of 1 for every subject, plus up to +1.5x extra for how hard
  // it is -> harder subjects end up with a noticeably bigger slice of time.
  const weights = scored.map((s) => 1 + s.difficultyScore * 1.5);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalWeeklyMinutes = dailyMinutes * orderedDays.length;

  const roundTo5 = (m) => Math.max(10, Math.round(m / 5) * 5);

  const weeklyAllocation = scored.map((s, i) => {
    let minutes = (weights[i] / totalWeight) * totalWeeklyMinutes;
    // Don't wildly over-allocate time to a subject with very little pending
    // work left - cap it a bit above what's actually left to do.
    if (s.pendingMinutes) minutes = Math.min(minutes, Math.max(s.pendingMinutes * 1.3, 30));
    return { ...s, weeklyMinutes: roundTo5(minutes) };
  });

  // Study harder subjects earlier in the day (freshest attention), and
  // rotate which subject leads so the same subject isn't first every day.
  const hardestFirst = [...weeklyAllocation].sort((a, b) => b.difficultyScore - a.difficultyScore);
  const remainingBySubject = {};
  hardestFirst.forEach((s) => (remainingBySubject[s.subject] = s.weeklyMinutes));
  const subjectQueue = hardestFirst.map((s) => s.subject);

  const perDayRemaining = {};
  const perDayCursor = {};
  orderedDays.forEach((d) => {
    perDayRemaining[d] = dailyMinutes;
    perDayCursor[d] = startTime;
  });

  const MAX_CHUNK = 50;
  const MIN_CHUNK = 15;
  const entries = [];

  let dayPointer = 0;
  let guard = 0;
  const maxIterations = orderedDays.length * subjectQueue.length * 20 + 100;

  while (subjectQueue.some((s) => remainingBySubject[s] > 0) && guard < maxIterations) {
    guard += 1;
    const day = orderedDays[dayPointer % orderedDays.length];
    dayPointer += 1;

    if (perDayRemaining[day] < MIN_CHUNK) continue;

    const subject = subjectQueue.find((s) => remainingBySubject[s] > 0);
    if (!subject) break;

    const chunk = Math.min(MAX_CHUNK, remainingBySubject[subject], perDayRemaining[day]);
    if (chunk < MIN_CHUNK) continue;

    const start = perDayCursor[day];
    const end = addMinutesToTime(start, chunk);
    const meta = scored.find((s) => s.subject === subject);

    entries.push({
      day,
      subject,
      startTime: start,
      endTime: end,
      minutes: chunk,
      difficulty: meta.difficulty,
    });

    perDayCursor[day] = end;
    perDayRemaining[day] -= chunk;
    remainingBySubject[subject] -= chunk;

    // Rotate so we don't hand the same subject the first slot every day.
    subjectQueue.push(subjectQueue.shift());
  }

  entries.sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.startTime.localeCompare(b.startTime)
  );

  return {
    entries,
    subjectAllocations: weeklyAllocation.map((s) => ({
      subject: s.subject,
      difficulty: s.difficulty,
      weeklyMinutes: s.weeklyMinutes,
    })),
  };
}

module.exports = { buildTimetable, computeDifficultyScore, difficultyLabel, DAY_ORDER };