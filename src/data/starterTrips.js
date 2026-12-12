export const STARTER_TRIPS = [
  {
    id: 'trip-starter-jaipur',
    title: 'Jaipur Royal Heritage Way',
    start: {
      id: 'start',
      name: 'Jaipur Junction',
      date: '2026-12-15',
      time: '08:00',
      notes: 'Meet outside main station gate with light daypack.',
      checked: false,
    },
    visitingPlaces: [
      {
        id: 'vp-jaipur-1',
        name: 'Hawa Mahal',
        date: '2026-12-15',
        time: '09:00',
        notes: 'Early morning photos before Badi Chaupar traffic.',
        checked: false,
      },
      {
        id: 'vp-jaipur-2',
        name: 'City Palace, Jaipur',
        date: '2026-12-15',
        time: '11:00',
        notes: 'Explore Mubarak Mahal and Peacock Gate.',
        checked: false,
      },
      {
        id: 'vp-jaipur-3',
        name: 'Amber Fort',
        date: '2026-12-16',
        time: '08:30',
        notes: 'Sheesh Mahal and ramparts overlooking Maota Lake.',
        checked: false,
      },
    ],
    end: {
      id: 'end',
      name: 'Nahargarh Fort',
      date: '2026-12-16',
      time: '17:30',
      notes: 'Finish with panoramic sunset over Jaipur.',
      checked: false,
    },
    legs: {
      'start__vp-jaipur-1': {
        transport: 'Metro + Auto',
        directions: 'Take Jaipur Metro from Railway Station to Badi Chaupar, then 3 min walk.',
      },
      'vp-jaipur-1__vp-jaipur-2': {
        transport: 'Walk',
        directions: 'Walk 600 m west through Sireh Deori Bazaar straight to City Palace gate.',
      },
      'vp-jaipur-2__vp-jaipur-3': {
        transport: 'Bus / Cab',
        directions: 'Head north on Amer Road past Jal Mahal (25 mins).',
      },
      'vp-jaipur-3__end': {
        transport: 'Car / Auto',
        directions: 'Take the hillside forest road up from Amber toward Nahargarh ridge.',
      },
    },
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'trip-starter-tokyo',
    title: 'Tokyo Classic East-to-West Way',
    start: {
      id: 'start',
      name: 'Tokyo Station',
      date: '2026-12-20',
      time: '08:30',
      notes: 'Grab IC transit card and coffee at Marunouchi exit.',
      checked: false,
    },
    visitingPlaces: [
      {
        id: 'vp-tokyo-1',
        name: 'Senso-ji Temple',
        date: '2026-12-20',
        time: '09:30',
        notes: 'Walk through Kaminarimon Gate and Nakamise street.',
        checked: false,
      },
      {
        id: 'vp-tokyo-2',
        name: 'Ueno Park',
        date: '2026-12-20',
        time: '12:30',
        notes: 'Shinobazu Pond stroll and lunch near Ameyoko.',
        checked: false,
      },
    ],
    end: {
      id: 'end',
      name: 'Shibuya Crossing',
      date: '2026-12-20',
      time: '18:00',
      notes: 'Evening lights and Shibuya Sky viewpoint.',
      checked: false,
    },
    legs: {
      'start__vp-tokyo-1': {
        transport: 'Local Train + Metro',
        directions: 'JR Yamanote to Kanda, transfer to Ginza Line directly to Asakusa.',
      },
      'vp-tokyo-1__vp-tokyo-2': {
        transport: 'Metro',
        directions: 'Ginza Line 3 stops from Asakusa to Ueno Station.',
      },
      'vp-tokyo-2__end': {
        transport: 'Local Train',
        directions: 'Board JR Yamanote Line outer loop from Ueno to Shibuya (28 mins).',
      },
    },
    createdAt: '2026-12-03T10:30:00.000Z',
    updatedAt: '2026-12-03T10:30:00.000Z',
  },
];
