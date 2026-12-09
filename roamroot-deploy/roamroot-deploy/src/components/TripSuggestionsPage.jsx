import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  Map as MapIcon,
  Layers,
  Navigation,
  ExternalLink,
  LocateFixed,
  Plus,
  Utensils,
  Coffee,
  BookmarkCheck,
  Route,
  RefreshCw,
} from 'lucide-react';
import {
  buildFullTripGoogleMapsUrl,
  getOrderedNodes,
} from '../utils/tripsStorage';
import {
  generateSuggestedTrip,
  getDefaultSuggestionDates,
  buildTripGoogleMapsEmbedUrl,
} from '../utils/tripSuggester';
import TripEditorWorkspace, { useTripBuilderHandlers } from './TripEditorWorkspace';

export default function TripSuggestionsPage({
  activeLocationLabel = '',
  selectedPlaceTitle = '',
  discoveredPlaces = [],
  onSaveTripToMyTrips = () => {},
  onOpenInMakeTrip = () => {},
  onOpenMyTrips = () => {},
  onNotify = () => {},
}) {
  const defaultDates = getDefaultSuggestionDates();
  const [startInput, setStartInput] = useState(() => activeLocationLabel || '');
  const [endInput, setEndInput] = useState(
    () => selectedPlaceTitle || 'Jaipur, Rajasthan',
  );
  const [startDate, setStartDate] = useState(defaultDates.startDate);
  const [startTime, setStartTime] = useState(defaultDates.startTime);
  const [endDate, setEndDate] = useState(defaultDates.endDate);
  const [endTime, setEndTime] = useState(defaultDates.endTime);
  const [dailyHoursLimit, setDailyHoursLimit] = useState(10);
  const [transportPref, setTransportPref] = useState('smart');

  const [suggestedTrip, setSuggestedTrip] = useState(null);
  const [meta, setMeta] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [mapMode, setMapMode] = useState('m');
  const [focusStopName, setFocusStopName] = useState('');
  const [lastAddedId, setLastAddedId] = useState(null);

  const stopInputRefs = useRef({});
  const abortRef = useRef(null);

  useEffect(() => {
    if (!lastAddedId) return;
    const el = stopInputRefs.current[lastAddedId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
    setLastAddedId(null);
  }, [lastAddedId, suggestedTrip?.visitingPlaces?.length]);

  const commitTripUpdate = (updater) => {
    setSuggestedTrip((prev) => {
      if (!prev) return prev;
      const nextRaw = typeof updater === 'function' ? updater(prev) : updater;
      return {
        ...nextRaw,
        updatedAt: new Date().toISOString(),
      };
    });
    setSaveError('');
  };

  const {
    updateStart,
    updateEnd,
    handleAddStop,
    updateVisitingPlace,
    moveVisitingPlace,
    removeVisitingPlace,
    updateLeg,
    handlePresetTransportClick,
  } = useTripBuilderHandlers(commitTripUpdate, {
    onStopAdded: setLastAddedId,
    onNotify,
  });

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    if (!endInput.trim()) {
      const msg = 'Please enter the destination place you want a trip roadmap for.';
      setGenError(msg);
      onNotify({ type: 'error', message: msg });
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setGenError('');
    setSaveError('');
    setFocusStopName('');

    try {
      const result = await generateSuggestedTrip({
        startLocation: startInput.trim() || 'My Current Location',
        endLocation: endInput.trim(),
        startDate,
        startTime,
        endDate: endDate && endDate >= startDate ? endDate : startDate,
        endTime,
        dailyHoursLimit,
        transportPreference: transportPref,
        signal: controller.signal,
      });

      setSuggestedTrip(result.trip);
      setMeta(result.meta);
      onNotify({
        type: 'success',
        title: 'Suggested Roadmap Ready',
        message: `Built a ${result.meta.daysCount}-day plan with ${result.meta.visitingCount} visiting places, ${result.meta.foodCount} food breaks, and ${result.meta.restCount} rest breaks!`,
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      const msg = err?.message || 'Could not generate a suggested trip right now.';
      setGenError(msg);
      onNotify({ type: 'error', title: 'Suggestion Error', message: msg });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveSuggestion = () => {
    if (!suggestedTrip) return;
    if (!suggestedTrip.end?.name?.trim() && !suggestedTrip.start?.name?.trim()) {
      const msg = 'Please keep at least a starting or destination place before saving.';
      setSaveError(msg);
      onNotify({ type: 'error', message: msg });
      return;
    }
    const finalTrip = {
      ...suggestedTrip,
      title: suggestedTrip.title?.trim() || `${startInput || 'Start'} to ${endInput}`,
      updatedAt: new Date().toISOString(),
    };
    onSaveTripToMyTrips(finalTrip);
  };

  const quickDiscoverNames = [];
  if (selectedPlaceTitle) quickDiscoverNames.push(selectedPlaceTitle);
  for (const p of discoveredPlaces) {
    if (quickDiscoverNames.length >= 6) break;
    if (p?.title && !quickDiscoverNames.includes(p.title)) {
      quickDiscoverNames.push(p.title);
    }
  }

  const orderedNodes = suggestedTrip ? getOrderedNodes(suggestedTrip) : [];
  const fullMapsUrl = suggestedTrip ? buildFullTripGoogleMapsUrl(suggestedTrip) : 'https://www.google.com/maps';
  const embedMapUrl = suggestedTrip
    ? buildTripGoogleMapsEmbedUrl(suggestedTrip, focusStopName, mapMode)
    : '';

  return (
    <div className="uw-animate-enter py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Top Generator Header + Time/Date Form */}
        <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-yellow-50 via-amber-50/95 to-orange-100/85 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-1 text-xs font-bold text-orange-950">
                <Sparkles className="h-3.5 w-3.5 text-orange-700" />
                <span>Trip Suggestions · Auto Time &amp; Date Roadmap</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Smart Suggested Trip &amp; Google Maps Route
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                Enter your starting point, destination, travel dates, and daily time limit. RoamRoot
                plans every visiting place, food break, rest break, transport way, and Google Maps
                route — and lets you edit any detail just like Make a Trip.
              </p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
              {/* Starting Point */}
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="suggest-start-place"
                    className="text-xs font-bold tracking-wide text-orange-950 uppercase"
                  >
                    Starting Point
                  </label>
                  <button
                    type="button"
                    onClick={() => setStartInput('My Current Location')}
                    className="inline-flex items-center gap-1 rounded-md border border-orange-300 bg-yellow-100 px-2 py-0.5 text-[10px] font-bold text-orange-900 hover:bg-yellow-200"
                  >
                    <LocateFixed className="h-3 w-3" />
                    <span>Near Me</span>
                  </button>
                </div>
                <input
                  id="suggest-start-place"
                  type="text"
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                  placeholder="e.g., Pune, Mumbai Central, Delhi, My Current Location..."
                  className="mt-1.5 w-full rounded-xl border-2 border-orange-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Destination Place */}
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="suggest-end-place"
                    className="text-xs font-bold tracking-wide text-orange-950 uppercase"
                  >
                    Destination Place *
                  </label>
                  {(selectedPlaceTitle || activeLocationLabel) && (
                    <button
                      type="button"
                      onClick={() => setEndInput(selectedPlaceTitle || activeLocationLabel)}
                      className="rounded-md border border-orange-300 bg-white px-2 py-0.5 text-[10px] font-bold text-orange-800 hover:bg-orange-50"
                    >
                      Use {selectedPlaceTitle ? 'Selected Place' : 'Searched Area'}
                    </button>
                  )}
                </div>
                <input
                  id="suggest-end-place"
                  type="text"
                  required
                  value={endInput}
                  onChange={(e) => setEndInput(e.target.value)}
                  placeholder="e.g., Jaipur, Goa, Manali, Udaipur, Tokyo..."
                  className="mt-1.5 w-full rounded-xl border-2 border-orange-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Dates & Time Limits */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label
                  htmlFor="suggest-start-date"
                  className="flex items-center gap-1 text-[11px] font-bold text-orange-950 uppercase"
                >
                  <Calendar className="h-3 w-3 text-orange-600" />
                  <span>Start Date</span>
                </label>
                <input
                  id="suggest-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (endDate && nextStart > endDate) {
                      setEndDate(nextStart);
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="suggest-start-time"
                  className="flex items-center gap-1 text-[11px] font-bold text-orange-950 uppercase"
                >
                  <Clock className="h-3 w-3 text-orange-600" />
                  <span>Start Time</span>
                </label>
                <input
                  id="suggest-start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="suggest-end-date"
                  className="flex items-center gap-1 text-[11px] font-bold text-orange-950 uppercase"
                >
                  <Calendar className="h-3 w-3 text-orange-600" />
                  <span>End Date</span>
                </label>
                <input
                  id="suggest-end-date"
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="suggest-end-time"
                  className="flex items-center gap-1 text-[11px] font-bold text-orange-950 uppercase"
                >
                  <Clock className="h-3 w-3 text-orange-600" />
                  <span>End Time Limit</span>
                </label>
                <input
                  id="suggest-end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="suggest-daily-limit"
                  className="block text-[11px] font-bold text-orange-950 uppercase"
                >
                  Daily Time Limit
                </label>
                <select
                  id="suggest-daily-limit"
                  value={dailyHoursLimit}
                  onChange={(e) => setDailyHoursLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                >
                  <option value={4}>4 hrs / day (Quick Half-Day)</option>
                  <option value={6}>6 hrs / day (Relaxed Pace)</option>
                  <option value={8}>8 hrs / day (Balanced)</option>
                  <option value={10}>10 hrs / day (Full Explorer)</option>
                  <option value={12}>12 hrs / day (Packed Sightseeing)</option>
                  <option value={14}>14 hrs / day (Sunrise-to-Night)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="suggest-transport-pref"
                  className="block text-[11px] font-bold text-orange-950 uppercase"
                >
                  Travel Mode
                </label>
                <select
                  id="suggest-transport-pref"
                  value={transportPref}
                  onChange={(e) => setTransportPref(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
                >
                  <option value="smart">Auto-Smart Mix</option>
                  <option value="Car">Car / Self-Drive</option>
                  <option value="General Train">General Train</option>
                  <option value="Bus">Bus</option>
                  <option value="Aeroplane">Aeroplane + Cab</option>
                  <option value="Metro + Auto">Metro + Auto</option>
                </select>
              </div>
            </div>

            {genError && (
              <p className="text-xs font-bold text-red-600">{genError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-orange-900">
                <span>Popular tests:</span>
                {['Jaipur', 'Goa', 'Manali', 'Udaipur', 'Tokyo'].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setEndInput(city)}
                    className="rounded-lg border border-amber-300 bg-yellow-100 px-2 py-0.5 font-bold hover:bg-yellow-200"
                  >
                    {city}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="uw-btn-3d inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-60 sm:text-sm"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Building Time-Fitted Roadmap...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{suggestedTrip ? 'Regenerate Smart Suggestion' : 'Suggest Full Trip Roadmap'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Summary Stats + Interactive Google Maps Route Panel + Make-a-Trip Editable Interface */}
        {suggestedTrip && (
          <>
            {/* Google Maps Multi-Stop Route Preview */}
            <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50/95 via-amber-50/90 to-orange-100/80 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-0.5 text-[11px] font-bold text-orange-950 uppercase">
                    <MapIcon className="h-3.5 w-3.5 text-orange-700" />
                    <span>Google Maps Trip Route · {meta?.daysCount || 1} Day(s)</span>
                  </div>
                  <h2 className="font-display mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
                    {suggestedTrip.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-slate-700">
                    {meta?.distanceKm != null && <span>~{meta.distanceKm} km apart · </span>}
                    {meta?.visitingCount || 0} visiting places · {meta?.foodCount || 0} food breaks ·{' '}
                    {meta?.restCount || 0} rest breaks ({meta?.dailyHoursLimit || dailyHoursLimit} hrs/day limit)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-xl border border-orange-300 bg-yellow-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setMapMode('m')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                        mapMode === 'm' ? 'bg-orange-600 text-white' : 'text-orange-950'
                      }`}
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      <span>Road Map</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapMode('k')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                        mapMode === 'k' ? 'bg-orange-600 text-white' : 'text-orange-950'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Satellite</span>
                    </button>
                  </div>

                  <a
                    href={fullMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-extrabold text-white"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Open Multi-Stop Route in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Stop Focus Pills for Map */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFocusStopName('')}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    !focusStopName
                      ? 'border-orange-600 bg-orange-600 text-white'
                      : 'border-orange-300 bg-white text-orange-900 hover:bg-orange-50'
                  }`}
                >
                  Full Route ({meta?.startLabel?.split(',')[0]} → {meta?.endLabel?.split(',')[0]})
                </button>
                {orderedNodes
                  .filter((n) => n.name.trim() && !/^(my |your )?current location$/i.test(n.name.trim()))
                  .map((n) => (
                    <button
                      key={`map-focus-${n.id}`}
                      type="button"
                      onClick={() => setFocusStopName(n.name.trim())}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        focusStopName === n.name.trim()
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-amber-300 bg-yellow-100 text-orange-950 hover:bg-yellow-200'
                      }`}
                    >
                      {n.kind === 'food'
                        ? '🍴 '
                        : n.kind === 'rest'
                          ? '☕ '
                          : n.kind === 'start'
                            ? 'S: '
                            : n.kind === 'end'
                              ? 'E: '
                              : ''}
                      {n.name.trim()}
                    </button>
                  ))}
              </div>

              {/* Embedded Google Maps Route Frame */}
              <div className="mt-3 overflow-hidden rounded-2xl border-2 border-orange-300 bg-amber-50 shadow-sm">
                <iframe
                  title={`Suggested Google Maps Route for ${suggestedTrip.title}`}
                  src={embedMapUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-80 w-full border-0 sm:h-96"
                  allowFullScreen
                />
              </div>
            </div>

            {/* Quick-Add & Transfer Bar before Make-a-Trip Editor */}
            <div className="uw-panel-3d flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-orange-300 bg-yellow-50/95 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-orange-950">
                  Customize Suggestion:
                </span>
                <button
                  type="button"
                  onClick={() => handleAddStop('', 'visiting')}
                  className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Visiting Place</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStop('', 'food')}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-200 px-3.5 py-2 text-xs font-bold text-orange-950 hover:bg-amber-300"
                >
                  <Utensils className="h-3.5 w-3.5 text-orange-700" />
                  <span>+ Food Time</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStop('', 'rest')}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-yellow-400 bg-yellow-200 px-3.5 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-300"
                >
                  <Coffee className="h-3.5 w-3.5 text-orange-700" />
                  <span>+ Rest Time</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenInMakeTrip(suggestedTrip)}
                  className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3.5 py-2 text-xs font-bold text-orange-900 hover:bg-orange-50"
                >
                  <Route className="h-3.5 w-3.5 text-orange-600" />
                  <span>Open in Make a Trip Tab</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveSuggestion}
                  className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-extrabold text-white"
                >
                  <BookmarkCheck className="h-4 w-4" />
                  <span>Save to My Trips</span>
                </button>
              </div>
            </div>

            {/* Full Make-a-Trip Editable Workspace */}
            <TripEditorWorkspace
              activeTrip={suggestedTrip}
              commitTripUpdate={commitTripUpdate}
              handleAddStop={handleAddStop}
              updateStart={updateStart}
              updateEnd={updateEnd}
              updateVisitingPlace={updateVisitingPlace}
              moveVisitingPlace={moveVisitingPlace}
              removeVisitingPlace={removeVisitingPlace}
              updateLeg={updateLeg}
              handlePresetTransportClick={handlePresetTransportClick}
              handleManualSaveClick={handleSaveSuggestion}
              onOpenMyTrips={onOpenMyTrips}
              activeLocationLabel={activeLocationLabel}
              selectedPlaceTitle={selectedPlaceTitle}
              quickDiscoverNames={quickDiscoverNames}
              saveError={saveError}
              stopInputRefs={stopInputRefs}
              saveButtonLabel="Save Suggested Trip & Go to Home"
              saveSectionTitle="Confirm & Save This Suggested Roadmap"
            />
          </>
        )}
      </div>
    </div>
  );
}
