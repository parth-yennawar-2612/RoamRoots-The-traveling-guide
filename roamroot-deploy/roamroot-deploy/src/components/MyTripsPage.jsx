import { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  CheckSquare,
  Square,
  Pencil,
  Trash2,
  MapPin,
  Calendar,
  Clock,
  Navigation,
  ExternalLink,
  Route,
  PlusCircle,
  RotateCcw,
  ArrowDown,
  Search,
  CheckCircle2,
  Utensils,
  Coffee,
  Mail,
} from 'lucide-react';
import {
  getLegKey,
  getOrderedNodes,
  buildFullTripGoogleMapsUrl,
  buildLegGoogleMapsUrl,
} from '../utils/tripsStorage';

export default function MyTripsPage({
  trips = [],
  selectedTripId = null,
  onSelectTrip = () => {},
  onToggleNodeCheck = () => {},
  onResetTripChecks = () => {},
  onEditTrip = () => {},
  onDeleteTrip = () => {},
  onCreateNewTrip = () => {},
  onExplorePlace = () => {},
  onEmailTrip = null,
  userEmail = '',
}) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  const [localSelectedId, setLocalSelectedId] = useState(
    () => selectedTripId || safeTrips[0]?.id || null,
  );

  useEffect(() => {
    if (selectedTripId && safeTrips.some((t) => t.id === selectedTripId)) {
      setLocalSelectedId(selectedTripId);
    } else if (!safeTrips.some((t) => t.id === localSelectedId)) {
      setLocalSelectedId(safeTrips[0]?.id || null);
    }
  }, [selectedTripId, safeTrips, localSelectedId]);

  const activeTrip =
    safeTrips.find((t) => t.id === localSelectedId) || safeTrips[0] || null;

  const handleChooseTrip = (tripId) => {
    setLocalSelectedId(tripId);
    onSelectTrip(tripId);
  };

  return (
    <div className="uw-animate-enter py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Top Page Banner */}
        <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-yellow-50 via-amber-50/95 to-orange-100/85 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-1 text-xs font-bold text-orange-950">
                <BookmarkCheck className="h-3.5 w-3.5 text-orange-700" />
                <span>My Trips · Running Checklist &amp; Plans</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Your Saved Trip Plans
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                Tick off destinations and visiting places as your trip runs, jump into UrbanWay
                Explorer for any stop, or click <strong>Edit Trip Plan</strong> to modify any part.
              </p>
            </div>

            <button
              type="button"
              onClick={onCreateNewTrip}
              className="uw-btn-3d inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-bold text-white"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Make New Trip</span>
            </button>
          </div>
        </div>

        {safeTrips.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-orange-300 bg-yellow-50/90 p-10 text-center">
            <Route className="mx-auto h-10 w-10 text-orange-500" />
            <h2 className="font-display mt-3 text-xl font-bold text-slate-900">
              No saved trips yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              Open <strong>Make a Trip</strong> from the side menu to plan your starting point,
              visiting places with dates &amp; times, and travel roadmap.
            </p>
            <button
              type="button"
              onClick={onCreateNewTrip}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:from-orange-700 hover:to-amber-600"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Your First Trip</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left 4 cols: Saved Trips List by Name */}
            <div className="space-y-2.5 lg:col-span-4">
              <div className="px-1 text-xs font-bold tracking-wide text-orange-950 uppercase">
                Saved Trips ({safeTrips.length})
              </div>

              <div className="space-y-2.5">
                {safeTrips.map((trip) => {
                  const nodes = getOrderedNodes(trip);
                  const doneCount = nodes.filter((n) => n.checked).length;
                  const totalCount = nodes.length;
                  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
                  const isSelected = activeTrip?.id === trip.id;

                  return (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={() => handleChooseTrip(trip.id)}
                      className={`uw-card-3d w-full rounded-2xl border-2 p-4 text-left ${
                        isSelected
                          ? 'border-orange-600 bg-gradient-to-br from-yellow-100 via-amber-50 to-orange-100 ring-2 ring-orange-400/40'
                          : 'border-orange-200 bg-white/90 hover:border-orange-400 hover:bg-yellow-50/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {trip.title || 'Untitled Trip Plan'}
                        </h3>
                        <span className="shrink-0 rounded-full border border-orange-300 bg-yellow-200 px-2 py-0.5 text-[10px] font-bold text-orange-950">
                          {doneCount}/{totalCount}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-600 truncate">
                        {trip.start?.name || 'Start'} → {trip.end?.name || 'Destination'}
                      </p>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-orange-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>{(trip.visitingPlaces || []).length} visiting places</span>
                        <span className="text-orange-700">{pct}% done</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 8 cols: Active Trip Interactive Checkbox Plan */}
            {activeTrip && (
              <div className="uw-panel-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50 via-amber-50/95 to-orange-100/80 p-5 sm:p-6 lg:col-span-8">
                {(() => {
                  const nodes = getOrderedNodes(activeTrip);
                  const doneCount = nodes.filter((n) => n.checked).length;
                  const totalCount = nodes.length;
                  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
                  const fullMapsUrl = buildFullTripGoogleMapsUrl(activeTrip);

                  return (
                    <>
                      {/* Active Trip Header & Action Buttons */}
                      <div className="flex flex-col justify-between gap-4 border-b border-orange-200 pb-4 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                              {activeTrip.title || 'Untitled Trip Plan'}
                            </h2>
                            {doneCount === totalCount && totalCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Trip Completed!</span>
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs font-medium text-slate-600">
                            Progress: <strong className="text-orange-800">{doneCount}</strong> of{' '}
                            <strong>{totalCount}</strong> stops checked ({pct}%)
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditTrip(activeTrip.id)}
                            className="uw-btn-3d inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3.5 py-2 text-xs font-bold text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit Trip Plan</span>
                          </button>

                          <a
                            href={fullMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="uw-btn-3d-soft inline-flex items-center gap-1 rounded-xl border border-orange-400 bg-yellow-300 px-3 py-2 text-xs font-bold text-orange-950 hover:bg-yellow-400"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            <span>Full Route Map</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>

                          {typeof onEmailTrip === 'function' && userEmail && (
                            <button
                              type="button"
                              onClick={() => {
                                const summaryLines = nodes.map((n, idx) => {
                                  const kindTag =
                                    n.kind === 'food'
                                      ? '[Food] '
                                      : n.kind === 'rest'
                                        ? '[Rest] '
                                        : '';
                                  return `${idx + 1}. ${kindTag}${n.name || 'Stop'} (${n.date || 'Date TBA'} ${n.time || ''})`;
                                });
                                onEmailTrip(
                                  activeTrip,
                                  `Trip Plan "${activeTrip.title || 'Trip'}":\n${summaryLines.join('\n')}`,
                                );
                              }}
                              className="uw-btn-3d-soft inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-bold text-orange-800 hover:bg-orange-50"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              <span>Email Trip</span>
                            </button>
                          )}

                          {doneCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onResetTripChecks(activeTrip.id)}
                              title="Uncheck all boxes"
                              className="inline-flex items-center gap-1 rounded-xl border border-orange-300 bg-white px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reset Ticks</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteTrip(activeTrip.id)}
                            aria-label="Delete trip"
                            title="Delete trip"
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-orange-200/70">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-orange-600 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Running Checkbox Checklist + Travel Roadmap */}
                      <div className="mt-5 space-y-3">
                        {nodes.map((node, idx) => {
                          const nextNode = nodes[idx + 1];
                          const legKey = nextNode ? getLegKey(node.id, nextNode.id) : null;
                          const legData = legKey ? activeTrip.legs?.[legKey] : null;
                          const isChecked = Boolean(node.checked);

                          return (
                            <div key={node.id} className="space-y-2.5">
                              {/* Checkbox Stop Row */}
                              <div
                                className={`uw-card-3d rounded-2xl border-2 p-4 ${
                                  isChecked
                                    ? 'border-emerald-300 bg-emerald-50/90'
                                    : node.kind === 'food'
                                      ? 'border-amber-300 bg-amber-50/75 hover:border-amber-400'
                                      : node.kind === 'rest'
                                        ? 'border-yellow-300 bg-yellow-50/80 hover:border-yellow-400'
                                        : 'border-orange-200 bg-white hover:border-orange-400'
                                }`}
                              >
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                  <div className="flex items-start gap-3">
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={isChecked}
                                      aria-label={`Mark ${node.name || node.label} as visited`}
                                      onClick={() => onToggleNodeCheck(activeTrip.id, node.id)}
                                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition ${
                                        isChecked
                                          ? 'uw-animate-check text-emerald-600 hover:text-emerald-700'
                                          : 'text-orange-500 hover:scale-110 hover:text-orange-700'
                                      }`}
                                    >
                                      {isChecked ? (
                                        <CheckSquare className="h-6 w-6" />
                                      ) : (
                                        <Square className="h-6 w-6" />
                                      )}
                                    </button>

                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                            node.kind === 'start'
                                              ? 'bg-yellow-200 text-orange-950'
                                              : node.kind === 'end'
                                                ? 'bg-orange-600 text-white'
                                                : node.kind === 'food'
                                                  ? 'bg-amber-200 text-orange-950'
                                                  : node.kind === 'rest'
                                                    ? 'bg-yellow-200 text-orange-950'
                                                    : 'bg-amber-100 text-orange-900'
                                          }`}
                                        >
                                          {node.kind === 'food' && <Utensils className="h-2.5 w-2.5" />}
                                          {node.kind === 'rest' && <Coffee className="h-2.5 w-2.5" />}
                                          <span>{node.label}</span>
                                        </span>

                                        {node.date && (
                                          <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                            <Calendar className="h-3 w-3 text-orange-600" />
                                            <span>{node.date}</span>
                                          </span>
                                        )}

                                        {node.time && (
                                          <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                            <Clock className="h-3 w-3 text-orange-600" />
                                            <span>{node.time}</span>
                                          </span>
                                        )}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => onToggleNodeCheck(activeTrip.id, node.id)}
                                        className={`mt-1.5 text-left text-base font-bold transition ${
                                          isChecked
                                            ? 'text-emerald-900 line-through decoration-emerald-600/70'
                                            : 'text-slate-900'
                                        }`}
                                      >
                                        {node.name.trim() ||
                                          (node.kind === 'food'
                                            ? 'Food Break (Flexible Location)'
                                            : node.kind === 'rest'
                                              ? 'Rest Break (Flexible Location)'
                                              : `(Unnamed ${node.label})`)}
                                      </button>

                                      {node.notes && (
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                          {node.notes}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {node.name.trim() && (
                                    <button
                                      type="button"
                                      onClick={() => onExplorePlace(node.name)}
                                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-orange-300 bg-yellow-100 px-3 py-1.5 text-xs font-bold text-orange-950 transition hover:bg-yellow-200"
                                    >
                                      <Search className="h-3.5 w-3.5 text-orange-700" />
                                      <span>Explore Place</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Travel Way & Route Directions between stops */}
                              {nextNode && (
                                <div className="ml-4 border-l-2 border-dashed border-orange-400 pl-4 sm:ml-7 sm:pl-5">
                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-200 bg-amber-100/80 px-3.5 py-2.5 text-xs">
                                    <div className="space-y-0.5">
                                      <div className="inline-flex items-center gap-1.5 font-bold text-orange-950">
                                        <ArrowDown className="h-3.5 w-3.5 text-orange-600" />
                                        <span>
                                          Travel via:{' '}
                                          <span className="rounded bg-white px-2 py-0.5 text-orange-800 border border-orange-200">
                                            {legData?.transport?.trim() || 'Any preferred mode'}
                                          </span>
                                        </span>
                                      </div>
                                      {legData?.directions?.trim() && (
                                        <p className="text-xs text-slate-700 pl-5">
                                          {legData.directions}
                                        </p>
                                      )}
                                    </div>

                                    {(node.name.trim() || nextNode.name.trim()) && (
                                      <a
                                        href={buildLegGoogleMapsUrl(node.name, nextNode.name)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-50"
                                      >
                                        <MapPin className="h-3 w-3" />
                                        <span>Leg Map</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
