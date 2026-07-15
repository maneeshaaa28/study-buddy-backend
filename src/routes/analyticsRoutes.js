const express = require('express');
const { getSubjectPerformance, getProductivityTrend } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/subjects', getSubjectPerformance);
router.get('/trends', getProductivityTrend);

module.exports = router;
