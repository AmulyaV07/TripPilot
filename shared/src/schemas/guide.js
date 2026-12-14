// Curated general travel guidance. It is not live data and names no prices as quotes.
const GUIDES = {
  jaipur: {
    dishes: [
      {
        name: "Dal baati churma",
        note: "Rajasthani thali staple",
        cost: "₹200–400",
      },
      {
        name: "Pyaaz kachori",
        note: "Breakfast snack",
        cost: "₹40–80",
      },
      {
        name: "Ghewar",
        note: "Seasonal sweet",
        cost: "₹100–250",
      },
      {
        name: "Laal maas",
        note: "Spicy mutton curry (non-vegetarian)",
        cost: "₹350–600",
      },
    ],
    diningAreas: ["MI Road", "Johari Bazaar", "C-Scheme"],
    stayAreas: [
      {
        name: "MI Road",
        why: "Central, good transport links",
      },
      {
        name: "Bani Park",
        why: "Heritage guesthouses, quieter",
      },
      {
        name: "C-Scheme",
        why: "Cafés and mid-range hotels",
      },
    ],
    experiences: [
      {
        name: "Old City bazaar walk: Johari and Bapu Bazaar",
        when: "Late afternoon",
      },
      {
        name: "Rajasthani folk dinner and performance",
        when: "Evening",
      },
      {
        name: "Block-printing workshop in Sanganer or Bagru",
        when: "Daytime",
      },
    ],
    festivals: [
      {
        name: "Jaipur Literature Festival",
        month: "January",
      },
      {
        name: "Teej procession",
        month: "July–August",
      },
      {
        name: "Kite festival (Makar Sankranti)",
        month: "January",
      },
    ],
  },
  "new delhi": {
    dishes: [
      {
        name: "Chole bhature",
        note: "North Indian breakfast",
        cost: "₹100–200",
      },
      {
        name: "Parathas",
        note: "Old Delhi speciality",
        cost: "₹80–180",
      },
      {
        name: "Chaat",
        note: "Street snack",
        cost: "₹60–150",
      },
      {
        name: "Butter chicken",
        note: "Non-vegetarian classic",
        cost: "₹300–550",
      },
    ],
    diningAreas: ["Chandni Chowk", "Connaught Place", "Khan Market"],
    stayAreas: [
      {
        name: "Connaught Place",
        why: "Central metro hub",
      },
      {
        name: "Karol Bagh",
        why: "Budget to mid-range hotels",
      },
      {
        name: "Aerocity",
        why: "Near the airport",
      },
    ],
    experiences: [
      {
        name: "Chandni Chowk food walk",
        when: "Morning",
      },
      {
        name: "Dilli Haat crafts and regional food",
        when: "Afternoon",
      },
      {
        name: "Qawwali at Nizamuddin Dargah",
        when: "Thursday evening, confirm locally",
      },
    ],
    festivals: [
      {
        name: "Republic Day parade",
        month: "January",
      },
      {
        name: "Qutub Festival",
        month: "November–December",
      },
    ],
  },
  bengaluru: {
    dishes: [
      {
        name: "Masala dosa",
        note: "South Indian staple",
        cost: "₹80–180",
      },
      {
        name: "Idli-vada with filter coffee",
        note: "Breakfast",
        cost: "₹60–150",
      },
      {
        name: "Bisi bele bath",
        note: "Lentil-rice dish",
        cost: "₹90–180",
      },
    ],
    diningAreas: ["Indiranagar", "VV Puram", "Church Street"],
    stayAreas: [
      {
        name: "Indiranagar",
        why: "Dining and nightlife",
      },
      {
        name: "MG Road",
        why: "Central metro access",
      },
      {
        name: "Jayanagar",
        why: "Quieter, local food",
      },
    ],
    experiences: [
      {
        name: "VV Puram food street",
        when: "Evening",
      },
      {
        name: "Church Street bookshops and cafés",
        when: "Afternoon",
      },
      {
        name: "Ranga Shankara theatre",
        when: "Check the programme",
      },
    ],
    festivals: [
      {
        name: "Karaga procession",
        month: "March–April",
      },
      {
        name: "Kadalekai Parishe groundnut fair",
        month: "November–December",
      },
    ],
  },
  mumbai: {
    dishes: [
      {
        name: "Vada pav",
        note: "Street staple",
        cost: "₹30–70",
      },
      {
        name: "Pav bhaji",
        note: "Street classic",
        cost: "₹120–250",
      },
      {
        name: "Seafood thali",
        note: "Coastal meal (non-vegetarian)",
        cost: "₹300–600",
      },
    ],
    diningAreas: ["Colaba", "Bandra West", "Girgaon"],
    stayAreas: [
      {
        name: "Colaba",
        why: "Heritage sights on foot",
      },
      {
        name: "Bandra",
        why: "Cafés and dining",
      },
      {
        name: "Andheri",
        why: "Near the airport",
      },
    ],
    experiences: [
      {
        name: "Marine Drive sunset walk",
        when: "Evening",
      },
      {
        name: "Kala Ghoda art district",
        when: "Daytime",
      },
    ],
    festivals: [
      {
        name: "Ganesh Chaturthi",
        month: "August–September",
      },
      {
        name: "Kala Ghoda Arts Festival",
        month: "January–February",
      },
    ],
  },
  goa: {
    dishes: [
      {
        name: "Goan fish curry rice",
        note: "Coastal staple (non-vegetarian)",
        cost: "₹200–450",
      },
      {
        name: "Bebinca",
        note: "Layered dessert",
        cost: "₹100–200",
      },
      {
        name: "Mushroom xacuti",
        note: "Vegetarian Goan curry",
        cost: "₹200–350",
      },
    ],
    diningAreas: ["Panaji", "Anjuna", "Palolem"],
    stayAreas: [
      {
        name: "Panaji",
        why: "Central base",
      },
      {
        name: "North Goa",
        why: "Busier beaches",
      },
      {
        name: "South Goa",
        why: "Quieter beaches",
      },
    ],
    experiences: [
      {
        name: "Fontainhas heritage walk",
        when: "Morning",
      },
      {
        name: "Spice plantation visit",
        when: "Daytime",
      },
    ],
    festivals: [
      {
        name: "Carnival",
        month: "February–March",
      },
      {
        name: "Feast of St Francis Xavier",
        month: "December",
      },
    ],
  },
  udaipur: {
    dishes: [
      {
        name: "Dal baati churma",
        note: "Rajasthani staple",
        cost: "₹200–400",
      },
      {
        name: "Mirchi bada",
        note: "Snack",
        cost: "₹30–70",
      },
    ],
    diningAreas: ["Lal Ghat", "Hathipole"],
    stayAreas: [
      {
        name: "Lal Ghat",
        why: "Lakeside walking area",
      },
      {
        name: "Fateh Sagar",
        why: "Quieter stays",
      },
    ],
    experiences: [
      {
        name: "Boat ride on Lake Pichola",
        when: "Sunset",
      },
      {
        name: "Bagore ki Haveli dance show",
        when: "Evening, confirm timing",
      },
    ],
    festivals: [
      {
        name: "Mewar Festival",
        month: "March–April",
      },
    ],
  },
  agra: {
    dishes: [
      {
        name: "Petha",
        note: "Local sweet",
        cost: "₹80–250",
      },
      {
        name: "Bedai with sabzi",
        note: "Breakfast",
        cost: "₹50–100",
      },
    ],
    diningAreas: ["Sadar Bazaar", "Taj Ganj"],
    stayAreas: [
      {
        name: "Taj Ganj",
        why: "Walk to the Taj Mahal",
      },
      {
        name: "Fatehabad Road",
        why: "Mid-range hotels",
      },
    ],
    experiences: [
      {
        name: "Mehtab Bagh view of the Taj",
        when: "Sunset",
      },
    ],
    festivals: [
      {
        name: "Taj Mahotsav",
        month: "February",
      },
    ],
  },
  delhi: {
    dishes: [
      {
        name: "Chole bhature",
        note: "North Indian breakfast",
        cost: "₹100–200",
      },
      {
        name: "Parathas",
        note: "Old Delhi speciality",
        cost: "₹80–180",
      },
      {
        name: "Chaat",
        note: "Street snack",
        cost: "₹60–150",
      },
      {
        name: "Butter chicken",
        note: "Non-vegetarian classic",
        cost: "₹300–550",
      },
    ],
    diningAreas: ["Chandni Chowk", "Connaught Place", "Khan Market"],
    stayAreas: [
      {
        name: "Connaught Place",
        why: "Central metro hub",
      },
      {
        name: "Karol Bagh",
        why: "Budget to mid-range hotels",
      },
      {
        name: "Aerocity",
        why: "Near the airport",
      },
    ],
    experiences: [
      {
        name: "Chandni Chowk food walk",
        when: "Morning",
      },
      {
        name: "Dilli Haat crafts and regional food",
        when: "Afternoon",
      },
      {
        name: "Qawwali at Nizamuddin Dargah",
        when: "Thursday evening, confirm locally",
      },
    ],
    festivals: [
      {
        name: "Republic Day parade",
        month: "January",
      },
      {
        name: "Qutub Festival",
        month: "November–December",
      },
    ],
  },
  bangalore: {
    dishes: [
      {
        name: "Masala dosa",
        note: "South Indian staple",
        cost: "₹80–180",
      },
      {
        name: "Idli-vada with filter coffee",
        note: "Breakfast",
        cost: "₹60–150",
      },
      {
        name: "Bisi bele bath",
        note: "Lentil-rice dish",
        cost: "₹90–180",
      },
    ],
    diningAreas: ["Indiranagar", "VV Puram", "Church Street"],
    stayAreas: [
      {
        name: "Indiranagar",
        why: "Dining and nightlife",
      },
      {
        name: "MG Road",
        why: "Central metro access",
      },
      {
        name: "Jayanagar",
        why: "Quieter, local food",
      },
    ],
    experiences: [
      {
        name: "VV Puram food street",
        when: "Evening",
      },
      {
        name: "Church Street bookshops and cafés",
        when: "Afternoon",
      },
      {
        name: "Ranga Shankara theatre",
        when: "Check the programme",
      },
    ],
    festivals: [
      {
        name: "Karaga procession",
        month: "March–April",
      },
      {
        name: "Kadalekai Parishe groundnut fair",
        month: "November–December",
      },
    ],
  },
};

// city: dishes (name|note|cost), dining areas, stay areas (name|why), experiences (name|when), festivals (name|month)
const MORE = {
  kolkata: [
    [
      "Kathi roll|Street classic|₹60–150",
      "Macher jhol with rice|Fish curry (non-vegetarian)|₹150–350",
      "Mishti doi|Sweet curd|₹40–100",
    ],
    ["Park Street", "College Street", "New Market"],
    ["Park Street|Central, many hotels", "Salt Lake|Newer, quieter"],
    [
      "College Street book stalls|Afternoon",
      "Hooghly ferry from Howrah|Sunset",
    ],
    ["Durga Puja|September–October"],
  ],
  ranchi: [
    [
      "Dhuska with chana|Jharkhand breakfast|₹40–100",
      "Litti chokha|Stuffed wheat balls|₹60–150",
    ],
    ["Main Road", "Lalpur"],
    ["Main Road|Near the railway station", "Lalpur|Cafés and markets"],
    ["Tagore Hill viewpoint|Sunset", "Rock Garden and Kanke Dam|Afternoon"],
    ["Sarhul|March–April", "Karma|August–September"],
  ],
  chennai: [
    [
      "Idli, dosa and filter coffee|South Indian staple|₹60–180",
      "Chettinad meals|Spiced regional cooking|₹200–450",
    ],
    ["Mylapore", "T. Nagar"],
    ["Egmore|Near the main stations", "Mylapore|Temple quarter"],
    ["Mylapore temple streets|Morning", "Marina Beach walk|Evening"],
    ["Margazhi music season|December–January", "Pongal|January"],
  ],
  hyderabad: [
    [
      "Hyderabadi biryani|Signature dish|₹200–450",
      "Irani chai and Osmania biscuits|Café staple|₹30–80",
    ],
    ["Charminar", "Banjara Hills"],
    [
      "Abids|Central and budget friendly",
      "Banjara Hills|Dining and comfort hotels",
    ],
    ["Laad Bazaar bangle market|Evening"],
    ["Bonalu|July–August"],
  ],
  lucknow: [
    [
      "Galouti kebab|Awadhi classic (non-vegetarian)|₹150–350",
      "Basket chaat|Street snack|₹60–150",
    ],
    ["Hazratganj", "Chowk", "Aminabad"],
    ["Hazratganj|Central", "Gomti Nagar|Newer hotels"],
    [
      "Old Chowk food walk|Evening",
      "Chikankari shopping in Aminabad|Afternoon",
    ],
    ["Lucknow Mahotsav|November–December"],
  ],
  patna: [
    ["Litti chokha|Bihari staple|₹60–150", "Khaja|Local sweet|₹60–150"],
    ["Boring Road", "Fraser Road"],
    ["Fraser Road|Near the station", "Boring Road|Cafés"],
    ["Ganga riverfront|Sunset"],
    ["Chhath Puja|October–November"],
  ],
  pune: [
    ["Misal pav|Spicy breakfast|₹60–150", "Puran poli|Sweet flatbread|₹50–120"],
    ["FC Road", "Camp", "Koregaon Park"],
    ["Koregaon Park|Cafés", "Shivajinagar|Central transport"],
    ["Old-city wada walk|Morning"],
    ["Ganeshotsav|August–September"],
  ],
  amritsar: [
    [
      "Amritsari kulcha|Breakfast favourite|₹80–180",
      "Lassi|Thick and sweet|₹50–120",
    ],
    ["Hall Bazaar", "Lawrence Road"],
    [
      "Near the Golden Temple|Walk to the main sights",
      "Ranjit Avenue|Quieter hotels",
    ],
    ["Langar at the Golden Temple|Any time"],
    ["Baisakhi|April"],
  ],
  ahmedabad: [
    [
      "Gujarati thali|Unlimited vegetarian meal|₹200–450",
      "Khaman and fafda|Breakfast snacks|₹50–120",
    ],
    ["Manek Chowk", "Law Garden"],
    ["Ashram Road|Central", "SG Highway|Newer hotels"],
    ["Heritage walk in the old city|Morning"],
    ["Uttarayan kite festival|January", "Navratri|September–October"],
  ],
};
const pairs = (rows, a, b, c) =>
  rows.map((row) => {
    const [x, y, z] = row.split("|");
    return c ? { [a]: x, [b]: y, [c]: z } : { [a]: x, [b]: y };
  });
for (const [
  city,
  [dishes, diningAreas, stays, things, festivals],
] of Object.entries(MORE))
  GUIDES[city] = {
    dishes: pairs(dishes, "name", "note", "cost"),
    diningAreas,
    stayAreas: pairs(stays, "name", "why"),
    experiences: pairs(things, "name", "when"),
    festivals: pairs(festivals, "name", "month"),
  };

const GENERIC = {
  dishes: [
    {
      name: "Regional thali",
      note: "Ask for the local version",
      cost: "₹150–350",
    },
    {
      name: "Local street snack",
      note: "Choose busy, freshly cooking stalls",
      cost: "₹40–150",
    },
  ],
  diningAreas: ["City-centre market area"],
  stayAreas: [
    {
      name: "City centre",
      why: "Shortest trips to sights",
    },
    {
      name: "Near the main railway station",
      why: "Usually more budget options",
    },
  ],
  experiences: [
    {
      name: "Walk the main local market",
      when: "Late afternoon",
    },
  ],
  festivals: [],
};

export function guideForCity(city) {
  const key = String(city).split(",")[0].trim().toLowerCase();
  const known = Object.hasOwn(GUIDES, key);
  return {
    city: String(city).split(",")[0].trim(),
    label: known
      ? "TripPilot curated local guide · general guidance, not live data"
      : "Generic travel guidance · no curated guide for this city",
    ...(known ? GUIDES[key] : GENERIC),
  };
}
