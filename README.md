# Tracking Order

A shipment tracking app. One Node project: an Express + MongoDB server that exposes the API under `/api` and serves the React frontend from the same origin.

## Layout
- `server/` – Express app, routes, Mongoose models, auth middleware
- `src/`, `public/` – React frontend (Create React App)
- `build/` – compiled frontend, served by Express (generated, not committed)

## Setup
1. `npm install`
2. `cp .env.example .env` and fill in `MONGO_URI` and `JWT_SECRET`

## Commands
| Command | What it does |
| --- | --- |
| `npm run dev` | Server on port 5001 and React with hot reload on http://localhost:3000 |
| `npm run build` | Compile the frontend into `build/` |
| `npm start` | Run the whole app (API and frontend) on `PORT` |
| `npm test` | Frontend tests |

The `dev` scripts use POSIX syntax for environment variables (macOS, Linux, WSL).

## Deployment
Deploy as a single web service (for example on Render):
- Root directory: the repository root
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`

Or on Vercel: import the repository root. `vercel.json` builds the frontend as static files and runs the Express app as a function through `api/index.js`. Set `MONGO_URI` and `JWT_SECRET`, and allow access from anywhere (`0.0.0.0/0`) in MongoDB Atlas under Network Access.
