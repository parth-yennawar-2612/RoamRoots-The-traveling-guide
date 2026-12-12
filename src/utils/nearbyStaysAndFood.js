import { geocodePlaceOrAddress } from './travelGuide.js';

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

function normalizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

function normalizePhone(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  const first = rawPhone.split(/[;,/]/)[0]?.trim() || '';
  return first.length >= 6 ? first : '';
}

function formatCuisineLabel(rawCuisine) {
  if (!rawCuisine || typeof rawCuisine !== 'string') return '';
  return rawCuisine
    .split(/[;,]/)
    .map((part) =>
      part
        .trim()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase()),
    )
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
}

function parseStars(rawStars) {
  if (!rawStars) return null;
  const match = String(rawStars).match(/\d+(\.\d+)?/);
  if (!match) return null;
  const val = Number(match[0]);
  if (val >= 1 && val <= 5) return val;
  return null;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

async function fetchOverpassEndpoint(endpoint, queryText, parentSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      clearTimeout(timer);
      throw parentSignal.reason || new DOMException('Aborted', 'AbortError');
    }
    parentSignal.addEventListener('abort', onParentAbort, { once: true });
  }

  try {
    const url = `${endpoint}?data=${encodeURIComponent(queryText)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.elements) ? data.elements : [];
  } catch (err) {
    if (parentSignal?.aborted) throw err;
    return [];
  } finally {
    clearTimeout(timer);
    if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
  }
}

const STAYS_CACHE = new Map();
const FOOD_CACHE = new Map();

async function queryOverpass(queryText, signal) {
  try {
    return await Promise.any(
      OVERPASS_ENDPOINTS.map(async (ep) => {
        const arr = await fetchOverpassEndpoint(ep, queryText, signal);
        if (!arr || arr.length === 0) throw new Error('Empty');
        return arr;
      }),
    );
  } catch (err) {
    if (signal?.aborted) throw err;
    return [];
  }
}

async function queryPhotonPlaces(queries, lat, lon, osmTags, signal) {
  try {
    const tagParams = osmTags.map((t) => `osm_tag=${encodeURIComponent(t)}`).join('&');
    const fetches = queries.map(async (q) => {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
        q,
      )}&lat=${lat}&lon=${lon}&${tagParams}&limit=20`;
      const res = await fetch(url, { signal });
      if (!res.ok) return [];
      const data = await res.json();
      return (data?.features || []).map((f) => {
        const [pLon, pLat] = f.geometry?.coordinates || [];
        const props = f.properties || {};
        return {
          id: `ph-${props.osm_id || Math.random()}`,
          lat: pLat,
          lon: pLon,
          tags: {
            name: props.name,
            tourism: props.osm_key === 'tourism' ? props.osm_value : undefined,
            amenity: props.osm_key === 'amenity' ? props.osm_value : undefined,
            'addr:street': props.street,
            'addr:city': props.city,
          },
        };
      });
    });

    const nested = await Promise.all(fetches);
    return nested.flat();
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return [];
  }
}

async function resolveCoords(place, locationLabel, signal) {
  if (place.lat != null && place.lon != null) {
    return {
      lat: place.lat,
      lon: place.lon,
      cityWord: (locationLabel || '').split(',')[0].trim() || place.title,
    };
  }
  const cityWord = (locationLabel || '').split(',')[0].trim();
  const geo = await geocodePlaceOrAddress(`${place.title} ${cityWord}`.trim(), signal);
  if (!geo) return null;
  return {
    lat: geo.lat,
    lon: geo.lon,
    cityWord: cityWord || geo.label.split(',')[0].trim() || place.title,
  };
}

function classifyStayBucket(tourismType, name) {
  const lower = (name || '').toLowerCase();
  if (tourismType === 'resort' || /\bresort\b|\bheritage\b|\bpalace hotel\b/.test(lower)) {
    return 'resort';
  }
  if (tourismType === 'hostel' || /\bhostel\b|\bbackpacker|\bpg\b/.test(lower)) {
    return 'hostel';
  }
  if (tourismType === 'hotel' || /\bhotel\b|\binn\b|\bresidency\b|\bsuites?\b/.test(lower)) {
    return 'hotel';
  }
  if (tourismType === 'guest_house' || tourismType === 'apartment' || tourismType === 'motel') {
    return 'guest_house';
  }
  return 'hotel';
}

function estimateStayCostRangeUsd(categoryId, stars) {
  if (stars >= 4.5) return { minUsd: 135, maxUsd: 310 };
  if (stars >= 4) return { minUsd: 75, maxUsd: 165 };
  if (stars >= 3) return { minUsd: 42, maxUsd: 95 };
  if (categoryId === 'hostel') return { minUsd: 10, maxUsd: 26 };
  if (categoryId === 'guest_house') return { minUsd: 22, maxUsd: 55 };
  if (categoryId === 'resort') return { minUsd: 85, maxUsd: 220 };
  return { minUsd: 38, maxUsd: 95 };
}

function formatStayCategory(categoryId) {
  const labels = {
    hotel: 'Hotel',
    resort: 'Resort & Heritage Stay',
    guest_house: 'Guest House / Homestay',
    hostel: 'Budget Hostel',
  };
  return labels[categoryId] || 'Hotel';
}

export async function fetchNearbyStays(place, locationLabel, signal) {
  const origin = await resolveCoords(place, locationLabel, signal);
  if (!origin) return [];
  const { lat, lon, cityWord } = origin;
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  if (STAYS_CACHE.has(cacheKey)) {
    return STAYS_CACHE.get(cacheKey);
  }

  const ql = `
    [out:json][timeout:6];
    (
      node(around:6000,${lat},${lon})["tourism"~"^(hotel|guest_house|hostel|resort|motel|apartment)$"]["name"];
      way(around:4500,${lat},${lon})["tourism"~"^(hotel|guest_house|hostel|resort|motel|apartment)$"]["name"];
    );
    out center 45;
  `;

  let elements = await queryOverpass(ql, signal);
  if (elements.length < 6) {
    const [hotelResults, otherStayResults] = await Promise.all([
      queryPhotonPlaces(
        [cityWord, 'hotel', 'palace'].filter(Boolean),
        lat,
        lon,
        ['tourism:hotel', 'tourism:resort'],
        signal,
      ),
      queryPhotonPlaces(
        [cityWord, 'guest house hostel'].filter(Boolean),
        lat,
        lon,
        ['tourism:guest_house', 'tourism:hostel'],
        signal,
      ),
    ]);
    elements = [...elements, ...hotelResults, ...otherStayResults];
  }

  const seen = new Set();
  const stays = [];

  for (let i = 0; i < elements.length; i += 1) {
    const el = elements[i];
    const tags = el.tags || {};
    const name = tags.name?.trim();
    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (!name || name.length < 3 || elLat == null || elLon == null) continue;

    const norm = name.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(norm)) continue;
    seen.add(norm);

    const distKm = haversineKm(lat, lon, elLat, elLon);
    if (distKm > 25) continue;

    const tourismType = tags.tourism || 'hotel';
    const categoryId = classifyStayBucket(tourismType, name);
    const stars = parseStars(tags.stars);
    const { minUsd, maxUsd } = estimateStayCostRangeUsd(categoryId, stars);
    const officialUrl =
      normalizeUrl(tags.website) ||
      normalizeUrl(tags['contact:website']) ||
      normalizeUrl(tags['brand:website']) ||
      normalizeUrl(tags.url);
    const phone =
      normalizePhone(tags.phone) ||
      normalizePhone(tags['contact:phone']) ||
      normalizePhone(tags['contact:mobile']) ||
      normalizePhone(tags['phone:mobile']);
    const address = [tags['addr:street'], tags['addr:suburb'] || tags['addr:city']]
      .filter(Boolean)
      .join(', ');

    stays.push({
      id: `stay-${el.id || i}-${norm}`,
      name,
      categoryId,
      categoryLabel: formatStayCategory(categoryId),
      brand: (tags.brand || tags.operator || '').trim(),
      stars,
      minUsd,
      maxUsd,
      officialUrl,
      phone,
      address,
      lat: elLat,
      lon: elLon,
      distanceKm: distKm,
    });
  }

  stays.sort((a, b) => a.distanceKm - b.distanceKm);

  // Guarantee prominent Hotels alongside Resorts, Guest Houses, and Hostels
  const hotelsAndResorts = stays
    .filter((s) => s.categoryId === 'hotel' || s.categoryId === 'resort')
    .slice(0, 7);
  const otherStays = stays
    .filter((s) => s.categoryId !== 'hotel' && s.categoryId !== 'resort')
    .slice(0, 5);

  const finalStays = [...hotelsAndResorts, ...otherStays]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 12);
  if (finalStays.length > 0) STAYS_CACHE.set(cacheKey, finalStays);
  return finalStays;
}

function estimateFoodCostRangeUsd(amenityType, rawCuisine) {
  const cuisineLower = (rawCuisine || '').toLowerCase();
  if (amenityType === 'ice_cream' || amenityType === 'cafe') {
    return { minUsd: 3, maxUsd: 10 };
  }
  if (amenityType === 'fast_food' || amenityType === 'food_court') {
    return { minUsd: 3, maxUsd: 9 };
  }
  if (/fine|steak|french|seafood|sushi/.test(cuisineLower)) {
    return { minUsd: 16, maxUsd: 42 };
  }
  return { minUsd: 6, maxUsd: 18 };
}

function classifyFoodBucket(amenityType) {
  if (amenityType === 'cafe' || amenityType === 'ice_cream') return 'cafe';
  if (amenityType === 'fast_food' || amenityType === 'food_court') return 'quick_bites';
  return 'restaurant';
}

function formatFoodCategory(amenityType) {
  const labels = {
    restaurant: 'Restaurant',
    cafe: 'Café & Bakery',
    fast_food: 'Quick Bites',
    food_court: 'Food Court',
    ice_cream: 'Dessert & Ice Cream',
  };
  return labels[amenityType] || 'Restaurant';
}

export async function fetchNearbyFood(place, locationLabel, signal) {
  const origin = await resolveCoords(place, locationLabel, signal);
  if (!origin) return [];
  const { lat, lon, cityWord } = origin;
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  if (FOOD_CACHE.has(cacheKey)) {
    return FOOD_CACHE.get(cacheKey);
  }

  const ql = `
    [out:json][timeout:6];
    (
      node(around:4000,${lat},${lon})["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]["name"];
      way(around:3000,${lat},${lon})["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]["name"];
    );
    out center 45;
  `;

  let elements = await queryOverpass(ql, signal);
  if (elements.length < 5) {
    const fallback = await queryPhotonPlaces(
      [cityWord, 'restaurant', 'cafe'].filter(Boolean),
      lat,
      lon,
      ['amenity:restaurant', 'amenity:cafe', 'amenity:fast_food'],
      signal,
    );
    elements = [...elements, ...fallback];
  }

  const seen = new Set();
  const spots = [];

  for (let i = 0; i < elements.length; i += 1) {
    const el = elements[i];
    const tags = el.tags || {};
    const name = tags.name?.trim();
    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (!name || name.length < 3 || elLat == null || elLon == null) continue;

    const norm = name.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(norm)) continue;
    seen.add(norm);

    const distKm = haversineKm(lat, lon, elLat, elLon);
    if (distKm > 20) continue;

    const amenityType = tags.amenity || 'restaurant';
    const categoryId = classifyFoodBucket(amenityType);
    const cuisineLabel = formatCuisineLabel(tags.cuisine);
    const { minUsd, maxUsd } = estimateFoodCostRangeUsd(amenityType, tags.cuisine);
    const officialUrl =
      normalizeUrl(tags.website) ||
      normalizeUrl(tags['contact:website']) ||
      normalizeUrl(tags['brand:website']) ||
      normalizeUrl(tags.url);
    const phone =
      normalizePhone(tags.phone) ||
      normalizePhone(tags['contact:phone']) ||
      normalizePhone(tags['contact:mobile']) ||
      normalizePhone(tags['phone:mobile']);
    const address = [tags['addr:street'], tags['addr:suburb'] || tags['addr:city']]
      .filter(Boolean)
      .join(', ');

    spots.push({
      id: `food-${el.id || i}-${norm}`,
      name,
      categoryId,
      categoryLabel: formatFoodCategory(amenityType),
      cuisineLabel,
      brand: (tags.brand || tags.operator || '').trim(),
      stars: parseStars(tags.stars),
      minUsd,
      maxUsd,
      officialUrl,
      phone,
      address,
      lat: elLat,
      lon: elLon,
      distanceKm: distKm,
    });
  }

  const finalFood = spots.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
  if (finalFood.length > 0) FOOD_CACHE.set(cacheKey, finalFood);
  return finalFood;
}
