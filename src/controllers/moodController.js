const MoodLog = require('../models/MoodLog');

// @route POST /api/mood-logs
const addMoodLog = async (req, res, next) => {
  try {
    const { mood, fatigueLevel, loggedAt } = req.body;

    if (!mood || !fatigueLevel) {
      return res.status(400).json({ message: 'mood and fatigueLevel are required' });
    }

    const log = await MoodLog.create({
      user: req.user._id,
      mood,
      fatigueLevel,
      loggedAt: loggedAt || Date.now(),
    });

    res.status(201).json({ log });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/mood-logs
const getMoodLogs = async (req, res, next) => {
  try {
    const logs = await MoodLog.find({ user: req.user._id }).sort({ loggedAt: -1 }).limit(30);
    res.json({ count: logs.length, logs });
  } catch (err) {
    next(err);
  }
};

module.exports = { addMoodLog, getMoodLogs };
