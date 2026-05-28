# 🎬 CineMatch — AI Movie Recommendation App

A full-stack web application that recommends movies based on your mood or preference using the OpenAI API.

**Stack:** React · Vite · Fastify · SQLite · OpenAI GPT-3.5

---

## ✨ Features

- 🎯 Describe any movie mood or preference in natural language
- 🤖 AI returns 3–5 curated recommendations with ratings & explanations
- 💾 Every search is persisted to SQLite with full history
- 📋 Click any past search to reload its results instantly
- 💡 Suggestion chips to get started quickly

---

## 🚀 Local Setup

### Prerequisites

- **Node.js** v18 or later
- An **OpenAI API key** — get one at [platform.openai.com](https://platform.openai.com)

---

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/movie-recommendation-app.git
cd movie-recommendation-app
```

---

### 2. Backend setup

```bash
cd backend
npm install

# Create your .env file
cp .env.example .env
```

Edit `backend/.env` and fill in your OpenAI key:

```
OPENAI_API_KEY=sk-...your-key...
PORT=3001
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
node server.js
# or for auto-restart on changes:
node --watch server.js
```

The server runs on **http://localhost:3001**

---

### 3. Frontend setup

Open a **new terminal tab**:

```bash
cd frontend
npm install
cp .env.example .env   # leave VITE_API_URL empty for local dev (proxy handles it)
npm run dev
```

The app opens at **http://localhost:5173**

---

### 4. Verify it works

1. Open **http://localhost:5173**
2. Type a preference like *"psychological thriller with a twist ending"*
3. Click **Recommend Films** — you should see 3–5 movie cards appear

---

## 🗄️ Database

SQLite file is created automatically at `backend/recommendations.db` on first run.

Schema:

```sql
CREATE TABLE recommendations (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  user_input         TEXT    NOT NULL,
  recommended_movies TEXT    NOT NULL,   -- JSON array
  timestamp          DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🌐 Deployment

### Backend → Render

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your repo, set **Root Directory** to `backend`
4. Build command: `npm install`
5. Start command: `node server.js`
6. Add environment variables:
   - `OPENAI_API_KEY` → your key
   - `FRONTEND_URL` → your Vercel/Netlify URL (set after frontend deploy)
7. Deploy — note your backend URL (e.g. `https://movie-backend.onrender.com`)

> **Note:** Render free tier uses ephemeral disk — the SQLite file resets on redeploy. For persistent storage, upgrade to a paid plan or switch to a hosted DB like Turso (libSQL).

---

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your repo, set **Root Directory** to `frontend`
3. Add environment variable:
   - `VITE_API_URL` → your Render backend URL
4. Deploy

---

### Frontend → Netlify

1. Go to [netlify.com](https://netlify.com) → **Add new site → Import from Git**
2. Set **Base directory** to `frontend`
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add environment variable: `VITE_API_URL`
6. Deploy

---

## 📁 Project Structure

```
movie-recommendation-app/
├── backend/
│   ├── server.js          # Fastify server + OpenAI + SQLite
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Main React component
│   │   ├── App.css        # Cinematic dark theme styles
│   │   ├── index.css      # Global reset & CSS variables
│   │   └── main.jsx       # React entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
├── render.yaml            # Render deployment config
├── package.json           # Convenience scripts
└── README.md
```

---

## 🔌 API Reference

### `POST /api/recommend`

**Request body:**
```json
{ "user_input": "sci-fi movies about time travel" }
```

**Response:**
```json
{
  "movies": [
    {
      "title": "Interstellar",
      "year": 2014,
      "genre": "Science Fiction, Adventure",
      "description": "A team of astronauts travel through a wormhole near Saturn.",
      "why": "Epic scope and emotional depth make it ideal for sci-fi fans.",
      "rating": 8.7
    }
  ]
}
```

### `GET /api/history`

Returns the 20 most recent searches with their recommendations.

---

## 🛠 Tech Choices

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React + Vite | Fast HMR, minimal config |
| Backend | Fastify | Faster than Express, schema validation |
| Database | SQLite (better-sqlite3) | Zero-config, synchronous API, perfect for this scale |
| AI | OpenAI GPT-3.5-turbo | Cost-effective, reliable JSON output |
