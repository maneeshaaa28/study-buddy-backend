const {
  buildTimetable,
} = require("../utils/timetableBuilder");

const generateTimetable = async (req, res, next) => {
  try {
    const {
      subjects,
      availableDays,
      studyWindowStart,
      studyWindowEnd,
      commitments = [],
    } = req.body;

    if (!Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        message: "Please provide at least one subject",
      });
    }

    if (!Array.isArray(availableDays) || availableDays.length === 0) {
      return res.status(400).json({
        message: "Please select at least one available day",
      });
    }

    if (!studyWindowStart || !studyWindowEnd) {
      return res.status(400).json({
        message: "Study start time and end time are required",
      });
    }

    const timetable = buildTimetable({
      subjects,
      availableDays,
      studyWindowStart,
      studyWindowEnd,
      commitments: Array.isArray(commitments)
        ? commitments
        : [],
    });

    return res.status(200).json({
      success: true,
      ...timetable,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  generateTimetable,
};