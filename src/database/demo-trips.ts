import type { destinations, Moods } from './schema.js';

interface DemoTrip {
  slug: string;
  name: string;
  description: string;
  startsInDays: number;
  nights: number;
  priceCents: number;
  capacity: number;
  moods: Moods;
}

const TRIPS: DemoTrip[] = [
  {
    slug: 'jordan-desert-and-petra',
    name: 'Jordan: Petra and the Wadi Rum desert',
    description:
      'Walk through the narrow Siq to the Treasury in Petra, sleep in a desert camp under the cliffs of Wadi Rum, and finish with a float in the Dead Sea. Days are active, evenings are slow, and there is a free afternoon in Amman for the old town and its food.',
    startsInDays: 45,
    nights: 8,
    priceCents: 199_900,
    capacity: 12,
    moods: { nature: 80, relax: 20, history: 90, culture: 50, party: 10 },
  },
  {
    slug: 'iceland-northern-lights',
    name: 'Iceland: chasing the northern lights',
    description:
      'A winter loop along the south coast, with waterfalls, black sand beaches and a glacier walk by day. Each clear night we drive away from the town lights to look for the aurora, then warm up in a hot spring. Small group and flexible evenings, because the sky decides.',
    startsInDays: 60,
    nights: 7,
    priceCents: 219_900,
    capacity: 8,
    moods: { nature: 100, relax: 50, history: 10, culture: 20, party: 10 },
  },
  {
    slug: 'dubai-and-abu-dhabi',
    name: 'Emirates: from Dubai to Abu Dhabi',
    description:
      'See Dubai from the top of the Burj Khalifa, then swap the skyline for the spice souk and a night in the dunes. The second half is in Abu Dhabi, with the Sheikh Zayed Grand Mosque at sunset and time left for the beach.',
    startsInDays: 75,
    nights: 7,
    priceCents: 149_900,
    capacity: 16,
    moods: { nature: 30, relax: 60, history: 20, culture: 80, party: 70 },
  },
  {
    slug: 'greece-meteora-and-the-islands',
    name: 'Greece: Meteora and the islands',
    description:
      'Start among the monasteries on the rocks of Meteora, then take the ferry from Athens to Santorini for whitewashed villages, volcanic beaches and long dinners by the sea. Easy walking, plenty of swimming, and one day with no plan at all.',
    startsInDays: 150,
    nights: 9,
    priceCents: 164_900,
    capacity: 14,
    moods: { nature: 70, relax: 80, history: 70, culture: 60, party: 40 },
  },
  {
    slug: 'japan-kyoto-and-tokyo',
    name: 'Japan: Kyoto and the old roads',
    description:
      'Temples, tea houses and the red gates of Fushimi Inari in Kyoto, then two days on foot along the Nakasendo, sleeping in wooden inns. The trip ends in Tokyo, where the pace changes completely for the last two nights.',
    startsInDays: 105,
    nights: 11,
    priceCents: 289_900,
    capacity: 10,
    moods: { nature: 60, relax: 40, history: 80, culture: 100, party: 50 },
  },
  {
    slug: 'peru-machu-picchu',
    name: 'Peru: the road to Machu Picchu',
    description:
      'Get used to the altitude in Cusco and the Sacred Valley, then hike to Machu Picchu in time for the early light. Along the way there are markets, weaving villages and a cooking class. You should be comfortable walking for a full day.',
    startsInDays: 120,
    nights: 10,
    priceCents: 244_900,
    capacity: 10,
    moods: { nature: 90, relax: 10, history: 90, culture: 70, party: 20 },
  },
];

const addDays = (from: Date, days: number): string => {
  const date = new Date(from);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const demoTrips = (today: Date): (typeof destinations.$inferInsert)[] =>
  TRIPS.map(({ startsInDays, nights, ...trip }) => ({
    ...trip,
    startsOn: addDays(today, startsInDays),
    endsOn: addDays(today, startsInDays + nights),
  }));
