/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Official Dasinya Private School Bus Routes, Drivers & Verified House Coordinates
 * Updated from Bus_Control_-_BUS_CONTROL_121d7997.pdf (Pages 1-7, 14 Buses)
 */

import type { StudentRecord } from './importedStudents';

export interface BusRider {
  label: string;
  matchedStudentIds: string[];
  gradeSectionLabel?: string;
}

export interface BusStop {
  id: string;
  order: number;
  studentNamesLabel: string;
  riders: BusRider[];
  googleMapsUrl: string | null;
  lat: number | null;
  lng: number | null;
  landmarkNote?: string;
}

export interface BusDriverRoute {
  id: string;
  code: string;
  pin: string;
  name: string;
  nameEn: string;
  routeLabel: string;
  routeLabelArKu: string;
  stops: BusStop[];
}

export const SCHOOL_LOCATION = {
  name: 'Dasinya Private School',
  nameKu: 'قوتابخانەیا داسنیا یا تایبەت',
  nameAr: 'مدرسة داسنيا الأهلية',
  lat: 36.8611058,
  lng: 42.9783187,
  googleMapsUrl: 'https://maps.app.goo.gl/h4MtMhy5Y4rCCquX8',
} as const;

export const DUHOK_CENTER = {
  lat: SCHOOL_LOCATION.lat,
  lng: SCHOOL_LOCATION.lng,
} as const;

export const DEFAULT_SUPABASE_BUS_ID = 'bus-1';

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/**
 * Automatically parses latitude and longitude from Google Maps location links.
 * Supports ?q=lat,lng, @lat,lng, ll=lat,lng, query=lat,lng, daddr=lat,lng, !3dlat!4dlng, and plain lat,lng strings.
 */
export function parseGoogleMapsCoords(url?: string | null): { lat: number; lng: number } | null {
  if (!url || typeof url !== 'string') return null;
  let decoded = url.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw string if URI decoding fails
  }

  // 1. ?q=lat,lng, &ll=lat,lng, ?query=lat,lng, daddr=lat,lng, center=lat,lng
  const queryParamMatch = decoded.match(
    /[?&](?:q|query|ll|daddr|saddr|center)=(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i
  );
  if (queryParamMatch) {
    const lat = Number(queryParamMatch[1]);
    const lng = Number(queryParamMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 2. @lat,lng (e.g. https://www.google.com/maps/@36.8611,42.9783,16z)
  const atMatch = decoded.match(/@(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 3. !3dLAT!4dLNG embedded coordinates in place URLs
  const bangMatch = decoded.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // 4. Plain "lat, lng" coordinate string
  const plainMatch = decoded.match(/^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (plainMatch) {
    const lat = Number(plainMatch[1]);
    const lng = Number(plainMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  return null;
}

/**
 * Resolves coordinates for a BusStop by parsing googleMapsUrl first and
 * falling back to pre-resolved lat/lng values on the stop record.
 */
export function resolveStopCoords(stop: BusStop): { lat: number; lng: number } | null {
  const parsedFromUrl = parseGoogleMapsCoords(stop.googleMapsUrl);
  if (parsedFromUrl) return parsedFromUrl;
  if (
    typeof stop.lat === 'number' &&
    typeof stop.lng === 'number' &&
    isValidLatLng(stop.lat, stop.lng)
  ) {
    return { lat: stop.lat, lng: stop.lng };
  }
  return null;
}

export const BUS_DRIVER_ROUTES: BusDriverRoute[] = [
  {
    "id": "drv-sardar-omar",
    "code": "BUS-01",
    "pin": "123456",
    "name": "سردار عمر عبدالله",
    "nameEn": "Sardar Omar Abdullah",
    "routeLabel": "Route 01 — Sardar Omar Abdullah",
    "routeLabelArKu": "المسار 01 — سردار عمر عبدالله",
    "stops": [
      {
        "id": "s-bus01-01",
        "order": 1,
        "studentNamesLabel": "جان لاوين • ايلا مصطفى",
        "riders": [
          {
            "label": "جان لاوين",
            "matchedStudentIds": [
              "DPS-5020422"
            ],
            "gradeSectionLabel": "G2A"
          },
          {
            "label": "ايلا مصطفى",
            "matchedStudentIds": [
              "DPS-5221838"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/tdB56Miv4NVCfQiLA",
        "lat": null,
        "lng": null
      },
      {
        "id": "s-bus01-02",
        "order": 2,
        "studentNamesLabel": "ھەيف ھرمان • ستير ھرمان • جوفاني جنان جبرائل",
        "riders": [
          {
            "label": "ھەيف ھرمان",
            "matchedStudentIds": [
              "DPS-5479920"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "ستير ھرمان",
            "matchedStudentIds": [
              "DPS-5479921"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "جوفاني جنان جبرائل",
            "matchedStudentIds": [
              "DPS-5889382"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/zt1VWCYcvtN1p5EE8",
        "lat": 36.863906,
        "lng": 42.981094
      },
      {
        "id": "s-bus01-03",
        "order": 3,
        "studentNamesLabel": "جان عبدالرحمن اوسو بس",
        "riders": [
          {
            "label": "جان عبدالرحمن اوسو بس",
            "matchedStudentIds": [
              "DPS-5471804"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/2LJCyyuorTSDUQ1g6",
        "lat": 36.863667,
        "lng": 42.98034
      },
      {
        "id": "s-bus01-04",
        "order": 4,
        "studentNamesLabel": "سيليا سعيد حسين • شاد سعيد",
        "riders": [
          {
            "label": "سيليا سعيد حسين",
            "matchedStudentIds": [
              "DPS-4654212"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "شاد سعيد",
            "matchedStudentIds": [
              "DPS-5317335"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sq4bC6MkdnVkBnJd9",
        "lat": 36.862831,
        "lng": 42.981813
      },
      {
        "id": "s-bus01-05",
        "order": 5,
        "studentNamesLabel": "پاشا ژڤان يوسف محمود • محمد",
        "riders": [
          {
            "label": "پاشا ژڤان يوسف محمود",
            "matchedStudentIds": [
              "DPS-5205260"
            ],
            "gradeSectionLabel": "G2B"
          },
          {
            "label": "محمد",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/mwGFTvP5Z921LvPn8",
        "lat": 36.865978,
        "lng": 42.982124
      },
      {
        "id": "s-bus01-06",
        "order": 6,
        "studentNamesLabel": "بەريز المان حازم • كوزةل المان • شيماء المان",
        "riders": [
          {
            "label": "بەريز المان حازم",
            "matchedStudentIds": [
              "DPS-743772"
            ],
            "gradeSectionLabel": "G9A"
          },
          {
            "label": "كوزةل المان",
            "matchedStudentIds": []
          },
          {
            "label": "شيماء المان",
            "matchedStudentIds": [
              "DPS-5150255"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Tg7dJF1mp9V7rc8s5",
        "lat": 36.863592,
        "lng": 42.983788
      },
      {
        "id": "s-bus01-07",
        "order": 7,
        "studentNamesLabel": "بيار احمد",
        "riders": [
          {
            "label": "بيار احمد",
            "matchedStudentIds": [
              "DPS-4734311"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/AfNLZA1sqzdaHpr16",
        "lat": 36.86668,
        "lng": 42.981076
      },
      {
        "id": "s-bus01-08",
        "order": 8,
        "studentNamesLabel": "سارا تحسين حسن",
        "riders": [
          {
            "label": "سارا تحسين حسن",
            "matchedStudentIds": [
              "DPS-3694739"
            ],
            "gradeSectionLabel": "G7A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ufCZ4rWJmZFgYKkC6",
        "lat": 36.8756,
        "lng": 42.981749
      },
      {
        "id": "s-bus01-09",
        "order": 9,
        "studentNamesLabel": "كرستيان زيا",
        "riders": [
          {
            "label": "كرستيان زيا",
            "matchedStudentIds": [
              "DPS-4255275"
            ],
            "gradeSectionLabel": "G4A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/xATH1EM9kEzYCqnj8",
        "lat": 36.875457,
        "lng": 42.986274
      },
      {
        "id": "s-bus01-10",
        "order": 10,
        "studentNamesLabel": "هيف عدنان محسن عبدالعزيز",
        "riders": [
          {
            "label": "هيف عدنان محسن عبدالعزيز",
            "matchedStudentIds": [
              "DPS-5660870"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/aKNa8P8BDSLgeoUa7",
        "lat": 36.873173,
        "lng": 42.987113
      },
      {
        "id": "s-bus01-11",
        "order": 11,
        "studentNamesLabel": "سهند محمد زهير",
        "riders": [
          {
            "label": "سهند محمد زهير",
            "matchedStudentIds": [
              "DPS-760177"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Jh8JRFRUE3MEXtLHA",
        "lat": 36.872316,
        "lng": 42.988672
      },
      {
        "id": "s-bus01-12",
        "order": 12,
        "studentNamesLabel": "بيلا بلند",
        "riders": [
          {
            "label": "بيلا بلند",
            "matchedStudentIds": [
              "DPS-5561067"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sK3G5Fng1rj81DYs6",
        "lat": 36.869678,
        "lng": 42.997984
      },
      {
        "id": "s-bus01-13",
        "order": 13,
        "studentNamesLabel": "لڤند عمر",
        "riders": [
          {
            "label": "لڤند عمر",
            "matchedStudentIds": [
              "DPS-5891394"
            ],
            "gradeSectionLabel": "G3B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/5tnYER7WjyV2Vshd9",
        "lat": 36.864084,
        "lng": 42.993198
      }
    ]
  },
  {
    "id": "drv-mohammed-abdulfatah",
    "code": "BUS-02",
    "pin": "123457",
    "name": "محمد عبدالفتاح مصطفى",
    "nameEn": "Muhammad Abdulfattah",
    "routeLabel": "Route 02 — Muhammad Abdulfattah",
    "routeLabelArKu": "المسار 02 — محمد عبدالفتاح مصطفى",
    "stops": [
      {
        "id": "s-bus02-01",
        "order": 1,
        "studentNamesLabel": "يوسف على",
        "riders": [
          {
            "label": "يوسف على",
            "matchedStudentIds": [
              "DPS-5857663"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/yQo5MG36szwkrdnHA",
        "lat": 36.863257,
        "lng": 42.982825
      },
      {
        "id": "s-bus02-02",
        "order": 2,
        "studentNamesLabel": "ليڤيان كاروان كاظم • هيفيان كاروان",
        "riders": [
          {
            "label": "ليڤيان كاروان كاظم",
            "matchedStudentIds": [
              "DPS-5687010"
            ],
            "gradeSectionLabel": "G1B"
          },
          {
            "label": "هيفيان كاروان",
            "matchedStudentIds": [
              "DPS-4303754"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/kY8L3bM6vYgBiJPK8",
        "lat": 36.840126,
        "lng": 43.016567
      },
      {
        "id": "s-bus02-03",
        "order": 3,
        "studentNamesLabel": "ليندا كاوار • اركان كاوار",
        "riders": [
          {
            "label": "ليندا كاوار",
            "matchedStudentIds": [
              "DPS-5127847"
            ],
            "gradeSectionLabel": "G5A"
          },
          {
            "label": "اركان كاوار",
            "matchedStudentIds": [
              "DPS-5127842"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/5w9adFt4qFD8eDeZ6",
        "lat": 36.840129,
        "lng": 43.016277
      },
      {
        "id": "s-bus02-04",
        "order": 4,
        "studentNamesLabel": "نور سلام",
        "riders": [
          {
            "label": "نور سلام",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sUWpL62RAzD9DN6L9",
        "lat": 36.836374,
        "lng": 43.049268
      },
      {
        "id": "s-bus02-05",
        "order": 5,
        "studentNamesLabel": "لاڤين ريڤينك",
        "riders": [
          {
            "label": "لاڤين ريڤينك",
            "matchedStudentIds": [
              "DPS-5479136"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7v2ADz1YwXsmENmA6",
        "lat": 36.839585,
        "lng": 43.049353
      },
      {
        "id": "s-bus02-06",
        "order": 6,
        "studentNamesLabel": "دالیا رائد جميل احمد",
        "riders": [
          {
            "label": "دالیا رائد جميل احمد",
            "matchedStudentIds": [
              "DPS-5020500"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/zvjqvGDzdwdPMy419",
        "lat": 36.835985,
        "lng": 43.062686
      },
      {
        "id": "s-bus02-07",
        "order": 7,
        "studentNamesLabel": "مصطفى رزكار محمد حسين • ايلين رزكار محمد حسين",
        "riders": [
          {
            "label": "مصطفى رزكار محمد حسين",
            "matchedStudentIds": [
              "DPS-5552966"
            ],
            "gradeSectionLabel": "G1B"
          },
          {
            "label": "ايلين رزكار محمد حسين",
            "matchedStudentIds": [
              "DPS-4647807"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/U3kmw62up9Qif8qR7",
        "lat": 36.844184,
        "lng": 43.053828
      },
      {
        "id": "s-bus02-08",
        "order": 8,
        "studentNamesLabel": "لاڤين كوفان • لاوەند كوفان",
        "riders": [
          {
            "label": "لاڤين كوفان",
            "matchedStudentIds": [
              "DPS-5148397"
            ],
            "gradeSectionLabel": "G4B"
          },
          {
            "label": "لاوەند كوفان",
            "matchedStudentIds": [
              "DPS-5613613"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/SCHyGw9L1KhJ7Wjk6",
        "lat": 36.844046,
        "lng": 43.053697
      },
      {
        "id": "s-bus02-09",
        "order": 9,
        "studentNamesLabel": "سناريا دلشاد",
        "riders": [
          {
            "label": "سناريا دلشاد",
            "matchedStudentIds": [
              "DPS-5552590"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/vwLMLBBBNcrkwyHL7",
        "lat": 36.84412,
        "lng": 43.053425
      },
      {
        "id": "s-bus02-10",
        "order": 10,
        "studentNamesLabel": "شھرام شابندر خیری محمد",
        "riders": [
          {
            "label": "شھرام شابندر خیری محمد",
            "matchedStudentIds": [
              "DPS-5592647"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/u1g9bvEdwU6KRWq59",
        "lat": 36.844046,
        "lng": 43.053697
      },
      {
        "id": "s-bus02-11",
        "order": 11,
        "studentNamesLabel": "بانە أدريس",
        "riders": [
          {
            "label": "بانە أدريس",
            "matchedStudentIds": [
              "DPS-4652675"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/kU7p46tCTUrmn4iv9",
        "lat": 36.846437,
        "lng": 43.046493
      },
      {
        "id": "s-bus02-12",
        "order": 12,
        "studentNamesLabel": "سوبار أمير",
        "riders": [
          {
            "label": "سوبار أمير",
            "matchedStudentIds": [
              "DPS-5475936"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/mQDAcC2ekKKfEcB48",
        "lat": 36.846479,
        "lng": 43.04554
      },
      {
        "id": "s-bus02-13",
        "order": 13,
        "studentNamesLabel": "جاك رشاد • بيتانوك رشاد",
        "riders": [
          {
            "label": "جاك رشاد",
            "matchedStudentIds": [
              "DPS-4564686"
            ],
            "gradeSectionLabel": "G5A"
          },
          {
            "label": "بيتانوك رشاد",
            "matchedStudentIds": [
              "DPS-4564660"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/bCXpyCLn1tmwXHpw8",
        "lat": 36.847408,
        "lng": 43.044382
      },
      {
        "id": "s-bus02-14",
        "order": 14,
        "studentNamesLabel": "بھ هيز طاھر",
        "riders": [
          {
            "label": "بھ هيز طاھر",
            "matchedStudentIds": [
              "DPS-5477992"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/AC7iAspMBs2rx5dk9",
        "lat": 36.84665,
        "lng": 43.042274
      },
      {
        "id": "s-bus02-15",
        "order": 15,
        "studentNamesLabel": "كرستوفر راني",
        "riders": [
          {
            "label": "كرستوفر راني",
            "matchedStudentIds": [
              "DPS-5659350"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/5NQc6S53aK6f3GB28",
        "lat": 36.841081,
        "lng": 43.014854
      }
    ]
  },
  {
    "id": "drv-ismail-omar",
    "code": "BUS-03",
    "pin": "123458",
    "name": "اسماعيل عمر عبدالله",
    "nameEn": "Ismail Omar Abdullah",
    "routeLabel": "Route 03 — Ismail Omar Abdullah",
    "routeLabelArKu": "المسار 03 — اسماعيل عمر عبدالله",
    "stops": [
      {
        "id": "s-bus03-01",
        "order": 1,
        "studentNamesLabel": "بارز زيرفان",
        "riders": [
          {
            "label": "بارز زيرفان",
            "matchedStudentIds": [
              "DPS-4886544"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Szk16KFhWNGMtoHM9",
        "lat": 36.857282,
        "lng": 42.975701
      },
      {
        "id": "s-bus03-02",
        "order": 2,
        "studentNamesLabel": "ادم ديار",
        "riders": [
          {
            "label": "ادم ديار",
            "matchedStudentIds": [
              "DPS-4787610"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/DKoMrXDsKhSxSCFK7",
        "lat": 36.855621,
        "lng": 42.973278
      },
      {
        "id": "s-bus03-03",
        "order": 3,
        "studentNamesLabel": "مجيد فتاح مجيد • لافين فتاح مجيد خلف • زانيار فتاح مجيد",
        "riders": [
          {
            "label": "مجيد فتاح مجيد",
            "matchedStudentIds": [
              "DPS-727454"
            ],
            "gradeSectionLabel": "G8A"
          },
          {
            "label": "لافين فتاح مجيد خلف",
            "matchedStudentIds": [
              "DPS-4330737"
            ],
            "gradeSectionLabel": "G4B"
          },
          {
            "label": "زانيار فتاح مجيد",
            "matchedStudentIds": [
              "DPS-3666118"
            ],
            "gradeSectionLabel": "G7A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Udbcxa4BAPQiYHF78",
        "lat": 36.854969,
        "lng": 42.972353
      },
      {
        "id": "s-bus03-04",
        "order": 4,
        "studentNamesLabel": "جود لاوەند شێرزاد",
        "riders": [
          {
            "label": "جود لاوەند شێرزاد",
            "matchedStudentIds": [
              "DPS-5701132"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/zihDocH9HczGwBER8",
        "lat": 36.85382,
        "lng": 42.972457
      },
      {
        "id": "s-bus03-05",
        "order": 5,
        "studentNamesLabel": "دلجان أياز عبدالرحيم • دلناز أياز عبدالرحيم حسين",
        "riders": [
          {
            "label": "دلجان أياز عبدالرحيم",
            "matchedStudentIds": [
              "DPS-4355687"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "دلناز أياز عبدالرحيم حسين",
            "matchedStudentIds": [
              "DPS-5530815"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/cbiYU2GVfhaUFbgc7",
        "lat": 36.854487,
        "lng": 42.971095
      },
      {
        "id": "s-bus03-06",
        "order": 6,
        "studentNamesLabel": "الند ماجد",
        "riders": [
          {
            "label": "الند ماجد",
            "matchedStudentIds": [
              "DPS-4899403"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/c6AP1XVrhDLGYopM7",
        "lat": 36.853885,
        "lng": 42.957692
      },
      {
        "id": "s-bus03-07",
        "order": 7,
        "studentNamesLabel": "إيان سامان رشيد عيسى",
        "riders": [
          {
            "label": "إيان سامان رشيد عيسى",
            "matchedStudentIds": [
              "DPS-5654417"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/EQCs95uBtwj2wMB67",
        "lat": 36.854419,
        "lng": 42.954764
      },
      {
        "id": "s-bus03-08",
        "order": 8,
        "studentNamesLabel": "اليف لزگين كريم • دنيز لزكين كريم حسن",
        "riders": [
          {
            "label": "اليف لزگين كريم",
            "matchedStudentIds": [
              "DPS-5653516"
            ],
            "gradeSectionLabel": "G2C"
          },
          {
            "label": "دنيز لزكين كريم حسن",
            "matchedStudentIds": [
              "DPS-4919853"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/kTfgneWGnyvEW4KD8",
        "lat": 36.852499,
        "lng": 42.952685
      },
      {
        "id": "s-bus03-09",
        "order": 9,
        "studentNamesLabel": "علي احمد حسين • اريز احمد حسين • ئانا احمد حسين احمد",
        "riders": [
          {
            "label": "علي احمد حسين",
            "matchedStudentIds": [
              "DPS-4233321"
            ],
            "gradeSectionLabel": "G5A"
          },
          {
            "label": "اريز احمد حسين",
            "matchedStudentIds": [
              "DPS-4898084"
            ],
            "gradeSectionLabel": "G3A"
          },
          {
            "label": "ئانا احمد حسين احمد",
            "matchedStudentIds": [
              "DPS-4899638"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/xQ9VL3ZiVNke1ko88",
        "lat": 36.851549,
        "lng": 42.946234
      },
      {
        "id": "s-bus03-10",
        "order": 10,
        "studentNamesLabel": "طاھر صلاح طاھر",
        "riders": [
          {
            "label": "طاھر صلاح طاھر",
            "matchedStudentIds": [
              "DPS-4294805"
            ],
            "gradeSectionLabel": "G6A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Qe5MUkbN97zdbKjg8",
        "lat": 36.859864,
        "lng": 42.962874,
        "landmarkNote": "Near DDK Restaurant, Anwar Mayi St, Duhok"
      },
      {
        "id": "s-bus03-11",
        "order": 11,
        "studentNamesLabel": "تھنيا حسن بھجت",
        "riders": [
          {
            "label": "تھنيا حسن بھجت",
            "matchedStudentIds": [
              "DPS-5715861"
            ],
            "gradeSectionLabel": "G3B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sTwB7PL1sVPFHuZ69",
        "lat": 36.850599,
        "lng": 42.960203
      },
      {
        "id": "s-bus03-12",
        "order": 12,
        "studentNamesLabel": "دليفيان ميفان محمدرشيد حجي",
        "riders": [
          {
            "label": "دليفيان ميفان محمدرشيد حجي",
            "matchedStudentIds": [
              "DPS-5616256"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/MM5rvmHrKNT4Evv6A",
        "lat": 36.850436,
        "lng": 42.960599
      }
    ]
  },
  {
    "id": "drv-mardan-ali",
    "code": "BUS-04",
    "pin": "123459",
    "name": "مردان على حصبي",
    "nameEn": "Mardan Ali Hasbi",
    "routeLabel": "Route 04 — Mardan Ali Hasbi",
    "routeLabelArKu": "المسار 04 — مردان على حصبي",
    "stops": [
      {
        "id": "s-bus04-01",
        "order": 1,
        "studentNamesLabel": "وھاج احمد عبداللطيف • ژين احمد عبداللطيف",
        "riders": [
          {
            "label": "وھاج احمد عبداللطيف",
            "matchedStudentIds": [
              "DPS-4167835"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "ژين احمد عبداللطيف",
            "matchedStudentIds": [
              "DPS-4929890"
            ],
            "gradeSectionLabel": "G4A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ywH3T9bJ9dKmJhjB9",
        "lat": 36.85499,
        "lng": 42.905427
      },
      {
        "id": "s-bus04-02",
        "order": 2,
        "studentNamesLabel": "لاوي هژي عابد",
        "riders": [
          {
            "label": "لاوي هژي عابد",
            "matchedStudentIds": [
              "DPS-5436100"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/DqBUVU1UQqN5YDwEA",
        "lat": 36.857399,
        "lng": 42.903975
      },
      {
        "id": "s-bus04-03",
        "order": 3,
        "studentNamesLabel": "ايزيك بشار مانويل",
        "riders": [
          {
            "label": "ايزيك بشار مانويل",
            "matchedStudentIds": [
              "DPS-5889414"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/xdTDcoLy7EncTEWC8",
        "lat": 36.857399,
        "lng": 42.903975
      },
      {
        "id": "s-bus04-04",
        "order": 4,
        "studentNamesLabel": "ساندرا محسن",
        "riders": [
          {
            "label": "ساندرا محسن",
            "matchedStudentIds": [
              "DPS-5538075"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/6REXyn3RZFShug2f7",
        "lat": 36.857399,
        "lng": 42.903975
      },
      {
        "id": "s-bus04-05",
        "order": 5,
        "studentNamesLabel": "امير علي جھور • ئەيوب علي جھور",
        "riders": [
          {
            "label": "امير علي جھور",
            "matchedStudentIds": [
              "DPS-3910198"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "ئەيوب علي جھور",
            "matchedStudentIds": [
              "DPS-5305151"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/fmMSYwkw1jk85hnj7",
        "lat": 36.857399,
        "lng": 42.903975
      },
      {
        "id": "s-bus04-06",
        "order": 6,
        "studentNamesLabel": "مير چەتو محمد",
        "riders": [
          {
            "label": "مير چەتو محمد",
            "matchedStudentIds": [
              "DPS-3700962"
            ],
            "gradeSectionLabel": "G7A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/iVZsjEMHnE6zyBnZ6",
        "lat": 36.860721,
        "lng": 42.91251
      },
      {
        "id": "s-bus04-07",
        "order": 7,
        "studentNamesLabel": "ئێلين فرھاد لزگين كريم • ئەلند فرھاد لزگين كريم",
        "riders": [
          {
            "label": "ئێلين فرھاد لزگين كريم",
            "matchedStudentIds": [
              "DPS-4148942"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "ئەلند فرھاد لزگين كريم",
            "matchedStudentIds": [
              "DPS-795398"
            ],
            "gradeSectionLabel": "G6A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Ngiyu9Jsmbo6Pb926",
        "lat": 36.860645,
        "lng": 42.912059
      },
      {
        "id": "s-bus04-08",
        "order": 8,
        "studentNamesLabel": "لنا اسماعيل صالح",
        "riders": [
          {
            "label": "لنا اسماعيل صالح",
            "matchedStudentIds": [
              "DPS-5362752"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/1n31AVN6Ucp98MBP9",
        "lat": 36.882801,
        "lng": 42.903328
      },
      {
        "id": "s-bus04-09",
        "order": 9,
        "studentNamesLabel": "روھات گوھدار سليمان • ريان گوھدار سليمان",
        "riders": [
          {
            "label": "روھات گوھدار سليمان",
            "matchedStudentIds": [
              "DPS-4770026"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "ريان گوھدار سليمان",
            "matchedStudentIds": [
              "DPS-5425732"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/PQVK9xAxswJTNpiz7",
        "lat": 36.882801,
        "lng": 42.903328
      },
      {
        "id": "s-bus04-10",
        "order": 10,
        "studentNamesLabel": "سليم شمال سليمان",
        "riders": [
          {
            "label": "سليم شمال سليمان",
            "matchedStudentIds": [
              "DPS-5857591"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/i164MF5u43eFxy1q7",
        "lat": 36.885059,
        "lng": 42.91102
      },
      {
        "id": "s-bus04-11",
        "order": 11,
        "studentNamesLabel": "لونا ارمان صدقي",
        "riders": [
          {
            "label": "لونا ارمان صدقي",
            "matchedStudentIds": [
              "DPS-5848956"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/qivyurHYwCWH2Sef8",
        "lat": 36.885059,
        "lng": 42.91102
      }
    ]
  },
  {
    "id": "drv-kaifi-abdullah",
    "code": "BUS-05",
    "pin": "123460",
    "name": "كيفي عبدالله محمد",
    "nameEn": "Kivi Abdullah Muhammad",
    "routeLabel": "Route 05 — Kivi Abdullah Muhammad",
    "routeLabelArKu": "المسار 05 — كيفي عبدالله محمد",
    "stops": [
      {
        "id": "s-bus05-01",
        "order": 1,
        "studentNamesLabel": "سيلين كاوارن عادل • شاد فريد • انا فريد",
        "riders": [
          {
            "label": "سيلين كاوارن عادل",
            "matchedStudentIds": [
              "DPS-4608019"
            ],
            "gradeSectionLabel": "G4B"
          },
          {
            "label": "شاد فريد",
            "matchedStudentIds": [
              "DPS-5893826"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "انا فريد",
            "matchedStudentIds": [
              "DPS-5310731"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sQWCuhhPBpb5ztKt5",
        "lat": 36.864676,
        "lng": 42.958512
      },
      {
        "id": "s-bus05-02",
        "order": 2,
        "studentNamesLabel": "عبدالله زيد • ملک یقظان صالح یونس",
        "riders": [
          {
            "label": "عبدالله زيد",
            "matchedStudentIds": [
              "DPS-3655806"
            ],
            "gradeSectionLabel": "G8A"
          },
          {
            "label": "ملک یقظان صالح یونس",
            "matchedStudentIds": [
              "DPS-5684429"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/AUvW9GjXsbEG4GGt8",
        "lat": 36.864153,
        "lng": 42.958471
      },
      {
        "id": "s-bus05-03",
        "order": 3,
        "studentNamesLabel": "لاوند سامي",
        "riders": [
          {
            "label": "لاوند سامي",
            "matchedStudentIds": [
              "DPS-5583129"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/K1RjF4VcCDegaDvV7",
        "lat": 36.865256,
        "lng": 42.960789
      },
      {
        "id": "s-bus05-04",
        "order": 4,
        "studentNamesLabel": "نازلی بناس رمضان",
        "riders": [
          {
            "label": "نازلی بناس رمضان",
            "matchedStudentIds": [
              "DPS-5894896"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/hn8Gi9o5qisBgSb59",
        "lat": 36.864865,
        "lng": 42.963261
      },
      {
        "id": "s-bus05-05",
        "order": 5,
        "studentNamesLabel": "لڤين فرھاد",
        "riders": [
          {
            "label": "لڤين فرھاد",
            "matchedStudentIds": [],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/M7uF74hzJhwcCH6q6",
        "lat": 36.874081,
        "lng": 42.951583
      },
      {
        "id": "s-bus05-06",
        "order": 6,
        "studentNamesLabel": "خھندە چلنک أحمد محمد • خورت چلنک",
        "riders": [
          {
            "label": "خھندە چلنک أحمد محمد",
            "matchedStudentIds": [
              "DPS-4623988"
            ],
            "gradeSectionLabel": "G5A"
          },
          {
            "label": "خورت چلنک",
            "matchedStudentIds": [
              "DPS-5851433"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/5ei4TaXt9T3VEA8h8",
        "lat": 36.880671,
        "lng": 42.952688
      },
      {
        "id": "s-bus05-07",
        "order": 7,
        "studentNamesLabel": "زانا وليد",
        "riders": [
          {
            "label": "زانا وليد",
            "matchedStudentIds": [
              "DPS-5472576"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/V9RTLRFwZ5HE1zk7A",
        "lat": 36.878448,
        "lng": 42.949525
      },
      {
        "id": "s-bus05-08",
        "order": 8,
        "studentNamesLabel": "لاوك بلند",
        "riders": [
          {
            "label": "لاوك بلند",
            "matchedStudentIds": [
              "DPS-5455897"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/bHGBwk3YhUkQDcYV9",
        "lat": 36.875153,
        "lng": 42.961769
      },
      {
        "id": "s-bus05-09",
        "order": 9,
        "studentNamesLabel": "ژيان رضوان • هافين رضوان • ارژين رضوان",
        "riders": [
          {
            "label": "ژيان رضوان",
            "matchedStudentIds": [
              "DPS-4728697"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "هافين رضوان",
            "matchedStudentIds": [
              "DPS-5659353"
            ],
            "gradeSectionLabel": "G2C"
          },
          {
            "label": "ارژين رضوان",
            "matchedStudentIds": [
              "DPS-4469361"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/8jzbBTeib1zUjVqu7",
        "lat": 36.875153,
        "lng": 42.961769
      },
      {
        "id": "s-bus05-10",
        "order": 10,
        "studentNamesLabel": "شاد شفان • لاوك شفان",
        "riders": [
          {
            "label": "شاد شفان",
            "matchedStudentIds": [
              "DPS-4537710"
            ],
            "gradeSectionLabel": "G4B"
          },
          {
            "label": "لاوك شفان",
            "matchedStudentIds": [
              "DPS-5893823"
            ],
            "gradeSectionLabel": "G3B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/f3N4z5VFL7GeTUdQ8",
        "lat": 36.875153,
        "lng": 42.961769
      },
      {
        "id": "s-bus05-11",
        "order": 11,
        "studentNamesLabel": "عمر هه فال صلاح • ايلا هڤال",
        "riders": [
          {
            "label": "عمر هه فال صلاح",
            "matchedStudentIds": [
              "DPS-4275907"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "ايلا هڤال",
            "matchedStudentIds": [
              "DPS-5526421"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/zDGufzq8oC3myTJG9",
        "lat": 36.87436,
        "lng": 42.95949
      },
      {
        "id": "s-bus05-12",
        "order": 12,
        "studentNamesLabel": "یاد سگفان • محمد علي",
        "riders": [
          {
            "label": "یاد سگفان",
            "matchedStudentIds": [
              "DPS-4270582"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "محمد علي",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/mVxS7tzw2Eac29z99",
        "lat": 36.870344,
        "lng": 42.967659
      },
      {
        "id": "s-bus05-13",
        "order": 13,
        "studentNamesLabel": "ديفد سمير عبدالله",
        "riders": [
          {
            "label": "ديفد سمير عبدالله",
            "matchedStudentIds": [
              "DPS-4355798"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/2y3yANGCzvaMD5pk9",
        "lat": 36.861062,
        "lng": 42.965937
      }
    ]
  },
  {
    "id": "drv-abdullah-ahmad",
    "code": "BUS-06",
    "pin": "123461",
    "name": "عبدالله احمد عبدالله",
    "nameEn": "Abdullah Ahmed Abdullah",
    "routeLabel": "Route 06 — Abdullah Ahmed Abdullah",
    "routeLabelArKu": "المسار 06 — عبدالله احمد عبدالله",
    "stops": [
      {
        "id": "s-bus06-01",
        "order": 1,
        "studentNamesLabel": "وسيم شيرزاد صالح احمد",
        "riders": [
          {
            "label": "وسيم شيرزاد صالح احمد",
            "matchedStudentIds": [
              "DPS-5474039"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/cjjqb7FT2v5XsHQU7",
        "lat": 36.851306,
        "lng": 42.982848
      },
      {
        "id": "s-bus06-02",
        "order": 2,
        "studentNamesLabel": "ايان سامان رشيد عيسى",
        "riders": [
          {
            "label": "ايان سامان رشيد عيسى",
            "matchedStudentIds": [
              "DPS-5654417"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/NQvRCaH93fAFmGDF9",
        "lat": 36.846834,
        "lng": 42.98686
      },
      {
        "id": "s-bus06-03",
        "order": 3,
        "studentNamesLabel": "محمد • بروج نيرون تحسين صالح",
        "riders": [
          {
            "label": "محمد",
            "matchedStudentIds": [
              "DPS-4901951"
            ],
            "gradeSectionLabel": "G3A"
          },
          {
            "label": "بروج نيرون تحسين صالح",
            "matchedStudentIds": [
              "DPS-4921955"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/nZZ1hRZ8UK26Fs4q9",
        "lat": 36.842935,
        "lng": 43.003359
      },
      {
        "id": "s-bus06-04",
        "order": 4,
        "studentNamesLabel": "عمر",
        "riders": [
          {
            "label": "عمر",
            "matchedStudentIds": [
              "DPS-4900969"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/iVAwiZaihraFSaTs7",
        "lat": 36.843619,
        "lng": 43.009625
      },
      {
        "id": "s-bus06-05",
        "order": 5,
        "studentNamesLabel": "هاري ئامانج مصطفى نجمان",
        "riders": [
          {
            "label": "هاري ئامانج مصطفى نجمان",
            "matchedStudentIds": [
              "DPS-4963172"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/KMSNYBPf4PXvZ5ti7",
        "lat": 36.842091,
        "lng": 43.015918
      },
      {
        "id": "s-bus06-06",
        "order": 6,
        "studentNamesLabel": "انا 6A • زكريا پێشکھڤت عبدالکریم",
        "riders": [
          {
            "label": "انا 6A",
            "matchedStudentIds": [
              "DPS-4206756"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "زكريا پێشکھڤت عبدالکریم",
            "matchedStudentIds": [
              "DPS-4661926"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/kn43mnqjWAP7UquT6",
        "lat": 36.84316,
        "lng": 43.016233
      },
      {
        "id": "s-bus06-07",
        "order": 7,
        "studentNamesLabel": "شوکت مزیر شوکت عابد",
        "riders": [
          {
            "label": "شوکت مزیر شوکت عابد",
            "matchedStudentIds": [
              "DPS-5502432"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ht4ipiM6i8ujAK1s8",
        "lat": 36.84576,
        "lng": 43.014543
      },
      {
        "id": "s-bus06-08",
        "order": 8,
        "studentNamesLabel": "ادم زیاد",
        "riders": [
          {
            "label": "ادم زیاد",
            "matchedStudentIds": [
              "DPS-5505766"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/xy5ADhFEwq6RbF8G6",
        "lat": 36.844838,
        "lng": 43.010664
      },
      {
        "id": "s-bus06-09",
        "order": 9,
        "studentNamesLabel": "یاد ئالان",
        "riders": [
          {
            "label": "یاد ئالان",
            "matchedStudentIds": [
              "DPS-4497886"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/GV9aD6Wkr4iJ6xrj6",
        "lat": 36.845217,
        "lng": 43.010113
      },
      {
        "id": "s-bus06-10",
        "order": 10,
        "studentNamesLabel": "اتروش سردار جمیل محمدامین",
        "riders": [
          {
            "label": "اتروش سردار جمیل محمدامین",
            "matchedStudentIds": [
              "DPS-5460290"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/cHAu351d7vhowwFk9",
        "lat": 36.844087,
        "lng": 43.00698
      },
      {
        "id": "s-bus06-11",
        "order": 11,
        "studentNamesLabel": "بیلین نوزاد",
        "riders": [
          {
            "label": "بیلین نوزاد",
            "matchedStudentIds": [
              "DPS-5360778"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/bYwHBXJ7aUVraTL89",
        "lat": 36.843851,
        "lng": 42.994293
      },
      {
        "id": "s-bus06-12",
        "order": 12,
        "studentNamesLabel": "مهران چەپەر رمزی احمد",
        "riders": [
          {
            "label": "مهران چەپەر رمزی احمد",
            "matchedStudentIds": [
              "DPS-4946619"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/uCTdK4LULkDvrQ91A",
        "lat": 36.843985,
        "lng": 42.985838
      },
      {
        "id": "s-bus06-13",
        "order": 13,
        "studentNamesLabel": "شايا ھەڤگر عابد سليمان • شيلا هه فكر عابد سليمان",
        "riders": [
          {
            "label": "شايا ھەڤگر عابد سليمان",
            "matchedStudentIds": [
              "DPS-4537705"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "شيلا هه فكر عابد سليمان",
            "matchedStudentIds": [
              "DPS-5041430"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/o2PDLppQ3VXFKgFt7",
        "lat": 36.841846,
        "lng": 42.96329
      },
      {
        "id": "s-bus06-14",
        "order": 14,
        "studentNamesLabel": "هه يف نيجيرفان • علي نيجيرفان",
        "riders": [
          {
            "label": "هه يف نيجيرفان",
            "matchedStudentIds": [
              "DPS-4944998"
            ],
            "gradeSectionLabel": "G3B"
          },
          {
            "label": "علي نيجيرفان",
            "matchedStudentIds": [
              "DPS-5685651"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/QaDQ1JeRJbj8XHt77",
        "lat": 36.842088,
        "lng": 42.961383
      }
    ]
  },
  {
    "id": "drv-abdulqadir-rashid",
    "code": "BUS-07",
    "pin": "123462",
    "name": "قادر رشيد سعدى",
    "nameEn": "Qadir Rashid Saadi",
    "routeLabel": "Route 07 — Qadir Rashid Saadi",
    "routeLabelArKu": "المسار 07 — قادر رشيد سعدى",
    "stops": [
      {
        "id": "s-bus07-01",
        "order": 1,
        "studentNamesLabel": "يحيى فاخر",
        "riders": [
          {
            "label": "يحيى فاخر",
            "matchedStudentIds": [
              "DPS-5433079"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Ag7YdF9rmGWGSV6A6",
        "lat": 36.870223,
        "lng": 42.933702
      },
      {
        "id": "s-bus07-02",
        "order": 2,
        "studentNamesLabel": "ديفد فهد",
        "riders": [
          {
            "label": "ديفد فهد",
            "matchedStudentIds": [
              "DPS-5889399"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/fP6Lu2E2sGXQgdxG6",
        "lat": 36.873347,
        "lng": 42.938315
      },
      {
        "id": "s-bus07-03",
        "order": 3,
        "studentNamesLabel": "حسين لشكر حسين • سیلا لشکھر حسین عمرخان • ئیلا لشکھر حسین عمرخان • میلا لشکھر حسین عمرخان",
        "riders": [
          {
            "label": "حسين لشكر حسين",
            "matchedStudentIds": [
              "DPS-5479319"
            ],
            "gradeSectionLabel": "G4B"
          },
          {
            "label": "سیلا لشکھر حسین عمرخان",
            "matchedStudentIds": [
              "DPS-3655557"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "ئیلا لشکھر حسین عمرخان",
            "matchedStudentIds": [
              "DPS-5536506"
            ],
            "gradeSectionLabel": "G1C"
          },
          {
            "label": "میلا لشکھر حسین عمرخان",
            "matchedStudentIds": [
              "DPS-5479322"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/sNS5SjXSCT7Wjdw66",
        "lat": 36.872646,
        "lng": 42.939304
      },
      {
        "id": "s-bus07-04",
        "order": 4,
        "studentNamesLabel": "أرجان زیاد علی جانگیر",
        "riders": [
          {
            "label": "أرجان زیاد علی جانگیر",
            "matchedStudentIds": [
              "DPS-4907069"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/KkrFoVqj4LiGV3QF8",
        "lat": 36.872025,
        "lng": 42.940189
      },
      {
        "id": "s-bus07-05",
        "order": 5,
        "studentNamesLabel": "پاریز بیار فتاح جمیل",
        "riders": [
          {
            "label": "پاریز بیار فتاح جمیل",
            "matchedStudentIds": [
              "DPS-5622623"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/uuq6pzDstqEfnDo59",
        "lat": 36.874803,
        "lng": 42.938978
      },
      {
        "id": "s-bus07-06",
        "order": 6,
        "studentNamesLabel": "زانا نزار • بيل نزار نادر يونس",
        "riders": [
          {
            "label": "زانا نزار",
            "matchedStudentIds": [
              "DPS-4564370"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "بيل نزار نادر يونس",
            "matchedStudentIds": [
              "DPS-4564411"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ndbpiicnGjCiqSn16",
        "lat": 36.874041,
        "lng": 42.941981
      },
      {
        "id": "s-bus07-07",
        "order": 7,
        "studentNamesLabel": "داڤید ڤاروش اونیک",
        "riders": [
          {
            "label": "داڤید ڤاروش اونیک",
            "matchedStudentIds": [
              "DPS-3655795"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/j1AWh7XWXoXDUzHh8",
        "lat": 36.875972,
        "lng": 42.941923
      },
      {
        "id": "s-bus07-08",
        "order": 8,
        "studentNamesLabel": "لاوی دیار",
        "riders": [
          {
            "label": "لاوی دیار",
            "matchedStudentIds": [
              "DPS-5475720"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/XMqKySAESGtm7ssA8",
        "lat": 36.876133,
        "lng": 42.944009
      },
      {
        "id": "s-bus07-09",
        "order": 9,
        "studentNamesLabel": "کاران کارزان",
        "riders": [
          {
            "label": "کاران کارزان",
            "matchedStudentIds": [
              "DPS-5622741"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/eNtuHN59ke7TSpqo9",
        "lat": 36.876716,
        "lng": 42.947445
      },
      {
        "id": "s-bus07-10",
        "order": 10,
        "studentNamesLabel": "اناء اوميد شاهجان محمد طاهر",
        "riders": [
          {
            "label": "اناء اوميد شاهجان محمد طاهر",
            "matchedStudentIds": [
              "DPS-4919054"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/mp6FLh692xRDFnjJ6",
        "lat": 36.877005,
        "lng": 42.946691
      },
      {
        "id": "s-bus07-11",
        "order": 11,
        "studentNamesLabel": "محمد مصطفى",
        "riders": [
          {
            "label": "محمد مصطفى",
            "matchedStudentIds": [
              "DPS-5426447"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/yPjgyfyBt6wx2CzT9",
        "lat": 36.876337,
        "lng": 42.946077
      },
      {
        "id": "s-bus07-12",
        "order": 12,
        "studentNamesLabel": "جودی عمر",
        "riders": [
          {
            "label": "جودی عمر",
            "matchedStudentIds": [
              "DPS-5501794"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/DYZUvnDVCqaKafan9",
        "lat": 36.877705,
        "lng": 42.941903
      },
      {
        "id": "s-bus07-13",
        "order": 13,
        "studentNamesLabel": "شاهي احسان",
        "riders": [
          {
            "label": "شاهي احسان",
            "matchedStudentIds": [
              "DPS-4355904"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/uCG71PTdbKAyBu4V8",
        "lat": 36.885574,
        "lng": 42.918093
      },
      {
        "id": "s-bus07-14",
        "order": 14,
        "studentNamesLabel": "ھیوا عبدالرحمن",
        "riders": [
          {
            "label": "ھیوا عبدالرحمن",
            "matchedStudentIds": [
              "DPS-5654529"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/aZAAaM7csokSvxf7A",
        "lat": 36.890178,
        "lng": 42.918231
      }
    ]
  },
  {
    "id": "drv-dilgash",
    "code": "BUS-08",
    "pin": "123463",
    "name": "دلگش جميل حسن",
    "nameEn": "Dilgash Jameel Hassan",
    "routeLabel": "Route 08 — Dilgash Jameel Hassan",
    "routeLabelArKu": "المسار 08 — دلگش جميل حسن",
    "stops": [
      {
        "id": "s-bus08-01",
        "order": 1,
        "studentNamesLabel": "ادم ديفد",
        "riders": [
          {
            "label": "ادم ديفد",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/J9rk88xd9sJ8PeXB9",
        "lat": 36.8606,
        "lng": 42.982097,
        "landmarkNote": "Near Duhok Polytechnic University, Mazi Qr"
      },
      {
        "id": "s-bus08-02",
        "order": 2,
        "studentNamesLabel": "الين فرياد محمد",
        "riders": [
          {
            "label": "الين فرياد محمد",
            "matchedStudentIds": [
              "DPS-2516265"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7qHCcSu6QpVecpRG8",
        "lat": 36.861632,
        "lng": 42.974353,
        "landmarkNote": "Near Callenza24, Anwar Mayi Rd, Duhok"
      },
      {
        "id": "s-bus08-03",
        "order": 3,
        "studentNamesLabel": "يوسف عبدالخالق",
        "riders": [
          {
            "label": "يوسف عبدالخالق",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/6b7Kb7L1rb8VPqy36",
        "lat": 36.862437,
        "lng": 42.972203,
        "landmarkNote": "K.R.O (VX6C+XVG), Duhok"
      },
      {
        "id": "s-bus08-04",
        "order": 4,
        "studentNamesLabel": "بەريز اوميد نجيب محمد",
        "riders": [
          {
            "label": "بەريز اوميد نجيب محمد",
            "matchedStudentIds": [
              "DPS-4242469"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/HaJHZSr5YbTrTgEr5",
        "lat": 36.859864,
        "lng": 42.962874,
        "landmarkNote": "Near DDK Restaurant, Anwar Mayi St, Duhok"
      },
      {
        "id": "s-bus08-05",
        "order": 5,
        "studentNamesLabel": "هيڤا شيوەر شيرزاد محمد",
        "riders": [
          {
            "label": "هيڤا شيوەر شيرزاد محمد",
            "matchedStudentIds": [
              "DPS-5526417"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/UuLHFkUrbBWEtufJ8",
        "lat": 36.866609,
        "lng": 42.957079,
        "landmarkNote": "Near Duhok Mall, Qazi Mohammad Rd"
      },
      {
        "id": "s-bus08-06",
        "order": 6,
        "studentNamesLabel": "باران شيرزاد • هيوا شيروان • محمد داود عبدالسلام یاسین",
        "riders": [
          {
            "label": "باران شيرزاد",
            "matchedStudentIds": [
              "DPS-5434248"
            ],
            "gradeSectionLabel": "G1C"
          },
          {
            "label": "هيوا شيروان",
            "matchedStudentIds": [
              "DPS-5511735"
            ],
            "gradeSectionLabel": "G2A"
          },
          {
            "label": "محمد داود عبدالسلام یاسین",
            "matchedStudentIds": [
              "DPS-5472575"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/BgWMXGVnKf3E6i9f8",
        "lat": 36.870312,
        "lng": 42.967109,
        "landmarkNote": "Near Judi Mosque (VXC8+4RH), Duhok"
      },
      {
        "id": "s-bus08-07",
        "order": 7,
        "studentNamesLabel": "محمد پاوان • میر وارڤین قادر احمد • محمد مصطفى حسین رشاد",
        "riders": [
          {
            "label": "محمد پاوان",
            "matchedStudentIds": [
              "DPS-5424807"
            ],
            "gradeSectionLabel": "G1B"
          },
          {
            "label": "میر وارڤین قادر احمد",
            "matchedStudentIds": [
              "DPS-5604539"
            ],
            "gradeSectionLabel": "G1B"
          },
          {
            "label": "محمد مصطفى حسین رشاد",
            "matchedStudentIds": [
              "DPS-4610823"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/84c8rMX3tegEp9za8",
        "lat": 36.86285,
        "lng": 42.9718,
        "landmarkNote": "Near Grnjin Dental Center, KRO Horses Roundabout, Duhok"
      },
      {
        "id": "s-bus08-08",
        "order": 8,
        "studentNamesLabel": "لاوەند حکمت محمد • ايدن وسيم • ملك وسيم",
        "riders": [
          {
            "label": "لاوەند حکمت محمد",
            "matchedStudentIds": [
              "DPS-901534"
            ],
            "gradeSectionLabel": "G9A"
          },
          {
            "label": "ايدن وسيم",
            "matchedStudentIds": [
              "DPS-4111828"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "ملك وسيم",
            "matchedStudentIds": [
              "DPS-3676588"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/vKNoo4WZUJHm7TpGA",
        "lat": 36.867238,
        "lng": 42.971672,
        "landmarkNote": "Near Depar Mall, Qazi Mohammad Rd (VX8C+VMV), Duhok"
      }
    ]
  },
  {
    "id": "drv-safeen",
    "code": "BUS-09",
    "pin": "123464",
    "name": "سفين سفر حسني",
    "nameEn": "Safin Safar Husny",
    "routeLabel": "Route 09 — Safin Safar Husny",
    "routeLabelArKu": "المسار 09 — سفين سفر حسني",
    "stops": [
      {
        "id": "s-bus09-01",
        "order": 1,
        "studentNamesLabel": "نور زيره ك محمد 6A",
        "riders": [
          {
            "label": "نور زيره ك محمد 6A",
            "matchedStudentIds": [
              "DPS-4127307"
            ],
            "gradeSectionLabel": "G6A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7m2Q2oecLBA1yH5v6",
        "lat": 36.8582,
        "lng": 42.94894
      },
      {
        "id": "s-bus09-02",
        "order": 2,
        "studentNamesLabel": "لارين عماد خليل ابراهيم • لانا عيماد خليل ابراهيم • شاه • شالين هيمن محمد 8A • داریان محمد امین سعید • سالم چلنک سالم مصطفى • كرستيان 8A",
        "riders": [
          {
            "label": "لارين عماد خليل ابراهيم",
            "matchedStudentIds": [
              "DPS-4619923"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "لانا عيماد خليل ابراهيم",
            "matchedStudentIds": [
              "DPS-5848950"
            ],
            "gradeSectionLabel": "G1A"
          },
          {
            "label": "شاه",
            "matchedStudentIds": []
          },
          {
            "label": "شالين هيمن محمد 8A",
            "matchedStudentIds": [
              "DPS-587533"
            ],
            "gradeSectionLabel": "G8A"
          },
          {
            "label": "داریان محمد امین سعید",
            "matchedStudentIds": [
              "DPS-5880787"
            ],
            "gradeSectionLabel": "G1A"
          },
          {
            "label": "سالم چلنک سالم مصطفى",
            "matchedStudentIds": [
              "DPS-5459800"
            ],
            "gradeSectionLabel": "G1B"
          },
          {
            "label": "كرستيان 8A",
            "matchedStudentIds": [
              "DPS-3679583"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/FaTNREz4hYSc3BQj9",
        "lat": 36.858368,
        "lng": 42.946884
      },
      {
        "id": "s-bus09-03",
        "order": 3,
        "studentNamesLabel": "ئیفا فاضل احمد",
        "riders": [
          {
            "label": "ئیفا فاضل احمد",
            "matchedStudentIds": [
              "DPS-5892688"
            ],
            "gradeSectionLabel": "G4B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/FfcECkiVD8CBiVrt6",
        "lat": 36.857212,
        "lng": 42.94584
      },
      {
        "id": "s-bus09-04",
        "order": 4,
        "studentNamesLabel": "أرجان زیاد علی جانگیر 2A • تانیا عصمت محمود محمد 5A • قیس موید طارق شوباص 7A • ايلا • ئیڤا بوتان برھان محمد أمین 2A",
        "riders": [
          {
            "label": "أرجان زیاد علی جانگیر 2A",
            "matchedStudentIds": [
              "DPS-4907069"
            ],
            "gradeSectionLabel": "G2A"
          },
          {
            "label": "تانیا عصمت محمود محمد 5A",
            "matchedStudentIds": [
              "DPS-4312375"
            ],
            "gradeSectionLabel": "G5A"
          },
          {
            "label": "قیس موید طارق شوباص 7A",
            "matchedStudentIds": [
              "DPS-3694966"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "ايلا",
            "matchedStudentIds": [
              "DPS-5526378"
            ],
            "gradeSectionLabel": "G1A"
          },
          {
            "label": "ئیڤا بوتان برھان محمد أمین 2A",
            "matchedStudentIds": [
              "DPS-5334688"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/EcZKadmJJf3XsZ4v8",
        "lat": 36.856913,
        "lng": 42.946369
      },
      {
        "id": "s-bus09-05",
        "order": 5,
        "studentNamesLabel": "كرستوفر راني 2C • بويەر امين عمر 6A • ايلاف عمر 2A",
        "riders": [
          {
            "label": "كرستوفر راني 2C",
            "matchedStudentIds": [
              "DPS-5659350"
            ],
            "gradeSectionLabel": "G2C"
          },
          {
            "label": "بويەر امين عمر 6A",
            "matchedStudentIds": [
              "DPS-4300491"
            ],
            "gradeSectionLabel": "G6A"
          },
          {
            "label": "ايلاف عمر 2A",
            "matchedStudentIds": [
              "DPS-5526405"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/b1AJazjBxDaZzcMr5",
        "lat": 36.856107,
        "lng": 42.94612
      },
      {
        "id": "s-bus09-06",
        "order": 6,
        "studentNamesLabel": "میلا ھەکار نافع رمضان 5A",
        "riders": [
          {
            "label": "میلا ھەکار نافع رمضان 5A",
            "matchedStudentIds": [
              "DPS-4944226"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/VUrR7T3Shfug5Ei46",
        "lat": 36.851427,
        "lng": 42.938695
      }
    ]
  },
  {
    "id": "drv-kamiran-ramadan",
    "code": "BUS-10",
    "pin": "123465",
    "name": "كاميران محمد رمضان",
    "nameEn": "Kamiran Muhammad Ramadan",
    "routeLabel": "Route 10 — Kamiran Muhammad Ramadan",
    "routeLabelArKu": "المسار 10 — كاميران محمد رمضان",
    "stops": [
      {
        "id": "s-bus10-01",
        "order": 1,
        "studentNamesLabel": "ساڤان",
        "riders": [
          {
            "label": "ساڤان",
            "matchedStudentIds": [
              "DPS-5438626"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/NjqPUQ6PSPvkMbFs7",
        "lat": 36.864051,
        "lng": 42.956016
      },
      {
        "id": "s-bus10-02",
        "order": 2,
        "studentNamesLabel": "ماربیل",
        "riders": [
          {
            "label": "ماربیل",
            "matchedStudentIds": [
              "DPS-4289451"
            ],
            "gradeSectionLabel": "G5A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/TAaBvSsBwkAduAmg9",
        "lat": 36.872513,
        "lng": 42.949795
      },
      {
        "id": "s-bus10-03",
        "order": 3,
        "studentNamesLabel": "رین لیث",
        "riders": [
          {
            "label": "رین لیث",
            "matchedStudentIds": [
              "DPS-3656436"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7jQqWYkVmBvpYcvy9",
        "lat": 36.873502,
        "lng": 42.951628
      },
      {
        "id": "s-bus10-04",
        "order": 4,
        "studentNamesLabel": "بیلسان کفان",
        "riders": [
          {
            "label": "بیلسان کفان",
            "matchedStudentIds": [
              "DPS-5321566"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/FS7MweqNLx75geSL7",
        "lat": 36.876287,
        "lng": 42.951167
      },
      {
        "id": "s-bus10-05",
        "order": 5,
        "studentNamesLabel": "میلیا شیرزاد",
        "riders": [
          {
            "label": "میلیا شیرزاد",
            "matchedStudentIds": [
              "DPS-5848952"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/TmWdgmxy6rKkuQDU6",
        "lat": 36.882972,
        "lng": 42.94762
      },
      {
        "id": "s-bus10-06",
        "order": 6,
        "studentNamesLabel": "مینا",
        "riders": [
          {
            "label": "مینا",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7YN3zYVEU5LRhNuJ9",
        "lat": 36.881388,
        "lng": 42.944034
      },
      {
        "id": "s-bus10-07",
        "order": 7,
        "studentNamesLabel": "بارثینیا",
        "riders": [
          {
            "label": "بارثینیا",
            "matchedStudentIds": [
              "DPS-4774751"
            ],
            "gradeSectionLabel": "G4A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/JbC4kPmzpPLEiDVD8",
        "lat": 36.88156,
        "lng": 42.942116
      },
      {
        "id": "s-bus10-08",
        "order": 8,
        "studentNamesLabel": "سایا • شان • مؤمن",
        "riders": [
          {
            "label": "سایا",
            "matchedStudentIds": [
              "DPS-623515"
            ],
            "gradeSectionLabel": "G9A"
          },
          {
            "label": "شان",
            "matchedStudentIds": [
              "DPS-4311937"
            ],
            "gradeSectionLabel": "G5B"
          },
          {
            "label": "مؤمن",
            "matchedStudentIds": [
              "DPS-2592854"
            ],
            "gradeSectionLabel": "G9A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/aDaCXL8J3LFTAwwT9",
        "lat": 36.884267,
        "lng": 42.937799
      },
      {
        "id": "s-bus10-09",
        "order": 9,
        "studentNamesLabel": "جنة • اناء اومید شاھجان محمد طاھر • اخرت • دوسکی",
        "riders": [
          {
            "label": "جنة",
            "matchedStudentIds": [
              "DPS-5429100"
            ],
            "gradeSectionLabel": "G2C"
          },
          {
            "label": "اناء اومید شاھجان محمد طاھر",
            "matchedStudentIds": [
              "DPS-4919054"
            ],
            "gradeSectionLabel": "G2B"
          },
          {
            "label": "اخرت",
            "matchedStudentIds": [
              "DPS-5429094"
            ],
            "gradeSectionLabel": "G2C"
          },
          {
            "label": "دوسکی",
            "matchedStudentIds": []
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ahv2aqUPYb3t8Nk39",
        "lat": 36.878753,
        "lng": 42.928467
      },
      {
        "id": "s-bus10-10",
        "order": 10,
        "studentNamesLabel": "ادم 7A • تانیا 3B",
        "riders": [
          {
            "label": "ادم 7A",
            "matchedStudentIds": [
              "DPS-3664628"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "تانیا 3B",
            "matchedStudentIds": [
              "DPS-5226857"
            ],
            "gradeSectionLabel": "G3B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Q65XVAQJwzoQc8Hx8",
        "lat": 36.880122,
        "lng": 42.927401
      },
      {
        "id": "s-bus10-11",
        "order": 11,
        "studentNamesLabel": "شان",
        "riders": [
          {
            "label": "شان",
            "matchedStudentIds": [
              "DPS-4311937"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ns8WLHDWKeGPEaHw6",
        "lat": 36.878412,
        "lng": 42.939508
      },
      {
        "id": "s-bus10-12",
        "order": 12,
        "studentNamesLabel": "لارا • نور 4A • ایلین 2C",
        "riders": [
          {
            "label": "لارا",
            "matchedStudentIds": [
              "DPS-3654332"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "نور 4A",
            "matchedStudentIds": [
              "DPS-4795967"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "ایلین 2C",
            "matchedStudentIds": [
              "DPS-5598224"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/DZj4eu5SbneYDNpj7",
        "lat": 36.877784,
        "lng": 42.946002
      },
      {
        "id": "s-bus10-13",
        "order": 13,
        "studentNamesLabel": "حسن بھزاد • اية بھزاد",
        "riders": [
          {
            "label": "حسن بھزاد",
            "matchedStudentIds": [
              "DPS-4898369"
            ],
            "gradeSectionLabel": "G3B"
          },
          {
            "label": "اية بھزاد",
            "matchedStudentIds": [
              "DPS-4377917"
            ],
            "gradeSectionLabel": "G5B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/apEyra1rsj4BeWNT9",
        "lat": 36.866203,
        "lng": 42.948818
      },
      {
        "id": "s-bus10-14",
        "order": 14,
        "studentNamesLabel": "چیچەک گونێش عبدالکریم محمد",
        "riders": [
          {
            "label": "چیچەک گونێش عبدالکریم محمد",
            "matchedStudentIds": [
              "DPS-3892472"
            ],
            "gradeSectionLabel": "G7A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/ApYGj95RURvPibhg6",
        "lat": 36.867394,
        "lng": 42.952602
      }
    ]
  },
  {
    "id": "drv-ahmed-salih",
    "code": "T1",
    "pin": "123466",
    "name": "احمد محمد صالح",
    "nameEn": "Ahmed Muhammad Salih",
    "routeLabel": "Route T1 — Ahmed Muhammad Salih",
    "routeLabelArKu": "المسار T1 — احمد محمد صالح",
    "stops": [
      {
        "id": "s-t1-01",
        "order": 1,
        "studentNamesLabel": "تورین باور",
        "riders": [
          {
            "label": "تورین باور",
            "matchedStudentIds": [
              "DPS-5310761"
            ],
            "gradeSectionLabel": "G2B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/u4dS65pfMpN8t4zw5",
        "lat": 36.8484125,
        "lng": 43.0174844,
        "landmarkNote": "Gizo Market (گيزو ماركيت), Duhok"
      },
      {
        "id": "s-t1-02",
        "order": 2,
        "studentNamesLabel": "نور دژوار",
        "riders": [
          {
            "label": "نور دژوار",
            "matchedStudentIds": [
              "DPS-2372634"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/7PAGUm6TeG6ujqFu9",
        "lat": 36.8465491,
        "lng": 43.0208686,
        "landmarkNote": "Near Cantal Group, Barzan Highway, Duhok"
      },
      {
        "id": "s-t1-03",
        "order": 3,
        "studentNamesLabel": "کەیف مصطفی",
        "riders": [
          {
            "label": "کەیف مصطفی",
            "matchedStudentIds": [
              "DPS-5380477"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/x1A5guX8uNyocvLV6",
        "lat": 36.8623125,
        "lng": 43.0684375,
        "landmarkNote": "Near Baqsam Bakery, Besre, Duhok"
      },
      {
        "id": "s-t1-04",
        "order": 4,
        "studentNamesLabel": "جان سلیمان اسماعیل امین",
        "riders": [
          {
            "label": "جان سلیمان اسماعیل امین",
            "matchedStudentIds": [
              "DPS-5848959"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/jt16TJVRimyAz7du8",
        "lat": 36.6780875,
        "lng": 43.3357656,
        "landmarkNote": "Near Shekhan Education Directorate"
      },
      {
        "id": "s-t1-05",
        "order": 5,
        "studentNamesLabel": "ادم بیوار",
        "riders": [
          {
            "label": "ادم بیوار",
            "matchedStudentIds": [
              "DPS-5513799"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/cXfDdkXSAQrnPvb2A",
        "lat": 36.84334,
        "lng": 43.0856,
        "landmarkNote": "Near Yasa Bazar, Etit, Duhok"
      },
      {
        "id": "s-t1-06",
        "order": 6,
        "studentNamesLabel": "باران بیلال",
        "riders": [
          {
            "label": "باران بیلال",
            "matchedStudentIds": [
              "DPS-5659301"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/mhbdNupwHkxerENq9",
        "lat": 36.866906,
        "lng": 43.061554
      },
      {
        "id": "s-t1-07",
        "order": 7,
        "studentNamesLabel": "یاد ادریس",
        "riders": [
          {
            "label": "یاد ادریس",
            "matchedStudentIds": [
              "DPS-5358942"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Qeib4tmGSZ7SEV156",
        "lat": 36.853938,
        "lng": 42.845287
      }
    ]
  },
  {
    "id": "drv-sarwar-jamal",
    "code": "T2",
    "pin": "123467",
    "name": "سرور جمال حسن",
    "nameEn": "Sarwar Jamal Hasan",
    "routeLabel": "Route T2 — Sarwar Jamal Hasan",
    "routeLabelArKu": "المسار T2 — سرور جمال حسن",
    "stops": [
      {
        "id": "s-t2-01",
        "order": 1,
        "studentNamesLabel": "الین طارق",
        "riders": [
          {
            "label": "الین طارق",
            "matchedStudentIds": [
              "DPS-5376011"
            ],
            "gradeSectionLabel": "G3A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/BCmSk13P5GgiWbbA7",
        "lat": 36.85689,
        "lng": 42.996164
      },
      {
        "id": "s-t2-02",
        "order": 2,
        "studentNamesLabel": "زانا نزار نادر یونس",
        "riders": [
          {
            "label": "زانا نزار نادر یونس",
            "matchedStudentIds": [
              "DPS-4564370"
            ],
            "gradeSectionLabel": "G4A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/SPW9TZWsGkPs6egp6",
        "lat": 36.858446,
        "lng": 43.004182
      },
      {
        "id": "s-t2-03",
        "order": 3,
        "studentNamesLabel": "بارز نێچیرڤان",
        "riders": [
          {
            "label": "بارز نێچیرڤان",
            "matchedStudentIds": [
              "DPS-5551178"
            ],
            "gradeSectionLabel": "G1C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/LYRck1a6VFGJCsbAA",
        "lat": 36.858299,
        "lng": 43.008275
      },
      {
        "id": "s-t2-04",
        "order": 4,
        "studentNamesLabel": "ھاژە ھوار محمد سعید حسن",
        "riders": [
          {
            "label": "ھاژە ھوار محمد سعید حسن",
            "matchedStudentIds": [
              "DPS-5501757"
            ],
            "gradeSectionLabel": "G1B"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/9ZkyCWPV3EShnQbp7",
        "lat": 36.858797,
        "lng": 43.01402
      },
      {
        "id": "s-t2-05",
        "order": 5,
        "studentNamesLabel": "احمد حازم",
        "riders": [
          {
            "label": "احمد حازم",
            "matchedStudentIds": [
              "DPS-3607737"
            ],
            "gradeSectionLabel": "G7A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/dKZkYiUqsgXp9c5A9",
        "lat": 36.85299,
        "lng": 43.028562
      },
      {
        "id": "s-t2-06",
        "order": 6,
        "studentNamesLabel": "ئالان اسماعیل ابراھیم • محمد اسماعیل",
        "riders": [
          {
            "label": "ئالان اسماعیل ابراھیم",
            "matchedStudentIds": [
              "DPS-4922190"
            ],
            "gradeSectionLabel": "G7A"
          },
          {
            "label": "محمد اسماعیل",
            "matchedStudentIds": [
              "DPS-4930071"
            ],
            "gradeSectionLabel": "G8A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/siHJDszzQdo7AKyu5",
        "lat": 36.851958,
        "lng": 43.039295
      }
    ]
  },
  {
    "id": "drv-behzad",
    "code": "T3",
    "pin": "123468",
    "name": "بھزاد",
    "nameEn": "Behzad",
    "routeLabel": "Route T3 — Behzad",
    "routeLabelArKu": "المسار T3 — بھزاد",
    "stops": [
      {
        "id": "s-t3-01",
        "order": 1,
        "studentNamesLabel": "ئاماد محمد • دلژین محمد",
        "riders": [
          {
            "label": "ئاماد محمد",
            "matchedStudentIds": [
              "DPS-5438329"
            ],
            "gradeSectionLabel": "G3A"
          },
          {
            "label": "دلژین محمد",
            "matchedStudentIds": [
              "DPS-5857659",
              "DPS-5878510"
            ],
            "gradeSectionLabel": "G1A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Rs6ZS1bCh5kXsaUU9",
        "lat": 36.864333,
        "lng": 42.931848
      },
      {
        "id": "s-t3-02",
        "order": 2,
        "studentNamesLabel": "ایفا گوھدار • علي گوھدار",
        "riders": [
          {
            "label": "ایفا گوھدار",
            "matchedStudentIds": [
              "DPS-4634002"
            ],
            "gradeSectionLabel": "G4A"
          },
          {
            "label": "علي گوھدار",
            "matchedStudentIds": [
              "DPS-4805470"
            ],
            "gradeSectionLabel": "G4A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/AZ1eTeAsMgWtxvrR9",
        "lat": 36.889583,
        "lng": 42.938491
      },
      {
        "id": "s-t3-03",
        "order": 3,
        "studentNamesLabel": "سیھاد عیسی",
        "riders": [
          {
            "label": "سیھاد عیسی",
            "matchedStudentIds": [
              "DPS-5435144"
            ],
            "gradeSectionLabel": "G2C"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/Ntt2QbcsiuLJjV7p8",
        "lat": 36.852592,
        "lng": 42.925288
      }
    ]
  },
  {
    "id": "drv-farouk-shamsuddin",
    "code": "T4",
    "pin": "123469",
    "name": "فاروق شمس الدين محمد",
    "nameEn": "Farouk Shamsuddin Muhammad",
    "routeLabel": "Route T4 — Farouk Shamsuddin Muhammad",
    "routeLabelArKu": "المسار T4 — فاروق شمس الدين محمد",
    "stops": [
      {
        "id": "s-t4-01",
        "order": 1,
        "studentNamesLabel": "ادهم اکرم سالم",
        "riders": [
          {
            "label": "ادهم اکرم سالم",
            "matchedStudentIds": [
              "DPS-5643030"
            ],
            "gradeSectionLabel": "G2A"
          }
        ],
        "googleMapsUrl": "https://maps.app.goo.gl/1jNpw3TFtrSZipoZ6",
        "lat": 36.8573168,
        "lng": 42.7881616,
        "landmarkNote": "Near Sayyidzar Primary School, Sumel"
      }
    ]
  }
];

export const ALL_BUS_STOPS: BusStop[] = BUS_DRIVER_ROUTES.flatMap((d) => d.stops);

export function authenticateDriver(identifier: string, pin: string): BusDriverRoute | null {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPin = pin.trim();
  return (
    BUS_DRIVER_ROUTES.find(
      (d) =>
        d.pin === cleanPin &&
        (d.code.toLowerCase() === cleanId ||
          d.nameEn.toLowerCase() === cleanId ||
          d.name === identifier.trim() ||
          d.id.toLowerCase() === cleanId)
    ) || null
  );
}

function normalizeArKuName(s: string): string {
  return s
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىيئێی]/g, 'ي')
    .replace(/[كک]/g, 'ك')
    .replace(/[هةھە]/g, 'ه')
    .replace(/[ؤوۆ]/g, 'و')
    .replace(/[پب]/g, 'ب')
    .replace(/[چج]/g, 'ج')
    .replace(/[ژز]/g, 'ز')
    .replace(/[گقغ]/g, 'ك')
    .replace(/[ڤف]/g, 'ف')
    .replace(/[ڕر]/g, 'ر')
    .replace(/[ڵل]/g, 'ل')
    .replace(/\b\d+[A-Za-z]?\b/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type BusAssignmentOverrides = Record<string, string>;

export const NO_BUS_ASSIGNMENT = 'NONE';

export function formatShortClassCode(grade: string, section: string): string {
  const g = (grade || '').replace('Grade ', 'G').trim();
  const s = (section || '').replace('Class ', '').trim();
  return `${g}${s}`;
}

function findStaticBusForStudent(
  studentId: string,
  studentName?: string
): {
  driver: BusDriverRoute;
  stop: BusStop;
} | null {
  for (const driver of BUS_DRIVER_ROUTES) {
    for (const stop of driver.stops) {
      if (stop.riders.some((r) => r.matchedStudentIds.includes(studentId))) {
        return { driver, stop };
      }
    }
  }
  if (studentName) {
    const tokens = normalizeArKuName(studentName).split(' ').filter(Boolean);
    if (tokens.length >= 2) {
      const firstTwo = `${tokens[0]} ${tokens[1]}`;
      for (const driver of BUS_DRIVER_ROUTES) {
        for (const stop of driver.stops) {
          if (
            stop.riders.some((r) => {
              const rNorm = normalizeArKuName(r.label);
              return rNorm === firstTwo || rNorm.startsWith(firstTwo);
            })
          ) {
            return { driver, stop };
          }
        }
      }
    }
  }
  return null;
}

export function getDefaultBusForStudent(
  studentId: string,
  studentName?: string
): {
  driver: BusDriverRoute;
  stop: BusStop;
} | null {
  return findStaticBusForStudent(studentId, studentName);
}

/**
 * Computes effective bus routes & stops after applying admin bus arrangement overrides.
 * Moves riders cleanly between buses (carrying house coordinates & shared sibling stops when applicable)
 * or unassigns them ('NONE').
 */
export function buildEffectiveBusDriverRoutes(
  students: StudentRecord[],
  overrides?: BusAssignmentOverrides | null
): BusDriverRoute[] {
  const overrideMap = overrides && typeof overrides === 'object' ? overrides : {};
  const overrideEntries = Object.entries(overrideMap);
  if (overrideEntries.length === 0) {
    return BUS_DRIVER_ROUTES;
  }

  const studentById = new Map<string, StudentRecord>();
  for (const s of students) {
    studentById.set(s.id, s);
  }

  // Track each overridden student's default bus/stop so we can remove them from name-matched stops
  // and preserve their home coordinates when moved to another bus.
  const defaultMatchByStudentId = new Map<
    string,
    { driver: BusDriverRoute; stop: BusStop }
  >();
  for (const s of students) {
    const m = findStaticBusForStudent(s.id, s.name);
    if (m) defaultMatchByStudentId.set(s.id, m);
  }

  // Index overrides targeting each bus
  const addedStudentsByDriverId = new Map<string, StudentRecord[]>();
  const movedAwayFromStopByStopId = new Map<string, Set<string>>();
  const movedAwayNameMatchByStopId = new Map<string, StudentRecord[]>();

  for (const [studentId, targetDriverId] of overrideEntries) {
    if (!targetDriverId) continue;
    const student = studentById.get(studentId);
    const defMatch =
      defaultMatchByStudentId.get(studentId) ||
      findStaticBusForStudent(studentId, student?.name);

    const effectiveTarget =
      targetDriverId === 'DEFAULT' ? defMatch?.driver.id || NO_BUS_ASSIGNMENT : targetDriverId;

    for (const dRoute of BUS_DRIVER_ROUTES) {
      if (dRoute.id === effectiveTarget) continue;
      for (const dStop of dRoute.stops) {
        const hasMatch = dStop.riders.some((r) => r.matchedStudentIds.includes(studentId));
        if (hasMatch) {
          let idSet = movedAwayFromStopByStopId.get(dStop.id);
          if (!idSet) {
            idSet = new Set<string>();
            movedAwayFromStopByStopId.set(dStop.id, idSet);
          }
          idSet.add(studentId);

          if (student) {
            const list = movedAwayNameMatchByStopId.get(dStop.id) || [];
            list.push(student);
            movedAwayNameMatchByStopId.set(dStop.id, list);
          }
        }
      }
    }

    if (
      student &&
      effectiveTarget !== NO_BUS_ASSIGNMENT &&
      effectiveTarget !== defMatch?.driver.id
    ) {
      const list = addedStudentsByDriverId.get(effectiveTarget) || [];
      list.push(student);
      addedStudentsByDriverId.set(effectiveTarget, list);
    }
  }

  return BUS_DRIVER_ROUTES.map((driver) => {
    const nextStops: BusStop[] = [];

    for (const stop of driver.stops) {
      const removedIds = movedAwayFromStopByStopId.get(stop.id);
      const removedStudents = movedAwayNameMatchByStopId.get(stop.id);

      if (!removedIds || removedIds.size === 0) {
        nextStops.push(stop);
        continue;
      }

      const remainingRiders: BusRider[] = [];
      for (const rider of stop.riders) {
        const filteredIds = rider.matchedStudentIds.filter((id) => !removedIds.has(id));
        const hadMatchedIds = rider.matchedStudentIds.length > 0;

        // Also check name-only match if rider had no explicit matchedStudentIds
        let removedByNameOnly = false;
        if (!hadMatchedIds && removedStudents && removedStudents.length > 0) {
          const rNorm = normalizeArKuName(rider.label);
          removedByNameOnly = removedStudents.some((st) => {
            const tokens = normalizeArKuName(st.name).split(' ').filter(Boolean);
            if (tokens.length < 2) return false;
            const firstTwo = `${tokens[0]} ${tokens[1]}`;
            return rNorm === firstTwo || rNorm.startsWith(firstTwo);
          });
        }

        if ((hadMatchedIds && filteredIds.length === 0) || removedByNameOnly) {
          continue;
        }

        remainingRiders.push({
          ...rider,
          matchedStudentIds: filteredIds,
        });
      }

      if (remainingRiders.length > 0) {
        nextStops.push({
          ...stop,
          riders: remainingRiders,
          studentNamesLabel:
            remainingRiders.length !== stop.riders.length
              ? remainingRiders.map((r) => r.label).join(' • ')
              : stop.studentNamesLabel,
        });
      }
    }

    // Add students reassigned onto this bus (group siblings who shared a default stop)
    const incoming = addedStudentsByDriverId.get(driver.id) || [];
    const groupedByOriginStop = new Map<string, { originStop: BusStop | null; students: StudentRecord[] }>();

    for (const st of incoming) {
      const defMatch = defaultMatchByStudentId.get(st.id) || findStaticBusForStudent(st.id, st.name);
      const groupKey = defMatch ? `origin:${defMatch.stop.id}` : `single:${st.id}`;
      const existing = groupedByOriginStop.get(groupKey);
      if (existing) {
        existing.students.push(st);
      } else {
        groupedByOriginStop.set(groupKey, {
          originStop: defMatch?.stop || null,
          students: [st],
        });
      }
    }

    for (const [groupKey, group] of groupedByOriginStop.entries()) {
      const riders: BusRider[] = group.students.map((st) => {
        const shortNameParts = st.name.split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
        const classCode = formatShortClassCode(st.grade, st.section);
        return {
          label: `${shortNameParts || st.name} ${classCode}`.trim(),
          matchedStudentIds: [st.id],
          gradeSectionLabel: classCode,
        };
      });

      const origin = group.originStop;
      nextStops.push({
        id: groupKey.startsWith('origin:')
          ? `custom-${driver.id}-${group.originStop!.id}`
          : `custom-${driver.id}-${group.students[0].id}`,
        order: nextStops.length + 1,
        studentNamesLabel: riders.map((r) => r.label).join(' • '),
        riders,
        googleMapsUrl: origin?.googleMapsUrl || null,
        lat: origin?.lat ?? null,
        lng: origin?.lng ?? null,
        landmarkNote: origin?.landmarkNote
          ? `${origin.landmarkNote} (Reassigned)`
          : 'Reassigned via Bus Control',
      });
    }

    const renumberedStops = nextStops.map((stop, idx) => ({
      ...stop,
      order: idx + 1,
    }));

    return {
      ...driver,
      stops: renumberedStops,
    };
  });
}

export function findEffectiveBusForStudent(
  studentId: string,
  studentName: string | undefined,
  students: StudentRecord[],
  overrides?: BusAssignmentOverrides | null
): {
  driver: BusDriverRoute;
  stop: BusStop;
} | null {
  const overrideMap = overrides && typeof overrides === 'object' ? overrides : {};
  const explicit = overrideMap[studentId];
  if (explicit === NO_BUS_ASSIGNMENT) {
    return null;
  }

  const routes = buildEffectiveBusDriverRoutes(students, overrideMap);
  for (const driver of routes) {
    for (const stop of driver.stops) {
      if (stop.riders.some((r) => r.matchedStudentIds.includes(studentId))) {
        return { driver, stop };
      }
    }
  }
  if (studentName) {
    const tokens = normalizeArKuName(studentName).split(' ').filter(Boolean);
    if (tokens.length >= 2) {
      const firstTwo = `${tokens[0]} ${tokens[1]}`;
      for (const driver of routes) {
        for (const stop of driver.stops) {
          if (
            stop.riders.some((r) => {
              const rNorm = normalizeArKuName(r.label);
              return rNorm === firstTwo || rNorm.startsWith(firstTwo);
            })
          ) {
            return { driver, stop };
          }
        }
      }
    }
  }
  return null;
}

export function findBusForStudent(
  studentId: string,
  studentName?: string,
  overrides?: BusAssignmentOverrides | null,
  students?: StudentRecord[]
): {
  driver: BusDriverRoute;
  stop: BusStop;
} | null {
  if (overrides && Object.keys(overrides).length > 0 && students) {
    return findEffectiveBusForStudent(studentId, studentName, students, overrides);
  }
  return findStaticBusForStudent(studentId, studentName);
}

