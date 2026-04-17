# Markdown Viewer Prototype

A simple prototype that watches a folder for markdown files and displays them in a Vue3 web app in real-time.

## Tech Stack
- Backend: Hono + chokidar + Socket.IO
- Frontend: Vue3 + Vite + Pinia + markdown-it + DOMPurify

## Getting Started

1. Install dependencies:
```bash
cd backend && npm install
cd ../frontend && npm install
```

2. Run the backend (from backend directory):
```bash
cd backend
npm run dev
```

3. Run the frontend (from frontend directory, in a new terminal):
```bash
cd frontend
npm run dev
```

4. Add/remove/modify markdown files in the `docs` directory—changes will appear in real-time!
