const express = require("express");
const {
  generateTimetable,
} = require("../controllers/timetableController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/generate", protect, generateTimetable);

module.exports = router;