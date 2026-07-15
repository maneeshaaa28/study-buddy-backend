/**
 * Recommendation Engine (rule-based)
 * ----------------------------------
 * Matches the "Recommendation" slide:
 *   - Suggests best study topics, ideal study duration, break timings
 *   - "Uses collaborative filtering / user similarity" in the slide is
 *     simplified here to a transparent rule-based approach for the
 *     mini-project scope; the function signatures leave room to plug
 *     in real collaborative filtering later.
 */

// Suggests weak subjects to prioritize, based on quiz performance.
function suggestWeakTopics(subjectPerformance, limit = 3) {
  return subjectPerformance
    .filter((s) => s.avgScorePercent !== null && s.avgScorePercent !== undefined)
    .sort((a, b) => a.avgScorePercent - b.avgScorePercent)
    .slice(0, limit)
    .map((s) => ({
      subject: s.subject,
      avgScorePercent: s.avgScorePercent,
      reason: `Average quiz score is ${s.avgScorePercent}% — lower than your other subjects.`,
    }));
}

// Suggests an ideal Pomodoro session length + break based on recent
// mood/fatigue logs and recent focus ratings.
function suggestSessionLength(recentMoodLogs = [], recentSessions = []) {
  const avgFatigue =
    recentMoodLogs.length > 0
      ? recentMoodLogs.reduce((sum, m) => sum + m.fatigueLevel, 0) / recentMoodLogs.length
      : 3; // neutral default

  const focusRatings = recentSessions.filter((s) => s.focusRating);
  const avgFocus =
    focusRatings.length > 0
      ? focusRatings.reduce((sum, s) => sum + s.focusRating, 0) / focusRatings.length
      : 3;

  let sessionMinutes = 25; // classic Pomodoro default
  let breakMinutes = 5;

  if (avgFatigue >= 4 || avgFocus <= 2) {
    // High fatigue / low focus -> shorter sessions, longer breaks
    sessionMinutes = 15;
    breakMinutes = 10;
  } else if (avgFatigue <= 2 && avgFocus >= 4) {
    // Fresh and focused -> can handle longer deep-work blocks
    sessionMinutes = 50;
    breakMinutes = 10;
  }

  return {
    recommendedSessionMinutes: sessionMinutes,
    recommendedBreakMinutes: breakMinutes,
    basis: {
      avgFatigue: Math.round(avgFatigue * 10) / 10,
      avgFocusRating: Math.round(avgFocus * 10) / 10,
    },
  };
}

// Builds a short list of human-readable tips, combining everything above.
// This is what the "AI Assistant" endpoint returns.
function buildRecommendations({ subjectPerformance, recentMoodLogs, recentSessions }) {
  const weakTopics = suggestWeakTopics(subjectPerformance);
  const sessionAdvice = suggestSessionLength(recentMoodLogs, recentSessions);

  const tips = [];

  if (weakTopics.length > 0) {
    tips.push(
      `Focus more on ${weakTopics.map((t) => t.subject).join(', ')} — these have your lowest quiz scores.`
    );
  } else {
    tips.push('No quiz data yet — add some quiz results to get subject-specific tips.');
  }

  tips.push(
    `Try ${sessionAdvice.recommendedSessionMinutes}-minute focus sessions with ${sessionAdvice.recommendedBreakMinutes}-minute breaks based on your recent mood and focus levels.`
  );

  return { weakTopics, sessionAdvice, tips };
}

module.exports = { suggestWeakTopics, suggestSessionLength, buildRecommendations };
