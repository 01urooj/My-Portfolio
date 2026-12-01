import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const root = join(process.cwd(), "dist");
const port = Number(process.env.PORT || 4173);
const sourceRoot = "https://mars.nasa.gov/mmgis-maps/M20/Layers/json/";
const sources = {
  traverse: "M20_traverse.json",
  waypoints: "M20_waypoints.json",
  samples: "M20_SAMPLE_v3.json",
};
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".bin": "application/octet-stream", ".svg": "image/svg+xml" };
const cache = new Map();

async function nasaData(key) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.time < 5 * 60 * 1000) return cached.body;
  const url = sourceRoot + sources[key];
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`NASA returned ${response.status}`);
  const data = await response.json();
  if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) throw new Error("Invalid NASA data");
  const body = JSON.stringify({ data, sourceUrl: url, lastModified: response.headers.get("last-modified"), fetchedAt: new Date().toISOString() });
  cache.set(key, { time: Date.now(), body });
  return body;
}

createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname); }
  catch { res.writeHead(400).end(); return; }
  if (pathname.startsWith("/api/nasa/")) {
    const key = pathname.slice("/api/nasa/".length);
    if (!Object.hasOwn(sources, key)) { res.writeHead(404).end(); return; }
    try {
      const body = await nasaData(key);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" });
      res.end(body);
    } catch {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "NASA mission feed unavailable" }));
    }
    return;
  }

  const relative = normalize(pathname).replace(/^([/\\])+/, "");
  let file = join(root, relative || "index.html");
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) file = join(root, "index.html");
  if (!existsSync(file)) { res.writeHead(503).end("Run npm run build first."); return; }
  res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(port, "0.0.0.0", () => console.log(`Mars Walk available at http://localhost:${port}`));