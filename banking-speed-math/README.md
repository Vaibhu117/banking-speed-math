# Banking Speed Math

A full-stack starter platform for banking-exam speed-math practice.

## Stack
- React + Vite frontend
- Node.js + Express API
- MongoDB + Mongoose
- JWT authentication and bcrypt password hashing

## Features
- Student registration/login
- Topic-wise practice: simplification, approximation, multiplication, division, squares, cubes, square roots, cube roots, percentage, fraction-to-percentage, tables, missing number
- Easy/Medium/Hard difficulty
- 1, 5, 10 and 15-minute speed tests
- Randomly generated multiple-choice questions
- Instant feedback, answer explanations, keyboard A/B/C/D support
- Optional negative marking
- Results, accuracy, average response time and weak-topic analytics
- Daily target and leaderboard
- Admin dashboard endpoints and role-protected user management
- Responsive layout

## Requirements
Node.js 20+ and MongoDB (local or Atlas).

## Setup
1. Install dependencies:
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
3. Start MongoDB.
4. Run:
   ```bash
   npm run dev
   ```
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).

The frontend proxies `/api` requests to Express at port 5000.

## Admin account
Register a normal account, then promote it directly in MongoDB:
```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```
Admin APIs are under `/api/admin`. This starter includes an admin overview and user listing; add your own moderation/content-management policies before public launch.

## Production notes
- Set `CLIENT_ORIGIN` to your deployed frontend URL.
- Set `NODE_ENV=production`.
- Use HTTPS, a strong unique JWT secret, MongoDB Atlas IP/network controls, backups and rate limiting.
- Add email verification, password reset, CAPTCHA and privacy/terms pages before opening registration publicly.
- Quiz generation is deterministic rule-based arithmetic and should be reviewed against your target exam pattern before a high-stakes release.


## Deploy to Render (single web service)
1. Push this project to a GitHub repository. Do not commit `server/.env`; set secrets in Render instead.
2. In Render, choose **New + → Blueprint** and select the repository containing `render.yaml`.
3. When prompted, provide `MONGODB_URI` from MongoDB Atlas. Render generates `JWT_SECRET` from the Blueprint.
4. Deploy. The app and API are served from the same Render URL; `/api/health` is the health check.

The `render.yaml` build command installs the root, server, and client dependencies and builds the Vite frontend. The Express server serves `client/dist` when `NODE_ENV=production`.
