const express = require('express');
const { addMoodLog, getMoodLogs } = require('../controllers/moodController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/').post(addMoodLog).get(getMoodLogs);

module.exports = router;
