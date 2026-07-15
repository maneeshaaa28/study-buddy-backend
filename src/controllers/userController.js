const User = require('../models/User');

// @route GET /api/users/profile
const getProfile = async (req, res, next) => {
  try {
    res.json({ user: req.user });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/users/profile
// Updates the "static data" collected by the User Profiling Module:
// subjects, study goals, available study time.
const updateProfile = async (req, res, next) => {
  try {
    const { name, subjects, studyGoals, availableStudyHoursPerDay } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) user.name = name;
    if (subjects !== undefined) user.subjects = subjects;
    if (studyGoals !== undefined) user.studyGoals = studyGoals;
    if (availableStudyHoursPerDay !== undefined) {
      user.availableStudyHoursPerDay = availableStudyHoursPerDay;
    }

    await user.save();
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile };
