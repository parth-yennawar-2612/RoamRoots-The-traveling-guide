import { useMemo, useState } from 'react';
import {
  Search,
  X,
  MapPin,
  LocateFixed,
  ExternalLink,
  Compass,
  Loader2,
  MessageSquare,
  Star,
  Plus,
  Sparkles,
} from 'lucide-react';
import { PLACE_CATEGORIES } from '../utils/nearbyPlaces';

const CATEGORY_BADGE_META = {
  temple: {
    label: 'Temple / Sacred',
    cls: 'border-orange-300 bg-orange-100/80 text-orange-900',
  },
  fort: {
    label: 'Fort / Palace',
    cls: 'border-amber-300 bg-amber-100/80 text-amber-900',
  },
  nature: {
    label: 'Lake / River / Park',
    cls: 'border-yellow-300 bg-yellow-100 text-yellow-900',
  },
  museum: {
    label: 'Museum / Culture',
    cls: 'border-orange-200 bg-white text-orange-800',
  },
  local: {
    label: 'Popular Local',
    cls: 'border-amber-200 bg-yellow-50 text-orange-800',
  },
};

export default function HeroSection({
  inputValue = '',
  onInputChange = () => {},
  onSearchSubmit = () => {},
  onUseCurrentLocation = () => {},
  isLocating = false,
  isResolvingSearch = false,
  showPlacesList = false,
  activeLocationLabel = '',
  places = [],
  isLoadingPlaces = false,
  placesError = '',
  selectedPlaceTitle = '',
  onSelectPlaceOnMap = () => {},
  activeQuery = '',
  opinions = [],
  onAddOpinion = () => {},
}) {
  const [localHint, setLocalHint] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [distanceCapKm, setDistanceCapKm] = useState('all');
  const [activeRightTab, setActiveRightTab] = useState('places');
  const [opPlace, setOpPlace] = useState('');
  const [opCategory, setOpCategory] = useState('temple');
  const [opAuthor, setOpAuthor] = useState('');
  const [opRating, setOpRating] = useState(5);
  const [opText, setOpText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setLocalHint('Enter a city, state, country, or specific tourist place name.');
      return;
    }
    setLocalHint('');
    setSelectedCategory('all');
    setDistanceCapKm('all');
    onSearchSubmit(trimmed);
  };

  const queryForLinks = activeQuery || (inputValue || '').trim() || 'Travel Destinations';
  const cityShort = (activeLocationLabel || queryForLinks).split(',')[0].trim();

  const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `tourist guide ${cityShort}`,
  )}`;
  const redditPlacesUrl = `https://www.reddit.com/search/?q=${encodeURIComponent(
    `best tourist places ${cityShort}`,
  )}`;
  const redditTravelUrl = `https://www.reddit.com/r/travel/search/?q=${encodeURIComponent(
    cityShort,
  )}&restrict_sr=1`;

  const categoryCounts = useMemo(() => {
    const counts = { all: places.length, temple: 0, fort: 0, nature: 0, museum: 0, local: 0 };
    for (const p of places) {
      if (counts[p.category] != null) counts[p.category] += 1;
    }
    return counts;
  }, [places]);

  const visiblePlaces = useMemo(() => {
    return places.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (distanceCapKm !== 'all' && p.distanceKm != null) {
        if (p.distanceKm > Number(distanceCapKm)) return false;
      }
      return true;
    });
  }, [places, selectedCategory, distanceCapKm]);

  const matchingOpinions = useMemo(() => {
    const cLower = cityShort.toLowerCase();
    const qLower = queryForLinks.toLowerCase();
    const exact = opinions.filter(
      (op) =>
        op.cityMatch === 'any' ||
        cLower.includes(op.cityMatch) ||
        qLower.includes(op.cityMatch) ||
        op.cityMatch.includes(cLower),
    );
    return exact.length > 0 ? exact : opinions.slice(0, 4);
  }, [opinions, cityShort, queryForLinks]);

  const handleOpinionSubmit = (e) => {
    e.preventDefault();
    if (!opPlace.trim() || !opText.trim()) return;
    onAddOpinion({
      cityMatch: cityShort.toLowerCase(),
      placeTitle: opPlace.trim(),
      category: opCategory,
      author: opAuthor.trim() || 'Traveler',
      rating: Number(opRating),
      opinion: opText.trim(),
    });
    setOpPlace('');
    setOpText('');
  };

  return (
    <section
      id="search"
      className={`relative overflow-x-clip border-b border-orange-300 bg-gradient-to-br from-yellow-200/80 via-amber-100/80 to-orange-200/75 ${
        showPlacesList ? 'py-8 sm:py-10' : 'py-14 sm:py-20'
      }`}
    >
      {/* Sunny Orange & Yellow 3D floating ambient glows */}
      <div
        aria-hidden="true"
        className="uw-float-slow pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-orange-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="uw-float-reverse pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-yellow-400/35 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="space-y-6">
          {/* Horizontal 3D Search Card */}
          <div className="uw-panel-3d uw-animate-enter rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-yellow-50 via-amber-50/95 to-orange-100/85 p-5 sm:p-7">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-1 text-xs font-bold text-orange-950 shadow-2xs">
                  <Sparkles className="h-3.5 w-3.5 text-orange-700" />
                  <span>RoamRoot Travel Explorer</span>
                </div>

                <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Where do you want to explore?
                </h1>
              </div>

              <p className="max-w-md text-xs leading-relaxed text-slate-700 sm:text-sm">
                Search a <strong>city, district, state, or country</strong> to browse popular
                spots—or enter a <strong>specific landmark</strong> for photos, guide &amp; Street View.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-2">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-orange-500" />
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => {
                      setLocalHint('');
                      onInputChange(e.target.value);
                    }}
                    placeholder="Enter a city, district, state, country, or tourist landmark..."
                    aria-label="Main search bar"
                    autoComplete="off"
                    className="w-full rounded-xl border border-orange-300 bg-white py-3.5 pr-10 pl-11 text-sm text-slate-900 placeholder-slate-400 shadow-2xs transition focus:border-orange-500 focus:ring-2 focus:ring-yellow-400/40 focus:outline-none"
                  />
                  {inputValue && (
                    <button
                      type="button"
                      onClick={() => onInputChange('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-orange-50 hover:text-orange-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="submit"
                    disabled={isResolvingSearch}
                    className="uw-btn-3d inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {isResolvingSearch ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Searching...</span>
                      </>
                    ) : (
                      <span>Search Guide</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onUseCurrentLocation}
                    disabled={isLocating}
                    className="uw-btn-3d-soft inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-400 bg-yellow-300 px-4 py-3.5 text-xs font-bold text-orange-950 hover:bg-yellow-400 disabled:opacity-60"
                  >
                    {isLocating ? (
                      <Loader2 className="h-4 w-4 animate-spin text-orange-700" />
                    ) : (
                      <LocateFixed className="h-4 w-4 text-orange-700" />
                    )}
                    <span>Near Me</span>
                  </button>
                </div>
              </div>

              {localHint && (
                <p className="text-xs font-medium text-red-600">{localHint}</p>
              )}
              {placesError && !showPlacesList && (
                <p className="text-xs font-medium text-red-600">{placesError}</p>
              )}
            </form>

            {activeQuery && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300 bg-amber-100/80 px-3.5 py-2.5">
                <div className="text-[11px] font-bold tracking-wide text-orange-900 uppercase">
                  External Google &amp; Reddit Discovery
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={googleSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                  >
                    <span>Google Results</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={redditPlacesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-orange-400 bg-orange-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                  >
                    <MessageSquare className="h-3 w-3" />
                    <span>Reddit</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={redditTravelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                  >
                    <span>r/travel</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Below Horizontal Search: Nearest Tourist Places List */}
          {showPlacesList && (
            <div
              id="nearby"
              className="uw-panel-3d uw-animate-enter rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50 via-amber-50/90 to-orange-100/80 p-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-orange-200 pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <Compass className="h-5 w-5 text-orange-600" />
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Nearest Tourist Places
                    </h2>
                    {!isLoadingPlaces && (
                      <span className="rounded-full bg-gradient-to-r from-orange-600 to-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                        {visiblePlaces.length} places
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-700">
                    In &amp; around{' '}
                    <strong className="text-orange-700">{activeLocationLabel || queryForLinks}</strong>{' '}
                    · Click any place to open photos, guide, and Satellite Street View
                  </p>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl bg-amber-200/80 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveRightTab('places')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeRightTab === 'places'
                        ? 'bg-orange-600 text-white shadow-2xs'
                        : 'text-orange-950 hover:bg-yellow-100'
                    }`}
                  >
                    All Nearby ({places.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRightTab('opinions')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeRightTab === 'opinions'
                        ? 'bg-orange-600 text-white shadow-2xs'
                        : 'text-orange-950 hover:bg-yellow-100'
                    }`}
                  >
                    People&apos;s Opinions ({matchingOpinions.length})
                  </button>
                </div>
              </div>

              {activeRightTab === 'places' ? (
                <>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {PLACE_CATEGORIES.map((cat) => {
                        const count = categoryCounts[cat.id] ?? 0;
                        const active = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                              active
                                ? 'border-orange-600 bg-orange-600 text-white shadow-2xs'
                                : 'border-amber-300 bg-yellow-100 text-orange-950 hover:bg-yellow-200'
                            }`}
                          >
                            {cat.label} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label="Filter by distance"
                      value={distanceCapKm}
                      onChange={(e) => setDistanceCapKm(e.target.value)}
                      className="rounded-lg border border-orange-300 bg-yellow-200 px-2.5 py-1 text-xs font-bold text-orange-950 focus:border-orange-600 focus:outline-none"
                    >
                      <option value="all">All Distances</option>
                      <option value="5">Within 5 km</option>
                      <option value="15">Within 15 km</option>
                      <option value="30">Within 30 km</option>
                      <option value="100">Within 100 km</option>
                    </select>
                  </div>

                  {isLoadingPlaces ? (
                    <div className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-24 animate-pulse rounded-xl border border-orange-200 bg-yellow-200/60 p-3.5"
                        />
                      ))}
                    </div>
                  ) : visiblePlaces.length > 0 ? (
                    <div className="mt-4 grid max-h-[430px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                      {visiblePlaces.map((place) => {
                        const isSelected = selectedPlaceTitle === place.title;
                        const catMeta = CATEGORY_BADGE_META[place.category] || {
                          label: 'Tourist Spot',
                          cls: 'border-orange-300 bg-orange-100 text-orange-900',
                        };

                        return (
                          <button
                            key={place.id}
                            type="button"
                            onClick={() => onSelectPlaceOnMap(place)}
                            className={`uw-card-3d flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                              isSelected
                                ? 'border-orange-600 bg-orange-200/80 ring-2 ring-orange-500/40'
                                : 'border-orange-200 bg-gradient-to-br from-yellow-100/80 via-amber-50 to-orange-100/70 hover:border-orange-500 hover:from-yellow-200/80 hover:to-orange-200/70'
                            }`}
                          >
                            <div className="w-full">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 leading-snug">
                                  {place.title}
                                </h3>
                                {place.distanceKm != null && (
                                  <span className="shrink-0 rounded-md border border-orange-200 bg-yellow-50 px-1.5 py-0.5 text-[11px] font-bold text-orange-700">
                                    {place.distanceKm.toFixed(1)} km
                                  </span>
                                )}
                              </div>

                              <span
                                className={`mt-1.5 inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${catMeta.cls}`}
                              >
                                {catMeta.label}
                              </span>

                              <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                                {place.description}
                              </p>
                            </div>

                            <div className="mt-3 flex w-full items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 font-semibold text-orange-600">
                                <MapPin className="h-3.5 w-3.5 text-orange-500" />
                                <span>
                                  {isSelected ? 'Selected Below' : 'View Photos, Info & Map'}
                                </span>
                              </span>
                              {place.source && (
                                <span className="text-[10px] font-medium text-slate-400">
                                  {place.source}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-orange-200 bg-yellow-50/50 p-6 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        {placesError ||
                          `No places matched in "${
                            PLACE_CATEGORIES.find((c) => c.id === selectedCategory)?.label
                          }" for "${queryForLinks}".`}
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        {(selectedCategory !== 'all' || distanceCapKm !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategory('all');
                              setDistanceCapKm('all');
                            }}
                            className="uw-btn-3d rounded-lg px-4 py-2 text-xs font-semibold"
                          >
                            Show All Categories
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1">
                    {matchingOpinions.map((op) => {
                      const catMeta = CATEGORY_BADGE_META[op.category] || {
                        label: 'Local Pick',
                        cls: 'border-yellow-300 bg-yellow-100 text-orange-900',
                      };
                      return (
                        <div
                          key={op.id}
                          className="rounded-xl border border-orange-200 bg-yellow-50/40 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectPlaceOnMap({
                                    id: op.id,
                                    title: op.placeTitle,
                                    description: op.opinion,
                                    category: op.category,
                                    lat: null,
                                    lon: null,
                                    distanceKm: null,
                                  })
                                }
                                className="text-sm font-bold text-orange-700 hover:underline text-left"
                              >
                                {op.placeTitle}
                              </button>
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${catMeta.cls}`}
                              >
                                {catMeta.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 text-xs font-bold text-orange-600">
                              <Star className="h-3.5 w-3.5 fill-yellow-400 text-orange-500" />
                              <span>{op.rating}/5</span>
                            </div>
                          </div>

                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                            &ldquo;{op.opinion}&rdquo;
                          </p>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Shared by {op.author}</span>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectPlaceOnMap({
                                  id: op.id,
                                  title: op.placeTitle,
                                  description: op.opinion,
                                  category: op.category,
                                  lat: null,
                                  lon: null,
                                  distanceKm: null,
                                })
                              }
                              className="font-semibold text-orange-600 hover:underline"
                            >
                              View Photos, Info &amp; Map →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={handleOpinionSubmit}
                    className="space-y-2.5 rounded-xl border border-orange-200 bg-yellow-50/60 p-3.5"
                  >
                    <div className="text-xs font-bold text-slate-900">
                      Share Your Opinion or Recommend a Place in {cityShort}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={opPlace}
                        onChange={(e) => setOpPlace(e.target.value)}
                        placeholder="Place name (temple, lake, fort...)"
                        className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none sm:col-span-2"
                      />
                      <select
                        value={opCategory}
                        onChange={(e) => setOpCategory(e.target.value)}
                        className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                      >
                        <option value="temple">Temple / Sacred</option>
                        <option value="fort">Fort / Palace</option>
                        <option value="nature">Lake / River / Park</option>
                        <option value="museum">Museum / Culture</option>
                        <option value="local">Popular Local</option>
                      </select>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        value={opAuthor}
                        onChange={(e) => setOpAuthor(e.target.value)}
                        placeholder="Your name (optional)"
                        className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none sm:col-span-2"
                      />
                      <select
                        value={opRating}
                        onChange={(e) => setOpRating(e.target.value)}
                        className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none sm:col-span-2"
                      >
                        <option value={5}>5/5 — Must Visit</option>
                        <option value={4}>4/5 — Very Good</option>
                        <option value={3}>3/5 — Worth a Stop</option>
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={opText}
                        onChange={(e) => setOpText(e.target.value)}
                        placeholder="Write your opinion or best tip for visitors..."
                        className="flex-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-orange-600 to-amber-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:from-orange-700 hover:to-amber-600"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Post</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
