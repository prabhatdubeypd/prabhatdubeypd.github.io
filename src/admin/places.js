/* Roughly where a visit comes from. Visits carry no IP address and no exact place on purpose: only the
   country and the clock setting of the device. So a dot stands for a region, never for a street. */

const ZONES = {
  "Asia/Kolkata": [22, 79], "Asia/Calcutta": [22, 79], "Asia/Karachi": [28, 68], "Asia/Dhaka": [23.8, 90.4], "Asia/Kathmandu": [27.7, 85.3], "Asia/Katmandu": [27.7, 85.3], "Asia/Colombo": [7, 80.5],
  "Asia/Dubai": [25.2, 55.3], "Asia/Riyadh": [24.7, 46.7], "Asia/Qatar": [25.3, 51.5], "Asia/Kuwait": [29.4, 47.9], "Asia/Tehran": [35.7, 51.4], "Asia/Baghdad": [33.3, 44.4], "Asia/Jerusalem": [31.8, 35.2], "Europe/Istanbul": [41, 29],
  "Asia/Singapore": [1.4, 103.8], "Asia/Kuala_Lumpur": [3.1, 101.7], "Asia/Jakarta": [-6.2, 106.8], "Asia/Bangkok": [13.8, 100.5], "Asia/Ho_Chi_Minh": [10.8, 106.6], "Asia/Saigon": [10.8, 106.6], "Asia/Manila": [14.6, 121],
  "Asia/Hong_Kong": [22.3, 114.2], "Asia/Shanghai": [31.2, 121.5], "Asia/Taipei": [25, 121.5], "Asia/Tokyo": [35.7, 139.7], "Asia/Seoul": [37.6, 127], "Asia/Tashkent": [41.3, 69.2], "Asia/Almaty": [43.2, 76.9],
  "Europe/London": [51.5, -0.1], "Europe/Dublin": [53.3, -6.3], "Europe/Paris": [48.9, 2.4], "Europe/Berlin": [52.5, 13.4], "Europe/Madrid": [40.4, -3.7], "Europe/Lisbon": [38.7, -9.1], "Europe/Rome": [41.9, 12.5], "Europe/Amsterdam": [52.4, 4.9],
  "Europe/Brussels": [50.8, 4.4], "Europe/Zurich": [47.4, 8.5], "Europe/Vienna": [48.2, 16.4], "Europe/Prague": [50.1, 14.4], "Europe/Warsaw": [52.2, 21], "Europe/Stockholm": [59.3, 18.1], "Europe/Oslo": [59.9, 10.8], "Europe/Copenhagen": [55.7, 12.6],
  "Europe/Helsinki": [60.2, 24.9], "Europe/Athens": [38, 23.7], "Europe/Bucharest": [44.4, 26.1], "Europe/Budapest": [47.5, 19], "Europe/Kiev": [50.5, 30.5], "Europe/Kyiv": [50.5, 30.5], "Europe/Moscow": [55.8, 37.6],
  "America/New_York": [40.7, -74], "America/Detroit": [42.3, -83], "America/Chicago": [41.9, -87.6], "America/Denver": [39.7, -105], "America/Phoenix": [33.4, -112], "America/Los_Angeles": [34, -118.2], "America/Toronto": [43.7, -79.4], "America/Vancouver": [49.3, -123.1],
  "America/Mexico_City": [19.4, -99.1], "America/Bogota": [4.7, -74.1], "America/Lima": [-12, -77], "America/Santiago": [-33.4, -70.7], "America/Sao_Paulo": [-23.5, -46.6], "America/Argentina/Buenos_Aires": [-34.6, -58.4], "America/Buenos_Aires": [-34.6, -58.4],
  "Africa/Cairo": [30, 31.2], "Africa/Lagos": [6.5, 3.4], "Africa/Nairobi": [-1.3, 36.8], "Africa/Johannesburg": [-26.2, 28], "Africa/Casablanca": [33.6, -7.6], "Africa/Accra": [5.6, -0.2], "Africa/Addis_Ababa": [9, 38.7],
  "Australia/Sydney": [-33.9, 151.2], "Australia/Melbourne": [-37.8, 145], "Australia/Brisbane": [-27.5, 153], "Australia/Perth": [-32, 115.9], "Australia/Adelaide": [-34.9, 138.6], "Pacific/Auckland": [-36.8, 174.8],
};
const LANDS = {
  IN: [22, 79], US: [39, -98], CA: [55, -105], GB: [53, -1.5], IE: [53.2, -8], DE: [51, 10], FR: [46.5, 2.5], ES: [40, -4], PT: [39.5, -8], IT: [42.8, 12.6], NL: [52.2, 5.3], BE: [50.6, 4.6], CH: [46.8, 8.2], AT: [47.5, 14.5], PL: [52, 19], CZ: [49.8, 15.5],
  SE: [62, 15], NO: [62, 10], DK: [56, 10], FI: [64, 26], GR: [39, 22], RO: [46, 25], HU: [47, 19.5], UA: [49, 32], RU: [58, 60], TR: [39, 35], IL: [31.5, 34.9], AE: [24, 54], SA: [24, 45], QA: [25.3, 51.2], KW: [29.3, 47.6], OM: [21, 57], BH: [26, 50.5], IR: [32, 53], IQ: [33, 44],
  PK: [30, 69], BD: [24, 90], NP: [28, 84], LK: [7.5, 80.7], BT: [27.5, 90.4], MM: [21, 96], TH: [15, 101], VN: [16, 107], MY: [4, 102], SG: [1.4, 103.8], ID: [-3, 114], PH: [12, 122], CN: [35, 104], HK: [22.3, 114.2], TW: [23.7, 121], JP: [36, 138], KR: [36.5, 128], KZ: [48, 67], UZ: [41, 64],
  AU: [-25, 134], NZ: [-41, 173], BR: [-10, -52], AR: [-35, -65], CL: [-33, -71], CO: [4, -73], PE: [-10, -76], MX: [23, -102], EG: [27, 30], NG: [9, 8], KE: [0.5, 38], ZA: [-29, 24], GH: [8, -1.2], ET: [9, 40], MA: [32, -6], TZ: [-6, 35], UG: [1, 32],
};
const near = (s, n) => ([...String(s)].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, n) / 4294967296 - 0.5) * 2;

/** [latitude, longitude] of a visit, or null. Visits from one region are spread a little, so none hides another. */
export function placeOf(v) {
  const at = ZONES[v.tz] || LANDS[v.country];
  return at ? [at[0] + near(v.id, 5) * 2.6, at[1] + near(v.id, 77) * 2.6] : null;
}
/** "Kolkata" from "Asia/Kolkata". */
export const cityOf = (tz) => (tz?.includes("/") ? tz.split("/").pop().replace(/_/g, " ").replace("Calcutta", "Kolkata") : "");
