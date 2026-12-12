import {
  MapPin,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Calendar,
  Clock,
  Navigation,
  ExternalLink,
  BookmarkCheck,
  Compass,
  LocateFixed,
  ArrowDown,
  Save,
  Utensils,
  Coffee,
} from 'lucide-react';
import {
  TRANSPORT_PRESETS,
  applyPresetTransportToTrip,
  createBlankTrip,
  createEmptyStop,
  getLegKey,
  getOrderedNodes,
  buildLegGoogleMapsUrl,
  buildFullTripGoogleMapsUrl,
} from '../utils/tripsStorage';

/**
 * Shared mutation handlers hook used by MakeTripPage and TripSuggestionsPage.
 */
export function useTripBuilderHandlers(commitTripUpdate, { onStopAdded, onNotify } = {}) {
  const updateStart = (patch) => {
    commitTripUpdate((prev) => ({
      ...prev,
      start: { ...prev.start, ...patch },
    }));
  };

  const updateEnd = (patch) => {
    commitTripUpdate((prev) => ({
      ...prev,
      end: { ...prev.end, ...patch },
    }));
  };

  const handleAddStop = (prefillName = '', kind = 'visiting') => {
    const cleanName = typeof prefillName === 'string' ? prefillName : '';
    const stopKind = kind === 'food' || kind === 'rest' ? kind : 'visiting';
    const newStop = createEmptyStop(cleanName, stopKind);

    commitTripUpdate((prev) => ({
      ...prev,
      visitingPlaces: [...(Array.isArray(prev.visitingPlaces) ? prev.visitingPlaces : []), newStop],
    }));

    if (onStopAdded) onStopAdded(newStop.id);

    const kindLabel =
      stopKind === 'food'
        ? 'Food Time'
        : stopKind === 'rest'
          ? 'Rest Time'
          : cleanName
            ? cleanName
            : 'Visiting Place';
    if (onNotify) {
      onNotify({
        type: 'success',
        message: `Added ${kindLabel} to your trip plan.`,
      });
    }
  };

  const updateVisitingPlace = (stopId, patch) => {
    commitTripUpdate((prev) => ({
      ...prev,
      visitingPlaces: (prev.visitingPlaces || []).map((vp) =>
        vp.id === stopId ? { ...vp, ...patch } : vp,
      ),
    }));
  };

  const moveVisitingPlace = (index, direction) => {
    commitTripUpdate((prev) => {
      const list = [...(prev.visitingPlaces || [])];
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= list.length) return prev;
      const [moved] = list.splice(index, 1);
      list.splice(nextIdx, 0, moved);
      return { ...prev, visitingPlaces: list };
    });
  };

  const removeVisitingPlace = (stopId) => {
    commitTripUpdate((prev) => ({
      ...prev,
      visitingPlaces: (prev.visitingPlaces || []).filter((vp) => vp.id !== stopId),
    }));
  };

  const updateLeg = (fromId, toId, patch) => {
    const key = getLegKey(fromId, toId);
    commitTripUpdate((prev) => {
      const currentLeg = prev.legs?.[key] || { transport: '', directions: '' };
      return {
        ...prev,
        legs: {
          ...(prev.legs || {}),
          [key]: { ...currentLeg, ...patch },
        },
      };
    });
  };

  const handlePresetTransportClick = (fromId, toId, preset, appendMode = false) => {
    commitTripUpdate((prev) => applyPresetTransportToTrip(prev, fromId, toId, preset, appendMode));
  };

  return {
    updateStart,
    updateEnd,
    handleAddStop,
    updateVisitingPlace,
    moveVisitingPlace,
    removeVisitingPlace,
    updateLeg,
    handlePresetTransportClick,
  };
}

/**
 * Shared Make-a-Trip style itinerary builder & live roadmap sidebar used by both
 * MakeTripPage and TripSuggestionsPage so users can edit every stop, break, date, time, and leg uniformly.
 */
export default function TripEditorWorkspace({
  activeTrip = createBlankTrip(''),
  commitTripUpdate = () => {},
  handleAddStop = () => {},
  updateStart = () => {},
  updateEnd = () => {},
  updateVisitingPlace = () => {},
  moveVisitingPlace = () => {},
  removeVisitingPlace = () => {},
  updateLeg = () => {},
  handlePresetTransportClick = () => {},
  handleManualSaveClick = () => {},
  onOpenMyTrips = () => {},
  activeLocationLabel = '',
  selectedPlaceTitle = '',
  quickDiscoverNames = [],
  saveError = '',
  stopInputRefs = null,
  saveButtonLabel = 'Save Trip & Go to Home',
  saveSectionTitle = 'Finish & Save Your Trip Plan',
}) {
  const orderedNodes = getOrderedNodes(activeTrip);
  const fullMapsUrl = buildFullTripGoogleMapsUrl(activeTrip);

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left 8 columns: Nodes & Editable Legs */}
      <div className="space-y-4 lg:col-span-8">
        {orderedNodes.map((node, idx) => {
          const nextNode = orderedNodes[idx + 1];
          const legKey = nextNode ? getLegKey(node.id, nextNode.id) : null;
          const legData = legKey
            ? activeTrip.legs?.[legKey] || { transport: '', directions: '' }
            : null;
          const isMidNode =
            node.kind === 'visiting' || node.kind === 'food' || node.kind === 'rest';

          return (
            <div key={node.id} className="space-y-3 uw-animate-enter">
              {/* Stop / Destination Card */}
              <div
                className={`uw-card-3d rounded-2xl border-2 p-4 sm:p-5 ${
                  node.kind === 'start'
                    ? 'border-orange-400 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-100/80'
                    : node.kind === 'end'
                      ? 'border-orange-500 bg-gradient-to-br from-orange-100/90 via-amber-50 to-yellow-100'
                      : node.kind === 'food'
                        ? 'border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-100/60'
                        : node.kind === 'rest'
                          ? 'border-yellow-400 bg-gradient-to-br from-yellow-50 via-white to-amber-100/70'
                          : 'border-orange-300 bg-white/95'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold shadow-2xs ${
                        node.kind === 'start'
                          ? 'border border-orange-400 bg-yellow-300 text-orange-950'
                          : node.kind === 'end'
                            ? 'bg-orange-600 text-white'
                            : node.kind === 'food'
                              ? 'border border-amber-400 bg-amber-200 text-orange-950'
                              : node.kind === 'rest'
                                ? 'border border-yellow-400 bg-yellow-200 text-orange-950'
                                : 'bg-amber-200 text-orange-950'
                      }`}
                    >
                      {node.kind === 'start' ? (
                        'S'
                      ) : node.kind === 'end' ? (
                        'E'
                      ) : node.kind === 'food' ? (
                        <Utensils className="h-3.5 w-3.5" />
                      ) : node.kind === 'rest' ? (
                        <Coffee className="h-3.5 w-3.5" />
                      ) : (
                        node.index + 1
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold tracking-wide text-orange-900 uppercase">
                        <span>{node.label}</span>
                        {(node.kind === 'food' || node.kind === 'rest') && (
                          <span className="rounded-full border border-amber-300 bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold normal-case text-orange-800">
                            Optional location &amp; time
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {node.kind === 'start' && (
                      <>
                        {activeLocationLabel && (
                          <button
                            type="button"
                            onClick={() => updateStart({ name: activeLocationLabel })}
                            className="rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-50"
                          >
                            Use Searched Area
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateStart({ name: 'My Current Location' })}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-400 bg-yellow-200 px-2.5 py-1 text-[11px] font-bold text-orange-950 hover:bg-yellow-300"
                        >
                          <LocateFixed className="h-3 w-3" />
                          <span>Near Me</span>
                        </button>
                      </>
                    )}

                    {node.kind === 'end' && (selectedPlaceTitle || activeLocationLabel) && (
                      <button
                        type="button"
                        onClick={() =>
                          updateEnd({ name: selectedPlaceTitle || activeLocationLabel })
                        }
                        className="rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-50"
                      >
                        Use {selectedPlaceTitle ? 'Selected Place' : 'Searched Area'}
                      </button>
                    )}

                    {isMidNode && (
                      <>
                        <button
                          type="button"
                          disabled={node.index === 0}
                          onClick={() => moveVisitingPlace(node.index, -1)}
                          aria-label={`Move ${node.label} up`}
                          className="rounded-lg border border-orange-200 bg-yellow-50 p-1.5 text-orange-700 hover:bg-orange-100 disabled:opacity-30"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            node.index === (activeTrip.visitingPlaces || []).length - 1
                          }
                          onClick={() => moveVisitingPlace(node.index, 1)}
                          aria-label={`Move ${node.label} down`}
                          className="rounded-lg border border-orange-200 bg-yellow-50 p-1.5 text-orange-700 hover:bg-orange-100 disabled:opacity-30"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeVisitingPlace(node.id)}
                          aria-label={`Delete ${node.label}`}
                          className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-bold text-slate-600">
                      {node.kind === 'food'
                        ? 'Food Spot / Restaurant Location (Optional)'
                        : node.kind === 'rest'
                          ? 'Rest Location / Hotel / Break Spot (Optional)'
                          : 'Place / Destination Name'}
                    </label>
                    <input
                      ref={(el) => {
                        if (isMidNode && stopInputRefs?.current) {
                          if (el) stopInputRefs.current[node.id] = el;
                          else delete stopInputRefs.current[node.id];
                        }
                      }}
                      type="text"
                      value={node.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (node.kind === 'start') updateStart({ name: val });
                        else if (node.kind === 'end') updateEnd({ name: val });
                        else updateVisitingPlace(node.id, { name: val });
                      }}
                      placeholder={
                        node.kind === 'start'
                          ? 'e.g., Jaipur Railway Station, Home...'
                          : node.kind === 'end'
                            ? 'e.g., Nahargarh Fort, Airport...'
                            : node.kind === 'food'
                              ? 'Optional: cafe, dhaba, local food market...'
                              : node.kind === 'rest'
                                ? 'Optional: hotel room, park bench, rest stop...'
                                : 'Enter visiting place name...'
                      }
                      className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                      <Calendar className="h-3 w-3 text-orange-600" />
                      <span>
                        {node.kind === 'food' || node.kind === 'rest'
                          ? 'Date (Optional)'
                          : 'Visit Date'}
                      </span>
                    </label>
                    <input
                      type="date"
                      value={node.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (node.kind === 'start') updateStart({ date: val });
                        else if (node.kind === 'end') updateEnd({ date: val });
                        else updateVisitingPlace(node.id, { date: val });
                      }}
                      className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                      <Clock className="h-3 w-3 text-orange-600" />
                      <span>
                        {node.kind === 'food' || node.kind === 'rest'
                          ? 'Time (Optional)'
                          : 'Visit Time'}
                      </span>
                    </label>
                    <input
                      type="time"
                      value={node.time}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (node.kind === 'start') updateStart({ time: val });
                        else if (node.kind === 'end') updateEnd({ time: val });
                        else updateVisitingPlace(node.id, { time: val });
                      }}
                      className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-2.5">
                  <input
                    type="text"
                    value={node.notes}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (node.kind === 'start') updateStart({ notes: val });
                      else if (node.kind === 'end') updateEnd({ notes: val });
                      else updateVisitingPlace(node.id, { notes: val });
                    }}
                    placeholder="Optional stop notes (tickets, dress code, food spot, things to do...)"
                    className="w-full rounded-xl border border-orange-200 bg-amber-50/50 px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Add Visiting Place, Food Time & Rest Time Buttons right before Last Destination */}
              {nextNode && nextNode.kind === 'end' && (
                <div className="uw-card-3d rounded-2xl border-2 border-dashed border-orange-400 bg-yellow-50/95 p-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleAddStop('', 'visiting')}
                      className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold text-white"
                    >
                      <Plus className="h-4 w-4" />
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

                  {quickDiscoverNames.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-orange-200/80 pt-2.5">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Quick add from search:
                      </span>
                      {quickDiscoverNames.map((placeName) => (
                        <button
                          key={placeName}
                          type="button"
                          onClick={() => handleAddStop(placeName, 'visiting')}
                          className="rounded-lg border border-amber-300 bg-yellow-200 px-2 py-1 text-[11px] font-semibold text-orange-950 transition hover:bg-yellow-300"
                        >
                          + {placeName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Editable Travel Leg & Route Directions Connector between node -> nextNode */}
              {nextNode && legData && (
                <div className="relative ml-3 border-l-2 border-dashed border-orange-400 pl-4 sm:ml-6 sm:pl-6">
                  <div className="rounded-2xl border border-orange-300 bg-amber-100/85 p-3.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-950">
                        <ArrowDown className="h-3.5 w-3.5 text-orange-600" />
                        <span>
                          Travel Way: {node.name.trim() || node.label} →{' '}
                          {nextNode.name.trim() || nextNode.label}
                        </span>
                      </div>

                      {(node.name.trim() || nextNode.name.trim()) && (
                        <a
                          href={buildLegGoogleMapsUrl(node.name, nextNode.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-50"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Maps Directions</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="mt-2.5">
                      <label className="block text-[11px] font-bold text-orange-950">
                        How to Travel (Type Anything or Pick &amp; Combine Below — No Limits)
                      </label>
                      <input
                        type="text"
                        value={legData.transport}
                        onChange={(e) =>
                          updateLeg(node.id, nextNode.id, { transport: e.target.value })
                        }
                        placeholder="e.g., Car, Bus, Auto, Metro, Local Train, General Train, Aeroplane, Auto + Metro..."
                        className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                      />

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {TRANSPORT_PRESETS.map((preset) => {
                          const selected = (legData.transport || '')
                            .toLowerCase()
                            .includes(preset.toLowerCase());
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={(e) =>
                                handlePresetTransportClick(
                                  node.id,
                                  nextNode.id,
                                  preset,
                                  e.shiftKey || Boolean(legData.transport?.trim()),
                                )
                              }
                              title="Click to add/combine transport mode"
                              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                                selected
                                  ? 'border-orange-600 bg-orange-600 text-white'
                                  : 'border-amber-300 bg-yellow-50 text-orange-950 hover:bg-yellow-200'
                              }`}
                            >
                              + {preset}
                            </button>
                          );
                        })}
                        {legData.transport && (
                          <button
                            type="button"
                            onClick={() => updateLeg(node.id, nextNode.id, { transport: '' })}
                            className="rounded-lg border border-orange-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600"
                          >
                            Clear Mode
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <label className="block text-[11px] font-bold text-orange-950">
                        Editable Route Directions &amp; Roadmap Notes
                      </label>
                      <textarea
                        rows={2}
                        value={legData.directions}
                        onChange={(e) =>
                          updateLeg(node.id, nextNode.id, { directions: e.target.value })
                        }
                        placeholder="Write step-by-step route directions (highway, metro line, transfer station, landmark, duration...)"
                        className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Trip Name Editable Reminder + Bottom Manual Save Card */}
        <div className="uw-panel-3d rounded-2xl border-2 border-orange-400 bg-gradient-to-r from-yellow-100 via-amber-50 to-orange-100 p-5">
          <div className="mb-3">
            <label className="block text-[11px] font-bold tracking-wide text-orange-950 uppercase">
              Saved Trip Title
            </label>
            <input
              type="text"
              value={activeTrip.title}
              onChange={(e) =>
                commitTripUpdate((prev) => ({
                  ...prev,
                  title: e.target.value,
                }))
              }
              placeholder="Give this trip roadmap a clear name..."
              className="mt-1 w-full rounded-xl border border-orange-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {saveSectionTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-700">
                Edit any stop, break, date, time, or route above before saving directly to your
                My Trips checklist.
              </p>
              {saveError && (
                <p className="mt-2 text-xs font-bold text-red-600">{saveError}</p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenMyTrips(activeTrip.id)}
                className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-4 py-2.5 text-xs font-bold text-orange-900 hover:bg-orange-50"
              >
                <BookmarkCheck className="h-4 w-4 text-orange-600" />
                <span>View Checklist</span>
              </button>

              <button
                type="button"
                onClick={handleManualSaveClick}
                className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                <Save className="h-4 w-4" />
                <span>{saveButtonLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right 4 columns: Live Roadmap Timeline Preview */}
      <aside className="lg:sticky lg:top-6 lg:col-span-4 space-y-4">
        <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50 via-amber-50/95 to-orange-100/80 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-orange-200 pb-3">
            <div className="flex items-center gap-2">
              <Compass className="h-4.5 w-4.5 text-orange-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Live Trip Roadmap
              </h2>
            </div>
            <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              {orderedNodes.length} stops
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {orderedNodes.map((node, idx) => {
              const nextNode = orderedNodes[idx + 1];
              const legData = nextNode
                ? activeTrip.legs?.[getLegKey(node.id, nextNode.id)]
                : null;
              return (
                <div key={`preview-${node.id}`} className="space-y-2">
                  <div className="rounded-xl border border-orange-200 bg-white p-3 shadow-2xs transition hover:border-orange-400">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {node.kind === 'food' ? (
                          <Utensils className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                        ) : node.kind === 'rest' ? (
                          <Coffee className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                        )}
                        <span className="text-xs font-bold text-slate-900">
                          {node.name.trim() ||
                            (node.kind === 'food'
                              ? 'Food Break'
                              : node.kind === 'rest'
                                ? 'Rest Break'
                                : `(${node.label})`)}
                        </span>
                      </div>
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-900">
                        {node.kind === 'start'
                          ? 'Start'
                          : node.kind === 'end'
                            ? 'Last'
                            : node.kind === 'food'
                              ? 'Food'
                              : node.kind === 'rest'
                                ? 'Rest'
                                : `#${node.index + 1}`}
                      </span>
                    </div>
                    {(node.date || node.time) && (
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-600">
                        {node.date && <span>📅 {node.date}</span>}
                        {node.time && <span>🕒 {node.time}</span>}
                      </div>
                    )}
                  </div>

                  {nextNode && (
                    <div className="ml-3 border-l-2 border-orange-300 pl-3 text-[11px] text-slate-700">
                      <div className="font-bold text-orange-800">
                        ↓ {legData?.transport?.trim() || 'Travel way not set yet'}
                      </div>
                      {legData?.directions?.trim() && (
                        <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                          {legData.directions}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-orange-200 pt-4">
            <button
              type="button"
              onClick={() => onOpenMyTrips(activeTrip.id)}
              className="uw-btn-3d inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>Go to My Trips Checklist</span>
            </button>

            <a
              href={fullMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="uw-btn-3d-soft inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-yellow-200 px-4 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-300"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Preview Full Way in Google Maps</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
