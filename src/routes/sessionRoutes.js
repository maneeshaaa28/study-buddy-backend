const express = require('express');
const { logSession, getSessions, getTodaySummary } = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/').post(logSession).get(getSessions);
router.get('/today-summary', getTodaySummary);

module.exports = router;
