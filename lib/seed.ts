import type {
  BudgetItem,
  Category,
  Experience,
  Flight,
  HotelStay,
  TimelineEvent,
  TrainJourney,
  Trip,
  Zone,
} from "./model";
import { dateOf, HK, instant, JP, NY, SF, VN } from "./time";

const id = (group: number, n: number) =>
  "a5102027-0507-4000-8000-" +
  String(group).padStart(3, "0") +
  String(n).padStart(9, "0");
const city = (n: number) => id(1, n);
const photo = (name: string) => "/photos/" + name + ".webp";
const hyatt = "https://www.hyatt.com/";
const parkHyattSaigon = "Park Hyatt Saigon";
const parkHyattUrl = hyatt + "park-hyatt/en-US/saiph-park-hyatt-saigon";
export const asiaId = id(0, 1);
export const asiaFlightPolicy = {
  airlines: ["Cathay Pacific", "ANA", "Delta"],
  cabin: "Business",
};
export const asiaPresentation = {
  homeId: city(0),
  focusDate: dateOf(14),
  cover: photo("hong-kong"),
  caption: "Victoria Harbour, Hong Kong",
  dayLabels: { [dateOf(8)]: "Pacific Ocean" },
};
export function seedTrip(): Trip {
  const destinations: Trip["destinations"] = [
    {
      id: city(0),
      name: "San Francisco",
      code: "SFO",
      region: "United States",
      zone: SF,
      photo: "",
      lat: 37.6213,
      lon: -122.379,
    },
    {
      id: city(1),
      name: "Ho Chi Minh City",
      code: "SGN",
      region: "Vietnam",
      zone: VN,
      photo: photo("saigon"),
      lat: 10.776,
      lon: 106.702,
    },
    {
      id: city(2),
      name: "Hong Kong",
      code: "HKG",
      region: "Hong Kong SAR",
      zone: HK,
      photo: photo("hong-kong"),
      lat: 22.288,
      lon: 114.17,
    },
    {
      id: city(3),
      name: "Osaka",
      code: "KIX",
      region: "Japan",
      zone: JP,
      photo: photo("osaka"),
      lat: 34.667,
      lon: 135.502,
    },
    {
      id: city(4),
      name: "Tokyo",
      code: "TYO",
      region: "Japan",
      zone: JP,
      photo: photo("tokyo"),
      lat: 35.69,
      lon: 139.694,
    },
  ];
  function hotel(
    n: number,
    name: string,
    brand: string,
    stars: number,
    from: number,
    to: number,
    rate: number,
    inTime: string,
    outTime: string,
    features: string,
    address: string,
    url: string,
    lat: number,
    lon: number,
    eligible = true,
  ): HotelStay {
    return {
      id: id(2, n),
      cityId: city(n),
      name,
      brand,
      stars,
      arrival: dateOf(from),
      departure: dateOf(to),
      rate,
      inTime,
      outTime,
      features,
      address,
      url,
      photo: photo(
        ["", "saigon", "victoria-harbour", "osaka-hotel", "toranomon-hills"][n],
      ),
      eligible,
      status: "Planned",
      actual: null,
      prepaid: 0,
      lat,
      lon,
    };
  }
  const hotels = [
    hotel(
      1,
      "Hôtel des Arts Saigon",
      "MGallery Collection",
      5,
      9,
      12,
      350,
      "15:00",
      "12:00",
      "Rooftop pool and Le Spa des Artistes",
      "76–78 Nguyen Thi Minh Khai Street, Xuan Hoa Ward, Ho Chi Minh City, Vietnam",
      "https://www.hoteldesartssaigon.com/",
      10.782574,
      106.69732,
      false,
    ),
    hotel(
      2,
      "Hyatt Centric Victoria Harbour",
      "Hyatt Centric",
      5,
      12,
      16,
      300,
      "15:00",
      "12:00",
      "Harbourfront stay in North Point",
      "1 North Point Estate Lane, North Point, Hong Kong",
      hyatt +
        "hyatt-centric/en-US/hkgct-hyatt-centric-victoria-harbour-hong-kong",
      22.2934,
      114.1995,
    ),
    hotel(
      3,
      "Caption by Hyatt Namba Osaka",
      "Caption by Hyatt",
      4,
      16,
      19,
      180,
      "15:00",
      "11:00",
      "Coworking space and modern accommodations",
      "2-7-5 Nippombashi, Chuo-ku, Osaka, Japan",
      hyatt + "caption-by-hyatt/en-US/osacp-caption-by-hyatt-namba-osaka",
      34.6643,
      135.5056,
    ),
    hotel(
      4,
      "Hotel Toranomon Hills",
      "The Unbound Collection by Hyatt",
      5,
      19,
      23,
      450,
      "15:00",
      "12:00",
      "Toranomon Hills Station Tower",
      "2-6-4 Toranomon, Minato-ku, Tokyo, Japan",
      hyatt + "unbound-collection/en-US/tyoub-hotel-toranomon-hills",
      35.6673,
      139.7491,
    ),
  ];
  const events: TimelineEvent[] = [],
    flights: Flight[] = [],
    sessions: Trip["sessions"] = [],
    experiences: Experience[] = [],
    train: TrainJourney[] = [];
  const dest = (d: number) =>
    d < 9 ? 0 : d < 12 ? 1 : d < 16 ? 2 : d < 19 ? 3 : 4;
  function add(
    n: number,
    d: number,
    a: string,
    b: string,
    category: Category,
    title: string,
    location: string,
    description = "",
    overrides: Partial<TimelineEvent> = {},
  ) {
    const c = dest(d),
      zone = destinations[c].zone;
    const e: TimelineEvent = {
      id: id(3, n),
      cityId: city(c),
      title,
      category,
      location,
      description,
      start: instant(dateOf(d), a, zone),
      end: instant(dateOf(b <= a ? d + 1 : d), b, zone),
      startZone: zone,
      endZone: zone,
      estimate: null,
      actual: null,
      budget: category === "nightlife" ? "Nightlife" : "Dining & transport",
      status: "Planned",
      url: "",
      image: "",
      notes: "",
      protected: false,
      ...overrides,
    };
    events.push(e);
    return e;
  }
  function stay(
    n: number,
    c: number,
    d: number,
    a: string,
    b: string,
    action: NonNullable<TimelineEvent["hotelAction"]>,
    description = "",
  ) {
    const h = hotels[c - 1],
      zone = destinations[c].zone;
    add(n, d, a, b, "hotel", action, h.name, description, {
      hotelId: h.id,
      hotelAction: action,
      cityId: h.cityId,
      start: instant(dateOf(d), a, zone),
      end: instant(dateOf(d), b, zone),
      startZone: zone,
      endZone: zone,
      url: h.url,
    });
  }
  function fly(
    n: number,
    num: string,
    airline: Flight["airline"],
    from: string,
    to: string,
    c: number,
    d: number,
    a: string,
    z1: Zone,
    endDay: number,
    b: string,
    z2: Zone,
    aircraft: string,
  ) {
    const e = add(
      n,
      d,
      a,
      b,
      "transport",
      airline + " " + num,
      from + " → " + to,
      "Business class",
      {
        cityId: city(c),
        start: instant(dateOf(d), a, z1),
        end: instant(dateOf(endDay), b, z2),
        startZone: z1,
        endZone: z2,
        budget: "Flights",
        url:
          airline === "ANA"
            ? "https://www.ana.co.jp/en/us/"
            : "https://www.cathaypacific.com/",
      },
    );
    flights.push({
      id: id(4, n),
      eventId: e.id,
      number: num,
      airline,
      from,
      to,
      cabin: "Business",
      aircraft,
    });
  }
  function rest(n: number, d: number, a: string, b: string, c = dest(d)) {
    const zone = destinations[c].zone;
    return add(
      n,
      d,
      a,
      b,
      "sleep",
      "Sleep & recovery",
      d === 8 ? "On board CX873" : hotels[c - 1].name,
      "",
      {
        cityId: city(c),
        startZone: zone,
        endZone: zone,
        start: instant(dateOf(d), a, zone),
        end: instant(dateOf(b <= a ? d + 1 : d), b, zone),
      },
    );
  }
  add(
    1,
    7,
    "20:30",
    "23:55",
    "transport",
    "Business check-in & lounge",
    "San Francisco International Airport",
    "Check in at SFO and relax in the lounge before the after-midnight departure.",
  );
  fly(
    2,
    "CX873",
    "Cathay Pacific",
    "SFO",
    "HKG",
    0,
    8,
    "00:20",
    SF,
    9,
    "06:15",
    HK,
    "Airbus A350-900 · subject to confirmation",
  );
  rest(3, 8, "01:30", "09:30").description =
    "Onboard rest during the Pacific crossing. The outbound flight crosses the international date line.";
  fly(
    4,
    "CX767",
    "Cathay Pacific",
    "HKG",
    "SGN",
    1,
    9,
    "08:20",
    HK,
    9,
    "10:05",
    VN,
    "Aircraft to be confirmed",
  );
  stay(5, 1, 9, "11:30", "11:50", "Leave luggage");
  stay(
    6,
    1,
    9,
    "15:00",
    "15:45",
    "Check in",
    "Set up and test the hotel internet connection.",
  );
  function experience(
    n: number,
    d: number,
    a: string,
    b: string,
    kind: Experience["kind"],
    name: string,
    venue: string,
    description: string,
    priceNote: string,
    url: string,
    lat: number,
    lon: number,
    optional = false,
  ) {
    const e = add(
      n,
      d,
      a,
      b,
      kind === "Spa" ? "experience" : "nightlife",
      name,
      venue,
      description,
      {
        budget: kind === "Spa" ? "Wellness" : "Nightlife",
        ...(kind === "Spa" || kind === "Social lounge"
          ? { unscheduled: true }
          : {}),
        url,
        notes:
          optional && kind === "Social lounge"
            ? "Optional visit. Confirm English-speaking availability and allow time to return to the hotel."
            : "",
      },
    );
    experiences.push({
      id: id(5, n),
      cityId: e.cityId,
      eventId: e.id,
      name,
      kind,
      venue,
      description,
      priceNote,
      url,
      photo: destinations[dest(d)].photo,
      optional,
      lat,
      lon,
    });
    return e;
  }
  experience(
    7,
    9,
    "16:00",
    "17:30",
    "Spa",
    "Xuan Spa",
    parkHyattSaigon,
    "Off-site spa visit at Park Hyatt Saigon.",
    "Planning allowance $80–120",
    parkHyattUrl,
    10.7774,
    106.7034,
  );
  experience(
    8,
    9,
    "18:30",
    "20:00",
    "Nightlife",
    "Chill Skybar",
    "District 1",
    "Rooftop dinner above Ho Chi Minh City.",
    "Planning allowance $50–90",
    "https://chillsaigon.com/",
    10.7713,
    106.6933,
  );
  rest(9, 9, "21:30", "08:30");
  add(10, 10, "10:00", "12:00", "experience", "Ben Thanh Market", "District 1");
  add(
    11,
    10,
    "13:00",
    "16:00",
    "experience",
    "Cafés & pool time",
    "District 1 and " + hotels[0].name,
  );
  add(
    12,
    10,
    "18:00",
    "19:30",
    "experience",
    "Dinner at Square One",
    parkHyattSaigon,
    "Off-site dinner at Park Hyatt Saigon.",
  );
  rest(13, 10, "22:45", "02:00");
  rest(14, 11, "03:00", "10:30");
  add(
    15,
    11,
    "12:00",
    "16:00",
    "experience",
    "Opera House & Nguyen Hue Boulevard",
    "District 1",
    "Explore the boulevard and stop for coffee.",
  );
  rest(16, 11, "22:45", "02:00");
  rest(17, 12, "03:00", "07:30", 1);
  stay(18, 1, 12, "08:00", "08:20", "Check out");
  add(
    19,
    12,
    "08:20",
    "09:15",
    "transport",
    "Transfer to Tan Son Nhat Airport",
    "Ho Chi Minh City",
    "",
    {
      cityId: city(1),
      start: instant(dateOf(12), "08:20", VN),
      end: instant(dateOf(12), "09:15", VN),
      startZone: VN,
      endZone: VN,
    },
  );
  fly(
    20,
    "CX766",
    "Cathay Pacific",
    "SGN",
    "HKG",
    2,
    12,
    "11:05",
    VN,
    12,
    "14:55",
    HK,
    "Aircraft to be confirmed",
  );
  stay(21, 2, 12, "16:30", "17:00", "Check in");
  add(22, 12, "18:00", "20:00", "experience", "Dinner in Wan Chai", "Wan Chai");
  rest(23, 12, "23:45", "03:00");
  rest(24, 13, "04:00", "11:00");
  add(
    25,
    13,
    "12:00",
    "16:00",
    "experience",
    "Victoria Peak & Central",
    "Hong Kong Island",
  );
  add(
    26,
    13,
    "18:00",
    "20:00",
    "experience",
    "Harbour dining",
    "Victoria Harbour",
  );
  rest(27, 13, "23:45", "03:00");
  rest(28, 14, "04:00", "11:00");
  add(
    29,
    14,
    "12:00",
    "15:00",
    "experience",
    "Tsim Sha Tsui waterfront",
    "Kowloon",
    "Waterfront promenade and shopping.",
  );
  experience(
    30,
    14,
    "16:00",
    "17:30",
    "Spa",
    "Plateau Spa",
    "Grand Hyatt Hong Kong",
    "Off-site spa visit at Grand Hyatt Hong Kong, Wan Chai. Allow time to return to North Point.",
    "Planning allowance $100–160",
    hyatt + "grand-hyatt/en-US/hkggh-grand-hyatt-hong-kong",
    22.2815,
    114.172,
  );
  add(
    31,
    14,
    "18:30",
    "20:00",
    "experience",
    "Premium Cantonese dinner",
    "Hong Kong",
  );
  rest(32, 14, "23:45", "03:00");
  rest(33, 15, "04:00", "11:00");
  add(
    34,
    15,
    "12:00",
    "15:00",
    "experience",
    "Dim sum & waterfront sightseeing",
    "Kowloon",
  );
  experience(
    35,
    15,
    "17:00",
    "18:30",
    "Nightlife",
    "OZONE",
    "The Ritz-Carlton, Hong Kong",
    "Evening drinks overlooking Victoria Harbour.",
    "Planning allowance $40–80",
    "https://www.ritzcarlton.com/en/hotels/hkgkw-the-ritz-carlton-hong-kong/dining/",
    22.3033,
    114.1602,
  );
  experience(
    36,
    15,
    "19:00",
    "22:00",
    "Nightlife",
    "Lan Kwai Fong",
    "Central",
    "Explore Central’s nightlife district.",
    "Planning allowance $60–120",
    "https://www.lankwaifong.com/",
    22.2808,
    114.1555,
  );
  rest(37, 15, "22:30", "06:30");
  stay(38, 2, 16, "07:00", "07:20", "Check out");
  add(
    39,
    16,
    "07:20",
    "08:20",
    "transport",
    "Airport transfer",
    "North Point to HKG",
    "",
    {
      cityId: city(2),
      start: instant(dateOf(16), "07:20", HK),
      end: instant(dateOf(16), "08:20", HK),
      startZone: HK,
      endZone: HK,
    },
  );
  fly(
    40,
    "CX506",
    "Cathay Pacific",
    "HKG",
    "KIX",
    3,
    16,
    "10:25",
    HK,
    16,
    "15:10",
    JP,
    "Aircraft to be confirmed",
  );
  stay(41, 3, 16, "17:00", "17:30", "Check in");
  experience(
    42,
    16,
    "18:30",
    "21:00",
    "Nightlife",
    "Dotonbori",
    "Namba, Osaka",
    "Canal-side dining and neon-lit nightlife.",
    "Planning allowance $40–80",
    "https://www.dotonbori.or.jp/en/",
    34.6687,
    135.501,
  );
  add(
    43,
    17,
    "10:30",
    "14:30",
    "experience",
    "Osaka Castle & lunch",
    "Osaka Castle Park",
  );
  experience(
    44,
    17,
    "16:00",
    "17:30",
    "Spa",
    "SPA Cenvaree",
    "Centara Grand Osaka",
    "An off-property wellness appointment in Namba.",
    "Planning allowance $80–140",
    "https://www.centarahotelsresorts.com/centaragrand/cgoj",
    34.6612,
    135.5022,
  );
  add(45, 17, "18:30", "20:30", "experience", "Rooftop dining", "Osaka");
  rest(46, 18, "00:45", "04:00");
  rest(47, 18, "05:00", "11:00");
  add(
    48,
    18,
    "12:00",
    "16:00",
    "experience",
    "Shinsaibashi & Kuromon Market",
    "Osaka",
  );
  experience(
    49,
    18,
    "20:00",
    "21:00",
    "Social lounge",
    "Lounge Yula",
    "Kitashinchi, Osaka",
    "Optional social hospitality and conversation. Confirm English availability; allow 90 minutes to return before the opening session.",
    "Indicative ¥6,600 base · drinks extra",
    "https://lounge-yula.com/en.html",
    34.6965,
    135.4981,
    true,
  );
  rest(50, 19, "00:45", "04:00", 3);
  rest(51, 19, "05:00", "10:30", 3);
  stay(52, 3, 19, "11:00", "11:30", "Check out");
  const rail = add(
    53,
    19,
    "13:00",
    "15:30",
    "transport",
    "Nozomi Shinkansen",
    "Shin-Osaka → Tokyo",
    "Green Car. Target departure and arrival.",
    { estimate: 150, budget: "Rail", url: "https://smart-ex.jp/en/" },
  );
  train.push({
    id: id(6, 1),
    eventId: rail.id,
    from: "Shin-Osaka",
    to: "Tokyo",
    service: "Nozomi Shinkansen",
    cabin: "Green Car",
  });
  stay(54, 4, 19, "16:30", "17:00", "Check in");
  add(
    55,
    19,
    "18:00",
    "20:00",
    "nightlife",
    "Kabukicho exploration & dinner",
    "Shinjuku",
  );
  rest(56, 20, "00:45", "04:00");
  rest(57, 20, "05:00", "11:00");
  add(58, 20, "12:00", "15:30", "experience", "Shibuya & Omotesando", "Tokyo");
  add(
    59,
    20,
    "17:30",
    "18:45",
    "experience",
    "Early dinner in Roppongi",
    "Tokyo",
  );
  experience(
    60,
    20,
    "19:00",
    "20:00",
    "Social lounge",
    "Roppongi Club Chick",
    "Roppongi, Tokyo",
    "Optional evening conversation. Confirm English-speaking availability and return to the hotel before trading.",
    "Indicative ¥6,000/hour early base · service and tax extra",
    "https://www.chick.co.jp/roppongi/en/",
    35.6627,
    139.7337,
    true,
  );
  rest(61, 21, "00:45", "04:00");
  rest(62, 21, "05:00", "11:00");
  add(
    63,
    21,
    "12:00",
    "15:00",
    "experience",
    "Ginza shopping & lunch",
    "Ginza, Tokyo",
  );
  experience(
    64,
    21,
    "16:00",
    "18:00",
    "Spa",
    "Thermae-Yu Shinjuku",
    "Shinjuku, Tokyo",
    "Afternoon spa visit. Joule Spa at Hyatt Regency Tokyo is the alternative.",
    "Planning allowance $30–80",
    "https://thermae-yu.jp/",
    35.6948,
    139.7057,
  );
  experiences.push({
    id: id(5, 65),
    cityId: city(4),
    eventId: null,
    name: "Joule Spa",
    kind: "Spa",
    venue: "Hyatt Regency Tokyo",
    description:
      "Off-site alternative to Thermae-Yu for the May 21 afternoon spa visit.",
    priceNote: "Planning allowance $90–150",
    url: hyatt + "hyatt-regency/en-US/tyoty-hyatt-regency-tokyo",
    photo: photo("tokyo-hotel"),
    optional: true,
    lat: 35.6903,
    lon: 139.6914,
  });
  add(
    66,
    21,
    "19:00",
    "20:30",
    "experience",
    "Premium Japanese dinner",
    "Tokyo",
  );
  rest(67, 22, "00:45", "04:00");
  rest(68, 22, "05:00", "12:00");
  add(69, 22, "12:30", "16:30", "experience", "Brunch & shopping", "Tokyo");
  add(70, 22, "18:30", "19:45", "experience", "Premium dinner", "Shinjuku");
  experience(
    71,
    22,
    "20:00",
    "22:00",
    "Social lounge",
    "ORIGIN International Hostess Bar",
    "Shinjuku, Tokyo",
    "Reserve English-speaking hospitality and conversation after the final US session.",
    "Indicative ¥9,000/hour base · extras apply",
    "https://www.yumeiorigin.com/en",
    35.6955,
    139.7027,
  );
  experience(
    72,
    22,
    "22:15",
    "23:30",
    "Nightlife",
    "Golden Gai",
    "Shinjuku, Tokyo",
    "Optional late-evening visit to the small bars of Golden Gai.",
    "Planning allowance $30–80",
    "https://www.gotokyo.org/en/spot/62/",
    35.6942,
    139.7045,
    true,
  );
  stay(
    73,
    4,
    23,
    "11:00",
    "11:30",
    "Check out",
    "Store luggage at the hotel before brunch and final shopping.",
  );
  add(
    74,
    23,
    "12:00",
    "16:30",
    "experience",
    "Brunch & final shopping",
    "Tokyo",
  );
  add(
    75,
    23,
    "19:00",
    "20:00",
    "transport",
    "Transfer to Haneda Airport",
    "Toranomon to HND",
  );
  add(
    76,
    23,
    "20:00",
    "22:05",
    "transport",
    "ANA business class lounge",
    "Haneda Airport",
  );
  fly(
    77,
    "NH108",
    "ANA",
    "HND",
    "SFO",
    4,
    23,
    "22:55",
    JP,
    23,
    "16:35",
    SF,
    "ANA THE Room preferred · aircraft and cabin unconfirmed",
  );
  const journal: Trip["journal"] = [];
  for (const d of [10, 11, 12, 13, 14, 17, 18, 19, 20, 21]) {
    const date = dateOf(d),
      c = dest(d),
      zone = destinations[c].zone;
    journal.push({
      id: id(7, d),
      date,
      cityId: city(c),
      opening: null,
      closing: null,
      notes: "",
    });
    for (const kind of ["opening", "closing"] as const) {
      const n = d * 2 + (kind === "opening" ? 0 : 1);
      const e = add(
        100 + n,
        d,
        "09:30",
        "11:30",
        kind,
        "US market " + (kind === "opening" ? "open" : "close"),
        hotels[c - 1].name,
        "Protected regular-session trading window for US market date " +
          date +
          ".",
        {
          start: instant(date, kind === "opening" ? "09:30" : "15:00", NY),
          end: instant(date, kind === "opening" ? "11:30" : "16:00", NY),
          startZone: zone,
          endZone: zone,
          protected: true,
        },
      );
      sessions.push({ id: id(8, n), eventId: e.id, date, kind });
    }
  }
  for (const x of experiences) {
    const venue = hotels.find((h) => h.name === x.venue);
    if (venue) x.photo = venue.photo;
    if (x.name === "Xuan Spa") x.photo = photo("saigon-hotel");
    if (x.name === "Golden Gai") x.photo = photo("golden-gai");
    if (x.name === "Plateau Spa") x.photo = photo("hk-hotel");
    if (x.name === "OZONE") x.photo = photo("ozone");
  }
  const budget: BudgetItem[] = (
    [
      "Flights",
      "Hotels",
      "Rail",
      "Dining & transport",
      "Wellness",
      "Nightlife",
    ] as const
  ).map((category, i) => ({
    id: id(9, i),
    category,
    cityId: null,
    estimate: [11800, 0, 0, 1400, 400, 1500][i],
    actual: null,
    prepaid: 0,
  }));
  return {
    schemaVersion: 1,
    seedRevision: 3,
    id: asiaId,
    name: "Asia Trip",
    presentation: asiaPresentation,
    flightPolicy: asiaFlightPolicy,
    startDate: "2027-05-07",
    endDate: "2027-05-23",
    destinations,
    flights,
    hotels,
    events,
    train,
    experiences,
    budget,
    sessions,
    journal,
    tax: 0,
    loyalty: { existing: null, status: "Unspecified" },
  };
}
