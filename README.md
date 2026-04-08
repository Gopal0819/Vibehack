# Chatrix

A privacy-first, anonymous social interaction platform designed specifically for students who want to communicate without identity pressure.

## Standout Features Added
1. **Vibe Matchmaking**: No generic lobbies. Choose your Vibe (e.g. "Exam Stress", "Just Chilling") and get matched instantly with others on the same wavelength.
2. **Compassion Sparks**: Award anonymous sparks to supportive peers. This dynamically grows a protective, glowing aura around their ghost avatar.

## Running Locally

Because we did not run `npm install` automatically, follow these steps to run the application locally on your machine:

### 1. Start the Backend
Open a terminal in the `backend` folder:
```bash
cd backend
npm install
node server.js
```
The socket server will run on `http://localhost:3001`

### 2. Start the Frontend
Open another terminal in the `frontend` folder:
```bash
cd frontend
npm install
npm run dev
```
The React App will be available via Vite at `http://localhost:3000` (or whatever port Vite assigns).

## Project Overview
- **Backend / WebSockets**: Powered by Node.js, Express, and Socket.io. Stores data completely in-memory (No persistent DB) for the ultimate ghost experience.
- **Frontend**: Built with Vite and React.
- **Timer / TTL**: Messages automatically disappear from the UI and backend after 5 minutes.
- **Toxicity Filter**: Any messages containing banned words will trigger an automatic block and a "Chill Mode" breathing animation to defuse tension.
