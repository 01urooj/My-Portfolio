import { mkdir, writeFile } from "node:fs/promises";

const root = "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/";
const datasets = {
  traverse: { remote: root + "M20_traverse.json", local: "m20-traverse.json" },
  waypoints: { remote: root + "M20_waypoints.json", local: "m20-waypoints.json" },
  samples: { remote: root + "M20_SAMPLE_v3.json", local: "m20-samples.json" },
  weather: { remote: "https://mars.nasa.gov/rss/api/?feed=weather&category=mars2020&feedtype=json", local: "meda-weather.json" },
};

await mkdir("public/data", { recursive: true });
const metadata = {};
for (const [name, item] of Object.entries(datasets)) {
  const response = await fetch(item.remote, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${name}: NASA returned ${response.status}`);
  const text = await response.text();
  const data = JSON.parse(text);
  if (name !== "weather" && (data.type !== "FeatureCollection" || !Array.isArray(data.features))) throw new Error(`${name}: invalid GeoJSON`);
  if (name === "weather" && !Array.isArray(data.sols)) throw new Error("weather: invalid data");
  await writeFile(`public/data/${item.local}`, text);
  metadata[name] = { sourceUrl: item.remote, lastModified: response.headers.get("last-modified"), fetchedAt: new Date().toISOString() };
  console.log(`${name}: saved ${item.local}`);
}
await writeFile("public/data/mission-meta.json", JSON.stringify(metadata, null, 2) + "\n");