// Snapshots guide places, photos (Wikipedia) and hotel listings (Wikivoyage) into the repo.
import { writeFileSync } from "node:fs";

const headers = {
  "user-agent": "TripPilot/0.2 (student travel planner project)",
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(host, params) {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const res = await fetch(url, { headers });
    await sleep(2500);
    if (res.ok) return res.json();
    console.log("waiting", res.status, res.headers.get("retry-after"));
    await sleep(
      1000 *
        Math.max(
          Number(res.headers.get("retry-after")) || 0,
          15 * (attempt + 1),
        ),
    );
  }
  throw new Error(`Failed: ${url}`);
}

// city, state, article titles
const GUIDES = [
  [
    "Delhi",
    "Delhi",
    "Red Fort|Qutb Minar|Humayun's Tomb|India Gate|Lotus Temple|Swaminarayan Akshardham (Delhi)",
  ],
  [
    "Mumbai",
    "Maharashtra",
    "Gateway of India|Chhatrapati Shivaji Terminus|Marine Drive, Mumbai|Elephanta Caves|Siddhivinayak Temple, Mumbai|Haji Ali Dargah",
  ],
  [
    "Kolkata",
    "West Bengal",
    "Victoria Memorial, Kolkata|Howrah Bridge|Indian Museum|Dakshineswar Kali Temple|Belur Math|Marble Palace (Kolkata)",
  ],
  [
    "Ranchi",
    "Jharkhand",
    "Jagannath Temple, Ranchi|Hundru Falls|Dassam Falls|Pahari Mandir|Jonha Falls|Patratu Dam",
  ],
  [
    "Bengaluru",
    "Karnataka",
    "Lalbagh|Cubbon Park|Bangalore Palace|Tipu Sultan's Summer Palace|ISKCON Temple Bangalore|Vidhana Soudha",
  ],
  [
    "Chennai",
    "Tamil Nadu",
    "Marina Beach|Kapaleeshwarar Temple|Fort St. George, India|Government Museum, Chennai|San Thome Church|Valluvar Kottam",
  ],
  [
    "Hyderabad",
    "Telangana",
    "Charminar|Golconda Fort|Chowmahalla Palace|Salar Jung Museum|Hussain Sagar|Qutb Shahi Tombs",
  ],
  [
    "Lucknow",
    "Uttar Pradesh",
    "Bara Imambara|Rumi Darwaza|Chota Imambara|The Residency, Lucknow|La Martiniere College, Lucknow|Ambedkar Memorial Park",
  ],
  [
    "Patna",
    "Bihar",
    "Golghar|Patna Museum|Takht Sri Patna Sahib|Bihar Museum|Mahavir Mandir|Agam Kuan",
  ],
  [
    "Pune",
    "Maharashtra",
    "Shaniwar Wada|Aga Khan Palace|Sinhagad|Dagadusheth Halwai Ganapati Temple|Pataleshwar|Raja Dinkar Kelkar Museum",
  ],
  [
    "Ahmedabad",
    "Gujarat",
    "Sabarmati Ashram|Adalaj Stepwell|Sidi Saiyyed Mosque|Kankaria Lake|Hutheesing Jain Temple|Jama Mosque, Ahmedabad",
  ],
  [
    "Agra",
    "Uttar Pradesh",
    "Taj Mahal|Agra Fort|Fatehpur Sikri|Tomb of I'timād-ud-Daulah|Mehtab Bagh|Tomb of Akbar the Great",
  ],
  [
    "Amritsar",
    "Punjab",
    "Golden Temple|Jallianwala Bagh|Wagah|Durgiana Temple|Gobindgarh Fort|Partition Museum",
  ],
  [
    "Jaipur",
    "Rajasthan",
    "Amber Fort|Hawa Mahal|City Palace, Jaipur|Jantar Mantar, Jaipur|Nahargarh Fort|Jal Mahal",
  ],
  [
    "Guwahati",
    "Assam",
    "Kamakhya Temple|Umananda Island|Assam State Museum|Basistha Temple|Navagraha Temple, Guwahati|Deepor Beel",
  ],
  [
    "Bhubaneswar",
    "Odisha",
    "Lingaraj Temple|Udayagiri and Khandagiri Caves|Mukteshvara Temple, Bhubaneswar|Rajarani Temple|Dhauli|Nandankanan Zoological Park",
  ],
  [
    "Bhopal",
    "Madhya Pradesh",
    "Taj-ul-Masajid|Upper Lake, Bhopal|Van Vihar National Park|Bharat Bhavan|State Museum (Bhopal)|Sanchi",
  ],
  [
    "Srinagar",
    "Jammu and Kashmir",
    "Dal Lake|Shalimar Bagh, Srinagar|Nishat Bagh|Shankaracharya Temple|Hazratbal Shrine|Pari Mahal",
  ],
];
const HOTEL_CITIES = GUIDES.map(([city]) => city).concat([
  "Goa",
  "Udaipur",
  "Kochi",
  "Varanasi",
  "Chandigarh",
  "Shimla",
  "Dehradun",
  "Indore",
  "Nagpur",
  "Raipur",
  "Visakhapatnam",
  "Thiruvananthapuram",
  "Mysuru",
  "Surat",
]);

const thumb = (page) => page.thumbnail?.source?.split("?")[0];

async function guidePlaces(titles) {
  const body = await api("en.wikipedia.org", {
    action: "query",
    titles,
    redirects: "1",
    prop: "coordinates|description|pageimages|info",
    inprop: "url",
    piprop: "thumbnail",
    pithumbsize: "640",
    colimit: "max",
    pilimit: "max",
  });
  const alias = new Map(
    (body.query.redirects ?? [])
      .concat(body.query.normalized ?? [])
      .map((r) => [r.from, r.to]),
  );
  return titles.split("|").flatMap((title) => {
    let name = title;
    while (alias.has(name)) name = alias.get(name);
    const page = body.query.pages.find((p) => p.title === name);
    const point = page?.coordinates?.[0];
    if (!point) return [];
    return [
      {
        name: title.replace(/ ?\(.*\)$/, "").replace(/,[^,]*$/, ""),
        lat: point.lat,
        lng: point.lon,
        note: page.description ?? "",
        image: thumb(page),
        url: page.fullurl,
      },
    ];
  });
}

const clean = (v = "") =>
  v
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<!--.*?-->|<[^>]+>|'''?|\{\{[^}]*\}\}/g, "")
    .trim();
function listings(wikitext) {
  const start = wikitext.search(/^==\s*Sleep\s*==/m);
  if (start < 0) return [];
  const rest = wikitext.slice(start);
  const end = rest.slice(3).search(/^==[^=]/m);
  const section = end < 0 ? rest : rest.slice(0, end + 3);
  let tier = "mid";
  const found = [];
  for (const part of section.split(
    /(?=^===)|(?=\{\{\s*(?:sleep|listing)\b)/m,
  )) {
    const heading = part.match(/^=+([^=]+)=+/);
    if (heading)
      tier = /budget|low|cheap|hostel/i.test(heading[1])
        ? "budget"
        : /splurge|luxur|high|up/i.test(heading[1])
          ? "comfort"
          : "mid";
    if (!/^\{\{\s*(sleep|listing)/.test(part)) continue;
    const field = (key) =>
      clean(part.match(new RegExp(`\\|\\s*${key}\\s*=([^|\\n]*)`))?.[1]);
    const name = field("name");
    if (name.length < 4) continue;
    found.push({
      name,
      area: field("address").slice(0, 80),
      url: field("url"),
      lat: Number(field("lat")) || null,
      lng: Number(field("long")) || null,
      tier,
    });
  }
  return found;
}

// Fetches many pages per request so Wikivoyage's rate limit is rarely hit.
const texts = (pages = []) =>
  pages.map((page) => ({
    title: page.title,
    text: page.revisions?.[0]?.slots?.main?.content ?? "",
  }));
const revisions = {
  action: "query",
  prop: "revisions",
  rvprop: "content",
  rvslots: "main",
};

// Long replies arrive in parts; follow "continue" until every page has its text.
async function allPages(params) {
  const pages = new Map();
  const redirects = [];
  let next = {};
  do {
    const body = await api("en.wikivoyage.org", {
      ...revisions,
      ...params,
      ...next,
    });
    redirects.push(...(body.query?.redirects ?? []));
    for (const page of body.query?.pages ?? [])
      if (page.revisions || !pages.has(page.title)) pages.set(page.title, page);
    next = body.continue;
  } while (next);
  return { pages: [...pages.values()], redirects };
}

async function mainPages(cities) {
  const { pages, redirects } = await allPages({
    titles: cities.join("|"),
    redirects: "1",
  });
  const alias = new Map(redirects.map((r) => [r.from, r.to]));
  const byTitle = new Map(texts(pages).map((p) => [p.title, p.text]));
  return new Map(
    cities.map((city) => [city, byTitle.get(alias.get(city) ?? city) ?? ""]),
  );
}

// Takes one hotel per district in turn, so a tier is not all from one corner.
function spread(list) {
  const groups = [...Map.groupBy(list, (h) => h.area).values()];
  return list.map((_, i) => groups.map((g) => g[i]).filter(Boolean)).flat();
}

async function hotels(city, mainText) {
  const { pages } = await allPages({
    generator: "allpages",
    gapprefix: `${city}/`,
    gaplimit: "20",
    gapfilterredir: "nonredirects",
  });
  const all = [{ title: city, text: mainText }, ...texts(pages)].flatMap(
    ({ title, text }) =>
      listings(text).map((entry) => ({
        ...entry,
        area: title.split("/")[1] || entry.area || "City",
      })),
  );
  // Listings with a website are far more likely to still be operating.
  all.sort((a, b) => Boolean(b.url) - Boolean(a.url));
  const seen = new Set();
  return ["budget", "mid", "comfort"].flatMap((tier) =>
    spread(
      all.filter(
        (h) => h.tier === tier && !seen.has(h.name) && seen.add(h.name),
      ),
    ).slice(0, 3),
  );
}

// Pass "hotels" to refresh only the stay listings.
if (process.argv[2] !== "hotels") {
  const guides = [];
  for (const [city, state, titles] of GUIDES)
    guides.push({ city, state, places: await guidePlaces(titles) });
  writeFileSync(
    "shared/src/fixtures/city-guides.json",
    JSON.stringify(guides, null, 1) + "\n",
  );
  console.log(
    "guides",
    guides
      .map(
        (g) =>
          `${g.city}:${g.places.length}/${g.places.filter((p) => p.image).length}`,
      )
      .join(" "),
  );
}
const stays = {};
const save = () =>
  writeFileSync(
    "backend/src/tools/fixtures/hotels.json",
    JSON.stringify(stays, null, 1) + "\n",
  );
const main = await mainPages(HOTEL_CITIES);
for (const city of HOTEL_CITIES) {
  stays[city.toLowerCase()] = await hotels(city, main.get(city));
  save();
  console.log(city, stays[city.toLowerCase()].length);
}
console.log("hotels done");
