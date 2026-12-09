import { formatUsdRange } from './currency.js';

const GEOCODE_CACHE = new Map();
const TRANSIT_CACHE = new Map();

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function geocodePlaceOrAddress(query, signal) {
  const clean = query.trim();
  if (!clean) return null;
  const cacheKey = clean.toLowerCase();
  if (GEOCODE_CACHE.has(cacheKey)) {
    return GEOCODE_CACHE.get(cacheKey);
  }

  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=1`,
      { signal },
    );
    if (res.ok) {
      const data = await res.json();
      const feat = data?.features?.[0];
      if (feat?.geometry?.coordinates) {
        const [lon, lat] = feat.geometry.coordinates;
        const props = feat.properties || {};
        const label = [props.name, props.city || props.state, props.country]
          .filter(Boolean)
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .slice(0, 2)
          .join(', ');
        const found = { lat, lon, label: label || clean };
        GEOCODE_CACHE.set(cacheKey, found);
        return found;
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  const omRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      clean,
    )}&count=1&language=en&format=json`,
    { signal },
  );
  if (!omRes.ok) return null;
  const omData = await omRes.json();
  const first = omData?.results?.[0];
  if (!first) return null;
  const fallback = {
    lat: first.latitude,
    lon: first.longitude,
    label: [first.name, first.country].filter(Boolean).join(', ') || clean,
  };
  GEOCODE_CACHE.set(cacheKey, fallback);
  return fallback;
}

async function queryPhotonTransit(cityWord, lat, lon, tagsQuery, maxKm, type, signal) {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      cityWord,
    )}&${tagsQuery}&limit=15`;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const data = await res.json();
    const seen = new Set();

    return (data?.features || [])
      .map((f, idx) => {
        const [pLon, pLat] = f.geometry?.coordinates || [];
        const props = f.properties || {};
        if (!props.name || pLat == null || pLon == null) return null;
        const distKm = haversineKm(lat, lon, pLat, pLon);
        if (distKm > maxKm) return null;
        const norm = props.name.trim().toLowerCase();
        if (seen.has(norm)) return null;
        seen.add(norm);
        return {
          id: `${type}-${props.osm_id || idx}-${norm}`,
          type,
          name: props.name.trim(),
          lat: pLat,
          lon: pLon,
          distanceKm: distKm,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  }
}

async function queryWikiNearbyTransit(lat, lon, signal) {
  try {
    const url =
      `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
      `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
      `&prop=coordinates|description&format=json&origin=*`;
    const res = await fetch(url, { signal });
    if (!res.ok) return { rail: [], bus: [], air: [] };
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});

    const rail = [];
    const bus = [];
    const air = [];

    for (const p of pages) {
      const coord = p.coordinates?.[0];
      if (!coord || !p.title) continue;
      const text = `${p.title} ${p.description || ''}`.toLowerCase();
      const distKm = haversineKm(lat, lon, coord.lat, coord.lon);
      const item = {
        id: `wiki-tr-${p.pageid}`,
        name: p.title,
        lat: coord.lat,
        lon: coord.lon,
        distanceKm: distKm,
      };
      if (/\b(railway station|train station|junction|metro station|subway station)\b/.test(text)) {
        rail.push({ ...item, type: 'Railway Station' });
      } else if (/\b(bus stand|bus station|bus terminal|bus stop)\b/.test(text)) {
        bus.push({ ...item, type: 'Bus Stop' });
      } else if (/\b(airport|aerodrome)\b/.test(text)) {
        air.push({ ...item, type: 'Airport' });
      }
    }

    rail.sort((a, b) => a.distanceKm - b.distanceKm);
    bus.sort((a, b) => a.distanceKm - b.distanceKm);
    air.sort((a, b) => a.distanceKm - b.distanceKm);

    return { rail: rail.slice(0, 3), bus: bus.slice(0, 3), air: air.slice(0, 2) };
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return { rail: [], bus: [], air: [] };
  }
}

function mergeTransitLists(primary, secondary, limit) {
  const seen = new Set();
  const out = [];
  for (const item of [...primary, ...secondary]) {
    const key = item.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
}

export async function fetchNearestTransitStations(place, locationLabel, signal) {
  let lat = place.lat;
  let lon = place.lon;
  let cityWord = (locationLabel || '').split(',')[0].trim();

  if (lat == null || lon == null) {
    const geo = await geocodePlaceOrAddress(`${place.title} ${cityWord}`.trim(), signal);
    if (!geo) return { railway: [], bus: [], airport: [], destCoords: null };
    lat = geo.lat;
    lon = geo.lon;
    if (!cityWord) cityWord = geo.label.split(',')[0].trim();
  }

  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}:${cityWord.toLowerCase()}`;
  if (TRANSIT_CACHE.has(cacheKey)) {
    return TRANSIT_CACHE.get(cacheKey);
  }

  const searchSeed = cityWord || place.title;

  const [photonRail, photonBus, photonAir, wikiTransit] = await Promise.all([
    queryPhotonTransit(
      searchSeed,
      lat,
      lon,
      'osm_tag=railway:station',
      50,
      'Railway Station',
      signal,
    ),
    queryPhotonTransit(
      searchSeed,
      lat,
      lon,
      'osm_tag=amenity:bus_station&osm_tag=highway:bus_stop',
      40,
      'Bus Stop',
      signal,
    ),
    queryPhotonTransit(
      searchSeed,
      lat,
      lon,
      'osm_tag=aeroway:aerodrome',
      160,
      'Airport',
      signal,
    ),
    queryWikiNearbyTransit(lat, lon, signal),
  ]);

  const result = {
    destCoords: { lat, lon },
    railway: mergeTransitLists(photonRail, wikiTransit.rail, 3),
    bus: mergeTransitLists(photonBus, wikiTransit.bus, 3),
    airport: mergeTransitLists(photonAir, wikiTransit.air, 2),
  };
  TRANSIT_CACHE.set(cacheKey, result);
  return result;
}

function formatDuration(hours) {
  const totalMins = Math.max(5, Math.round(hours * 60));
  if (totalMins < 60) return `${totalMins} mins`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

export const TRANSPORT_MODES = [
  { id: 'cheapest', label: 'Cheapest (Recommended)' },
  { id: 'walk', label: 'Walk / Auto / E-Rickshaw' },
  { id: 'bus', label: 'Bus' },
  { id: 'train', label: 'Local Train / Metro / Train' },
  { id: 'cab', label: 'Cab / Taxi' },
  { id: 'flight', label: 'Aeroplane' },
];

export function getSubOptionsForMode(modeId, routeKm) {
  switch (modeId) {
    case 'walk':
      return [
        {
          id: 'auto',
          label: 'Auto / E-Rickshaw (Cheapest Ride)',
          shortName: 'Auto / E-Rickshaw',
          costPerKmUsd: 0.12,
          baseUsd: 0.25,
          speedKmh: 18,
          comfort: 'Basic–Moderate',
        },
        {
          id: 'foot',
          label: 'Walk on Foot (Free)',
          shortName: 'Walk on Foot',
          costPerKmUsd: 0,
          baseUsd: 0,
          speedKmh: 4.5,
          comfort: 'Basic (Weather dependent)',
        },
      ];
    case 'bus':
      return [
        {
          id: 'public-bus',
          label: 'Public / City Bus (Cheapest)',
          shortName: 'City / State Public Bus',
          costPerKmUsd: 0.025,
          baseUsd: 0.3,
          speedKmh: routeKm > 30 ? 40 : 20,
          comfort: 'Basic (Budget transit)',
        },
        {
          id: 'express-bus',
          label: 'Express / Deluxe Bus',
          shortName: 'Express Bus',
          costPerKmUsd: 0.045,
          baseUsd: 0.6,
          speedKmh: routeKm > 30 ? 48 : 24,
          comfort: 'Moderate',
        },
        {
          id: 'ac-bus',
          label: 'AC Volvo / Luxury Coach',
          shortName: 'AC Volvo Bus',
          costPerKmUsd: 0.08,
          baseUsd: 1.5,
          speedKmh: routeKm > 30 ? 52 : 26,
          comfort: 'High (AC reclining seats)',
        },
      ];
    case 'train':
      return [
        {
          id: 'local-metro',
          label: 'Local Train / City Metro (Cheapest Short Rail)',
          shortName: 'Local Train / Metro',
          costPerKmUsd: 0.02,
          baseUsd: 0.3,
          speedKmh: 30,
          comfort: 'Moderate (Fast city transit)',
        },
        {
          id: 'train-sleeper',
          label: 'General / Sleeper Train (Cheapest Long Rail)',
          shortName: 'General / Sleeper Train',
          costPerKmUsd: 0.022,
          baseUsd: 0.45,
          speedKmh: 62,
          comfort: 'Moderate',
        },
        {
          id: 'train-ac',
          label: 'AC Chair Car / 3AC Express Train',
          shortName: 'AC Express Train',
          costPerKmUsd: 0.055,
          baseUsd: 1.2,
          speedKmh: 70,
          comfort: 'High (AC & reserved seat)',
        },
      ];
    case 'flight':
      return [
        {
          id: 'flight-bus',
          label: 'Economy Aeroplane + Airport Bus/Metro (Cheapest Air)',
          shortName: 'Aeroplane + Airport Bus/Metro',
          costPerKmUsd: 0.075,
          baseUsd: 38,
          speedKmh: 650,
          overheadHrs: 2.5,
          comfort: 'High (Fastest + budget transfer)',
        },
        {
          id: 'flight-cab',
          label: 'Economy Aeroplane + Direct Airport Cab',
          shortName: 'Aeroplane + Direct Cab',
          costPerKmUsd: 0.085,
          baseUsd: 52,
          speedKmh: 650,
          overheadHrs: 2.3,
          comfort: 'Very High (Door-to-door)',
        },
      ];
    case 'cab':
      return [
        {
          id: 'cab-share',
          label: 'Shared Cab / Pool (Cheapest Cab)',
          shortName: 'Shared Cab',
          costPerKmUsd: 0.22,
          baseUsd: 1.2,
          speedKmh: 36,
          comfort: 'Good (AC shared ride)',
        },
        {
          id: 'cab-private',
          label: 'Private AC Cab / Taxi',
          shortName: 'Private Cab / Taxi',
          costPerKmUsd: 0.42,
          baseUsd: 2.5,
          speedKmh: 42,
          comfort: 'Very High (Private door-to-door)',
        },
      ];
    default:
      return [];
  }
}

export function resolveCheapestModeId(routeKm) {
  if (routeKm <= 1.8) return 'walk';
  if (routeKm <= 35) return 'bus';
  if (routeKm <= 650) return 'train';
  return 'flight';
}

/**
 * Computes the cheapest or user-selected travel guide roadmap with bold, direct
 * point-to-point route suggestions.
 */
export function buildTravelRoadmap({
  origin,
  destinationName,
  destCoords,
  transitStations,
  currencyCode = 'USD',
  selectedModeId = 'cheapest',
  selectedSubOptionId = null,
}) {
  const straightKm = haversineKm(
    origin.lat,
    origin.lon,
    destCoords.lat,
    destCoords.lon,
  );
  const routeKm = Math.max(0.4, straightKm * 1.22);

  const effectiveModeId =
    selectedModeId === 'cheapest' ? resolveCheapestModeId(routeKm) : selectedModeId;

  const subOptions = getSubOptionsForMode(effectiveModeId, routeKm);
  const activeSubOption =
    subOptions.find((s) => s.id === selectedSubOptionId) || subOptions[0];

  const originShort = origin.label.split(',')[0].trim();
  const nearestRail = transitStations?.railway?.[0] || null;
  const nearestBus = transitStations?.bus?.[0] || null;
  const nearestAir = transitStations?.airport?.[0] || null;

  const rawMinUsd =
    activeSubOption.baseUsd + routeKm * activeSubOption.costPerKmUsd * 0.85;
  const rawMaxUsd =
    activeSubOption.baseUsd + routeKm * activeSubOption.costPerKmUsd * 1.25;

  const estCostText =
    rawMaxUsd <= 0.1
      ? `Free (${formatUsdRange(0, 0, currencyCode).split('–')[0]})`
      : formatUsdRange(
          Math.max(0.3, Number(rawMinUsd.toFixed(1))),
          Math.max(0.6, Number(rawMaxUsd.toFixed(1))),
          currencyCode,
        );

  const estHours =
    routeKm / activeSubOption.speedKmh + (activeSubOption.overheadHrs || 0.15);
  const estTime = formatDuration(estHours);

  const modeLabel =
    TRANSPORT_MODES.find((m) => m.id === effectiveModeId)?.label || 'Transit';

  let availabilityNote = '';
  let steps = [];
  const isOriginStation = /\b(station|junction|metro|terminal|stand|stop)\b/i.test(originShort);
  const isOriginAirport = /\b(airport|aerodrome|terminal)\b/i.test(originShort);

  if (effectiveModeId === 'walk') {
    if (routeKm > 5 && activeSubOption.id === 'foot') {
      availabilityNote = `Note: ${routeKm.toFixed(1)} km is long on foot—Auto / E-Rickshaw, Bus, or Local Train will be much easier.`;
    }
    const modeName = activeSubOption.id === 'foot' ? 'Walk on Foot' : 'Auto / E-Rickshaw';
    steps = [
      {
        from: originShort,
        to: destinationName,
        goWith: modeName,
        title: `From ${originShort} → ${destinationName}: Go with ${modeName}`,
        detail:
          activeSubOption.id === 'foot'
            ? `Walk directly to ${destinationName} (${routeKm.toFixed(1)} km · ~${estTime} · Free).`
            : `Take an Auto / E-Rickshaw directly to ${destinationName} (${routeKm.toFixed(1)} km · ~${estTime} · est. ${estCostText}).`,
      },
    ];
  } else if (effectiveModeId === 'bus') {
    const busHubName = nearestBus ? nearestBus.name : `${destinationName} Bus Stop`;
    const busDist = nearestBus ? nearestBus.distanceKm : 0.4;
    if (routeKm > 700) {
      availabilityNote = `Note: Over ${routeKm.toFixed(0)} km, Train or Aeroplane is much faster than Bus.`;
    }
    if (!nearestBus || busDist <= 0.6) {
      steps = [
        {
          from: originShort,
          to: destinationName,
          goWith: activeSubOption.shortName,
          title: `From ${originShort} → ${destinationName}: Go with ${activeSubOption.shortName}`,
          detail: `Take ${activeSubOption.shortName} toward ${busHubName} (~${routeKm.toFixed(1)} km · ~${estTime} · est. ${estCostText}) and walk straight to ${destinationName}.`,
        },
      ];
    } else if (originShort.toLowerCase() === busHubName.toLowerCase()) {
      const lastMileWay = busDist > 1.5 ? 'Auto / Shared E-Rickshaw' : 'Walk or Auto';
      steps = [
        {
          from: busHubName,
          to: destinationName,
          goWith: lastMileWay,
          title: `From ${busHubName} → ${destinationName}: Go with ${lastMileWay}`,
          detail: `Go ${busDist.toFixed(1)} km from ${busHubName} directly to ${destinationName}.`,
        },
      ];
    } else {
      const lastMileWay = busDist > 1.5 ? 'Auto / Shared E-Rickshaw' : 'Walk or Auto';
      steps = [
        {
          from: originShort,
          to: busHubName,
          goWith: activeSubOption.shortName,
          title: `From ${originShort} → ${busHubName}: Go with ${activeSubOption.shortName}`,
          detail: `Take ${activeSubOption.shortName} to ${busHubName} (~${routeKm.toFixed(1)} km · ~${estTime} · est. ${estCostText}).`,
        },
        {
          from: busHubName,
          to: destinationName,
          goWith: lastMileWay,
          title: `From ${busHubName} → ${destinationName}: Go with ${lastMileWay}`,
          detail: `Go ${busDist.toFixed(1)} km from ${busHubName} directly to ${destinationName}.`,
        },
      ];
    }
  } else if (effectiveModeId === 'train') {
    const railHubName = nearestRail
      ? nearestRail.name
      : `${destinationName} Railway / Metro Station`;
    const railDist = nearestRail ? nearestRail.distanceKm : 2.0;
    const alreadyAtDestRail = originShort.toLowerCase() === railHubName.toLowerCase();
    const lastMileMode =
      railDist <= 0.8
        ? 'Walk or Auto'
        : nearestBus
          ? `Auto / Local Bus (via ${nearestBus.name})`
          : 'Auto / Cab';

    if (!isOriginStation && !alreadyAtDestRail) {
      steps.push({
        from: originShort,
        to: `Nearest Station in ${originShort}`,
        goWith: 'Auto / Local Bus',
        title: `From ${originShort} → Nearest Station: Go with Auto / Local Bus`,
        detail: `Reach the nearest railway or metro station in ${originShort} 15–20 mins before departure.`,
      });
    }

    if (!alreadyAtDestRail) {
      steps.push({
        from: isOriginStation ? originShort : `${originShort} Station`,
        to: railHubName,
        goWith: activeSubOption.shortName,
        title: `From ${isOriginStation ? originShort : `${originShort} Station`} → ${railHubName}: Go with ${activeSubOption.shortName}`,
        detail: `Travel by ${activeSubOption.shortName} to ${railHubName} (~${routeKm.toFixed(1)} km · ~${estTime} · est. ${estCostText}).`,
      });
    }

    if (railDist > 0.4 || alreadyAtDestRail) {
      steps.push({
        from: railHubName,
        to: destinationName,
        goWith: lastMileMode,
        title: `From ${railHubName} → ${destinationName}: Go with ${lastMileMode}`,
        detail: `From ${railHubName}, take ${lastMileMode} for ${railDist.toFixed(1)} km straight to ${destinationName}.`,
      });
    }
  } else if (effectiveModeId === 'flight') {
    if (routeKm < 200) {
      availabilityNote = `Note: At ${routeKm.toFixed(0)} km, Bus or Train is usually cheaper and faster than Aeroplane.`;
    }
    const airHubName = nearestAir ? nearestAir.name : `${destinationName} Airport`;
    const airDist = nearestAir ? nearestAir.distanceKm : 18;
    const alreadyAtDestAir = originShort.toLowerCase() === airHubName.toLowerCase();
    const groundMode =
      activeSubOption.id === 'flight-bus'
        ? nearestRail
          ? `Airport Bus / Metro (via ${nearestRail.name})`
          : 'Airport Bus / Metro'
        : 'Direct Cab / Taxi';

    if (!isOriginAirport && !alreadyAtDestAir) {
      steps.push({
        from: originShort,
        to: `${originShort} Airport`,
        goWith: 'Airport Bus / Metro / Cab',
        title: `From ${originShort} → Airport: Go with Airport Bus / Metro / Cab`,
        detail: `Reach the departure airport ~90 mins before takeoff.`,
      });
    }

    if (!alreadyAtDestAir) {
      steps.push({
        from: isOriginAirport ? originShort : `${originShort} Airport`,
        to: airHubName,
        goWith: 'Aeroplane',
        title: `From ${isOriginAirport ? originShort : `${originShort} Airport`} → ${airHubName}: Go with Aeroplane`,
        detail: `Fly to ${airHubName} (~${routeKm.toFixed(0)} km · ~${estTime} total · est. ${estCostText}).`,
      });
    }

    steps.push({
      from: airHubName,
      to: destinationName,
      goWith: groundMode,
      title: `From ${airHubName} → ${destinationName}: Go with ${groundMode}`,
      detail: `Take ${groundMode} (${airDist.toFixed(1)} km) directly to ${destinationName}.`,
    });
  } else {
    // cab
    steps = [
      {
        from: originShort,
        to: destinationName,
        goWith: activeSubOption.shortName,
        title: `From ${originShort} → ${destinationName}: Go with ${activeSubOption.shortName}`,
        detail: `Take a ${activeSubOption.shortName} straight from ${originShort} to ${destinationName} (~${routeKm.toFixed(1)} km · ~${estTime} · est. ${estCostText}).`,
      },
    ];
  }

  return {
    originLabel: origin.label,
    straightKm,
    routeKm,
    effectiveModeId,
    modeLabel,
    subOptions,
    activeSubOption,
    estTime,
    estCostText,
    availabilityNote,
    isCheapestChoice:
      selectedModeId === 'cheapest' ||
      (effectiveModeId === resolveCheapestModeId(routeKm) &&
        activeSubOption.id === subOptions[0]?.id),
    steps,
  };
}
