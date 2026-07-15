/**
 * Optional demo-data seeder — handy for the project review so the
 * Dashboard/Analytics screens aren't empty on first login.
 * Run with: npm run seed
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const StudySession = require('../models/StudySession');
const QuizResult = require('../models/QuizResult');
const MoodLog = require('../models/MoodLog');

async function seed() {
  await connectDB();

  const email = 'demo@studybuddy.com';
  await User.deleteOne({ email });

  const hashedPassword = await bcrypt.hash('password123', 10);
  const user = await User.create({
    name: 'Demo Student',
    email,
    password: hashedPassword,
    subjects: ['Maths', 'Physics', 'Computer Science'],
    studyGoals: 'Clear semester exams with strong fundamentals',
    availableStudyHoursPerDay: 3,
  });

  await Task.insertMany([
    {
      user: user._id,
      title: 'Complete calculus problem set',
      subject: 'Maths',
      priority: 'high',
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24), // tomorrow
      estimatedDurationMinutes: 45,
    },
    {
      user: user._id,
      title: 'Revise thermodynamics chapter',
      subject: 'Physics',
      priority: 'medium',
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4),
      estimatedDurationMinutes: 30,
    },
    {
      user: user._id,
      title: 'Practice DSA - linked lists',
      subject: 'Computer Science',
      priority: 'high',
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2),
      estimatedDurationMinutes: 60,
    },
  ]);

  await StudySession.insertMany([
    {
      user: user._id,
      subject: 'Maths',
      type: 'focus',
      plannedDurationMinutes: 25,
      actualDurationMinutes: 25,
      completed: true,
      focusRating: 4,
      startedAt: new Date(Date.now() - 1000 * 60 * 60),
      endedAt: new Date(Date.now() - 1000 * 60 * 35),
    },
    {
      user: user._id,
      subject: 'Computer Science',
      type: 'focus',
      plannedDurationMinutes: 25,
      actualDurationMinutes: 20,
      completed: false,
      focusRating: 2,
      startedAt: new Date(Date.now() - 1000 * 60 * 120),
      endedAt: new Date(Date.now() - 1000 * 60 * 100),
    },
  ]);

  await QuizResult.insertMany([
    { user: user._id, subject: 'Maths', topic: 'Calculus', score: 14, totalMarks: 20 },
    { user: user._id, subject: 'Physics', topic: 'Thermodynamics', score: 9, totalMarks: 20 },
    { user: user._id, subject: 'Computer Science', topic: 'Linked Lists', score: 17, totalMarks: 20 },
  ]);

  await MoodLog.insertMany([
    { user: user._id, mood: 'neutral', fatigueLevel: 3 },
    { user: user._id, mood: 'low', fatigueLevel: 4 },
  ]);

  console.log('Seed complete. Login with:');
  console.log(`  email: ${email}`);
  console.log('  password: password123');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
