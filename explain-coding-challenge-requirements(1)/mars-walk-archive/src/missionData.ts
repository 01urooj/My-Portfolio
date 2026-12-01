export type Point = [number, number];

export interface Feature<P, G> {
  type: "Feature";
  properties: P;
  geometry: G;
}

interface PointGeometry { type: "Point"; coordinates: number[] }
interface LineGeometry { type: "LineString"; coordinates: number[][] }

export type Waypoint = Feature<{ sol: number; dist_km: number; elev_geoid: number; tilt: number }, PointGeometry>;
export type Traverse = Feature<{ sol: number; length: number }, LineGeometry>;
export type Sample = Feature<{
  sample_num: string; sample_name: string; outcrop_name: string; sample_location: string;
  sample_type: string; rock_type: string; date: string; sol: string;
}, PointGeometry>;

export interface Dataset<T> { features: T[]; mode: "feed" | "snapshot"; lastModified: string | null }
export interface WeatherSol {
  sol: string; terrestrial_date: string; min_temp: number | string; max_temp: number | string;
  pressure: number | string; season: string;
}
export interface Weather { latest: WeatherSol; mode: "feed" | "snapshot" }
export interface MissionData {
  waypoints: Dataset<Waypoint>; traverse: Dataset<Traverse>; samples: Dataset<Sample>; weather: Weather | null;
}

interface Collection<T> { type: string; features: T[] }
interface SnapshotMeta { [key: string]: { lastModified: string | null; fetchedAt: string } }
interface ProxyResponse<T> { data: Collection<T>; lastModified: string | null; fetchedAt: string }

const files = { traverse: "m20-traverse.json", waypoints: "m20-waypoints.json", samples: "m20-samples.json" };
const weatherUrl = "https://mars.nasa.gov/rss/api/?feed=weather&category=mars2020&feedtype=json";

async function getJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-cache" });
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) throw new Error("Data unavailable");
    return await response.json() as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function loadDataset<T>(key: keyof typeof files, meta: SnapshotMeta): Promise<Dataset<T>> {
  try {
    const response = await getJson<ProxyResponse<T>>(`/api/nasa/${key}`);
    if (response.data?.type !== "FeatureCollection" || !Array.isArray(response.data.features)) throw new Error("Invalid feed");
    return { features: response.data.features, mode: "feed", lastModified: response.lastModified || response.fetchedAt };
  } catch {
    const data = await getJson<Collection<T>>(`/data/${files[key]}`);
    if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) throw new Error("Invalid snapshot");
    return { features: data.features, mode: "snapshot", lastModified: meta[key]?.lastModified || meta[key]?.fetchedAt || null };
  }
}

async function loadWeather(): Promise<Weather | null> {
  let mode: Weather["mode"] = "feed";
  let data: { sols: WeatherSol[] };
  try {
    data = await getJson(weatherUrl);
    if (!Array.isArray(data.sols)) throw new Error("Invalid weather data");
  } catch {
    mode = "snapshot";
    try { data = await getJson("/data/meda-weather.json"); } catch { return null; }
  }
  const latest = data.sols.filter((sol) => Number.isFinite(Number(sol.sol))).sort((a, b) => Number(b.sol) - Number(a.sol))[0];
  return latest ? { latest, mode } : null;
}

export async function loadMissionData(): Promise<MissionData> {
  const meta = await getJson<SnapshotMeta>("/data/mission-meta.json").catch(() => ({}));
  const [waypoints, traverse, samples, weather] = await Promise.all([
    loadDataset<Waypoint>("waypoints", meta), loadDataset<Traverse>("traverse", meta),
    loadDataset<Sample>("samples", meta), loadWeather(),
  ]);
  return { waypoints, traverse, samples, weather };
}

export interface SlopeMeta { width: number; height: number; north: number; south: number; west: number; east: number; scale_degrees: number }
export interface SlopeGrid { meta: SlopeMeta; values: Uint8Array }
export interface SlopeSummary { total: number; available: number; maximum: number | null }

export async function loadSlopeGrid(): Promise<SlopeGrid> {
  const [meta, response] = await Promise.all([getJson<SlopeMeta>("/data/jezero-slope-meta.json"), fetch("/data/jezero-slope.b64")]);
  if (!response.ok) throw new Error("Slope grid unavailable");
  const raw = atob((await response.text()).trim());
  const values = Uint8Array.from(raw, (character) => character.charCodeAt(0));
  if (values.length !== meta.width * meta.height) throw new Error("Invalid slope grid");
  return { meta, values };
}

export function marsDistance(a: Point, b: Point): number {
  const radians = Math.PI / 180;
  const dLat = (b[0] - a[0]) * radians;
  const dLon = (b[1] - a[1]) * radians;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin(dLon / 2) ** 2;
  return 2 * 3389.5 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Sample the same straight line shown on the map, not a safety-rated route.
export function summarizeSlope(grid: SlopeGrid, start: Point, end: Point): SlopeSummary {
  const { meta, values } = grid;
  const total = Math.min(2500, Math.max(2, Math.ceil(marsDistance(start, end) / 0.08) + 1));
  let available = 0;
  let maximum: number | null = null;
  for (let i = 0; i < total; i++) {
    const fraction = i / (total - 1);
    const lat = start[0] + (end[0] - start[0]) * fraction;
    const lon = start[1] + (end[1] - start[1]) * fraction;
    const x = Math.floor((lon - meta.west) / (meta.east - meta.west) * meta.width);
    const y = Math.floor((meta.north - lat) / (meta.north - meta.south) * meta.height);
    if (x < 0 || x >= meta.width || y < 0 || y >= meta.height) continue;
    const value = values[y * meta.width + x];
    if (value === 255) continue;
    const degrees = value * meta.scale_degrees;
    available++;
    maximum = maximum === null ? degrees : Math.max(maximum, degrees);
  }
  return { total, available, maximum };
}