const express = require('express');
const { addQuizResult, getQuizResults } = require('../controllers/quizController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.route('/').post(addQuizResult).get(getQuizResults);

module.exports = router;
