# Study Buddy — Backend

Node.js + Express + MongoDB backend for the **Study Buddy: AI Powered Smart Study Planner** project.

Built to match the app's slide deck:
- **User Profiling Module** → Auth + user profile (subjects, goals, available study time)
- **Planner** → Task CRUD with priority + deadlines
- **Focus Timer (Pomodoro)** → Study session logging
- **Analytics** → Subject-wise performance & productivity trends
- **Intelligent Scheduling Engine** → Rule-based daily plan generator
- **Recommendation Engine** → Rule-based weak-topic + session-length suggestions
- **AI Assistant** → Simple rule-based Q&A endpoint

> The "AI" here is rule-based logic (weighted scoring, thresholds), not a trained ML model —
> this keeps it fast to run and easy to explain in a review, while the code is structured so a
> real ML model or LLM call could be swapped in later without changing the API.

## 1. Setup

```bash
cd study-buddy-backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI (local mongod or MongoDB Atlas), JWT_SECRET
```

Requires MongoDB running locally, or a free MongoDB Atlas cluster (set `MONGO_URI` accordingly).

## 2. Run

```bash
npm run dev      # nodemon, auto-restart
# or
npm start
```

Server runs at `http://localhost:5000` by default. Health check: `GET /api/health`.

## 3. (Optional) Seed demo data

```bash
npm run seed
```

Creates a demo user so your Dashboard/Analytics screens aren't empty during the review:
```
email: demo@studybuddy.com
password: password123
```

## 4. API Reference

All endpoints except `/api/auth/register` and `/api/auth/login` require:
```
Authorization: Bearer <token>
```
(token is returned from register/login)

### Auth
| Method | Route | Body |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password, subjects?, studyGoals?, availableStudyHoursPerDay? }` |
| POST | `/api/auth/login` | `{ email, password }` |
| GET | `/api/auth/me` | — |

### User Profile
| Method | Route | Body |
|---|---|---|
| GET | `/api/users/profile` | — |
| PUT | `/api/users/profile` | `{ name?, subjects?, studyGoals?, availableStudyHoursPerDay? }` |

### Planner (Tasks)
| Method | Route | Notes |
|---|---|---|
| POST | `/api/tasks` | `{ title, subject, description?, priority?, deadline, estimatedDurationMinutes? }` |
| GET | `/api/tasks?status=&subject=` | Sorted by priority then deadline |
| GET | `/api/tasks/:id` | |
| PUT | `/api/tasks/:id` | Update any field, incl. `status: "completed"` (bumps streak) |
| DELETE | `/api/tasks/:id` | |

### Focus Timer (Pomodoro Sessions)
| Method | Route | Notes |
|---|---|---|
| POST | `/api/sessions` | `{ task?, subject, type?, plannedDurationMinutes?, actualDurationMinutes, completed?, focusRating?, startedAt, endedAt }` |
| GET | `/api/sessions?subject=&limit=` | |
| GET | `/api/sessions/today-summary` | For Dashboard's daily overview |

### Quiz Results (performance data)
| Method | Route | Body |
|---|---|---|
| POST | `/api/quiz-results` | `{ subject, topic?, score, totalMarks, takenAt? }` |
| GET | `/api/quiz-results?subject=` | |

### Mood Logs
| Method | Route | Body |
|---|---|---|
| POST | `/api/mood-logs` | `{ mood: "low"\|"neutral"\|"high", fatigueLevel: 1-5, loggedAt? }` |
| GET | `/api/mood-logs` | |

### Analytics
| Method | Route | Returns |
|---|---|---|
| GET | `/api/analytics/subjects` | Avg quiz %, focus minutes, tasks completed — per subject |
| GET | `/api/analytics/trends?days=7` | Daily focus-minutes trend |

### AI Features
| Method | Route | Returns |
|---|---|---|
| GET | `/api/ai/schedule/today` | Generated daily study plan (Intelligent Scheduling Engine) |
| GET | `/api/ai/recommendations` | Weak topics + ideal session/break length |
| POST | `/api/ai/assistant` | `{ message }` → rule-based reply. Try: *"What should I study today?"*, *"What am I weak in?"*, *"I'm tired, how long should I study?"* |

## 5. Project Structure

```
study-buddy-backend/
├── server.js                 # entry point
├── src/
│   ├── app.js                # express app + route mounting
│   ├── config/db.js          # mongoose connection
│   ├── models/                # User, Task, StudySession, QuizResult, MoodLog
│   ├── middleware/            # auth (JWT), errorHandler
│   ├── controllers/           # business logic per feature
│   ├── routes/                # route definitions
│   └── utils/
│       ├── scheduler.js       # Intelligent Scheduling Engine
│       ├── recommender.js     # Recommendation Engine
│       ├── generateToken.js
│       └── seed.js            # demo data seeder
```

## 6. How the "AI" maps to your slides (for your viva/defense)

- **Algorithm Workflow slide, steps 1-2** → user registration + logging quiz results/mood/sessions
  populates static + dynamic data.
- **Step 3 (classify learner)** → `scheduler.js` computes an urgency/priority/weakness score per task
  (stand-in for an ML classifier — same input/output shape if you plug one in later).
- **Step 4 (identify knowledge gaps)** → `recommender.js`'s `suggestWeakTopics()`, driven by
  `/api/analytics/subjects`.
- **Steps 5-6 (schedule + generate plan)** → `/api/ai/schedule/today`.
- **Step 7-8 (monitor & update)** → `/api/sessions` + `/api/analytics/trends` feed back into future
  schedule/recommendation calls, so the "plan" changes as new data comes in.
