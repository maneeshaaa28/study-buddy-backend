const QuizResult = require('../models/QuizResult');

// @route POST /api/quiz-results
const addQuizResult = async (req, res, next) => {
  try {
    const { subject, topic, score, totalMarks, takenAt } = req.body;

    if (!subject || score === undefined || !totalMarks) {
      return res.status(400).json({ message: 'subject, score and totalMarks are required' });
    }

    const result = await QuizResult.create({
      user: req.user._id,
      subject,
      topic,
      score,
      totalMarks,
      takenAt: takenAt || Date.now(),
    });

    res.status(201).json({ result });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/quiz-results
const getQuizResults = async (req, res, next) => {
  try {
    const { subject } = req.query;
    const filter = { user: req.user._id };
    if (subject) filter.subject = subject;

    const results = await QuizResult.find(filter).sort({ takenAt: -1 });
    res.json({ count: results.length, results });
  } catch (err) {
    next(err);
  }
};

module.exports = { addQuizResult, getQuizResults };
