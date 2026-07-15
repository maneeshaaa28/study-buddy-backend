/**
 * Intelligent Scheduling Engine (rule-based)
 * ------------------------------------------
 * Matches "System Architecture" slide -> Intelligent Scheduling Engine
 * and the "Algorithm Workflow" slide, steps 3-6:
 *   3. Classify learner using ML models        -> classifyUrgency()
 *   4. Identify knowledge gaps                  -> weakSubjectBoost()
 *   5. Apply intelligent scheduling             -> generateSchedule()
 *   6. Generate optimized study plan            -> returned plan
 *
 * This is intentionally rule-based (no external ML libraries) so it's
 * easy to explain during a review, but it's structured so a real ML
 * classifier could be swapped in later without changing the API shape.
 */

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

// Days left until deadline -> urgency multiplier.
function urgencyMultiplier(deadline) {
  const now = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysLeft = (new Date(deadline) - now) / msPerDay;

  if (daysLeft <= 1) return 3; // due today/tomorrow
  if (daysLeft <= 3) return 2; // due this week
  if (daysLeft <= 7) return 1.5;
  return 1;
}

/**
 * Ranks pending tasks and allocates them into today's available study time.
 *
 * @param {Array} tasks - pending Task documents
 * @param {Object} weakSubjectsMap - { [subject]: avgScorePercent } from analytics
 * @param {Number} availableMinutes - user's available study time today
 * @returns {Object} { plan: [{task, allocatedMinutes, score}], totalAllocatedMinutes, unscheduled }
 */
function generateSchedule(tasks, weakSubjectsMap = {}, availableMinutes = 120) {
  const scored = tasks.map((task) => {
    const priorityScore = PRIORITY_WEIGHT[task.priority] || 2;
    const urgencyScore = urgencyMultiplier(task.deadline);

    // Weak subjects (lower avg score) get boosted so the plan
    // spends more time reinforcing them -> "Identify knowledge gaps".
    const avgScore = weakSubjectsMap[task.subject];
    const weaknessBoost = avgScore !== undefined && avgScore !== null ? (100 - avgScore) / 100 + 1 : 1;

    const score = priorityScore * urgencyScore * weaknessBoost;
    return { task, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const plan = [];
  let remaining = availableMinutes;

  for (const { task, score } of scored) {
    if (remaining <= 0) break;
    const allocated = Math.min(task.estimatedDurationMinutes || 30, remaining);
    if (allocated <= 0) continue;

    plan.push({
      taskId: task._id,
      title: task.title,
      subject: task.subject,
      priority: task.priority,
      deadline: task.deadline,
      allocatedMinutes: allocated,
      priorityScore: Math.round(score * 100) / 100,
    });
    remaining -= allocated;
  }

  const scheduledIds = new Set(plan.map((p) => String(p.taskId)));
  const unscheduled = tasks
    .filter((t) => !scheduledIds.has(String(t._id)))
    .map((t) => ({ taskId: t._id, title: t.title, subject: t.subject }));

  return {
    plan,
    totalAllocatedMinutes: availableMinutes - remaining,
    unscheduled,
  };
}

module.exports = { generateSchedule, urgencyMultiplier };
