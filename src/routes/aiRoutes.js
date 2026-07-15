const express = require('express');
const { getTodaySchedule, getRecommendations, askAssistant } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/schedule/today', getTodaySchedule);
router.get('/recommendations', getRecommendations);
router.post('/assistant', askAssistant);

module.exports = router;
