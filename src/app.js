const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const quizRoutes = require('./routes/quizRoutes');
const moodRoutes = require('./routes/moodRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const aiRoutes = require('./routes/aiRoutes');

const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// CLIENT_ORIGIN can be a single origin or a comma-separated list, e.g.
// "http://localhost:5173,capacitor://localhost,http://localhost"
// so the same backend can serve both the browser dev server and the packaged APK.
const allowedOrigins = (process.env.CLIENT_ORIGIN || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (allowedOrigins.includes('*') || !origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);
app.use(express.json());
app.use(morgan('dev'));


app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'study-buddy-backend' }));

// --- Feature routes, mapped 1:1 to the slides ---
app.use('/api/auth', authRoutes); // User Profiling Module (login/register)
app.use('/api/users', userRoutes); // Profile: subjects, goals, available time
app.use('/api/tasks', taskRoutes); // Planner: task prioritization & deadlines
app.use('/api/sessions', sessionRoutes); // Focus Timer (Pomodoro)
app.use('/api/quiz-results', quizRoutes); // Dynamic data: quiz performance
app.use('/api/mood-logs', moodRoutes); // Dynamic data: mood & fatigue
app.use('/api/analytics', analyticsRoutes); // Analytics: subject performance & trends
app.use('/api/ai', aiRoutes); // Scheduling Engine, Recommendation Engine, AI Assistant

app.use(notFound);
app.use(errorHandler);

module.exports = app;
