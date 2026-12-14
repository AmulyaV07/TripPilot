// City guides for major destinations: original text over Wikipedia place data.
import cities from "./fixtures/city-guides.json" with { type: "json" };

const TEXT = {
  Delhi: [
    "Mughal monuments, broad avenues and old-city food",
    "Old Delhi is best early: the Red Fort first, then breakfast in Chandni Chowk. Keep Qutb Minar and Humayun's Tomb for a second day, since they sit on the southern side of the city and the metro links them well.",
  ],
  Mumbai: [
    "A sea-facing city of Victorian stations and caves",
    "Start in the south: the Gateway of India, then a walk to the CSMT station building. Elephanta needs half a day by ferry. End on Marine Drive around sunset.",
  ],
  Kolkata: [
    "River ghats, colonial halls and temple towns",
    "Give the Victoria Memorial and the Indian Museum one day. Keep another for the river: Dakshineswar in the morning, then across the Hooghly to Belur Math.",
  ],
  Ranchi: [
    "Waterfalls and hill temples on the Chota Nagpur plateau",
    "Ranchi's best days are outdoors. Hundru, Jonha and Dassam falls lie well outside the city, so hire a cab for the day and go after the monsoon when the water is full. Pahari Mandir gives a quick view over town.",
  ],
  Bengaluru: [
    "Gardens, palaces and a relaxed café city",
    "Walk Lalbagh or Cubbon Park in the cool of the morning. Pair Vidhana Soudha with Cubbon Park, and the Bangalore Palace with an evening in Indiranagar.",
  ],
  Chennai: [
    "Temple towers, a long beach and colonial forts",
    "See Kapaleeshwarar Temple in the early morning, Fort St. George and the Government Museum in the heat of the day, and Marina Beach in the evening.",
  ],
  Hyderabad: [
    "Forts, palaces and the food of the old city",
    "Spend one day in the old city around Charminar and Chowmahalla Palace, and another at Golconda Fort with the Qutb Shahi Tombs next to it.",
  ],
  Lucknow: [
    "Nawabi architecture and slow evenings",
    "Bara Imambara, Rumi Darwaza and Chota Imambara sit close together and make one easy morning. Leave the Residency for late afternoon.",
  ],
  Patna: [
    "Ancient history on the banks of the Ganga",
    "The Bihar Museum deserves a half day. Golghar is a short climb with a river view, and Takht Sri Patna Sahib is in the older eastern part of the city.",
  ],
  Pune: [
    "Maratha forts, wadas and hill air",
    "Visit Shaniwar Wada and the Kelkar Museum in the old city. Sinhagad is a half-day trip and rewards an early start.",
  ],
  Ahmedabad: [
    "Stepwells, pol neighbourhoods and Gandhi's ashram",
    "Sabarmati Ashram is quietest in the morning. Adalaj Stepwell is north of the city, and Kankaria Lake suits the evening.",
  ],
  Agra: [
    "The Taj Mahal and the Mughal city around it",
    "Go to the Taj Mahal at sunrise (it is closed on Fridays), then Agra Fort. Fatehpur Sikri is a separate half day.",
  ],
  Amritsar: [
    "The Golden Temple, memorials and Punjabi kitchens",
    "Visit the Golden Temple at dawn or after dark and cover your head. Jallianwala Bagh is next door. The Wagah border ceremony needs an afternoon.",
  ],
  Guwahati: [
    "Hill temples above the Brahmaputra",
    "Reach Kamakhya early to avoid queues. Umananda Island is a short boat ride, and Deepor Beel is best for birds in winter.",
  ],
  Bhubaneswar: [
    "Temple city with cave sites and a forest zoo",
    "Lingaraj, Mukteshvara and Rajarani can be seen in one morning. Add the Udayagiri and Khandagiri caves in the afternoon.",
  ],
  Bhopal: [
    "Lakes, mosques and a day trip to Sanchi",
    "Begin at Taj-ul-Masajid, walk the Upper Lake, and keep a full day for the Buddhist stupas at Sanchi.",
  ],
  Srinagar: [
    "Lake mornings and Mughal gardens",
    "Take a shikara on Dal Lake early. Shalimar and Nishat gardens lie along the eastern shore and pair well in one afternoon.",
  ],
};

const publishedAt = "2026-12-01T09:00:00.000Z";
export const slugFor = (city) => `${city.toLowerCase()}-highlights`;

export const cityGuides = cities
  .filter(({ city }) => TEXT[city])
  .map(({ city, places }) => {
    const [summary, body] = TEXT[city];
    const key = city.toLowerCase();
    return {
      id: `guide-seed-${key}-highlights`,
      ownerId: null,
      slug: slugFor(city),
      title: `${city} highlights`,
      destination: { city, country: "India" },
      summary: `${summary}.`,
      body: `${body}\n\nPlace locations and photos come from Wikipedia. Check opening days, tickets and timings before you go.`,
      places: places.map(({ name, lat, lng, note }, position) => ({
        id: `gp-${key}-${position}`,
        name,
        lat,
        lng,
        note,
        position,
      })),
      status: "published",
      seeded: true,
      publishedAt,
      updatedAt: publishedAt,
    };
  });
