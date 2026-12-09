export const PLACE_CATEGORIES = [
  { id: 'all', label: 'All Places' },
  { id: 'temple', label: 'Temples & Sacred' },
  { id: 'fort', label: 'Forts & Palaces' },
  { id: 'nature', label: 'Lakes, Rivers & Parks' },
  { id: 'museum', label: 'Museums & Culture' },
  { id: 'local', label: 'Popular Local' },
];

const CATEGORY_RULES = [
  {
    id: 'temple',
    keywords: [
      'temple',
      'mandir',
      'shrine',
      'church',
      'cathedral',
      'mosque',
      'masjid',
      'gurudwara',
      'monastery',
      'pagoda',
      'sanctuary',
      'dargah',
      'basilica',
      'abbey',
      'chapel',
      'place of worship',
      'wat ',
      'ji temple',
    ],
  },
  {
    id: 'fort',
    keywords: [
      'fort',
      'kila',
      'qila',
      'palace',
      'mahal',
      'castle',
      'citadel',
      'monument',
      'gate',
      'stepwell',
      'baori',
      'kund',
      'haveli',
      'memorial',
      'ruins',
      'heritage',
      'unesco',
      'chhatri',
      'cenotaph',
      'statue',
      'arch',
      'tomb',
      'caves',
      'archaeological',
    ],
  },
  {
    id: 'nature',
    keywords: [
      'lake',
      'sagar',
      'tal',
      'talab',
      'river',
      'nadi',
      'ghat',
      'waterfall',
      'falls',
      'dam',
      'beach',
      'coast',
      'hill',
      'mountain',
      'peak',
      'park',
      'garden',
      'bagh',
      'zoo',
      'botanic',
      'viewpoint',
      'island',
      'bay',
      'harbor',
      'harbour',
      'forest',
      'valley',
      'reserve',
      'picnic',
      'wildlife',
      'tiger reserve',
      'national park',
      'salt marsh',
      'desert',
    ],
  },
  {
    id: 'museum',
    keywords: [
      'museum',
      'gallery',
      'observatory',
      'jantar mantar',
      'planetarium',
      'opera',
      'theatre',
      'theater',
      'library',
      'cultural',
      'science centre',
      'aquarium',
      'wax',
      'art ',
    ],
  },
  {
    id: 'local',
    keywords: [
      'bazaar',
      'bazar',
      'market',
      'chowk',
      'square',
      'plaza',
      'bridge',
      'pier',
      'promenade',
      'street',
      'food',
      'sweet',
      'cafe',
      'restaurant',
      'local',
      'craft',
      'district',
      'old city',
      'mall',
      'tower',
    ],
  },
];

const EXCLUDE_KEYWORDS = [
  'métro station',
  'metro station',
  'subway station',
  'railway station',
  'train station',
  'bus station',
  'ministry of',
  'government agency',
  'advisory agency',
  'electoral district',
  'assembly constituency',
  'lok sabha',
  'vidhan sabha',
  'commune in',
  'arrondissement',
  'high school',
  'secondary school',
  'elementary school',
  'public school',
  'university of',
  'college of',
  'hospital',
  'district of',
  'tehsil',
  'subdivision',
  'police station',
  'post office',
  'list of',
  'tourism in',
  'economy of',
  'demographics of',
  'politics of',
  'climate of',
  'history of',
  'civil unrest',
  'protests in',
  'election',
  'country in ',
  'sovereign state',
  'microstate',
  'constituent country',
  'politician',
  'prime minister',
  'chief minister',
  'president of',
  'actor',
  'actress',
  'singer',
  'musician',
  'cricketer',
  'footballer',
  'film)',
  'movie)',
  'tv series',
  'television',
  'album)',
  'song)',
  'liquor',
  'beverage',
  'attack',
  'massacre',
  'airline',
  'newspaper',
  'disambiguation',
  'topics referred to',
  'private residential',
  'state in ',
  'institute of',
  'campus',
  'development board',
  'board of',
];

const AREA_OSM_KEYS = new Set(['place', 'boundary']);
const AREA_OSM_VALUES = new Set([
  'city',
  'town',
  'village',
  'hamlet',
  'suburb',
  'district',
  'county',
  'state',
  'province',
  'region',
  'country',
  'municipality',
  'borough',
  'administrative',
  'state_district',
]);

const WIDE_REGION_VALUES = new Set(['state', 'province', 'region', 'country']);

const SEARCH_TARGET_CACHE = new Map();
const NEARBY_PLACES_CACHE = new Map();

async function safeFetchJson(url, signal, timeoutMs = 7500) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), timeoutMs);
    const onParentAbort = () => controller.abort(signal?.reason);
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        throw signal.reason || new DOMException('Aborted', 'AbortError');
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.status === 429 || res.status >= 500) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        return null;
      }
      if (!res.ok) return null;
      const text = await res.text();
      if (!text || (!text.trim().startsWith('{') && !text.trim().startsWith('['))) {
        return null;
      }
      return JSON.parse(text);
    } catch (err) {
      if (signal?.aborted) throw err;
      if (attempt === 0 && err?.name !== 'TimeoutError') {
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      return null;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onParentAbort);
    }
  }
  return null;
}

export function classifyPlaceCategory(title, description, explicitCategory = null) {
  if (explicitCategory) return explicitCategory;
  const text = `${title} ${description}`.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return rule.id;
    }
  }
  return 'local';
}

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

function sumPageViews(pageviewsObj) {
  if (!pageviewsObj || typeof pageviewsObj !== 'object') return 0;
  let total = 0;
  for (const v of Object.values(pageviewsObj)) {
    if (typeof v === 'number') total += v;
  }
  return total;
}

function scoreTouristRelevance(title, description, sourceBoost = 0, popularityViews = 0) {
  const text = `${title} ${description}`.toLowerCase();
  if (EXCLUDE_KEYWORDS.some((kw) => text.includes(kw))) return -10;
  let score = sourceBoost;
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      score += 4;
    }
  }
  if (description && description !== 'Landmark & tourist attraction') score += 1;
  if (popularityViews > 0) {
    score += Math.min(18, Math.log10(popularityViews + 1) * 4);
  }
  return score;
}

function isValidTouristCandidate(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (EXCLUDE_KEYWORDS.some((kw) => text.includes(kw))) return false;
  return true;
}

function titleCaseQuery(str) {
  const minor = new Set(['of', 'the', 'and', 'in', 'on', 'at', 'to', 'de', 'du', 'la', 'le']);
  return str
    .trim()
    .split(/\s+/)
    .map((w, i) =>
      i > 0 && minor.has(w.toLowerCase())
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join('_');
}

/**
 * Live autocomplete suggestions for the main search bar.
 */
export async function fetchSearchSuggestions(query, signal) {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const [photonData, omData, wikiGeoSearch] = await Promise.all([
    safeFetchJson(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=5`,
      signal,
    ),
    safeFetchJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        clean,
      )}&count=4&language=en&format=json`,
      signal,
    ),
    safeFetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=5&prop=coordinates|description&format=json&origin=*`,
      signal,
    ),
  ]);

  const seen = new Set();
  const suggestions = [];

  const photonItems = [];
  for (const f of photonData?.features || []) {
    const p = f?.properties || {};
    if (!p.name) continue;
    const label = [p.name, p.city || p.state, p.country]
      .filter(Boolean)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .slice(0, 3)
      .join(', ');
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const kindTag =
      AREA_OSM_KEYS.has((p.osm_key || '').toLowerCase()) ||
      AREA_OSM_VALUES.has((p.osm_value || '').toLowerCase())
        ? p.osm_value || 'Area'
        : (p.osm_value || 'Place').replace(/_/g, ' ');
    photonItems.push({ label, query: label, tag: kindTag });
  }

  const omItems = [];
  for (const r of omData?.results || []) {
    const label = [r.name, r.admin1, r.country]
      .filter(Boolean)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .slice(0, 3)
      .join(', ');
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    omItems.push({ label, query: label, tag: 'City / Region' });
  }

  const wikiItems = [];
  const wikiPages = Object.values(wikiGeoSearch?.query?.pages || {})
    .filter((p) => p.coordinates?.[0])
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  for (const p of wikiPages) {
    const key = p.title.toLowerCase();
    if (seen.has(key) || EXCLUDE_KEYWORDS.some((kw) => key.includes(kw))) continue;
    seen.add(key);
    wikiItems.push({
      label: p.title,
      query: p.title,
      tag: p.description ? p.description.split(',')[0].slice(0, 22) : 'Landmark',
    });
  }

  // Interleave landmarks (Wikipedia) + areas (Photon/Open-Meteo) so both cities & famous places appear
  const combined = [
    ...wikiItems.slice(0, 3),
    ...photonItems.slice(0, 3),
    ...omItems.slice(0, 2),
    ...wikiItems.slice(3),
    ...photonItems.slice(3),
  ];

  return combined.slice(0, 7);
}

/**
 * Classifies whether a user's search query is an Area (city/district/state/country)
 * or a Specific Tourist Place (fort, temple, museum, lake, tower, park, etc.).
 */
export async function resolveSearchTarget(query, signal) {
  const clean = query.trim();
  if (!clean) return null;
  const cacheKey = clean.toLowerCase();
  if (SEARCH_TARGET_CACHE.has(cacheKey)) {
    return SEARCH_TARGET_CACHE.get(cacheKey);
  }
  const result = await resolveSearchTargetUncached(clean, signal);
  if (result) {
    SEARCH_TARGET_CACHE.set(cacheKey, result);
  }
  return result;
}

async function resolveSearchTargetUncached(clean, signal) {

  const explicitAreaMatch = clean.match(
    /\b(district|state|country|province|region|county|tehsil|taluka)\b/i,
  );
  const strippedAreaName =
    clean
      .replace(/\b(district|state|country|province|region|county|tehsil|taluka)\b/gi, '')
      .trim() || clean;

  const [photonData, wikiSummary] = await Promise.all([
    safeFetchJson(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=5`,
      signal,
    ),
    (async () => {
      const candidates = [
        clean.replace(/ /g, '_'),
        titleCaseQuery(clean),
        ...(explicitAreaMatch && strippedAreaName !== clean
          ? [strippedAreaName.replace(/ /g, '_'), titleCaseQuery(strippedAreaName)]
          : []),
      ];
      const tried = new Set();
      for (const cand of candidates) {
        if (tried.has(cand)) continue;
        tried.add(cand);
        const wData = await safeFetchJson(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cand)}`,
          signal,
        );
        if (wData?.type === 'standard') return wData;
      }
      return null;
    })(),
  ]);

  const photonFeatures = photonData?.features || [];
  const firstFeature = photonFeatures[0];
  const firstProps = firstFeature?.properties || {};
  const firstKey = (firstProps.osm_key || '').toLowerCase();
  const firstVal = (firstProps.osm_value || '').toLowerCase();

  const explicitAreaFeature = photonFeatures.find((f) => {
    const k = (f?.properties?.osm_key || '').toLowerCase();
    const v = (f?.properties?.osm_value || '').toLowerCase();
    return AREA_OSM_KEYS.has(k) || AREA_OSM_VALUES.has(v);
  });

  const wDesc = (wikiSummary?.description || '').toLowerCase();
  const wikiAreaMatch = wDesc.match(
    /\b(city|capital|town|village|state|district|country|province|region|municipality|metropolis|island country)\b/,
  );

  const isAreaResult =
    Boolean(explicitAreaMatch) ||
    Boolean(wikiAreaMatch) ||
    AREA_OSM_KEYS.has(firstKey) ||
    AREA_OSM_VALUES.has(firstVal);

  // 1. Area result (city / district / state / country)
  if (isAreaResult) {
    let areaFeat = explicitAreaFeature;
    if (!areaFeat && !wikiSummary?.coordinates && explicitAreaMatch) {
      const retryData = await safeFetchJson(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(strippedAreaName)}&limit=5`,
        signal,
      );
      areaFeat =
        (retryData?.features || []).find((f) => {
          const k = (f?.properties?.osm_key || '').toLowerCase();
          const v = (f?.properties?.osm_value || '').toLowerCase();
          return AREA_OSM_KEYS.has(k) || AREA_OSM_VALUES.has(v);
        }) || retryData?.features?.[0];
    }

    const lat =
      areaFeat?.geometry?.coordinates?.[1] ?? wikiSummary?.coordinates?.lat ?? null;
    const lon =
      areaFeat?.geometry?.coordinates?.[0] ?? wikiSummary?.coordinates?.lon ?? null;

    if (lat != null && lon != null) {
      const aProps = areaFeat?.properties || {};
      const aVal = (aProps.osm_value || '').toLowerCase();
      const detectedType = explicitAreaMatch
        ? explicitAreaMatch[1].toLowerCase()
        : wikiAreaMatch && WIDE_REGION_VALUES.has(wikiAreaMatch[1].toLowerCase())
          ? wikiAreaMatch[1].toLowerCase()
          : WIDE_REGION_VALUES.has(aVal)
            ? aVal
            : 'city';

      const cleanAreaName = explicitAreaMatch
        ? strippedAreaName
        : wikiSummary?.title || aProps.name || clean;

      const label = explicitAreaMatch
        ? clean
        : wikiSummary?.title ||
          [aProps.name, aProps.city || aProps.state, aProps.country]
            .filter(Boolean)
            .filter((v, idx, arr) => arr.indexOf(v) === idx)
            .slice(0, 2)
            .join(', ') ||
          clean;

      return {
        kind: 'area',
        areaType: detectedType,
        areaName: cleanAreaName.replace(/\s+district$/i, '').trim(),
        countryName: aProps.country || '',
        stateName: aProps.state || '',
        lat,
        lon,
        label,
      };
    }
  }

  // 2. Specific Tourist Place via Wikipedia Summary
  if (wikiSummary && !wikiAreaMatch && wikiSummary.coordinates) {
    const cityContext =
      [firstProps.city || firstProps.state, firstProps.country]
        .filter(Boolean)
        .join(', ') || wikiSummary.title;
    return {
      kind: 'place',
      locationLabel: cityContext,
      place: {
        id: `direct-${wikiSummary.title}`,
        title: wikiSummary.title || clean,
        description: wikiSummary.description || 'Tourist attraction & landmark',
        category: classifyPlaceCategory(
          wikiSummary.title || clean,
          wikiSummary.description || '',
        ),
        lat: wikiSummary.coordinates.lat,
        lon: wikiSummary.coordinates.lon,
        distanceKm: null,
        source: 'Direct Search',
      },
    };
  }

  // 3. Specific Tourist Place via Photon POI
  if (firstFeature && !isAreaResult && firstFeature.geometry?.coordinates) {
    const [lon, lat] = firstFeature.geometry.coordinates;
    const title = firstProps.name || clean;
    const typeLabel = (firstProps.osm_value || firstProps.osm_key || 'Tourist Place').replace(
      /_/g,
      ' ',
    );
    const cityContext =
      [firstProps.city || firstProps.state, firstProps.country]
        .filter(Boolean)
        .join(', ') || clean;
    const desc = `${typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1)} in ${cityContext}`;

    return {
      kind: 'place',
      locationLabel: cityContext,
      place: {
        id: `direct-${firstProps.osm_id || title}`,
        title,
        description: desc,
        category: classifyPlaceCategory(title, desc),
        lat,
        lon,
        distanceKm: null,
        source: 'Direct Search',
      },
    };
  }

  // 4. Wikipedia Search Fallback (handles multi-word phrases like "rann of kutch" or "marine drive mumbai")
  const wikiSearchData = await safeFetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=4` +
      `&prop=coordinates|description&format=json&origin=*`,
    signal,
  );
  const searchPages = Object.values(wikiSearchData?.query?.pages || {})
    .filter((p) => p.coordinates?.[0])
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  if (searchPages.length > 0) {
    const best = searchPages[0];
    const coord = best.coordinates[0];
    const desc = best.description || '';
    const descLower = desc.toLowerCase();
    const looksLikeArea =
      /\b(city|capital|town|village|state|district|country|province|region|municipality|metropolis)\b/.test(
        descLower,
      );

    if (looksLikeArea) {
      const m = descLower.match(
        /\b(city|capital|town|village|state|district|country|province|region)\b/,
      );
      const aType =
        m && WIDE_REGION_VALUES.has(m[1]) ? m[1] : 'city';
      return {
        kind: 'area',
        areaType: aType,
        areaName: best.title.replace(/\s+district$/i, '').trim(),
        countryName: '',
        stateName: '',
        lat: coord.lat,
        lon: coord.lon,
        label: best.title,
      };
    }

    return {
      kind: 'place',
      locationLabel: best.title,
      place: {
        id: `wikisearch-direct-${best.pageid}`,
        title: best.title,
        description: desc || 'Tourist attraction & landmark',
        category: classifyPlaceCategory(best.title, desc),
        lat: coord.lat,
        lon: coord.lon,
        distanceKm: null,
        source: 'Direct Search',
      },
    };
  }

  // 5. Open-Meteo Fallback (for cities/towns/regions)
  const omData = await safeFetchJson(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      strippedAreaName,
    )}&count=1&language=en&format=json`,
    signal,
  );
  const first = omData?.results?.[0];
  if (first) {
    const fCode = (first.feature_code || '').toUpperCase();
    const isWide = fCode.startsWith('PCL') || fCode.startsWith('ADM1');
    return {
      kind: 'area',
      areaType: isWide ? 'state' : 'city',
      areaName: first.name || strippedAreaName,
      countryName: first.country || '',
      stateName: first.admin1 || '',
      lat: first.latitude,
      lon: first.longitude,
      label: [first.name, first.country].filter(Boolean).join(', ') || clean,
    };
  }

  return null;
}

async function fetchWikiCircle(lat, lon, signal) {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
    `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
    `&prop=coordinates|description|pageviews&pvipdays=7&format=json&origin=*`;
  const data = await safeFetchJson(url, signal);
  const pages = Object.values(data?.query?.pages || {});
  return pages.map((page) => {
    const coord = page.coordinates?.[0];
    return {
      id: `wiki-${page.pageid}`,
      title: page.title || '',
      description: page.description || 'Landmark & tourist attraction',
      lat: coord?.lat ?? null,
      lon: coord?.lon ?? null,
      source: 'Wikipedia',
      sourceBoost: 1,
      popularityViews: sumPageViews(page.pageviews),
    };
  });
}

async function fetchWikiWidePopular(areaName, signal) {
  const cleanName = areaName.split(',')[0].trim().replace(/\s+district$/i, '').trim();
  if (!cleanName) return [];

  const titleCase = cleanName
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('_');

  const toItems = (data, prefix, boost) =>
    Object.values(data?.query?.pages || {})
      .filter((page) => isValidTouristCandidate(page.title || '', page.description || ''))
      .map((page) => {
        const coord = page.coordinates?.[0];
        return {
          id: `${prefix}-${page.pageid}`,
          title: page.title || '',
          description: page.description || `Popular attraction in ${cleanName}`,
          lat: coord?.lat ?? null,
          lon: coord?.lon ?? null,
          source: 'Popular',
          sourceBoost: boost,
          popularityViews: sumPageViews(page.pageviews),
        };
      });

  // 1 primary category request first (keeps Wikipedia rate-limit clean)
  const catAttr = await safeFetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
      `&gcmtitle=${encodeURIComponent(`Category:Tourist_attractions_in_${titleCase}`)}` +
      `&gcmlimit=45&gcmtype=page&prop=coordinates|description|pageviews&pvipdays=7&format=json&origin=*`,
    signal,
  );
  const items = toItems(catAttr, 'wikicat', 6);

  // Only make 1 fallback search if Category:Tourist_attractions_in_... had sparse results (e.g. Kerala/Goa)
  if (items.length < 10) {
    const searchData = await safeFetchJson(
      `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(`famous temples forts beaches waterfalls museums in ${cleanName}`)}` +
        `&gsrlimit=30&prop=coordinates|description|pageviews&pvipdays=7&format=json&origin=*`,
      signal,
    );
    const extra = toItems(searchData, 'wikisearch', 4).filter((p) => p.lat != null);
    items.push(...extra);
  }

  return items;
}

async function fetchWikivoyageListings(cityName, isWideRegion, signal) {
  const cleanCity = cityName.split(',')[0].trim().replace(/\s+district$/i, '').trim();
  if (!cleanCity) return [];

  const secData = await safeFetchJson(
    `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(
      cleanCity,
    )}&prop=sections&format=json&origin=*`,
    signal,
  );
  const sections = secData?.parse?.sections || [];

  const wantedSections = isWideRegion
    ? ['cities', 'other destinations', 'see', 'do', 'hill stations', 'beach resorts', 'other sites', 'beaches']
    : ['see', 'do', 'nearby', 'eat', 'buy'];

  const targetSections = sections.filter((s) =>
    wantedSections.includes((s.line || '').trim().toLowerCase()),
  );
  if (targetSections.length === 0) return [];

  const htmlChunks = await Promise.all(
    targetSections.slice(0, 4).map(async (sec) => {
      const json = await safeFetchJson(
        `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(
          cleanCity,
        )}&section=${sec.index}&prop=text&format=json&origin=*`,
        signal,
      );
      return { secName: sec.line, html: json?.parse?.text?.['*'] || '' };
    }),
  );

  if (typeof DOMParser === 'undefined') return [];
  const parser = new DOMParser();
  const listings = [];

  for (const { secName, html } of htmlChunks) {
    if (!html) continue;
    const lowerSec = (secName || '').trim().toLowerCase();
    const isLocalSection = ['eat', 'buy'].includes(lowerSec);
    const isDestSection = ['cities', 'other destinations'].includes(lowerSec);
    const doc = parser.parseFromString(html, 'text/html');
    const vcards = doc.querySelectorAll('.vcard');

    vcards.forEach((card, idx) => {
      const nameEl = card.querySelector('.listing-name, .fn');
      const title = nameEl?.textContent?.trim();
      if (!title) return;

      const mapLink = card.querySelector('a[data-lat][data-lon]');
      const latAttr =
        mapLink?.getAttribute('data-lat') ||
        card.querySelector('.latitude')?.textContent;
      const lonAttr =
        mapLink?.getAttribute('data-lon') ||
        card.querySelector('.longitude')?.textContent;
      const pLat = latAttr ? parseFloat(latAttr) : null;
      const pLon = lonAttr ? parseFloat(lonAttr) : null;

      const contentEl = card.querySelector('.listing-content');
      const rawDesc =
        contentEl?.textContent?.trim() ||
        `Popular ${isDestSection ? 'destination' : 'attraction'} in ${cleanCity}`;
      const desc = rawDesc.length > 140 ? `${rawDesc.slice(0, 137)}...` : rawDesc;

      listings.push({
        id: `wv-${cleanCity}-${secName}-${idx}-${title}`,
        title,
        description: desc,
        lat: Number.isFinite(pLat) ? pLat : null,
        lon: Number.isFinite(pLon) ? pLon : null,
        source: isLocalSection
          ? 'Popular Local'
          : isDestSection
            ? 'Top Destination'
            : 'Travel Guide',
        sourceBoost: isDestSection ? 8 : 6,
        popularityViews: isDestSection ? 500 : 200,
        explicitCategory: isLocalSection ? 'local' : null,
      });
    });
  }

  return listings;
}

async function fetchPhotonByTags(
  cityWord,
  lat,
  lon,
  tagsQuery,
  explicitCategory,
  maxDistKm,
  areaFilter,
  signal,
) {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(cityWord)}&${tagsQuery}&limit=30`;
  const data = await safeFetchJson(url, signal);
  return (data?.features || [])
    .map((f, idx) => {
      const [pLon, pLat] = f.geometry?.coordinates || [];
      const props = f.properties || {};
      if (!props.name || pLat == null || pLon == null) return null;

      const distKm = haversineKm(lat, lon, pLat, pLon);
      if (maxDistKm != null && distKm > maxDistKm) return null;

      if (areaFilter) {
        const propText = `${props.state || ''} ${props.county || ''} ${props.country || ''}`.toLowerCase();
        if (!propText.includes(areaFilter.toLowerCase())) return null;
      }

      const typeLabel = (props.osm_value || props.osm_key || 'Place').replace(/_/g, ' ');
      return {
        id: `osm-${props.osm_id || idx}-${props.name}`,
        title: props.name,
        description: `${typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1)} in ${
          props.city || props.state || cityWord
        }`,
        lat: pLat,
        lon: pLon,
        source: 'Map POI',
        sourceBoost: 4,
        popularityViews: 0,
        explicitCategory,
      };
    })
    .filter(Boolean);
}

async function fetchPhotonAttractions(cityLabel, lat, lon, isWideRegion, areaName, signal) {
  const cityWord = cityLabel.split(',')[0].trim().replace(/\s+district$/i, '').trim();
  if (!cityWord) return [];

  const maxDistKm = isWideRegion ? 1200 : 50;
  const areaFilter = isWideRegion ? (areaName || cityWord).split(',')[0].trim() : null;

  const [landmarks, templesAndParks, lakesAndRivers] = await Promise.all([
    fetchPhotonByTags(
      cityWord,
      lat,
      lon,
      'osm_tag=tourism:attraction&osm_tag=tourism:museum&osm_tag=tourism:viewpoint&osm_tag=historic',
      null,
      maxDistKm,
      areaFilter,
      signal,
    ),
    fetchPhotonByTags(
      cityWord,
      lat,
      lon,
      'osm_tag=amenity:place_of_worship&osm_tag=leisure:park&osm_tag=leisure:garden',
      null,
      maxDistKm,
      areaFilter,
      signal,
    ),
    fetchPhotonByTags(
      cityWord,
      lat,
      lon,
      'osm_tag=natural:water&osm_tag=waterway:river&osm_tag=waterway:waterfall&osm_tag=natural:beach',
      'nature',
      maxDistKm,
      areaFilter,
      signal,
    ),
  ]);

  return [...landmarks, ...templesAndParks, ...lakesAndRivers];
}

async function fetchMajorCitiesInArea(areaName, centerLat, centerLon, signal) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    areaName,
  )}&osm_tag=place:city&limit=4`;
  const data = await safeFetchJson(url, signal);
  const areaLower = areaName.toLowerCase();
  const cities = (data?.features || [])
    .map((f) => {
      const [lon, lat] = f.geometry?.coordinates || [];
      const p = f.properties || {};
      if (lat == null || lon == null || !p.name) return null;
      const belongs = `${p.country || ''} ${p.state || ''} ${p.name || ''}`
        .toLowerCase()
        .includes(areaLower);
      if (!belongs && haversineKm(centerLat, centerLon, lat, lon) > 850) return null;
      return { name: p.name, lat, lon };
    })
    .filter(Boolean)
    .slice(0, 2);

  if (cities.length > 0) return cities;

  // Fallback via Wikipedia search for top cities in the state/country
  const wData = await safeFetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(`major tourist city in ${areaName}`)}` +
      `&gsrlimit=4&prop=coordinates|description&format=json&origin=*`,
    signal,
  );
  return Object.values(wData?.query?.pages || {})
    .filter((p) => p.coordinates?.[0])
    .map((p) => ({
      name: p.title,
      lat: p.coordinates[0].lat,
      lon: p.coordinates[0].lon,
    }))
    .slice(0, 2);
}

export async function fetchNearbyTouristPlaces(
  resolvedLabel,
  lat,
  lon,
  signal,
  areaMeta = {},
) {
  const areaType = areaMeta.areaType || 'city';
  const cacheKey = `${areaType}:${resolvedLabel.toLowerCase()}:${lat.toFixed(2)},${lon.toFixed(2)}`;
  if (NEARBY_PLACES_CACHE.has(cacheKey)) {
    return NEARBY_PLACES_CACHE.get(cacheKey);
  }
  const isWideRegion = WIDE_REGION_VALUES.has(areaType);
  const areaName = areaMeta.areaName || resolvedLabel.split(',')[0].trim();
  const cityBase = areaName.toLowerCase();

  const tasks = [
    fetchWikivoyageListings(areaName, isWideRegion, signal),
    fetchPhotonAttractions(resolvedLabel, lat, lon, isWideRegion, areaName, signal),
    fetchWikiCircle(lat, lon, signal),
  ];

  if (isWideRegion) {
    tasks.push(fetchWikiWidePopular(areaName, signal));
    tasks.push(
      fetchMajorCitiesInArea(areaName, lat, lon, signal).then(async (cities) => {
        if (cities.length === 0) return [];
        const circles = await Promise.all(
          cities.map((c) => fetchWikiCircle(c.lat, c.lon, signal)),
        );
        return circles.flat();
      }),
    );
  }

  const results = await Promise.all(tasks);
  const combinedRaw = results.flat();

  if (!isWideRegion && combinedRaw.length < 20) {
    const [north, south] = await Promise.all([
      fetchWikiCircle(lat + 0.08, lon + 0.04, signal),
      fetchWikiCircle(lat - 0.08, lon - 0.04, signal),
    ]);
    combinedRaw.push(...north, ...south);
  }

  const seen = new Set();
  const merged = [];

  for (const item of combinedRaw) {
    const norm = item.title.trim().toLowerCase();
    if (!norm || norm === cityBase || seen.has(norm)) continue;
    seen.add(norm);

    const distKm =
      item.lat != null && item.lon != null
        ? haversineKm(lat, lon, item.lat, item.lon)
        : null;

    if (!isWideRegion && distKm != null && distKm > 50) continue;
    if (isWideRegion && distKm != null && distKm > 1100) continue;

    const score = scoreTouristRelevance(
      item.title,
      item.description,
      item.sourceBoost || 0,
      item.popularityViews || 0,
    );
    if (score < 0) continue;

    const category = classifyPlaceCategory(
      item.title,
      item.description,
      item.explicitCategory,
    );

    merged.push({
      ...item,
      category,
      distanceKm: distKm,
      score,
    });
  }

  merged.sort((a, b) => {
    if (isWideRegion) {
      const popDiff = (b.popularityViews || 0) - (a.popularityViews || 0);
      if (Math.abs(popDiff) > 40) return popDiff;
    }
    if (Math.abs(b.score - a.score) > 0.5) return b.score - a.score;
    return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
  });

  const finalPlaces = merged.slice(0, 90);
  if (finalPlaces.length > 0) {
    NEARBY_PLACES_CACHE.set(cacheKey, finalPlaces);
  }
  return finalPlaces;
}
