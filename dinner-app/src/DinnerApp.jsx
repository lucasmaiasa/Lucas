import React, { useState, useEffect } from 'react';

// ─── Storage helpers ─────────────────────────────────────────────────────────
// Uses window.storage if available (e.g. custom env), otherwise falls back to
// window.localStorage for persistence across sessions.
function getStorage() {
  try {
    if (typeof window !== 'undefined') {
      if (window.storage && typeof window.storage.getItem === 'function') {
        return window.storage;
      }
      return window.localStorage;
    }
  } catch {}
  return null;
}

function storageSave(key, value) {
  try { getStorage()?.setItem(key, JSON.stringify(value)); } catch {}
}

function storageLoad(key, fallback) {
  try {
    const raw = getStorage()?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// ─── API helpers ─────────────────────────────────────────────────────────────
function buildPrompt(isSurprise) {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const schema = `Respond ONLY with a raw JSON object — no backticks, no markdown, no preamble — in exactly this shape:
{
  "name": string,
  "description": string,
  "cookTime": string,
  "difficulty": "Easy" | "Medium",
  "ingredients": [{ "item": string, "quantity": string }],
  "steps": [string]
}
Include 6–8 ingredients and 4–6 steps.`;

  return isSurprise
    ? `Today is ${today}. Give me a surprising, creative, or adventurous dinner idea — something unexpected the cook wouldn't normally think of. ${schema}`
    : `Today is ${today}. Suggest a dinner idea that feels right for this specific date — consider the season, day of week, and any cultural or seasonal associations. ${schema}`;
}

async function fetchDinnerIdea(isSurprise = false) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content: buildPrompt(isSurprise) }],
    }),
  });

  if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);

  const data = await res.json();
  const raw = data.content?.[0]?.text ?? '';
  // Strip any accidental ``` fences before parsing
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse the recipe response. Please try again.');
  }
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const ClockIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const FlameIcon = () => (
  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
    <path fillRule="evenodd"
      d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z"
      clipRule="evenodd" />
  </svg>
);

const HeartIcon = ({ filled }) => (
  <svg className="w-4 h-4" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const ShuffleIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const BackIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="animate-pulse space-y-6 py-2">
      <div>
        <div className="h-11 bg-amber-100 rounded-xl w-3/4 mb-3" />
        <div className="h-4 bg-stone-100 rounded w-full mb-2" />
        <div className="h-4 bg-stone-100 rounded w-5/6" />
      </div>
      <div className="flex gap-2.5">
        <div className="h-8 bg-amber-100 rounded-full w-28" />
        <div className="h-8 bg-amber-100 rounded-full w-20" />
      </div>
      <div className="grid grid-cols-5 gap-8 pt-2">
        <div className="col-span-2 space-y-3">
          <div className="h-5 bg-amber-100 rounded w-2/3" />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex justify-between gap-2">
              <div className="h-4 bg-stone-100 rounded flex-1" />
              <div className="h-4 bg-amber-100 rounded w-14" />
            </div>
          ))}
        </div>
        <div className="col-span-3 space-y-4">
          <div className="h-5 bg-amber-100 rounded w-2/3" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-amber-200 flex-shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 bg-stone-100 rounded w-full" />
                <div className="h-4 bg-stone-100 rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────
function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-5">
      <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl select-none">
        🍽️
      </div>
      <div>
        <h3 className="text-xl font-semibold text-stone-700 mb-2"
          style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
          Recipe unavailable
        </h3>
        <p className="text-stone-400 text-sm max-w-xs mx-auto leading-relaxed">
          {message || "Couldn't load tonight's dinner idea. Please try again."}
        </p>
      </div>
      <button
        onClick={onRetry}
        className="px-6 py-2.5 bg-amber-800 hover:bg-amber-900 text-amber-50 rounded-full text-sm font-medium transition-colors shadow-sm"
      >
        Try Again
      </button>
    </div>
  );
}

// ─── Recipe card ──────────────────────────────────────────────────────────────
function RecipeCard({ meal, onSave, saved }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 30);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      style={{
        transition: 'opacity 0.6s cubic-bezier(.22,1,.36,1), transform 0.6s cubic-bezier(.22,1,.36,1)',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(22px)',
      }}
    >
      {/* ── Title & description ── */}
      <h2
        className="text-4xl font-bold text-amber-950 leading-tight mb-3"
        style={{ fontFamily: 'Playfair Display, Georgia, serif', letterSpacing: '-0.01em' }}
      >
        {meal.name}
      </h2>
      <p className="text-stone-500 text-[15px] leading-relaxed mb-7">
        {meal.description}
      </p>

      {/* ── Meta chips ── */}
      <div className="flex flex-wrap gap-2.5 mb-10">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-100 text-amber-800 rounded-full text-sm font-medium">
          <ClockIcon /> {meal.cookTime}
        </span>
        <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium ${
          meal.difficulty === 'Easy'
            ? 'bg-emerald-100 text-emerald-800'
            : 'bg-orange-100 text-orange-800'
        }`}>
          <FlameIcon /> {meal.difficulty}
        </span>
      </div>

      {/* ── Divider ── */}
      <div className="border-t border-amber-100 mb-8" />

      {/* ── Ingredients + Method grid ── */}
      <div className="grid md:grid-cols-5 gap-8 mb-10">
        {/* Ingredients */}
        <div className="md:col-span-2">
          <h3
            className="text-base font-semibold text-amber-900 mb-4 tracking-wide uppercase text-xs"
            style={{ fontFamily: 'DM Sans, system-ui, sans-serif', letterSpacing: '0.1em' }}
          >
            Ingredients
          </h3>
          <ul className="space-y-2.5">
            {meal.ingredients.map((ing, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 border-b border-stone-100 pb-2 last:border-0 last:pb-0">
                <span className="text-stone-700 text-sm">{ing.item}</span>
                <span className="text-amber-700 text-sm font-medium shrink-0">{ing.quantity}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Method */}
        <div className="md:col-span-3">
          <h3
            className="text-base font-semibold text-amber-900 mb-4 tracking-wide uppercase text-xs"
            style={{ fontFamily: 'DM Sans, system-ui, sans-serif', letterSpacing: '0.1em' }}
          >
            Method
          </h3>
          <ol className="space-y-5">
            {meal.steps.map((step, i) => (
              <li key={i} className="flex gap-3.5">
                <span className="flex-shrink-0 w-6 h-6 mt-0.5 rounded-full bg-amber-800 text-amber-50 text-[11px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <p className="text-stone-600 text-sm leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* ── Save button ── */}
      <div className="pt-6 border-t border-stone-100">
        <button
          onClick={onSave}
          disabled={saved}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 ${
            saved
              ? 'bg-amber-100 text-amber-600 cursor-default'
              : 'bg-amber-800 hover:bg-amber-900 active:scale-95 text-amber-50 shadow-sm hover:shadow'
          }`}
        >
          <HeartIcon filled={saved} />
          {saved ? 'Saved to Favorites' : 'Save to Favorites'}
        </button>
      </div>
    </div>
  );
}

// ─── Favorites list ───────────────────────────────────────────────────────────
function FavoritesList({ favorites, onSelect }) {
  if (!favorites.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl select-none">
          📖
        </div>
        <div>
          <h3 className="text-lg font-semibold text-stone-600 mb-1.5"
            style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
            Your cookbook is empty
          </h3>
          <p className="text-stone-400 text-sm">Save a dinner idea to build your collection</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {favorites.map((fav, i) => (
        <button
          key={i}
          onClick={() => onSelect(fav)}
          className="w-full text-left p-5 bg-white rounded-2xl border border-stone-100 hover:border-amber-200 hover:shadow-sm transition-all group"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3
                className="text-[17px] font-semibold text-amber-950 group-hover:text-amber-800 leading-snug mb-1.5"
                style={{ fontFamily: 'Playfair Display, Georgia, serif' }}
              >
                {fav.name}
              </h3>
              <p className="text-stone-400 text-sm leading-relaxed line-clamp-2">{fav.description}</p>
            </div>
            <div className="flex-shrink-0 flex flex-col items-end gap-1.5 mt-0.5">
              <span className="text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-medium whitespace-nowrap">
                {fav.cookTime}
              </span>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${
                fav.difficulty === 'Easy'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-orange-100 text-orange-700'
              }`}>
                {fav.difficulty}
              </span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

// ─── Root App ────────────────────────────────────────────────────────────────
export default function App() {
  const [meal, setMeal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [savedNames, setSavedNames] = useState(new Set());
  const [activeTab, setActiveTab] = useState('today');
  const [selectedFav, setSelectedFav] = useState(null);
  const [mealKey, setMealKey] = useState(0); // bump to trigger RecipeCard re-mount animation

  // Inject Google Fonts once
  useEffect(() => {
    const id = 'dinner-app-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,400&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Load persisted favorites
  useEffect(() => {
    const favs = storageLoad('dinnerFavorites', []);
    setFavorites(favs);
    setSavedNames(new Set(favs.map((f) => f.name)));
  }, []);

  // Fetch the day's idea on mount
  useEffect(() => {
    loadMeal(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMeal = async (isSurprise = false) => {
    setLoading(true);
    setError(null);
    setMeal(null);
    try {
      const m = await fetchDinnerIdea(isSurprise);
      setMeal(m);
      setMealKey((k) => k + 1);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!meal || savedNames.has(meal.name)) return;
    const next = [{ ...meal, savedAt: new Date().toISOString() }, ...favorites];
    setFavorites(next);
    setSavedNames((prev) => new Set([...prev, meal.name]));
    storageSave('dinnerFavorites', next);
  };

  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });

  const shortDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const isSaved = meal ? savedNames.has(meal.name) : false;

  return (
    <div className="min-h-screen bg-stone-50" style={{ fontFamily: 'DM Sans, system-ui, sans-serif' }}>

      {/* ════ Header ════ */}
      <header style={{ background: 'linear-gradient(135deg, #78350f 0%, #92400e 100%)' }}
        className="shadow-lg">
        <div className="max-w-3xl mx-auto px-5 pt-7 pb-5">

          <div className="flex items-start justify-between mb-6">
            <div>
              <p className="text-amber-400 text-[10px] font-semibold tracking-[0.25em] uppercase mb-1">
                Tonight&apos;s Table
              </p>
              <h1
                className="text-3xl font-bold text-amber-50 leading-none"
                style={{ fontFamily: 'Playfair Display, Georgia, serif', letterSpacing: '-0.01em' }}
              >
                Daily Dinner Idea
              </h1>
            </div>
            <span className="text-amber-400/80 text-sm font-light mt-1">{shortDate}</span>
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 rounded-xl p-1 w-fit" style={{ background: 'rgba(0,0,0,0.2)' }}>
            {[
              { id: 'today', label: 'Today' },
              { id: 'favorites', label: favorites.length > 0 ? `Favorites (${favorites.length})` : 'Favorites' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => { setActiveTab(id); setSelectedFav(null); }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === id
                    ? 'bg-amber-50 text-amber-900 shadow'
                    : 'text-amber-300 hover:text-amber-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ════ Main ════ */}
      <main className="max-w-3xl mx-auto px-5 py-8">

        {/* ── Today tab ── */}
        {activeTab === 'today' && (
          <>
            <div className="flex items-center justify-between mb-7">
              <p className="text-stone-400 text-sm">{dateLabel}</p>
              {!loading && (
                <button
                  onClick={() => loadMeal(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-white border border-stone-200 text-amber-800 rounded-full text-sm font-medium hover:bg-amber-50 hover:border-amber-300 transition-all duration-200 shadow-sm active:scale-95"
                >
                  <ShuffleIcon />
                  Surprise Me
                </button>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-7 md:p-10">
              {loading && <Skeleton />}
              {!loading && error && (
                <ErrorState message={error} onRetry={() => loadMeal(false)} />
              )}
              {!loading && !error && meal && (
                <RecipeCard key={mealKey} meal={meal} onSave={handleSave} saved={isSaved} />
              )}
            </div>
          </>
        )}

        {/* ── Favorites list ── */}
        {activeTab === 'favorites' && !selectedFav && (
          <FavoritesList favorites={favorites} onSelect={setSelectedFav} />
        )}

        {/* ── Favorite detail view ── */}
        {activeTab === 'favorites' && selectedFav && (
          <>
            <button
              onClick={() => setSelectedFav(null)}
              className="flex items-center gap-1.5 text-sm text-amber-700 hover:text-amber-900 mb-7 transition-colors group"
            >
              <BackIcon />
              <span className="group-hover:underline">Back to Favorites</span>
            </button>
            <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-7 md:p-10">
              <RecipeCard meal={selectedFav} onSave={() => {}} saved={true} />
            </div>
          </>
        )}
      </main>

      {/* ════ Footer ════ */}
      <footer className="max-w-3xl mx-auto px-5 pb-10 pt-2">
        <p className="text-center text-stone-300 text-xs tracking-wide">
          A new recipe, every day · Powered by Claude
        </p>
      </footer>
    </div>
  );
}
