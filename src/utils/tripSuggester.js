import { geocodePlaceOrAddress } from './travelGuide.js';
import { fetchNearbyTouristPlaces } from './nearbyPlaces.js';
import { fetchNearbyFood, fetchNearbyStays } from './nearbyStaysAndFood.js';
import {
  buildFullTripGoogleMapsUrl,
  createEmptyStop,
  getLegKey,
  getOrderedNodes,
} from './tripsStorage.js';

const CURATED_DESTINATION_HUBS = {
  jaipur: {
    places: [
      { name: 'Hawa Mahal', notes: 'Iconic Palace of Winds; best morning light before 10:00 AM.' },
      { name: 'City Palace, Jaipur', notes: 'Royal courtyards, Peacock Gate & museum galleries.' },
      { name: 'Jantar Mantar, Jaipur', notes: 'UNESCO astronomical observatory beside City Palace.' },
      { name: 'Jal Mahal Viewpoint', notes: 'Lakeside palace promenade along Amer Road.' },
      { name: 'Amber Fort', notes: 'Hilltop sandstone fortress & Sheesh Mahal.' },
      { name: 'Albert Hall Museum', notes: 'Indo-Saracenic architecture & illuminated facade.' },
      { name: 'Nahargarh Fort', notes: 'Panoramic Aravalli sunset point over the Pink City.' },
      { name: 'Patrika Gate', notes: 'Vibrant painted arches & photo stop near Jawahar Circle.' },
    ],
    foods: ['Laxmi Mishthan Bhandar (LMB), Johari Bazaar', 'Chokhi Dhani / Rajasthani Thali Kitchen', 'Masala Chowk Open-Air Food Court'],
    stays: ['MI Road Heritage Stay Hotel', 'Bani Park Boutique Haveli'],
  },
  goa: {
    places: [
      { name: 'Fort Aguada & Sinquerim Beach', notes: '17th-century Portuguese lighthouse overlooking the Arabian Sea.' },
      { name: 'Calangute & Baga Coastal Stretch', notes: 'Lively shoreline walk and beachfront shacks.' },
      { name: 'Chapora Fort Sunset Cliff', notes: 'Scenic ridge trail above Vagator Beach.' },
      { name: 'Fontainhas Latin Quarter, Panaji', notes: 'Pastel Portuguese lanes, bakeries & heritage chapels.' },
      { name: 'Basilica of Bom Jesus, Old Goa', notes: 'UNESCO baroque cathedral & historic cloisters.' },
      { name: 'Dona Paula Bay Jetty', notes: 'Mormugao bay cliff viewpoint & sea breeze promenade.' },
      { name: 'Palolem Crescent Beach (South Goa)', notes: 'Calm cove waters & palm-fringed shoreline.' },
    ],
    foods: ['Panaji Fish Curry & Konkan Kitchen', 'Anjuna Cliffside Cafe', 'Mapusa Spice Market & Bakery'],
    stays: ['Candolim Beach Resort', 'Panaji Riverfront Boutique Inn'],
  },
  mumbai: {
    places: [
      { name: 'Gateway of India & Apollo Bunder', notes: 'Waterfront stone arch beside Mumbai Harbour.' },
      { name: 'Colaba Causeway & Kala Ghoda Art Precinct', notes: 'Victorian galleries, bookshops & heritage walk.' },
      { name: 'Marine Drive & Girgaon Chowpatty', notes: 'Queen’s Necklace seafront promenade at golden hour.' },
      { name: 'Chhatrapati Shivaji Maharaj Vastu Sangrahalaya', notes: 'Grand domed heritage museum.' },
      { name: 'Haji Ali Dargah Causeway', notes: 'Tidal stone walkway into the sea.' },
      { name: 'Bandra-Worli Sea Link Promenade & Bandstand', notes: 'Breezy Arabian Sea sunset viewpoint.' },
    ],
    foods: ['Leopold Cafe / Britannia Parsi Kitchen, Fort', 'Mohammed Ali Road / Chowpatty Street Eats', 'Bandra Pali Hill Bistro'],
    stays: ['Colaba Heritage Inn', 'Bandra West Coastal Stay'],
  },
  pune: {
    places: [
      { name: 'Shaniwar Wada Fortification', notes: 'Historic Maratha Peshwa citadel in Old Pune.' },
      { name: 'Dagdusheth Halwai Ganpati Temple', notes: 'Renowned temple complex in Budhwar Peth.' },
      { name: 'Aga Khan Palace', notes: 'Spacious riverside memorial & gardens in Kalyani Nagar.' },
      { name: 'Sinhagad Fort Ridge', notes: 'Hilltop trek & panoramic Sahyadri valley views.' },
      { name: 'Parvati Hill & Peshwe Museum', notes: 'Easy morning climb with city skyline views.' },
      { name: 'Khadakwasla Dam Backwaters', notes: 'Scenic lakeside evening breeze spot.' },
    ],
    foods: ['FC Road Vaishali / Goodluck Cafe', 'Sadashiv Peth Traditional Maharashtrian Thali', 'Koregaon Park Garden Bistro'],
    stays: ['Shivajinagar Central Hotel', 'Koregaon Park Leafy Retreat'],
  },
  delhi: {
    places: [
      { name: 'Red Fort (Lal Qila)', notes: 'Mughal sandstone ramparts & Lahore Gate.' },
      { name: 'Humayun’s Tomb', notes: 'Symmetrical charbagh gardens & UNESCO heritage.' },
      { name: 'India Gate & Kartavya Path', notes: 'Ceremonial boulevard stroll & war memorial.' },
      { name: 'Qutub Minar Complex', notes: 'Towering fluted minaret & Iron Pillar in Mehrauli.' },
      { name: 'Lotus Temple', notes: 'Tranquil marble flower-shaped meditation hall.' },
      { name: 'Connaught Place & Janpath Market', notes: 'Colonnaded shopping circle & central hub.' },
    ],
    foods: ['Chandni Chowk Karim’s / Paranthe Wali Gali', 'Connaught Place Heritage Dining', 'Dilli Haat Cultural Craft & Food Plaza'],
    stays: ['Connaught Place Central Stay', 'South Delhi Boutique Suites'],
  },
  manali: {
    places: [
      { name: 'Hadimba Devi Cedar Temple', notes: 'Ancient wooden pagoda in Dhungri deodar forest.' },
      { name: 'Old Manali Cafe Lane & Manu Temple', notes: 'Riverside wooden bridges and mountain bakeries.' },
      { name: 'Vashisht Hot Springs', notes: 'Stone temple complex above the Beas valley.' },
      { name: 'Solang Valley Ridge & Ropeway', notes: 'Alpine meadow, snow sports & glacier views.' },
      { name: 'Atal Tunnel & Sissu Waterfall', notes: 'High-altitude Himalayan Lahaul valley drive.' },
      { name: 'Mall Road Tibetan Monastery', notes: 'Handicrafts, woollens & evening stroll.' },
    ],
    foods: ['Old Manali Wood-Fired Trout & Cafe', 'Mall Road Himachali Siddu & Momos', 'Solang Trailside Chai & Maggi Stop'],
    stays: ['Old Manali Pinewood Chalet', 'Beas Riverside Mountain Lodge'],
  },
  agra: {
    places: [
      { name: 'Taj Mahal (Sunrise Entry)', notes: 'Arrive early at East/West Gate for serene marble reflections.' },
      { name: 'Agra Fort', notes: 'Diwan-i-Aam & Musamman Burj overlooking the Yamuna.' },
      { name: 'Itmad-ud-Daulah (Baby Taj)', notes: 'Intricate pietra dura marble mausoleum.' },
      { name: 'Mehtab Bagh Sunset Point', notes: 'Direct riverfront axis view of the Taj Mahal.' },
      { name: 'Fatehpur Sikri Courtyard', notes: 'Buland Darwaza & red sandstone Mughal capital (day excursion).' },
    ],
    foods: ['Sadar Bazaar Petha & Chaat Street', 'Taj Ganj Rooftop Mughlai Kitchen'],
    stays: ['Taj East Gate Garden Hotel', 'Fatehabad Road Stay'],
  },
  udaipur: {
    places: [
      { name: 'City Palace overlooking Lake Pichola', notes: 'Sprawling hilltop palace complex & Crystal Gallery.' },
      { name: 'Jagdish Temple & Old City Bazaars', notes: 'Carved Indo-Aryan temple steps & miniature art shops.' },
      { name: 'Ambrai Ghat Waterfront', notes: 'Classic reflection photographs of Lake Palace.' },
      { name: 'Saheliyon-ki-Bari', notes: 'Historic lotus pools, marble fountains & lush courtyards.' },
      { name: 'Fateh Sagar Lake Promenade & Sajjangarh Monsoon Palace', notes: 'Sunset lake drive and hilltop vista.' },
    ],
    foods: ['Ambrai Lakeside Mewari Thali', 'Lal Ghat Rooftop Cafe', 'Chetak Circle Dal Baati Spot'],
    stays: ['Pichola Waterfront Haveli', 'Fateh Sagar Heritage Stay'],
  },
  varanasi: {
    places: [
      { name: 'Dashashwamedh Ghat & Morning Boat Ride', notes: 'Dawn rowboat past sacred riverfront ghats.' },
      { name: 'Kashi Vishwanath Corridor', notes: 'Historic stone spire temple lanes.' },
      { name: 'Assi Ghat Cultural Walk', notes: 'Subah-e-Banaras riverside steps & book cafes.' },
      { name: 'Sarnath Dhamek Stupa', notes: 'Quiet Buddhist archaeological gardens 10 km north.' },
      { name: 'Ramnagar Fort across the Ganga', notes: 'Sandstone riverfront palace & vintage museum.' },
    ],
    foods: ['Godowlia Kachori Sabzi & Malaiyyo', 'Assi Ghat Lemon Ginger Chai & Lassi'],
    stays: ['Assi Ghat Heritage Guesthouse', 'Cantt Station Boutique Hotel'],
  },
  tokyo: {
    places: [
      { name: 'Senso-ji Temple & Nakamise Street', notes: 'Tokyo’s oldest Buddhist temple in Asakusa.' },
      { name: 'Ueno Park & Tokyo National Museum', notes: 'Cherry tree avenues & cultural museums.' },
      { name: 'Meiji Jingu Forest Shrine & Harajuku', notes: 'Torii gate forest beside Takeshita Street.' },
      { name: 'Shibuya Crossing & Shibuya Sky', notes: 'Iconic scramble intersection & city observatory.' },
      { name: 'Imperial Palace East Gardens', notes: 'Stone moats & peaceful central Edo ruins.' },
    ],
    foods: ['Tsukiji Outer Market Sushi & Street Skewers', 'Ueno Ameyoko Alley Ramen', 'Shinjuku Omoide Yokocho Izakaya'],
    stays: ['Marunouchi Tokyo Station Hotel', 'Shinjuku West Transit Stay'],
  },
  paris: {
    places: [
      { name: 'Eiffel Tower & Champ de Mars', notes: 'Morning riverside views along the Seine.' },
      { name: 'Louvre Museum & Tuileries Garden', notes: 'Glass Pyramid courtyard & historic avenues.' },
      { name: 'Ile de la Cite & Notre-Dame Promenade', notes: 'Seine bridges and Gothic island heritage.' },
      { name: 'Montmartre & Sacre-Coeur Basilica', notes: 'Hilltop artists square & sunset steps.' },
      { name: 'Champs-Elysees & Arc de Triomphe', notes: 'Grand vista down the western boulevard.' },
    ],
    foods: ['Le Marais Artisan Boulangerie & Coffee', 'Saint-Germain Bistro Lunch', 'Montmartre Creperie Dinner'],
    stays: ['Left Bank Quarter Hotel', 'Opera Central Boutique Stay'],
  },
  dubai: {
    places: [
      { name: 'Al Fahidi Historical Neighbourhood & Creek Abra', notes: 'Wind-tower alleys & wooden creek crossing.' },
      { name: 'Museum of the Future & Downtown Boulevard', notes: 'Calligraphy torus facade & skyline walk.' },
      { name: 'Dubai Mall & Burj Khalifa Waterfront', notes: 'Evening fountain choreography & tower deck.' },
      { name: 'Jumeirah Public Beach & Madinat Souk', notes: 'Lagoon walkways facing Burj Al Arab.' },
      { name: 'Dubai Marina Walk & Bluewaters', notes: 'Canal promenade and coastal lights.' },
    ],
    foods: ['Al Seef Emirati Heritage Kitchen', 'Downtown Fountain Terrace Cafe', 'Jumeirah Coastal Grill'],
    stays: ['Downtown Boulevard Hotel', 'Al Seef Creekside Stay'],
  },
  london: {
    places: [
      { name: 'Westminster Abbey, Big Ben & South Bank', notes: 'Classic Thames walk over Westminster Bridge.' },
      { name: 'Buckingham Palace & St James’s Park', notes: 'Tree-lined royal mall & lake bridge.' },
      { name: 'British Museum (Bloomsbury)', notes: 'Great Court architecture & world antiquities.' },
      { name: 'Tower of London & Tower Bridge', notes: 'Riverside medieval fortress & bascule towers.' },
      { name: 'Covent Garden & Trafalgar Square', notes: 'Street performers, market hall & piazza.' },
    ],
    foods: ['Borough Market Artisanal Food Hall', 'Covent Garden Tearoom & Scones', 'Soho Dinner Bistros'],
    stays: ['South Bank Thames Stay', 'Bloomsbury Central Hotel'],
  },
  singapore: {
    places: [
      { name: 'Marina Bay Sands Waterfront & Merlion Park', notes: 'Harbour promenade linking Esplanade & Helix Bridge.' },
      { name: 'Gardens by the Bay (Supertree Grove)', notes: 'Flower Dome & evening Garden Rhapsody lights.' },
      { name: 'Chinatown Buddha Tooth Relic Temple', notes: 'Shophouse lanes & heritage market.' },
      { name: 'Little India Tekka Lanes', notes: 'Colourful murals, spice stalls & temples.' },
      { name: 'Jewel Changi Rain Vortex', notes: 'Lush indoor waterfall dome & canopy bridge.' },
    ],
    foods: ['Maxwell Food Centre Chicken Rice', 'Lau Pa Sat Satay Evening Stalls', 'Tiong Bahru Kopi & Kaya Toast'],
    stays: ['Clarke Quay Riverside Hotel', 'Bugis Heritage Stay'],
  },
};

function haversineKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toIsoDateLocal(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${dy}`;
}

export function getDefaultSuggestionDates() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime());
  end.setDate(end.getDate() + 1);
  return {
    startDate: toIsoDateLocal(start),
    startTime: '08:00',
    endDate: toIsoDateLocal(end),
    endTime: '20:00',
  };
}

function enumerateDatesInclusive(startDateStr, endDateStr) {
  const fallback = getDefaultSuggestionDates();
  const sStr = startDateStr || fallback.startDate;
  const eStr = endDateStr && endDateStr >= sStr ? endDateStr : sStr;
  const startDt = new Date(`${sStr}T00:00:00`);
  const endDt = new Date(`${eStr}T00:00:00`);
  if (Number.isNaN(startDt.getTime()) || Number.isNaN(endDt.getTime())) {
    return [sStr];
  }
  const days = [];
  const cursor = new Date(startDt.getTime());
  while (cursor <= endDt && days.length < 10) {
    days.push(toIsoDateLocal(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days.length > 0 ? days : [sStr];
}

function parseMinutes(hhmm, fallbackMinutes = 8 * 60) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return fallbackMinutes;
  const [h, m] = hhmm.split(':').map(Number);
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

function formatMinutes(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function findCuratedHub(queryText) {
  const lower = String(queryText || '').trim().toLowerCase();
  if (!lower) return null;
  for (const [key, value] of Object.entries(CURATED_DESTINATION_HUBS)) {
    if (lower.includes(key)) return value;
  }
  return null;
}

function buildGenericFallbackPlaces(destShort) {
  return [
    {
      name: `${destShort} Old City & Heritage Quarter`,
      notes: 'Explore central historic lanes, main squares, and architecture.',
    },
    {
      name: `${destShort} Famous Temple / Cultural Monument`,
      notes: 'Signature spiritual and architectural landmark.',
    },
    {
      name: `${destShort} Scenic Lakefront / Hill Viewpoint`,
      notes: 'Best open sky panorama and relaxing walk.',
    },
    {
      name: `${destShort} Main Museum & Art Gallery`,
      notes: 'Regional culture, local stories, and crafts showcase.',
    },
    {
      name: `${destShort} Central Market & Local Bazaar`,
      notes: 'Lively evening street walk for souvenirs and local treats.',
    },
    {
      name: `${destShort} Botanical Garden / Riverside Park`,
      notes: 'Calm green stretch ideal for a leisurely stroll.',
    },
  ];
}

function pickMainTransitRecommendation(distanceKm, startLabel, destLabel, preference) {
  const pref = preference && preference !== 'smart' ? preference : '';
  const distText = typeof distanceKm === 'number' ? `(~${Math.round(distanceKm)} km) ` : '';

  if (pref) {
    return {
      transport: pref,
      directions: `Travel from ${startLabel} to ${destLabel} ${distText}via your preferred ${pref} route. Arrive early to keep your sightseeing schedule relaxed.`,
    };
  }

  if (typeof distanceKm === 'number' && distanceKm >= 650) {
    return {
      transport: 'Aeroplane + Cab / Metro',
      directions: `Fastest long-haul route (${Math.round(distanceKm)} km): take a morning flight toward ${destLabel} airport, then transfer by airport metro or pre-booked cab into the city center.`,
    };
  }
  if (typeof distanceKm === 'number' && distanceKm >= 130) {
    return {
      transport: 'General Train / Car / Express Bus',
      directions: `Intercity highway / rail corridor (${Math.round(distanceKm)} km) from ${startLabel} to ${destLabel}. Morning Express Train or AC Cab keeps arrival right inside your trip window.`,
    };
  }
  if (typeof distanceKm === 'number' && distanceKm >= 20) {
    return {
      transport: 'Car / Bus / Local Train',
      directions: `Short regional trip (${Math.round(distanceKm)} km) from ${startLabel} to ${destLabel}. Direct highway drive, state express bus, or suburban rail gets you there smoothly.`,
    };
  }
  return {
    transport: 'Auto / Cab / Metro',
    directions: `Local hop from ${startLabel} to ${destLabel} — take direct Metro, shared Auto, or Cab along the main city avenue.`,
  };
}

function pickLocalHopMode(preference) {
  if (preference === 'Aeroplane') return 'Cab / Metro';
  if (preference === 'General Train') return 'Auto / Metro / Walk';
  if (preference && preference !== 'smart') return preference;
  return 'Auto / Cab / Walk';
}

/**
 * Generates a full time-and-date-adjusted trip roadmap compatible with MakeTripPage & MyTripsPage,
 * complete with discovered tourist places, timed Food Breaks, Rest Breaks, transport legs, and Maps URLs.
 */
export async function generateSuggestedTrip({
  startLocation = '',
  endLocation = '',
  startDate = '',
  startTime = '08:00',
  endDate = '',
  endTime = '20:00',
  dailyHoursLimit = 10,
  transportPreference = 'smart',
  signal,
}) {
  const cleanStart = (startLocation || '').trim() || 'My Current Location';
  const cleanEnd = (endLocation || '').trim();
  if (!cleanEnd) {
    throw new Error('Please enter the destination place you want to visit.');
  }

  const isStartCurrentLoc = /^(my |your )?current location$/i.test(cleanStart);
  const [startGeoRes, endGeoRes] = await Promise.allSettled([
    isStartCurrentLoc ? Promise.resolve(null) : geocodePlaceOrAddress(cleanStart, signal),
    geocodePlaceOrAddress(cleanEnd, signal),
  ]);

  const startGeo = startGeoRes.status === 'fulfilled' ? startGeoRes.value : null;
  const endGeo = endGeoRes.status === 'fulfilled' ? endGeoRes.value : null;

  const startLabel = startGeo?.label || cleanStart;
  const endLabel = endGeo?.label || cleanEnd;
  const endShort = endLabel.split(',')[0].trim();
  const startShort = startLabel.split(',')[0].trim();

  const distanceKm =
    startGeo && endGeo ? haversineKm(startGeo.lat, startGeo.lon, endGeo.lat, endGeo.lon) : null;

  // Fetch live tourist spots, nearby food spots & nearby stays when end coordinates exist
  let livePlaces = [];
  let liveFoods = [];
  let liveStays = [];

  if (endGeo?.lat != null && endGeo?.lon != null) {
    const [placesR, foodsR, staysR] = await Promise.allSettled([
      fetchNearbyTouristPlaces(endGeo.lat, endGeo.lon, endLabel, signal),
      fetchNearbyFood({ title: endShort, lat: endGeo.lat, lon: endGeo.lon }, endLabel, signal),
      fetchNearbyStays({ title: endShort, lat: endGeo.lat, lon: endGeo.lon }, endLabel, signal),
    ]);
    if (placesR.status === 'fulfilled' && Array.isArray(placesR.value)) {
      livePlaces = placesR.value;
    }
    if (foodsR.status === 'fulfilled' && Array.isArray(foodsR.value)) {
      liveFoods = foodsR.value;
    }
    if (staysR.status === 'fulfilled' && Array.isArray(staysR.value)) {
      liveStays = staysR.value;
    }
  }

  const curated = findCuratedHub(`${cleanEnd} ${endLabel}`);
  const seenNames = new Set();
  const visitingPool = [];

  const pushUniquePlace = (name, notes = '') => {
    const clean = String(name || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenNames.has(key) || key === endShort.toLowerCase() || key === startShort.toLowerCase()) {
      return;
    }
    seenNames.add(key);
    visitingPool.push({ name: clean, notes });
  };

  if (curated?.places) {
    for (const p of curated.places) pushUniquePlace(p.name, p.notes);
  }
  for (const p of livePlaces) {
    pushUniquePlace(
      p.title,
      p.description
        ? `${p.description}${typeof p.distanceKm === 'number' ? ` (${p.distanceKm.toFixed(1)} km from center)` : ''}`
        : `Discover ${p.title} around ${endShort}.`,
    );
  }
  for (const g of buildGenericFallbackPlaces(endShort)) {
    if (visitingPool.length >= 12) break;
    pushUniquePlace(g.name, g.notes);
  }

  const foodPool = [
    ...liveFoods.map((f) => f.title).filter(Boolean),
    ...(curated?.foods || []),
    `${endShort} Central Cafe & Breakfast Junction`,
    `${endShort} Traditional Local Cuisine Kitchen`,
    `${endShort} Night Market & Dinner Promenade`,
  ];
  const stayPool = [
    ...liveStays.map((s) => s.title).filter(Boolean),
    ...(curated?.stays || []),
    `${endShort} Central Stay / Lounge Rest Point`,
    `${endShort} Heritage Comfort Hotel`,
  ];

  const dates = enumerateDatesInclusive(startDate, endDate);
  const numDays = dates.length;
  const clampedHoursPerDay = Math.max(3, Math.min(16, Number(dailyHoursLimit) || 10));
  const reqStartMin = parseMinutes(startTime, 8 * 60);
  const reqEndMin = parseMinutes(endTime, 20 * 60);

  // Estimate arrival delay on Day 1 if intercity travel takes time
  const transitHoursEstimate =
    typeof distanceKm === 'number'
      ? distanceKm >= 650
        ? 3.0
        : distanceKm >= 140
          ? Math.min(4.5, Math.max(1.5, distanceKm / 65))
          : distanceKm >= 25
            ? Math.max(0.75, distanceKm / 40)
            : 0.35
      : 0.75;

  const visitingPlaces = [];
  let placeCursor = 0;
  let foodCursor = 0;
  let stayCursor = 0;

  for (let dIdx = 0; dIdx < numDays; dIdx += 1) {
    const dateStr = dates[dIdx];
    const isFirstDay = dIdx === 0;
    const isLastDay = dIdx === numDays - 1;

    let dayBeginMin = isFirstDay ? reqStartMin + Math.round(transitHoursEstimate * 60) : 8 * 60 + 30;
    dayBeginMin = Math.min(dayBeginMin, 17 * 60);

    const maxByDailyLimit = (isFirstDay ? reqStartMin : 8 * 60) + clampedHoursPerDay * 60;
    const dayCeilingMin = isLastDay
      ? Math.min(reqEndMin > dayBeginMin + 60 ? reqEndMin : dayBeginMin + clampedHoursPerDay * 60, maxByDailyLimit)
      : Math.min(21 * 60 + 30, maxByDailyLimit);

    const activeDayMinutes = Math.max(90, dayCeilingMin - dayBeginMin);

    // Determine how many visiting stops fit comfortably inside activeDayMinutes alongside breaks
    const reserveBreakMinutes =
      activeDayMinutes >= 360 ? 150 : activeDayMinutes >= 180 ? 60 : 0;
    const visitMinutesBudget = Math.max(75, activeDayMinutes - reserveBreakMinutes);
    const stopsTodayCount = Math.min(
      Math.max(1, Math.floor(visitMinutesBudget / 95)),
      visitingPool.length - placeCursor,
    );

    const slotEvents = [];
    // Allocate sightseeing slots evenly across the available window
    const stepGap = Math.max(
      60,
      Math.floor(activeDayMinutes / Math.max(1, stopsTodayCount + (activeDayMinutes >= 300 ? 2 : 1))),
    );

    let cursorMin = dayBeginMin;
    let addedLunch = false;
    let addedRest = false;

    for (let s = 0; s < stopsTodayCount; s += 1) {
      const candidate = visitingPool[placeCursor];
      if (!candidate) break;
      placeCursor += 1;

      if (!addedLunch && activeDayMinutes >= 220 && cursorMin >= 12 * 60 && cursorMin <= 14 * 60 + 30) {
        const foodName = foodPool[foodCursor % foodPool.length];
        foodCursor += 1;
        slotEvents.push({
          ...createEmptyStop(foodName, 'food'),
          date: dateStr,
          time: formatMinutes(cursorMin),
          notes: `Scheduled Food Break (${endShort} lunch & hydration ~50 mins).`,
        });
        cursorMin += 60;
        addedLunch = true;
      }

      if (cursorMin < dayCeilingMin - 30) {
        slotEvents.push({
          ...createEmptyStop(candidate.name, 'visiting'),
          date: dateStr,
          time: formatMinutes(cursorMin),
          notes: candidate.notes || `Suggested highlight stop in ${endShort}.`,
        });
        cursorMin += Math.min(115, stepGap);
      }

      if (
        !addedRest &&
        activeDayMinutes >= 360 &&
        s === Math.floor(stopsTodayCount / 2) &&
        cursorMin >= 14 * 60 &&
        cursorMin <= 17 * 60 + 30 &&
        cursorMin < dayCeilingMin - 60
      ) {
        const restName = stayPool[stayCursor % stayPool.length];
        stayCursor += 1;
        slotEvents.push({
          ...createEmptyStop(restName, 'rest'),
          date: dateStr,
          time: formatMinutes(cursorMin),
          notes: 'Afternoon rest, freshen-up & recharge break (40-50 mins).',
        });
        cursorMin += 50;
        addedRest = true;
      }
    }

    // Ensure at least one food break on substantial single-day trips if time window missed midday
    if (!addedLunch && activeDayMinutes >= 240 && slotEvents.length > 0) {
      const midTime = Math.min(dayCeilingMin - 45, dayBeginMin + Math.floor(activeDayMinutes * 0.45));
      const foodName = foodPool[foodCursor % foodPool.length];
      foodCursor += 1;
      slotEvents.push({
        ...createEmptyStop(foodName, 'food'),
        date: dateStr,
        time: formatMinutes(midTime),
        notes: `Timed Food Break around ${endShort} (~45 mins).`,
      });
    }

    // Multi-day evening dinner + overnight rest break at the end of Day 1..N-1
    if (!isLastDay) {
      const dinnerTime = Math.min(20 * 60 + 15, dayCeilingMin - 45);
      const dinnerName = foodPool[(foodCursor + 1) % foodPool.length];
      foodCursor += 1;
      slotEvents.push({
        ...createEmptyStop(dinnerName, 'food'),
        date: dateStr,
        time: formatMinutes(dinnerTime),
        notes: `Evening Dinner Break — Day ${dIdx + 1} wrap-up.`,
      });

      const restNightTime = Math.min(21 * 60 + 30, dayCeilingMin);
      const stayName = stayPool[stayCursor % stayPool.length];
      stayCursor += 1;
      slotEvents.push({
        ...createEmptyStop(stayName, 'rest'),
        date: dateStr,
        time: formatMinutes(restNightTime),
        notes: `Overnight Rest & Hotel Check-in for Day ${dIdx + 1}.`,
      });
    }

    slotEvents.sort((a, b) => a.time.localeCompare(b.time));
    visitingPlaces.push(...slotEvents);
  }

  // Last destination node anchored cleanly at final date + endTime (or end of schedule)
  const finalStopName =
    endShort.toLowerCase() === startShort.toLowerCase()
      ? `${endShort} Grand Finale Viewpoint`
      : endLabel;

  const nowIso = new Date().toISOString();
  const baseTrip = {
    id: `trip-suggested-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${startShort} to ${endShort} (${numDays}D Smart Roadmap)`,
    start: {
      id: 'start',
      name: startLabel,
      date: dates[0],
      time: startTime || '08:00',
      notes: `Departure from ${startLabel}${typeof distanceKm === 'number' ? ` · ~${Math.round(distanceKm)} km route` : ''}.`,
      checked: false,
    },
    visitingPlaces,
    end: {
      id: 'end',
      name: finalStopName,
      date: dates[dates.length - 1],
      time: endTime || '20:00',
      notes: `Trip completion in ${endLabel} within your scheduled date & time limit.`,
      checked: false,
    },
    legs: {},
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Fill every leg with smart transport + concrete route notes
  const ordered = getOrderedNodes(baseTrip);
  const mainTransit = pickMainTransitRecommendation(
    distanceKm,
    startShort,
    endShort,
    transportPreference,
  );
  const localMode = pickLocalHopMode(transportPreference);

  for (let i = 0; i < ordered.length - 1; i += 1) {
    const curr = ordered[i];
    const next = ordered[i + 1];
    const key = getLegKey(curr.id, next.id);
    if (i === 0) {
      baseTrip.legs[key] = mainTransit;
    } else if (next.kind === 'food' || next.kind === 'rest') {
      baseTrip.legs[key] = {
        transport: 'Walk / Auto',
        directions: `Short local hop from ${curr.name || curr.label} to ${next.name || next.label} for your timed ${next.kind} break.`,
      };
    } else {
      baseTrip.legs[key] = {
        transport: localMode,
        directions: `Head directly from ${curr.name || curr.label} to ${next.name || next.label} around ${next.time || 'scheduled time'}.`,
      };
    }
  }

  return {
    trip: baseTrip,
    meta: {
      startLabel,
      endLabel,
      distanceKm: typeof distanceKm === 'number' ? Math.round(distanceKm) : null,
      daysCount: numDays,
      dailyHoursLimit: clampedHoursPerDay,
      visitingCount: visitingPlaces.filter((v) => v.kind === 'visiting').length,
      foodCount: visitingPlaces.filter((v) => v.kind === 'food').length,
      restCount: visitingPlaces.filter((v) => v.kind === 'rest').length,
      usedLivePlaces: livePlaces.length,
      googleMapsDirUrl: buildFullTripGoogleMapsUrl(baseTrip),
    },
  };
}

/**
 * Builds an embeddable Google Maps iframe URL for any full trip corridor or focused stop.
 */
export function buildTripGoogleMapsEmbedUrl(trip, focusStopName = '', mapMode = 'm') {
  const nodes = getOrderedNodes(trip)
    .map((n) => n.name.trim())
    .filter((n) => n && !/^(my |your )?current location$/i.test(n));

  const tParam = mapMode === 'k' ? 'k' : 'm';

  if (focusStopName && focusStopName.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(focusStopName.trim())}&t=${tParam}&z=14&ie=UTF8&iwloc=&output=embed`;
  }

  if (nodes.length >= 2) {
    const origin = nodes[0];
    const dest = nodes[nodes.length - 1];
    // Include intermediate visiting stops as +to: clauses when supported by saddr/daddr
    const mids = nodes.slice(1, -1).slice(0, 4);
    const daddrChain = [...mids, dest].join(' to:');
    return `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(daddrChain)}&t=${tParam}&output=embed`;
  }

  if (nodes.length === 1) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(nodes[0])}&t=${tParam}&z=13&ie=UTF8&iwloc=&output=embed`;
  }

  return `https://maps.google.com/maps?q=India&t=${tParam}&z=5&output=embed`;
}
