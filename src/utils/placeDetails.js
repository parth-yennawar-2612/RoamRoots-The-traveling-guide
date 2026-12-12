import { formatUsdRange } from './currency.js';

const CATEGORY_PROFILES = {
  temple: {
    importance:
      'Sacred spiritual landmark valued by local devotees and visitors for traditional architecture, daily rituals, and cultural continuity.',
    localAwareness:
      'Remove shoes where indicated, cover shoulders and knees, keep voices low inside prayer halls, and watch out for unofficial "blessing" or donation touts outside gates.',
    bestSeasonTime:
      'Early morning (6:30 AM – 9:30 AM) or evening prayer/aarti hours for cooler temperatures and authentic atmosphere. Weekdays are noticeably calmer than weekends and festival days.',
    ticketSummary:
      'Most active temples are free to enter; some heritage shrines charge a small fee for priority/special darshan, shoe storage, or camera permits.',
    popularity:
      'High local & cultural footfall—peaks during morning rituals, weekends, and major religious festivals.',
    getGuidesAndPrices: (currencyCode) =>
      `Optional temple/heritage guides or audio tours typically cost around ${formatUsdRange(8, 25, currencyCode)} per group. Always confirm rates before starting.`,
    rulesAndTips: [
      'Dress modestly (covered shoulders and knees); carry a light scarf if needed.',
      'No leather belts/bags or photography inside inner sanctums where prohibited.',
      'Store footwear at official stands rather than leaving them loose near crowds.',
    ],
  },
  fort: {
    importance:
      'Architectural and historical stronghold showcasing royal heritage, defensive engineering, and regional craftsmanship.',
    localAwareness:
      'Expect steep ramps, cobblestones, and strong midday sun. Decline unsolicited "VIP shortcut" guides at the parking lot and buy tickets only at official counters.',
    bestSeasonTime:
      'Cooler dry months (late autumn to early spring) and right at opening time (8:00 AM – 10:30 AM) or late afternoon golden hour.',
    ticketSummary:
      'Usually ticketed entry with tiered pricing (domestic vs. international visitor rates, student discounts, and optional composite heritage passes). Check the official counter or Google link below for exact live fares.',
    popularity:
      'Top-tier tourist landmark—heavy crowds between 11:00 AM and 3:30 PM on weekends and holidays.',
    getGuidesAndPrices: (currencyCode) =>
      `Audio guides typically cost ~${formatUsdRange(3, 8, currencyCode)}; government-licensed heritage guides generally range from ~${formatUsdRange(12, 35, currencyCode)} for a 1.5–2 hour tour depending on group size and language.`,
    rulesAndTips: [
      'Wear sturdy walking shoes with good grip for uneven stone steps.',
      'Carry water and sun protection; drones and tripods usually require advance permits.',
      'Verify official guide ID badges before hiring inside the entrance gate.',
    ],
  },
  nature: {
    importance:
      'Scenic natural landmark (lake, riverfront, park, or viewpoint) providing local recreation, ecology, and panoramic city or landscape views.',
    localAwareness:
      'Check local weather, water safety flags, or sunset timings before heading out; keep valuables zipped in busy promenades and avoid isolated paths after dark.',
    bestSeasonTime:
      'Sunrise or 1–2 hours before sunset for pleasant temperatures, reflections, and photography. Post-monsoon and spring seasons offer the greenest scenery.',
    ticketSummary:
      'Public riverfronts and parks are commonly free; managed botanical gardens, boat rides, or nature reserves charge modest entry or boating tickets.',
    popularity:
      'Popular with both local families and travelers, especially on evenings, weekends, and clear-weather holidays.',
    getGuidesAndPrices: (currencyCode) =>
      `Nature walks or guided boat/eco-tours generally range from ~${formatUsdRange(10, 30, currencyCode)} depending on duration and whether boat/shuttle transport is included.`,
    rulesAndTips: [
      'Do not litter or feed wildlife; carry a refillable water bottle.',
      'Use only licensed boats with life jackets on lakes and rivers.',
      'Check monsoon/wind advisories before visiting waterfalls, cliffs, or piers.',
    ],
  },
  museum: {
    importance:
      'Cultural and educational institution preserving regional art, science, artifacts, and curated history.',
    localAwareness:
      'Many museums close one fixed weekday (often Monday or Tuesday) and enforce timed-entry slots during peak tourist seasons.',
    bestSeasonTime:
      'Mid-morning or late afternoon on Tuesday–Thursday for quieter galleries; ideal year-round as an indoor escape from midday heat or rain.',
    ticketSummary:
      'Standard admission tickets (with reduced rates for students/seniors and separate passes for special exhibitions). Book online ahead when possible to skip ticket queues.',
    popularity:
      'High cultural interest—timed queues are common around midday and on rainy weekends.',
    getGuidesAndPrices: (currencyCode) =>
      `Museum audio guides usually cost ~${formatUsdRange(4, 10, currencyCode)}; private docent or small-group art/history tours typically run ~${formatUsdRange(20, 50, currencyCode)} per person.`,
    rulesAndTips: [
      'Large backpacks must usually be checked into lockers; flash photography is banned.',
      'Verify weekly closing days and last-entry cutoff times before traveling there.',
      'Keep tickets until exit in case multi-wing re-entry scans are required.',
    ],
  },
  local: {
    importance:
      'Lively local hub reflecting everyday neighborhood life, artisan crafts, street food, and urban culture.',
    localAwareness:
      'Confirm prices before buying at open markets, use official taxi/ride apps instead of street touts, and watch pockets in crowded lanes.',
    bestSeasonTime:
      'Late afternoon through evening (4:30 PM – 9:00 PM) when local stalls, cafes, and street lights come alive.',
    ticketSummary:
      'Open public access (free to walk and explore); budget only for food, shopping, or optional guided street-food walks.',
    popularity:
      'High local energy and authentic buzz—busiest in the evenings and on weekends.',
    getGuidesAndPrices: (currencyCode) =>
      `Local neighborhood walking tours or curated food walks typically cost ~${formatUsdRange(15, 40, currencyCode)} per person (often including sample tastings).`,
    rulesAndTips: [
      'Carry small cash denominations alongside contactless cards for street stalls.',
      'Ask politely before taking close-up photos of shopkeepers or locals.',
      'Eat at busy stalls where food is cooked fresh and piping hot.',
    ],
  },
};

function getRegionFoodAndCulture(locationLabel) {
  const loc = (locationLabel || '').toLowerCase();
  if (loc.includes('jaipur') || loc.includes('india') || loc.includes('delhi') || loc.includes('rajasthan')) {
    return 'Explore nearby local bazaars for pyaz kachori, dal baati churma, lassi in clay cups, masala chai, block-printed textiles, and evening folk performances.';
  }
  if (loc.includes('tokyo') || loc.includes('kyoto') || loc.includes('japan')) {
    return 'Look for nearby ramen alleys, matcha tea houses, taiyaki sweets, izakaya lanes, and traditional craft shops along surrounding side streets.';
  }
  if (loc.includes('paris') || loc.includes('france')) {
    return 'Stop by neighborhood boulangeries for fresh croissants, bistros along side streets, cheese & pastry shops, and evening riverside cafes.';
  }
  if (loc.includes('italy') || loc.includes('rome') || loc.includes('venice') || loc.includes('florence')) {
    return 'Enjoy local trattorias, artisanal gelato, espresso bars (standing at the counter), and historic piazzas around the landmark.';
  }
  if (loc.includes('bangkok') || loc.includes('thailand') || loc.includes('chiang mai')) {
    return 'Visit nearby night markets for pad thai, mango sticky rice, iced Thai tea, regional curries, and artisan market stalls.';
  }
  if (loc.includes('dubai') || loc.includes('uae') || loc.includes('oman') || loc.includes('muscat')) {
    return 'Try Arabic coffee with dates, fresh shawarma, grilled meats, spice souqs, and traditional waterfront courtyard cafes nearby.';
  }
  if (loc.includes('new york') || loc.includes('usa') || loc.includes('canada')) {
    return 'Explore nearby neighborhood diners, street food carts, specialty coffee shops, bakeries, and local arts districts.';
  }
  return `Explore surrounding local streets around ${locationLabel || 'this area'} for neighborhood cafes, regional street specialties, and traditional craft markets.`;
}

function extractHistoricalDates(text) {
  if (!text) return '';
  const centuryOrYearMatches = text.match(
    /\b(?:\d{1,2}(?:st|nd|rd|th)[- ]century|1[0-9]{3}|20[0-2][0-9]|[5-9][0-9]{2}\s?(?:AD|BC|CE|BCE)?)\b/gi,
  );
  if (!centuryOrYearMatches || centuryOrYearMatches.length === 0) return '';
  const unique = [...new Set(centuryOrYearMatches.map((m) => m.trim()))].slice(0, 5);
  return `Key historical periods / years noted in records: ${unique.join(', ')}. Check local noticeboards for seasonal festival or holiday dates.`;
}

const PLACE_DETAILS_CACHE = new Map();

export async function fetchPlaceDetailInfo(
  place,
  locationLabel,
  currencyCode = 'USD',
  signal,
) {
  const cacheKey = `${place.title.toLowerCase()}::${(locationLabel || '').toLowerCase()}::${currencyCode}`;
  if (PLACE_DETAILS_CACHE.has(cacheKey)) {
    return PLACE_DETAILS_CACHE.get(cacheKey);
  }
  const category = place.category || 'local';
  const profile = CATEGORY_PROFILES[category] || CATEGORY_PROFILES.local;

  let wikiExtract = '';
  let wikiDesc = place.description || '';
  let wikiUrl = '';
  let thumbnail = '';

  try {
    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        place.title.replace(/ /g, '_'),
      )}`,
      { signal },
    );
    if (summaryRes.ok) {
      const data = await summaryRes.json();
      if (data.extract) wikiExtract = data.extract;
      if (data.description) wikiDesc = data.description;
      if (data.content_urls?.desktop?.page) wikiUrl = data.content_urls.desktop.page;
      if (data.thumbnail?.source) thumbnail = data.thumbnail.source;
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  // Pull longer extract for richer History context if needed
  let extendedExtract = wikiExtract;
  if (!extendedExtract || extendedExtract.length < 320) {
    try {
      const qRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          place.title,
        )}&prop=extracts|pageimages&explaintext=1&exchars=1400&pithumbsize=500&format=json&origin=*`,
        { signal },
      );
      if (qRes.ok) {
        const qData = await qRes.json();
        const page = Object.values(qData?.query?.pages || {})[0];
        if (page?.extract && page.extract.length > extendedExtract.length) {
          extendedExtract = page.extract;
        }
        if (!thumbnail && page?.thumbnail?.source) {
          thumbnail = page.thumbnail.source;
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  const sentences = (extendedExtract || '')
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 15);

  const infoAboutIt =
    wikiExtract ||
    place.description ||
    `${place.title} is a notable visitor destination located in or near ${locationLabel}.`;

  const historyText =
    sentences.length >= 2
      ? sentences.slice(1, 4).join(' ')
      : `${place.title} reflects the cultural and architectural heritage of ${locationLabel}. Open the Wikipedia or Google links above for deep archival history.`;

  const extractedDates =
    extractHistoricalDates(extendedExtract) ||
    'Open year-round (exact founding dates and seasonal festival calendars vary—confirm current opening hours before visiting).';

  const coordText =
    place.lat != null && place.lon != null
      ? `Coordinates: ${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}`
      : '';
  const distText =
    place.distanceKm != null
      ? `${place.distanceKm.toFixed(1)} km from ${locationLabel.split(',')[0]}`
      : '';

  const locationDetail = [
    `${place.title}, located in/near ${locationLabel}.`,
    distText,
    coordText,
  ]
    .filter(Boolean)
    .join(' · ');

  const importanceText = wikiDesc
    ? `${wikiDesc}. ${profile.importance}`
    : profile.importance;

  const detailObj = {
    title: place.title,
    thumbnail,
    wikiUrl,
    importance: importanceText,
    location: locationDetail,
    localAwareness: profile.localAwareness,
    information: infoAboutIt,
    dates: extractedDates,
    bestSeasonsOrDay: profile.bestSeasonTime,
    ticketSummary: profile.ticketSummary,
    history: historyText,
    popularity: profile.popularity,
    nearbyFoodAndCulture: getRegionFoodAndCulture(locationLabel),
    guidesAndPrices: profile.getGuidesAndPrices(currencyCode),
    rulesAndTips: profile.rulesAndTips,
  };
  PLACE_DETAILS_CACHE.set(cacheKey, detailObj);
  return detailObj;
}
