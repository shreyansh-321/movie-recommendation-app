import { useState, useRef, useEffect } from 'react';
import './App.css';

const API = import.meta.env.VITE_API_URL || '';

// ── Star rating display ─────────────────────────────────────────────
function StarRating({ rating }) {
  const stars = Math.round(rating / 2); // convert /10 to /5
  return (
    <span className="stars" aria-label={`${rating} out of 10`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= stars ? 'star filled' : 'star'}>★</span>
      ))}
      <span className="rating-num">{rating}/10</span>
    </span>
  );
}

// ── Single movie card ───────────────────────────────────────────────
function MovieCard({ movie, index }) {
  return (
    <article className="card" style={{ animationDelay: `${index * 80}ms` }}>
      <div className="card-rank">{String(index + 1).padStart(2, '0')}</div>
      <div className="card-body">
        <div className="card-header">
          <div>
            <h3 className="card-title">{movie.title}</h3>
            <span className="card-year">{movie.year}</span>
          </div>
          <StarRating rating={movie.rating} />
        </div>
        <p className="card-genre">{movie.genre}</p>
        <p className="card-description">{movie.description}</p>
        <p className="card-why">
          <span className="why-label">Why you'll love it</span>
          {movie.why}
        </p>
      </div>
    </article>
  );
}

// ── History drawer ──────────────────────────────────────────────────
function HistoryItem({ item, onSelect }) {
  return (
    <button className="history-item" onClick={() => onSelect(item)}>
      <span className="history-query">{item.user_input}</span>
      <span className="history-count">{item.recommended_movies.length} films</span>
      <span className="history-time">
        {new Date(item.timestamp).toLocaleDateString()}
      </span>
    </button>
  );
}

// ── Main App ────────────────────────────────────────────────────────
export default function App() {
  const [query, setQuery] = useState('');
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const textareaRef = useRef(null);
  const resultsRef = useRef(null);

  const SUGGESTIONS = [
    'Psychological thrillers with an unexpected twist',
    'Cozy animated films for a rainy evening',
    'Sci-fi movies exploring AI and consciousness',
    'Epic historical dramas with stunning cinematography',
    'Dark comedies set in small towns',
  ];

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      const res = await fetch(`${API}/api/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch {
      // non-critical
    }
  }

  async function handleSubmit(e) {
    e?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');
    setMovies([]);

    try {
      const res = await fetch(`${API}/api/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_input: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Server error');

      setMovies(data.movies);
      fetchHistory();

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSuggestion(text) {
    setQuery(text);
    setCharCount(text.length);
    textareaRef.current?.focus();
  }

  function loadFromHistory(item) {
    setQuery(item.user_input);
    setCharCount(item.user_input.length);
    setMovies(item.recommended_movies);
    setShowHistory(false);
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">◈</span>
            <span className="logo-text">CineMatch</span>
          </div>
          <button
            className="history-btn"
            onClick={() => setShowHistory(!showHistory)}
            aria-expanded={showHistory}
          >
            <span>History</span>
            {history.length > 0 && <span className="badge">{history.length}</span>}
          </button>
        </div>
      </header>

      {/* History drawer */}
      {showHistory && (
        <aside className="history-drawer">
          <h2 className="history-title">Past Searches</h2>
          {history.length === 0 ? (
            <p className="history-empty">No searches yet.</p>
          ) : (
            history.map((item) => (
              <HistoryItem key={item.id} item={item} onSelect={loadFromHistory} />
            ))
          )}
        </aside>
      )}

      <main className="main">
        {/* Hero */}
        <section className="hero">
          <p className="hero-eyebrow">AI-powered discovery</p>
          <h1 className="hero-title">
            Find your next<br />
            <em>perfect film</em>
          </h1>
          <p className="hero-sub">
            Describe what you're in the mood for — any genre, vibe, theme, or feeling.
            Our AI will find films you'll love.
          </p>
        </section>

        {/* Search form */}
        <section className="search-section">
          <form onSubmit={handleSubmit} className="search-form">
            <div className="textarea-wrap">
              <textarea
                ref={textareaRef}
                className="search-textarea"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCharCount(e.target.value.length);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="e.g. 'A slow-burn mystery set in 1970s Europe with gorgeous visuals...'"
                maxLength={400}
                rows={3}
                disabled={loading}
              />
              <span className="char-count">{charCount}/400</span>
            </div>

            <button
              type="submit"
              className={`submit-btn ${loading ? 'loading' : ''}`}
              disabled={loading || !query.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Curating…
                </>
              ) : (
                <>
                  <span>Recommend Films</span>
                  <span className="btn-arrow">→</span>
                </>
              )}
            </button>
          </form>

          {/* Suggestion chips */}
          <div className="suggestions">
            <span className="suggestions-label">Try:</span>
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => handleSuggestion(s)} disabled={loading}>
                {s}
              </button>
            ))}
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="error-banner" role="alert">
            <span>⚠</span> {error}
          </div>
        )}

        {/* Results */}
        {movies.length > 0 && (
          <section className="results" ref={resultsRef}>
            <div className="results-header">
              <h2 className="results-title">Your Recommendations</h2>
              <span className="results-count">{movies.length} films selected</span>
            </div>
            <div className="cards-grid">
              {movies.map((movie, i) => (
                <MovieCard key={`${movie.title}-${i}`} movie={movie} index={i} />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>Powered by OpenAI · Built with Fastify & React · Data persisted in SQLite</p>
      </footer>
    </div>
  );
}
