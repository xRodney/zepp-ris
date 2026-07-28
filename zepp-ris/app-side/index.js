import { BaseSideService } from "@zeppos/zml/base-side";
import { ACCESS_TOKEN } from "./secrets";

const STOPS_API_URL = "https://mapa.idsjmk.cz/api/stops";
const DEPARTURES_API_URL = "https://mapa.idsjmk.cz/api/departures";
const CACHE_KEY = "stops_cache_v3";
const CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 1 month

const AUTH_HEADERS = {
  "x-access-token": ACCESS_TOKEN,
  Referer: "https://mapa.idsjmk.cz/",
};

// Used when GPS is unavailable/times out — Brno city centre.
const DEFAULT_LAT = 49.1951;
const DEFAULT_LON = 16.6068;
const NEARBY_COUNT = 5;
const DEPARTURES_PER_STOP = 4;

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readCache(settings) {
  try {
    const raw = settings.getItem(CACHE_KEY);
    if (!raw) return null;
    const { fetchedAt, stops } = JSON.parse(raw);
    if (Date.now() - fetchedAt > CACHE_MAX_AGE_MS) return null;
    return stops;
  } catch (error) {
    return null;
  }
}

function writeCache(settings, stops) {
  try {
    settings.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), stops }));
  } catch (error) {
    // Caching is a nice-to-have; ignore failures (e.g. storage unavailable) and keep serving live data.
  }
}

async function fetchJson(url) {
  const response = await fetch({ url, method: "GET", headers: AUTH_HEADERS });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return typeof response.body === "string" ? JSON.parse(response.body) : response.body;
}

async function fetchAllStops() {
  // Static reference data — safe to cache; unlike departures, it barely changes.
  const body = await fetchJson(STOPS_API_URL);
  return (body.Stops || [])
    .filter((stop) => stop.IsPublic && stop.Latitude && stop.Longitude)
    .map((stop) => ({
      stopId: stop.StopID,
      name: stop.Name,
      lat: stop.Latitude,
      lon: stop.Longitude,
    }));
}

function nearestStops(allStops, lat, lon) {
  return allStops
    .map((stop) => ({
      ...stop,
      distanceMeters: Math.round(haversineMeters(lat, lon, stop.lat, stop.lon)),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, NEARBY_COUNT);
}

async function fetchDepartures(stopId) {
  // Live data — never cached. TimeMark comes as "Nmin", "HH:MM" (far out), or "**" (no
  // estimate); passed straight through as the display string rather than parsed.
  const body = await fetchJson(`${DEPARTURES_API_URL}?stopid=${stopId}`);
  return (body.PostList || [])
    .flatMap((post) => post.Departures || [])
    .slice(0, DEPARTURES_PER_STOP)
    .map((dep) => ({
      line: dep.LineName,
      direction: dep.FinalStop,
      eta: dep.TimeMark,
    }));
}

async function getDepartures(ctx, req, res) {
  const lat = typeof req.lat === "number" ? req.lat : DEFAULT_LAT;
  const lon = typeof req.lon === "number" ? req.lon : DEFAULT_LON;
  const gpsNote = typeof req.lat === "number" ? "gps" : "default location";

  let debug = "";
  try {
    let allStops = readCache(ctx.settings);
    if (allStops) {
      debug = `${gpsNote}, stops cache hit (${allStops.length} total)`;
    } else {
      allStops = await fetchAllStops();
      debug = `${gpsNote}, stops fetch ok (${allStops.length} total)`;
      writeCache(ctx.settings, allStops);
    }

    const nearbyStops = nearestStops(allStops, lat, lon);

    const stops = await Promise.all(
      nearbyStops.map(async (stop) => {
        try {
          const departures = await fetchDepartures(stop.stopId);
          return { name: stop.name, distanceMeters: stop.distanceMeters, departures };
        } catch (error) {
          return { name: stop.name, distanceMeters: stop.distanceMeters, departures: [] };
        }
      })
    );

    res(null, { stops, debug });
  } catch (error) {
    res(null, { stops: [], debug: `${gpsNote}, error: ${error.message || error}` });
  }
}

AppSideService(
  BaseSideService({
    onInit() {},

    onRequest(req, res) {
      if (req.method === "GET_DEPARTURES") {
        getDepartures(this, req, res);
      }
    },

    onRun() {},

    onDestroy() {},
  })
);
