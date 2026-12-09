export const TRIPS_STORAGE_KEY = 'urbanway_trips_v1';

export const TRANSPORT_PRESETS = [
  'Car',
  'Bus',
  'Auto',
  'Metro',
  'Local Train',
  'General Train',
  'Aeroplane',
  'Bike / Scooter',
  'Walk',
  'Cab / Taxi',
  'Ferry',
];

export function createEmptyStop(name = '', kind = 'visiting') {
  return {
    id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind, // 'visiting' | 'food' | 'rest'
    name,
    date: '',
    time: '',
    notes: '',
    checked: false,
  };
}

export function createBlankTrip(title = '') {
  const now = new Date().toISOString();
  return {
    id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || 'Untitled Trip Plan',
    start: {
      id: 'start',
      name: '',
      date: '',
      time: '',
      notes: '',
      checked: false,
    },
    visitingPlaces: [],
    end: {
      id: 'end',
      name: '',
      date: '',
      time: '',
      notes: '',
      checked: false,
    },
    legs: {},
    createdAt: now,
    updatedAt: now,
  };
}

export function getLegKey(fromId, toId) {
  return `${fromId}__${toId}`;
}

export function getOrderedNodes(trip) {
  if (!trip) return [];
  const startNode = {
    id: 'start',
    kind: 'start',
    label: 'Starting Destination',
    name: trip.start?.name || '',
    date: trip.start?.date || '',
    time: trip.start?.time || '',
    notes: trip.start?.notes || '',
    checked: Boolean(trip.start?.checked),
  };
  let visitingCounter = 0;
  let foodCounter = 0;
  let restCounter = 0;
  const midNodes = (Array.isArray(trip.visitingPlaces) ? trip.visitingPlaces : []).map(
    (vp, index) => {
      const kind = vp?.kind === 'food' || vp?.kind === 'rest' ? vp.kind : 'visiting';
      let label = '';
      if (kind === 'food') {
        foodCounter += 1;
        label = `Food Time ${foodCounter}`;
      } else if (kind === 'rest') {
        restCounter += 1;
        label = `Rest Time ${restCounter}`;
      } else {
        visitingCounter += 1;
        label = `Visiting Place ${visitingCounter}`;
      }
      return {
        id: vp.id || `vp-${index}`,
        kind,
        index,
        label,
        name: vp.name || '',
        date: vp.date || '',
        time: vp.time || '',
        notes: vp.notes || '',
        checked: Boolean(vp.checked),
      };
    },
  );
  const endNode = {
    id: 'end',
    kind: 'end',
    label: 'Last Destination',
    name: trip.end?.name || '',
    date: trip.end?.date || '',
    time: trip.end?.time || '',
    notes: trip.end?.notes || '',
    checked: Boolean(trip.end?.checked),
  };
  return [startNode, ...midNodes, endNode];
}

export function normalizeTrip(raw) {
  if (!raw || typeof raw !== 'object') return null;

  // Already new format
  if (raw.start && raw.end) {
    return {
      id: raw.id || `trip-${Date.now()}`,
      title: raw.title || 'Untitled Trip Plan',
      start: {
        id: 'start',
        name: raw.start.name || '',
        date: raw.start.date || '',
        time: raw.start.time || '',
        notes: raw.start.notes || '',
        checked: Boolean(raw.start.checked),
      },
      visitingPlaces: Array.isArray(raw.visitingPlaces)
        ? raw.visitingPlaces.map((vp, idx) => ({
            id: vp?.id || `vp-${idx}-${Date.now()}`,
            kind: vp?.kind === 'food' || vp?.kind === 'rest' ? vp.kind : 'visiting',
            name: vp?.name || '',
            date: vp?.date || '',
            time: vp?.time || '',
            notes: vp?.notes || '',
            checked: Boolean(vp?.checked),
          }))
        : [],
      end: {
        id: 'end',
        name: raw.end.name || '',
        date: raw.end.date || '',
        time: raw.end.time || '',
        notes: raw.end.notes || '',
        checked: Boolean(raw.end.checked),
      },
      legs: raw.legs && typeof raw.legs === 'object' ? raw.legs : {},
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }

  // Migrate legacy format { origin, stops, destination, mode }
  if (!raw.destination && !raw.origin) return null;
  const legacyStops = (Array.isArray(raw.stops) ? raw.stops : []).filter(Boolean);
  const visitingPlaces = legacyStops.map((stopName, idx) => ({
    id: `vp-mig-${idx}`,
    name: String(stopName),
    date: '',
    time: '',
    notes: '',
    checked: false,
  }));

  const modeLabelMap = {
    car: 'Car',
    train: 'General Train',
    bus: 'Bus',
    flight: 'Aeroplane',
    walk: 'Walk',
  };
  const defaultTransport = modeLabelMap[raw.mode] || 'Car';
  const legs = {};
  const nodeIds = ['start', ...visitingPlaces.map((v) => v.id), 'end'];
  for (let i = 0; i < nodeIds.length - 1; i += 1) {
    legs[getLegKey(nodeIds[i], nodeIds[i + 1])] = {
      transport: defaultTransport,
      directions: '',
    };
  }

  return {
    id: raw.id || `trip-${Date.now()}`,
    title: raw.title || `Trip to ${raw.destination || 'Destination'}`,
    start: {
      id: 'start',
      name: raw.origin || '',
      date: '',
      time: '',
      notes: '',
      checked: false,
    },
    visitingPlaces,
    end: {
      id: 'end',
      name: raw.destination || '',
      date: '',
      time: '',
      notes: raw.notes || '',
      checked: false,
    },
    legs,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function buildFullTripGoogleMapsUrl(trip) {
  const nodes = getOrderedNodes(trip)
    .map((n) => n.name.trim())
    .filter((n) => n && !/^(my |your )?current location$/i.test(n));

  if (nodes.length === 0) return 'https://www.google.com/maps';
  if (nodes.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nodes[0])}`;
  }

  const params = new URLSearchParams({
    api: '1',
    origin: nodes[0],
    destination: nodes[nodes.length - 1],
  });
  if (nodes.length > 2) {
    params.set('waypoints', nodes.slice(1, -1).join('|'));
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildLegGoogleMapsUrl(fromName, toName) {
  const from = (fromName || '').trim();
  const to = (toName || '').trim();
  if (!to && !from) return 'https://www.google.com/maps';
  const params = new URLSearchParams({ api: '1' });
  if (from && !/^(my |your )?current location$/i.test(from)) {
    params.set('origin', from);
  }
  if (to) {
    params.set('destination', to);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function applyPresetTransportToTrip(trip, fromId, toId, preset, appendMode = false) {
  const key = getLegKey(fromId, toId);
  const current = (trip.legs?.[key]?.transport || '').trim();
  const nextValue =
    appendMode && current && !current.toLowerCase().includes(preset.toLowerCase())
      ? `${current} + ${preset}`
      : preset;
  const currentLeg = trip.legs?.[key] || { transport: '', directions: '' };
  return {
    ...trip,
    legs: {
      ...(trip.legs || {}),
      [key]: { ...currentLeg, transport: nextValue },
    },
  };
}

