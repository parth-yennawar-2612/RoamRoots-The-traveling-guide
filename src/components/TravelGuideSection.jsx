import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Train,
  Bus,
  Plane,
  Navigation,
  LocateFixed,
  Route,
  Loader2,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { CURRENCIES } from '../utils/currency';
import {
  TRANSPORT_MODES,
  getSubOptionsForMode,
  resolveCheapestModeId,
  fetchNearestTransitStations,
  geocodePlaceOrAddress,
  buildTravelRoadmap,
} from '../utils/travelGuide';

export default function TravelGuideSection({
  focusedPlace,
  locationLabel,
  currencyCode = 'USD',
  defaultModeId = 'cheapest',
  onChangeCurrency,
  onNotify = () => {},
}) {
  const [transit, setTransit] = useState({
    destCoords: null,
    railway: [],
    bus: [],
    airport: [],
  });
  const [isLoadingTransit, setIsLoadingTransit] = useState(false);

  const [startInput, setStartInput] = useState('');
  const [originData, setOriginData] = useState(null);
  const originRef = useRef(null);
  const [selectedModeId, setSelectedModeId] = useState(defaultModeId);
  const [selectedSubOptionId, setSelectedSubOptionId] = useState(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isLocatingStart, setIsLocatingStart] = useState(false);
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (!focusedPlace) {
      setTransit({ destCoords: null, railway: [], bus: [], airport: [] });
      setOriginData(null);
      originRef.current = null;
      setStartInput('');
      setSelectedModeId(defaultModeId);
      setSelectedSubOptionId(null);
      setRouteError('');
      return;
    }

    setRouteError('');

    const controller = new AbortController();
    let ignore = false;

    async function loadTransit() {
      setIsLoadingTransit(true);
      try {
        const res = await fetchNearestTransitStations(
          focusedPlace,
          locationLabel,
          controller.signal,
        );
        if (ignore) return;
        setTransit(res);

        // Auto-initialize a default starting hub if user hasn't chosen one yet
        if (!originRef.current) {
          const hub = res.railway[0] || res.bus[0] || res.airport[0];
          if (hub) {
            const autoOrigin = {
              lat: hub.lat,
              lon: hub.lon,
              label: `${hub.name} (${hub.type})`,
            };
            originRef.current = autoOrigin;
            setOriginData(autoOrigin);
            setStartInput(hub.name);
          } else if (locationLabel) {
            const cityGeo = await geocodePlaceOrAddress(locationLabel, controller.signal);
            if (!ignore && cityGeo) {
              originRef.current = cityGeo;
              setOriginData(cityGeo);
              setStartInput(cityGeo.label.split(',')[0]);
            }
          }
        }
      } catch (err) {
        if (ignore || err?.name === 'AbortError') return;
      } finally {
        if (!ignore) setIsLoadingTransit(false);
      }
    }

    loadTransit();
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [focusedPlace, locationLabel, defaultModeId]);

  const destCoords = useMemo(() => {
    if (transit.destCoords) return transit.destCoords;
    if (focusedPlace?.lat != null && focusedPlace?.lon != null) {
      return { lat: focusedPlace.lat, lon: focusedPlace.lon };
    }
    return null;
  }, [transit.destCoords, focusedPlace]);

  const roadmap = useMemo(() => {
    if (!focusedPlace || !originData || !destCoords) return null;
    return buildTravelRoadmap({
      origin: originData,
      destinationName: focusedPlace.title,
      destCoords,
      transitStations: transit,
      currencyCode,
      selectedModeId,
      selectedSubOptionId,
    });
  }, [
    focusedPlace,
    originData,
    destCoords,
    transit,
    currencyCode,
    selectedModeId,
    selectedSubOptionId,
  ]);

  if (!focusedPlace) {
    return null;
  }

  const getFallbackOrigin = () => {
    const nearestHub = transit.railway[0] || transit.bus[0] || transit.airport[0];
    if (nearestHub) {
      return {
        lat: nearestHub.lat,
        lon: nearestHub.lon,
        label: `${nearestHub.name} (${nearestHub.type})`,
      };
    }
    return null;
  };

  const ensureOriginAvailable = async () => {
    if (originRef.current) return originRef.current;

    const typed = startInput.trim();
    if (typed) {
      const geo = await geocodePlaceOrAddress(typed);
      if (geo) {
        originRef.current = geo;
        setOriginData(geo);
        return geo;
      }
    }

    const fallback = getFallbackOrigin();
    if (fallback) {
      originRef.current = fallback;
      setOriginData(fallback);
      setStartInput(fallback.label.split(' (')[0]);
      return fallback;
    }

    if (locationLabel) {
      const cityGeo = await geocodePlaceOrAddress(locationLabel);
      if (cityGeo) {
        originRef.current = cityGeo;
        setOriginData(cityGeo);
        setStartInput(cityGeo.label.split(',')[0]);
        return cityGeo;
      }
    }

    return null;
  };

  const handleDirectionsSubmit = async (e) => {
    e.preventDefault();
    const trimmed = startInput.trim();
    if (!trimmed) {
      const msg = 'Please enter your starting city, station, or address.';
      setRouteError(msg);
      onNotify({ type: 'warning', message: msg });
      return;
    }
    setRouteError('');
    setIsPlanning(true);
    try {
      const geo = await geocodePlaceOrAddress(trimmed);
      if (!geo) {
        const msg = `Could not locate "${trimmed}". Try a nearby city or landmark name.`;
        setRouteError(msg);
        onNotify({ type: 'error', message: msg });
        setIsPlanning(false);
        return;
      }
      originRef.current = geo;
      setOriginData(geo);
      onNotify({
        type: 'success',
        message: `Updated travel guide from ${geo.label.split(',')[0]}.`,
      });
    } catch {
      const msg = 'Unable to resolve starting location. Please try again.';
      setRouteError(msg);
      onNotify({ type: 'error', message: msg });
    } finally {
      setIsPlanning(false);
    }
  };

  const handleUseCurrentOrigin = () => {
    if (!navigator.geolocation) {
      const msg = 'Geolocation is not supported by your browser.';
      setRouteError(msg);
      onNotify({ type: 'error', message: msg });
      return;
    }
    setRouteError('');
    setIsLocatingStart(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const origin = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          label: 'Your Current Location',
        };
        originRef.current = origin;
        setOriginData(origin);
        setStartInput('Your Current Location');
        setIsLocatingStart(false);
        onNotify({
          type: 'success',
          message: 'Using your current location for travel directions.',
        });
      },
      () => {
        setIsLocatingStart(false);
        const msg = 'Location permission denied. Type your starting location manually.';
        setRouteError(msg);
        onNotify({ type: 'warning', message: msg });
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleUseStationAsStart = (station) => {
    setRouteError('');
    const nextOrigin = {
      lat: station.lat,
      lon: station.lon,
      label: `${station.name} (${station.type})`,
    };
    originRef.current = nextOrigin;
    setOriginData(nextOrigin);
    setStartInput(station.name);
    onNotify({
      type: 'info',
      message: `Starting point set to ${station.name}.`,
    });
  };

  const handleModeChange = async (nextModeId) => {
    setRouteError('');
    setSelectedModeId(nextModeId);
    setSelectedSubOptionId(null);
    if (!originRef.current) {
      setIsPlanning(true);
      try {
        await ensureOriginAvailable();
      } finally {
        setIsPlanning(false);
      }
    }
  };

  const handleSubOptionChange = async (nextSubId) => {
    setRouteError('');
    setSelectedSubOptionId(nextSubId);
    if (!originRef.current) {
      setIsPlanning(true);
      try {
        await ensureOriginAvailable();
      } finally {
        setIsPlanning(false);
      }
    }
  };

  const previewRouteKm = roadmap?.routeKm ?? 12;
  const effectivePreviewMode =
    selectedModeId === 'cheapest'
      ? roadmap?.effectiveModeId || resolveCheapestModeId(previewRouteKm)
      : selectedModeId;
  const previewSubOptions =
    roadmap?.subOptions || getSubOptionsForMode(effectivePreviewMode, previewRouteKm);
  const activeSubOptionValue =
    (selectedSubOptionId && previewSubOptions.some((s) => s.id === selectedSubOptionId)
      ? selectedSubOptionId
      : previewSubOptions[0]?.id) || '';

  const destQuery =
    destCoords != null
      ? `${destCoords.lat},${destCoords.lon}`
      : `${focusedPlace.title} ${locationLabel}`;

  const googleDirUrl = originData
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
        `${originData.lat},${originData.lon}`,
      )}&destination=${encodeURIComponent(destQuery)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destQuery)}`;

  const transitGroups = [
    {
      title: 'Nearest Railway Stations',
      icon: Train,
      color: 'text-white bg-orange-600',
      border: 'border-orange-300',
      cardBg: 'bg-gradient-to-br from-orange-100/85 to-yellow-100/80',
      items: transit.railway,
      emptyText: 'No major railway station mapped within 50 km.',
    },
    {
      title: 'Nearest Bus Stops & Stands',
      icon: Bus,
      color: 'text-orange-950 bg-yellow-300',
      border: 'border-amber-300',
      cardBg: 'bg-gradient-to-br from-yellow-100 to-amber-100/90',
      items: transit.bus,
      emptyText: 'No bus station mapped nearby—check local city stops.',
    },
    {
      title: 'Nearest Airports',
      icon: Plane,
      color: 'text-white bg-amber-500',
      border: 'border-orange-300',
      cardBg: 'bg-gradient-to-br from-amber-100/90 to-orange-100/85',
      items: transit.airport,
      emptyText: 'No airport mapped within 160 km.',
    },
  ];

  return (
    <section
      id="travel-guide"
      className="uw-animate-enter border-t border-orange-300 bg-gradient-to-b from-amber-100/85 via-yellow-100/80 to-orange-200/75 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-yellow-300 px-3 py-0.5 text-xs font-bold tracking-wider text-orange-950 uppercase">
              <Route className="h-3.5 w-3.5 text-orange-700" />
              <span>Cheapest Travelling Guide</span>
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              How to Reach {focusedPlace.title}
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              Nearest stations and your direct route roadmap—with options to switch transport mode,
              class, and cost unit.
            </p>
          </div>

          {onChangeCurrency && (
            <div className="flex items-center gap-2 rounded-xl border border-orange-300 bg-yellow-200 px-3 py-2 text-xs">
              <span className="font-semibold text-orange-950">Cost Unit:</span>
              <select
                aria-label="Travel cost currency"
                value={currencyCode}
                onChange={(e) => onChangeCurrency(e.target.value)}
                className="bg-transparent font-bold text-orange-900 focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Subsection 1: Distance List */}
        <div>
          <h3 className="text-base font-bold text-slate-900">
            1. Nearest Transit Stations &amp; Distances
          </h3>

          {isLoadingTransit ? (
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded-2xl border border-orange-100 bg-yellow-50/70 p-5"
                />
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {transitGroups.map((group) => {
                const Icon = group.icon;
                return (
                  <div
                    key={group.title}
                    className={`uw-card-3d rounded-2xl border ${group.border} ${group.cardBg} p-5`}
                  >
                    <div className="flex items-center gap-2.5 border-b border-orange-100 pb-3">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${group.color}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{group.title}</h4>
                    </div>

                    {group.items.length > 0 ? (
                      <ul className="mt-3 divide-y divide-orange-100">
                        {group.items.map((station) => (
                          <li key={station.id} className="py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 leading-snug">
                                {station.name}
                              </span>
                              <span className="shrink-0 rounded-md border border-orange-200 bg-white px-2 py-0.5 text-[11px] font-bold text-orange-700">
                                {station.distanceKm.toFixed(1)} km
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleUseStationAsStart(station)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:underline"
                            >
                              <span>Use as starting point</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs text-slate-500">{group.emptyText}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Subsection 2: Directions Input + Transport Options */}
        <div className="uw-panel-3d space-y-5 rounded-2xl border-2 border-orange-300 bg-gradient-to-br from-orange-200/75 via-yellow-100 to-amber-200/75 p-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              2. Plan Directions &amp; Choose Transport Options
            </h3>
            <p className="mt-1 text-xs text-slate-700">
              Enter your starting location (or click <strong>Use as starting point</strong> above),
              then switch transport mode or route class below.
            </p>

            <form
              onSubmit={handleDirectionsSubmit}
              className="mt-4 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Navigation className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-orange-500" />
                <input
                  type="text"
                  value={startInput}
                  onChange={(e) => {
                    setRouteError('');
                    setStartInput(e.target.value);
                  }}
                  placeholder="Enter starting city, station, or area (e.g. Delhi, Sindhi Camp, Mumbai)..."
                  aria-label="Starting travel location"
                  className="w-full rounded-xl border border-orange-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-orange-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPlanning}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-orange-700 hover:to-amber-600 disabled:opacity-60"
              >
                {isPlanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Calculating...</span>
                  </>
                ) : (
                  <span>Show Route Guide</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleUseCurrentOrigin}
                disabled={isLocatingStart}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-400 bg-yellow-300 px-4 py-2.5 text-xs font-bold text-orange-950 transition hover:bg-yellow-400 disabled:opacity-60"
              >
                {isLocatingStart ? (
                  <Loader2 className="h-4 w-4 animate-spin text-orange-700" />
                ) : (
                  <LocateFixed className="h-4 w-4 text-orange-700" />
                )}
                <span>Use My Location</span>
              </button>
            </form>

            {routeError && (
              <p className="mt-2.5 text-xs font-medium text-red-700">{routeError}</p>
            )}
          </div>

          <div className="grid gap-4 rounded-xl border border-orange-300 bg-yellow-50/90 p-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="transport-mode-select"
                className="block text-xs font-bold tracking-wide text-orange-800 uppercase"
              >
                Step 1 · Transport Mode (Cheapest / Auto / Bus / Train / Cab / Aeroplane)
              </label>
              <select
                id="transport-mode-select"
                value={selectedModeId}
                onChange={(e) => handleModeChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-orange-300 bg-amber-100/70 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
              >
                {TRANSPORT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="transport-class-select"
                className="block text-xs font-bold tracking-wide text-orange-800 uppercase"
              >
                Step 2 · Route Class / Option (
                {TRANSPORT_MODES.find((m) => m.id === effectivePreviewMode)?.label || 'Transit'})
              </label>
              <select
                id="transport-class-select"
                value={activeSubOptionValue}
                onChange={(e) => handleSubOptionChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-orange-300 bg-amber-100/70 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-orange-600 focus:outline-none"
              >
                {previewSubOptions.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Subsection 3: Active Travel Guide Roadmap */}
        {roadmap && (
          <div className="uw-panel-3d uw-animate-enter space-y-6 rounded-2xl border-2 border-orange-300 bg-gradient-to-b from-yellow-50 via-amber-50 to-orange-100/70 p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-orange-200 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-600 to-amber-500 px-3 py-1 text-xs font-bold text-white shadow-2xs">
                  <CheckCircle2 className="h-3.5 w-3.5 text-yellow-200" />
                  <span>
                    {roadmap.isCheapestChoice
                      ? 'Cheapest Travel Guide Selected'
                      : 'Custom Route Selected'}
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xl font-bold text-slate-900">
                  {roadmap.modeLabel} · {roadmap.activeSubOption.label}
                </h3>
                {roadmap.availabilityNote && (
                  <p className="mt-1 text-xs font-medium text-orange-800">
                    {roadmap.availabilityNote}
                  </p>
                )}
              </div>

              <a
                href={googleDirUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:from-orange-700 hover:to-amber-600"
              >
                <span>Open Live Route in Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-orange-300 bg-yellow-100/80 p-3.5">
                <div className="text-[11px] font-semibold text-orange-800 uppercase">
                  Route Distance
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  ~{roadmap.routeKm.toFixed(1)} km
                </div>
                <div className="text-[11px] text-orange-900/75">
                  From {roadmap.originLabel.split(',')[0]}
                </div>
              </div>

              <div className="rounded-xl border border-orange-400 bg-orange-200/75 p-3.5">
                <div className="text-[11px] font-semibold text-orange-950 uppercase">
                  Estimated Cost
                </div>
                <div className="mt-1 text-base font-bold text-orange-900">
                  {roadmap.estCostText}
                </div>
                <div className="text-[11px] text-orange-800">Currency: {currencyCode}</div>
              </div>

              <div className="rounded-xl border border-amber-300 bg-yellow-200/75 p-3.5">
                <div className="text-[11px] font-semibold text-amber-900 uppercase">
                  Estimated Time
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">{roadmap.estTime}</div>
              </div>

              <div className="rounded-xl border border-orange-300 bg-amber-100 p-3.5">
                <div className="text-[11px] font-semibold text-orange-900 uppercase">
                  Comfort Level
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  {roadmap.activeSubOption.comfort}
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold tracking-wide text-slate-900 uppercase">
                  Direct Step-by-Step Travel Suggestions
                </h4>
                <span className="rounded-full border border-orange-300 bg-yellow-200 px-2.5 py-0.5 text-xs font-bold text-orange-950">
                  {roadmap.steps.length} {roadmap.steps.length === 1 ? 'Simple Step' : 'Simple Steps'}
                </span>
              </div>
              <ol className="mt-3 space-y-3">
                {roadmap.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="uw-card-3d rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-yellow-100/90 via-amber-50 to-orange-100/70 p-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-600 to-amber-500 text-xs font-extrabold text-white shadow-2xs">
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-950 sm:text-base">
                            From <span className="text-orange-800">{step.from}</span> →{' '}
                            <span className="text-orange-800">{step.to}</span>
                          </span>
                          <span className="rounded-lg bg-orange-600 px-2.5 py-0.5 text-xs font-extrabold text-white shadow-2xs">
                            Go with {step.goWith}
                          </span>
                        </div>

                        <p className="text-xs font-semibold leading-relaxed text-slate-800 sm:text-sm">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
