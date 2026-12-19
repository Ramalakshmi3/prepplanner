# PrepPlanner: Spaced-Repetition Interview Prep Planner (MERN)

Most people prepare for interviews by reading a topic once and hoping it sticks. PrepPulse fixes that with **spaced repetition**: you add the topics you need to know, and the app tells you *when* to revise each one, right before you are likely to forget it.

## The problem it solves
Revision is usually random: some topics are over-studied and others are forgotten. PrepPulse schedules every topic automatically, shows a daily "revise today" queue, and tracks a study streak so preparation stays consistent.

## Features
- Register / login (JWT, bcrypt-hashed passwords); each user sees only their own data
- Add topics with a category, key-point notes and a starting confidence level
- **Daily revision queue**: reveal your notes, then rate recall (Forgot / Hard / Good / Easy)
- **Scheduling engine**: good recall pushes the next review further away; forgetting resets it
- Topic library with search, category filter, status tabs (All / Due / Learning / Mastered) and pagination
- **Analytics dashboard**: study streak, recall rate, 7-day review chart, a 12-week activity heatmap, a 7-day workload forecast, recall quality (Forgot / Hard / Good / Easy), a "Needs attention" list of the topics you forget most, and strength per category
- Sidebar badge showing how many topics are due
- Validation (client and server), consistent error responses, timezone-aware "today"

## How the scheduling works
Every topic has a **stage** from 0 to 5, and each stage has a gap before the next review:

| Stage | 0 | 1 | 2 | 3 | 4 | 5 |
|-------|---|---|---|---|---|---|
| Days until next review | 1 | 3 | 7 | 14 | 30 | 60 |

After each review:

| Rating | Effect on stage |
|--------|-----------------|
| Forgot | back to stage 0 |
| Hard | stays the same |
| Good | +1 stage |
| Easy | +2 stages (max 5) |

A topic at stage 4 or above (30+ day gap) counts as **Mastered**. The new topic's starting stage comes from the confidence you pick when adding it. The logic lives in `server/services/scheduler.js` as pure functions, covered by unit tests.

"Today" is calculated in the user's own timezone: the browser sends its UTC offset in an `X-TZ-Offset` header, and the server uses it to find the start and end of the user's day (for the due queue, the streak and the daily chart).

## Tech stack
| Layer | Technology |
|-------|-----------|
| Database | MongoDB with Mongoose (3 collections: users, topics, reviews) |
| Backend | Node.js, Express, JWT, bcryptjs, express-validator |
| Frontend | React 18 (Vite), React Router, hand-written SVG chart |
| Tests | Jest, Supertest, mongodb-memory-server |

## Architecture
```
prep-planner/
├── server/
│   ├── app.js, server.js
│   ├── config/            # db connection, category list
│   ├── models/            # User, Topic, Review
│   ├── services/scheduler.js   # pure scheduling + streak logic
│   ├── services/analytics.js   # pure dashboard helpers
│   ├── scripts/                # seed.js + seedData.js (demo data)
│   ├── controllers/       # auth, topic (CRUD + review), stats
│   ├── routes/            # routes + validation rules
│   ├── middleware/        # auth (JWT), timezone, validate, errorHandler
│   ├── utils/asyncHandler.js
│   └── tests/             # scheduler.test.js (unit), api.test.js (integration)
└── client/src/
    ├── api.js             # fetch wrapper (token + timezone header)
    ├── context/AuthContext.jsx
    ├── components/        # Layout, TopicForm, BarChart, Heatmap, RecallBar, Icons
    ├── pages/             # AuthPage, TodayPage, TopicsPage, DashboardPage
    └── utils/dates.js
```

Request flow: React → `/api/*` (Vite proxy in development) → route → `requireAuth` → validators → controller → scheduler / Mongoose → MongoDB. Errors go to the central `errorHandler`.

### API
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/register`, `/api/auth/login` | Create account / log in |
| GET | `/api/auth/me` | Current user |
| GET | `/api/topics?filter=&category=&q=&page=` | List topics (own only) |
| GET | `/api/topics/due` | Today's revision queue |
| POST | `/api/topics` | Add a topic |
| PUT | `/api/topics/:id` | Edit title, category, notes |
| DELETE | `/api/topics/:id` | Delete topic and its history |
| POST | `/api/topics/:id/review` | Submit a rating (1-4), reschedules the topic |
| GET | `/api/stats` | Dashboard data: streak, counts, 7-day and 84-day activity, 7-day forecast, rating breakdown, recall rate, weak topics, category strength |

## Installation and running
Requirements: Node.js 18+, and MongoDB (local or a free Atlas cluster).

```bash
# 1. Backend
cd server
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set MONGO_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

## Demo data (optional)
To see the dashboard with a realistic history, run this once from `server/`:

```bash
npm run seed
```

It creates a demo account (`demo@preppulse.dev` / `demo1234`) with 16 topics and about two months of **synthetic** review history. It is only for demos and screenshots, not real usage, and it only touches the demo user's data.

## Testing
```bash
cd server
npm test
```
- `scheduler.test.js`: unit tests for the stage rules, date maths in different timezones, streak and 7-day activity.
- `analytics.test.js`: unit tests for the dashboard helpers (day windows, rating breakdown, recall rate).
- `seedData.test.js`: checks the demo-data generator (valid stages, no future reviews, a visible streak).
- `api.test.js`: integration tests against an in-memory MongoDB: auth, validation, creating and filtering topics, the review flow (stage changes, due queue), per-user data isolation, dashboard stats (ratings, forecast, weak topics) and cascade delete.

The in-memory database is downloaded the first time tests run, so internet is needed once.

**Manual testing I did:** I registered and logged in, added topics, reviewed them with each rating and checked that the next-review days changed as expected. I checked search, filters and pagination, edited and deleted  topics. I used a seeded demo account to check the dashboard charts and heatmap.

**Problems I found and fixed:**
- The server could not connect to MongoDB Atlas because my IP address was not allowed. I allowed access from anywhere in Atlas Network Access.
- The frontend showed "Request failed" when the backend was not running. Both terminals must run at the same time.
- Commands failed several times because I was in the wrong folder after unzipping. I learned to check with `dir` first.

## Screenshots

### Login
![Login page](screenshots/login.png)

### Today: daily revision queue
![Today page](screenshots/today.png)

### Topics library
![Topics page](screenshots/topics.png)

### Analytics dashboard
![Dashboard overview](screenshots/dashboard1.png)
![Dashboard charts](screenshots/dashboard2.png)

### Topic form with live character counter
![Character counter](screenshots/counter.png)

*The dashboard screenshots use synthetic demo data created with `npm run seed`.*

## Known limitations
- JWT is stored in `localStorage` (an httpOnly cookie would be safer against XSS)
- No password reset or email verification
- No rate limiting on login
- Intervals are fixed; they are not personalised per topic
- No automated frontend tests
- The API integration tests need to download a test database. I couldn't run them on my network, so I verified the API by hand in the browser.
- - A review updates the topic and then saves a review record in two steps; two simultaneous reviews of one topic, or a failure between the steps, could leave them out of sync
- Deleting a topic removes its review history in a second step, so a failure could leave orphan records
- The "due today" queue returns at most 100 topics
- - A review updates the topic and then saves a review record in two steps; two simultaneous reviews of one topic, or a failure between the steps, could leave them out of sync


## Code0 usage experience
<!--
TODO: write 3-5 REAL activities from your own use of the Code0 extension. For each one:
 - what you asked Code0 to do
 - how it helped
 - what you checked yourself (tests you ran, code you read, edge cases you tried)
 - the outcome (what you kept, changed or rejected)
Be honest and specific. You will be asked to explain this.
-->

### 1. Understanding the scheduling engine
- **Task:** Asked Code0 to explain `server/services/scheduler.js` step by step.
- **How Code0 helped:** My first prompt failed. Code0 could not find the file, and it answered about a code-review workflow that does not exist in my project. After I pasted the file's contents into the chat, it gave a clear walkthrough of the constants, the timezone helpers, the stage rules for each rating, and the streak logic.
- **What I verified myself:** I compared the explanation with the code, the stage table in this README and `scheduler.test.js`. I ran the functions in Node to check its examples (for a topic at stage 2, `previewIntervals` returns 1, 7, 14 and 30 days). Code0 also claimed the date labels in `lastNDays` could be off by one day for timezones east of UTC. I tested 20:00 UTC on 19 Dec for UTC+05:30 and the label was correct (2026-12-20), so that claim was wrong.
- **Outcome:** I used the explanation to understand the file and rejected the incorrect warning. No code was changed.

### 2. Code review of the topic controller
- **Task:** Asked Code0 to review `server/controllers/topicController.js` for bugs, security problems and edge cases.
- **How Code0 helped:** It returned 14 issues with severities. It raised useful points about non-atomic updates (the review and delete flows) and the 100-item limit on the due queue.
- **What I verified myself:** I checked every issue against the code. Most (invalid rating, confidence, id, title, reviewCount, timezone) are already handled by the validators in `routes/topicRoutes.js`, the model defaults or the timezone middleware, because Code0 only looked at one file. The "serious" injection and missing-user points are not real in this app, since all routes require authentication and the category filter is validated.
- **Outcome:** I accepted 4 real, minor limitations (concurrent reviews, no multi-step transactions in review and delete, the due-list limit) and listed them under Known limitations. I rejected the rest. No code was changed.

### 3. Character counter in the topic form
- **Task:** Asked Code0 to add a live "n / 2000" counter under the Key points box in `TopicForm.jsx`.
- **How Code0 helped:** It read the file and wrote a step-by-step plan: show `form.notes.length / 2000` under the textarea and turn it red above 2000. Its first plan guessed a CSS variable and a class that don't exist in my project, so I corrected it from my `styles.css`, and the second plan used the right ones.
- **What I verified myself:** I checked the plan against the real stylesheet and the component. Code0 could not save the change to my files because the extension requires a work item to submit plans, so I applied the code by hand. I tested typing, pasting over 2000 characters (the counter turned red and the existing validation error still appeared), and editing an existing topic.
- **Outcome:** The counter works as planned. I kept Code0's approach and wrote the final lines myself.

## Other AI assistance 
The project code (backend, frontend, tests, dashboard and demo-data script) was produced with the help of another AI assistant, Claude, over several iterations. I set up the database, ran and tested the application, fixed the environment problems listed above, took the screenshots, and used Code0 for the activities described in the previous section. I have read the code and can explain how it works.
