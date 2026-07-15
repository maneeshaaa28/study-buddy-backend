const { GoogleGenAI } = require("@google/genai");
const Task = require('../models/Task');
const StudySession = require('../models/StudySession');
const QuizResult = require('../models/QuizResult');
const MoodLog = require('../models/MoodLog');
const User = require('../models/User');

const { generateSchedule } = require('../utils/scheduler');
const { buildRecommendations } = require('../utils/recommender');
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
// Shared helper: build subject-wise performance array (reused from analytics logic).
async function computeSubjectPerformance(userId) {
  const quizAgg = await QuizResult.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: '$subject',
        avgScorePercent: { $avg: { $multiply: [{ $divide: ['$score', '$totalMarks'] }, 100] } },
      },
    },
  ]);
  return quizAgg.map((q) => ({ subject: q._id, avgScorePercent: Math.round(q.avgScorePercent * 10) / 10 }));
}

// @route GET /api/ai/schedule/today
// The "Intelligent Scheduling Engine": generates today's optimized study plan.
const getTodaySchedule = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const pendingTasks = await Task.find({ user: req.user._id, status: { $ne: 'completed' } });

    const subjectPerformance = await computeSubjectPerformance(req.user._id);
    const weakSubjectsMap = {};
    subjectPerformance.forEach((s) => (weakSubjectsMap[s.subject] = s.avgScorePercent));

    const availableMinutes = (user.availableStudyHoursPerDay || 2) * 60;
    const result = generateSchedule(pendingTasks, weakSubjectsMap, availableMinutes);

    res.json({
      availableMinutes,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/ai/recommendations
// The "Recommendation Engine": weak topics + ideal session/break length.
const getRecommendations = async (req, res, next) => {
  try {
    const subjectPerformance = await computeSubjectPerformance(req.user._id);

    const since = new Date();
    since.setDate(since.getDate() - 7);

    const [recentMoodLogs, recentSessions] = await Promise.all([
      MoodLog.find({ user: req.user._id, loggedAt: { $gte: since } }),
      StudySession.find({ user: req.user._id, createdAt: { $gte: since }, type: 'focus' }),
    ]);

    const recommendations = buildRecommendations({
      subjectPerformance,
      recentMoodLogs,
      recentSessions,
    });

    res.json(recommendations);
  } catch (err) {
    next(err);
  }
};
function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function generateWithRetry(prompt) {
  const delays = [1000, 2000, 4000];

  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      return await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });
    } catch (error) {
      const errorText = JSON.stringify(error);
      const isTemporaryError =
        error?.status === 503 ||
        error?.code === 503 ||
        errorText.includes('"code":503') ||
        errorText.includes("UNAVAILABLE") ||
        errorText.includes("high demand");

      if (!isTemporaryError || attempt === delays.length) {
        throw error;
      }

      await wait(delays[attempt]);
    }
  }

  throw new Error("Gemini could not generate a response");
}
// @route POST /api/ai/assistant
// Simple rule-based "AI Assistant" for doubts / summaries / planning questions.
// Body: { message: string }
const askAssistant = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Message is required",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "GEMINI_API_KEY is missing from the backend .env file",
      });
    }

    const user = await User.findById(req.user._id).select(
      "name subjects studyGoals availableStudyHoursPerDay"
    );

    const pendingTasks = await Task.find({
      user: req.user._id,
      status: { $ne: "completed" },
    })
      .sort({ deadline: 1 })
      .limit(10);

    const subjectPerformance = await computeSubjectPerformance(
      req.user._id
    );

    const prompt = `
You are Study Buddy, a helpful academic assistant.

Give clear, student-friendly answers.
Use simple language and short paragraphs.
Use examples when useful.
For study-planning questions, use the student's saved information below.

Student information:
${JSON.stringify(
  {
    name: user?.name,
    subjects: user?.subjects || [],
    studyGoals: user?.studyGoals || "",
    availableStudyHoursPerDay:
      user?.availableStudyHoursPerDay || 2,
    pendingTasks: pendingTasks.map((task) => ({
      title: task.title,
      subject: task.subject,
      priority: task.priority,
      deadline: task.deadline,
    })),
    subjectPerformance,
  },
  null,
  2
)}

Student question:
${message}
`;

    const result = await generateWithRetry(prompt);

    const reply =
      typeof result.text === "string"
        ? result.text.trim()
        : "";

    if (!reply) {
      return res.status(502).json({
        message: "Gemini returned an empty response",
      });
    }

    return res.json({
      intent: "gemini",
      reply,
    });
  }  catch (err) {
  console.error("Gemini assistant error:", err);

  const errorText = JSON.stringify(err);

  if (
    err?.status === 503 ||
    err?.code === 503 ||
    errorText.includes('"code":503') ||
    errorText.includes("UNAVAILABLE") ||
    errorText.includes("high demand")
  ) {
    return res.status(503).json({
      message:
        "Study Buddy AI is temporarily busy. Please wait a few seconds and try again.",
    });
  }

  return next(err);
}
  }
;

module.exports = { getTodaySchedule, getRecommendations, askAssistant };
