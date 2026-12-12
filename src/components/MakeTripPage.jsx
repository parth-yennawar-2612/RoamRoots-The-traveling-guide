import { useEffect, useRef, useState } from 'react';
import {
  Route,
  Plus,
  CheckCircle2,
  BookmarkCheck,
  FilePlus2,
  Utensils,
  Coffee,
} from 'lucide-react';
import { createBlankTrip } from '../utils/tripsStorage';
import TripEditorWorkspace, { useTripBuilderHandlers } from './TripEditorWorkspace';

export default function MakeTripPage({
  trips = [],
  editingTripId = null,
  onSelectEditingTrip = () => {},
  onInstantSaveTrip = () => {},
  onManualSaveTrip = () => {},
  onOpenMyTrips = () => {},
  onNotify = () => {},
  activeLocationLabel = '',
  selectedPlaceTitle = '',
  discoveredPlaces = [],
}) {
  const [blankDraft, setBlankDraft] = useState(() => createBlankTrip(''));
  const [lastSavedAt, setLastSavedAt] = useState('');
  const [saveError, setSaveError] = useState('');
  const [lastAddedId, setLastAddedId] = useState(null);
  const stopInputRefs = useRef({});

  const matchedTrip = editingTripId
    ? trips.find((t) => t.id === editingTripId) || null
    : null;
  const activeTrip = matchedTrip || blankDraft;

  useEffect(() => {
    if (!lastAddedId) return;
    const el = stopInputRefs.current[lastAddedId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
    setLastAddedId(null);
  }, [lastAddedId, activeTrip.visitingPlaces?.length]);

  const commitTripUpdate = (updater) => {
    const nextRaw = typeof updater === 'function' ? updater(activeTrip) : updater;
    const next = {
      ...nextRaw,
      updatedAt: new Date().toISOString(),
    };
    if (!matchedTrip) {
      setBlankDraft(next);
    }
    setSaveError('');
    onInstantSaveTrip(next);
    setLastSavedAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    );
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

  const handleStartNewPlan = () => {
    const fresh = createBlankTrip('');
    onSelectEditingTrip(null);
    setBlankDraft(fresh);
    setLastSavedAt('');
    setSaveError('');
    onNotify({ type: 'info', message: 'Started a new blank trip plan.' });
  };

  const handleManualSaveClick = () => {
    const hasTitle = Boolean(
      activeTrip.title?.trim() && activeTrip.title.trim() !== 'Untitled Trip Plan',
    );
    const hasStart = Boolean(activeTrip.start?.name?.trim());
    const hasEnd = Boolean(activeTrip.end?.name?.trim());
    const hasStops = (activeTrip.visitingPlaces || []).length > 0;

    if (!hasTitle && !hasStart && !hasEnd && !hasStops) {
      const msg =
        'Please enter at least a trip name, starting destination, visiting place, food/rest time, or last destination before saving.';
      setSaveError(msg);
      onNotify({ type: 'error', message: msg });
      return;
    }

    const fallbackTitle = hasEnd
      ? hasStart
        ? `${activeTrip.start.name.trim().split(',')[0]} to ${activeTrip.end.name.trim().split(',')[0]}`
        : `Trip to ${activeTrip.end.name.trim()}`
      : hasStart
        ? `Trip from ${activeTrip.start.name.trim()}`
        : 'Untitled Trip Plan';

    const finalTrip = {
      ...activeTrip,
      title: activeTrip.title?.trim() || fallbackTitle,
      updatedAt: new Date().toISOString(),
    };
    setSaveError('');
    onManualSaveTrip(finalTrip);
  };

  const quickDiscoverNames = [];
  if (selectedPlaceTitle) quickDiscoverNames.push(selectedPlaceTitle);
  for (const p of discoveredPlaces) {
    if (quickDiscoverNames.length >= 6) break;
    if (p?.title && !quickDiscoverNames.includes(p.title)) {
      quickDiscoverNames.push(p.title);
    }
  }

  return (
    <div className="uw-animate-enter py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Top Page Header */}
        <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-yellow-50 via-amber-50/95 to-orange-100/85 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-1 text-xs font-bold text-orange-950">
                <Route className="h-3.5 w-3.5 text-orange-700" />
                <span>Make a Trip · Instant Roadmap Builder</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Plan Your Complete Way of Trip
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                Set your starting &amp; last destination, add unlimited visiting places, food times,
                and rest times, and customize every travel way &amp; route direction.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {lastSavedAt ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Saved instantly ({lastSavedAt})</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-semibold text-orange-900">
                  <CheckCircle2 className="h-4 w-4 text-orange-600" />
                  <span>Auto-save enabled</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleStartNewPlan}
                className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-orange-400 bg-yellow-300 px-3.5 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-400"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>New Trip Plan</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenMyTrips(activeTrip.id)}
                className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold text-white"
              >
                <BookmarkCheck className="h-4 w-4" />
                <span>Open in My Trips</span>
              </button>
            </div>
          </div>

          {/* Trip Name Input & Quick Switcher */}
          <div className="mt-5 grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-8">
              <label
                htmlFor="make-trip-name"
                className="block text-xs font-bold tracking-wide text-orange-950 uppercase"
              >
                Trip Plan Name (Saved Under This Name in My Trips)
              </label>
              <input
                id="make-trip-name"
                type="text"
                value={activeTrip.title}
                onChange={(e) =>
                  commitTripUpdate((prev) => ({
                    ...prev,
                    title: e.target.value,
                  }))
                }
                placeholder="e.g., Rajasthan Royal Loop, Manali Weekend Trip..."
                className="mt-1.5 w-full rounded-xl border-2 border-orange-300 bg-white px-4 py-3 text-sm font-semibold text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-yellow-400/40 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="switch-existing-trip"
                className="block text-xs font-bold tracking-wide text-orange-950 uppercase"
              >
                Switch Saved Trip to Edit
              </label>
              <select
                id="switch-existing-trip"
                value={trips.some((t) => t.id === activeTrip.id) ? activeTrip.id : ''}
                onChange={(e) => {
                  const id = e.target.value;
                  if (!id) {
                    handleStartNewPlan();
                    return;
                  }
                  const found = trips.find((t) => t.id === id);
                  if (found) {
                    onSelectEditingTrip(found.id);
                    setSaveError('');
                  }
                }}
                className="mt-1.5 w-full rounded-xl border-2 border-orange-300 bg-white px-3 py-3 text-xs font-bold text-orange-950 focus:border-orange-500 focus:outline-none"
              >
                <option value="">+ Create / Current Draft</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title || 'Untitled Trip Plan'} ({(t.visitingPlaces || []).length} stops)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Top Quick-Add Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-orange-200 pt-4">
            <span className="text-xs font-bold text-orange-950">
              Quick Add Between Start &amp; Last:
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
        </div>

        <TripEditorWorkspace
          activeTrip={activeTrip}
          commitTripUpdate={commitTripUpdate}
          handleAddStop={handleAddStop}
          updateStart={updateStart}
          updateEnd={updateEnd}
          updateVisitingPlace={updateVisitingPlace}
          moveVisitingPlace={moveVisitingPlace}
          removeVisitingPlace={removeVisitingPlace}
          updateLeg={updateLeg}
          handlePresetTransportClick={handlePresetTransportClick}
          handleManualSaveClick={handleManualSaveClick}
          onOpenMyTrips={onOpenMyTrips}
          activeLocationLabel={activeLocationLabel}
          selectedPlaceTitle={selectedPlaceTitle}
          quickDiscoverNames={quickDiscoverNames}
          saveError={saveError}
          stopInputRefs={stopInputRefs}
        />
      </div>
    </div>
  );
}
