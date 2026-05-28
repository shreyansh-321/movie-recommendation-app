import Fastify from 'fastify';
import cors from '@fastify/cors';
import Database from 'better-sqlite3';
import OpenAI from 'openai';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Database setup ──────────────────────────────────────────────────
const db = new Database(join(__dirname, 'recommendations.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS recommendations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_input      TEXT    NOT NULL,
    recommended_movies TEXT NOT NULL,
    timestamp       DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const insertRecord = db.prepare(
  'INSERT INTO recommendations (user_input, recommended_movies) VALUES (?, ?)'
);

const getHistory = db.prepare(
  'SELECT * FROM recommendations ORDER BY timestamp DESC LIMIT 20'
);

// ── OpenAI client ───────────────────────────────────────────────────
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ── Fastify app ─────────────────────────────────────────────────────
const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST'],
});

// Health check
app.get('/health', async () => ({ status: 'ok' }));

// Get recommendation history
app.get('/api/history', async (request, reply) => {
  try {
    const rows = getHistory.all();
    const history = rows.map((row) => ({
      ...row,
      recommended_movies: JSON.parse(row.recommended_movies),
    }));
    return reply.send({ history });
  } catch (err) {
    app.log.error(err);
    return reply.status(500).send({ error: 'Failed to fetch history' });
  }
});

// Recommend movies
app.post('/api/recommend', async (request, reply) => {
  const { user_input } = request.body ?? {};

  if (!user_input || typeof user_input !== 'string' || !user_input.trim()) {
    return reply.status(400).send({ error: 'user_input is required' });
  }

  if (!process.env.OPENAI_API_KEY) {
    return reply.status(500).send({ error: 'OPENAI_API_KEY is not configured on the server.' });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: `You are a movie recommendation expert. When the user describes their movie preference, respond ONLY with a valid JSON array of 3-5 movie objects. Each object must have these fields:
- "title": movie title (string)
- "year": release year (number)
- "genre": comma-separated genres (string)
- "description": one-sentence summary (string)
- "why": one sentence explaining why it matches the user's preference (string)
- "rating": IMDb-style rating out of 10 (number, one decimal)

Return ONLY the JSON array, no extra text or markdown.`,
        },
        {
          role: 'user',
          content: `Recommend movies for: "${user_input.trim()}"`,
        },
      ],
      temperature: 0.8,
      max_tokens: 1000,
    });

    const raw = completion.choices[0].message.content.trim();

    // Strip possible markdown fences
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const movies = JSON.parse(cleaned);

    if (!Array.isArray(movies)) throw new Error('Expected JSON array from AI');

    // Persist to DB
    insertRecord.run(user_input.trim(), JSON.stringify(movies));

    return reply.send({ movies });
  } catch (err) {
    app.log.error(err);
    if (err instanceof SyntaxError) {
      return reply.status(500).send({ error: 'AI returned malformed data. Please try again.' });
    }
    return reply.status(500).send({ error: err.message || 'Failed to fetch recommendations' });
  }
});

// Start
const PORT = process.env.PORT || 3001;
try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`🚀 Server running on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
