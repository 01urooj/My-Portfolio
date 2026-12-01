import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Crosshair, Download, FlaskConical, Layers3, LocateFixed, Minus, Mountain, Plus, RefreshCw, RotateCcw, Search, Satellite, Sun, X } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { loadMissionData, loadSlopeGrid, marsDistance, summarizeSlope } from "./missionData";
import type { MissionData, Point, Sample, SlopeGrid, Waypoint } from "./missionData";
import { planTerrainRoute } from "./terrainRoute";
import type { TerrainRoute } from "./terrainRoute";

type Basemap = "surface" | "elevation";
type Placing = "start" | "destination" | null;
export type WorkspaceView = "map" | "route" | "science" | "sources";

const CENTER: Point = [18.455, 77.36];
const TREK = "https://trek.nasa.gov/tiles/Mars/EQ";
const SAMPLE_SOURCE = "https://science.nasa.gov/mission/mars-2020-perseverance/mars-rock-samples/";
const SLOPE_SOURCE = "https://astrogeology.usgs.gov/search/map/topographic_slopes_of_mars_2020_landing_site_jezero_west";
const tileUrl = (product: string, extension: string) => `${TREK}/${product}/1.0.0/default/default028mm/{z}/{y}/{x}.${extension}`;
const initialZoom = () => window.matchMedia("(max-width: 800px)").matches ? 9.5 : 10.5;

function asPoint(coordinates: number[]): Point { return [coordinates[1], coordinates[0]]; }
function validCoordinates(coordinates: number[]) { return Number.isFinite(coordinates?.[0]) && Number.isFinite(coordinates?.[1]); }
function formatPoint(point: Point | null) {
  if (!point) return "Select on map";
  const [lat, lng] = point;
  return `${Math.abs(lat).toFixed(3)}\u00b0${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(3)}\u00b0${lng >= 0 ? "E" : "W"}`;
}
function formatDate(value: string | null) {
  if (!value) return "date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
function displayReading(value: number | string, unit: string) {
  return typeof value === "number" && Number.isFinite(value) ? `${value}${unit}` : "Unavailable";
}

function routeIcon(letter: string, label: string, variant = "") {
  return L.divIcon({
    className: "map-div-icon",
    html: `<div class="route-marker ${variant}"><span class="route-marker-circle">${letter}</span><span class="route-marker-label">${label}</span></div>`,
    iconSize: [110, 36], iconAnchor: [18, 18],
  });
}
function scienceIcon() {
  return L.divIcon({ className: "map-div-icon", html: '<span class="science-marker"><span></span></span>', iconSize: [28, 28], iconAnchor: [14, 14] });
}
function makeSlopeImage(grid: SlopeGrid) {
  const canvas = document.createElement("canvas");
  canvas.width = grid.meta.width; canvas.height = grid.meta.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const image = context.createImageData(canvas.width, canvas.height);
  grid.values.forEach((value, index) => {
    if (value === 255) return;
    const slope = value * grid.meta.scale_degrees;
    const color = slope < 5 ? [181, 205, 147, 75] : slope < 10 ? [244, 198, 105, 115] : slope < 15 ? [236, 133, 68, 155] : [214, 74, 49, 180];
    image.data.set(color, index * 4);
  });
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}
function MapSwitch({ checked, onClick, label, disabled = false }: { checked: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return <button type="button" className={`switch ${checked ? "is-on" : ""}`} role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onClick}><span /></button>;
}

export default function MarsMap({ view, onViewChange }: { view: WorkspaceView; onViewChange: (view: WorkspaceView) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const surfaceRef = useRef<L.TileLayer | null>(null);
  const localRef = useRef<L.ImageOverlay | null>(null);
  const elevationRef = useRef<L.TileLayer | null>(null);
  const slopeRef = useRef<L.ImageOverlay | null>(null);
  const planningRef = useRef<AbortController | null>(null);
  const [ready, setReady] = useState(false);
  const [basemap, setBasemap] = useState<Basemap>("surface");
  const [showSamples, setShowSamples] = useState(true);
  const [showTraverse, setShowTraverse] = useState(true);
  const [showSlope, setShowSlope] = useState(false);
  const [start, setStart] = useState<Point | null>(null);
  const [destination, setDestination] = useState<Point | null>(null);
  const [selectedSample, setSelectedSample] = useState("");
  const [search, setSearch] = useState("");
  const [placing, setPlacing] = useState<Placing>(null);
  const [elevationError, setElevationError] = useState(false);
  const [data, setData] = useState<MissionData | null>(null);
  const [grid, setGrid] = useState<SlopeGrid | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [slopeLimit, setSlopeLimit] = useState(15);
  const [terrainRoute, setTerrainRoute] = useState<TerrainRoute | null>(null);
  const [planning, setPlanning] = useState(false);
  const [planningError, setPlanningError] = useState("");

  useEffect(() => {
    let active = true;
    setDataLoading(true);
    setDataError(false);
    loadMissionData().then((next) => { if (active) setData(next); }).catch(() => { if (active) setDataError(true); }).finally(() => { if (active) setDataLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    let active = true;
    loadSlopeGrid().then((next) => { if (active) setGrid(next); }).catch(() => { if (active) setGrid(null); });
    return () => { active = false; };
  }, []);

  const latestWaypoint = useMemo<Waypoint | null>(() => {
    if (!data) return null;
    return data.waypoints.features.reduce<Waypoint | null>((latest, waypoint) => {
      if (!validCoordinates(waypoint.geometry?.coordinates)) return latest;
      return !latest || Number(waypoint.properties.sol) >= Number(latest.properties.sol) ? waypoint : latest;
    }, null);
  }, [data]);
  const roverPoint = latestWaypoint ? asPoint(latestWaypoint.geometry.coordinates) : null;
  const slope = useMemo(() => grid && start && destination ? summarizeSlope(grid, start, destination) : null, [grid, start, destination]);
  const selectedSite: Sample | null = selectedSample !== "" ? data?.samples.features[Number(selectedSample)] || null : null;
  const filteredSamples = data?.samples.features.map((sample, index) => ({ sample, index })).filter(({ sample }) => {
    const text = `${sample.properties.sample_name} ${sample.properties.outcrop_name} ${sample.properties.sample_location}`.toLowerCase();
    return text.includes(search.trim().toLowerCase());
  }) || [];

  useEffect(() => {
    planningRef.current?.abort();
    planningRef.current = null;
    setTerrainRoute(null); setPlanningError(""); setPlanning(false);
  }, [start, destination, slopeLimit]);

  useEffect(() => () => { planningRef.current?.abort(); }, []);

  useEffect(() => { if (panelRef.current) panelRef.current.scrollTop = 0; }, [view]);

  useEffect(() => {
    if (!containerRef.current) return;
    // Mars Trek uses a 2-by-1 equirectangular pyramid, not Earth Web Mercator.
    const map = L.map(containerRef.current, {
      crs: L.CRS.EPSG4326, center: CENTER, zoom: initialZoom(), minZoom: 8, maxZoom: 13,
      zoomSnap: 0.5, zoomDelta: 0.5, zoomControl: false, attributionControl: false, scrollWheelZoom: true,
    });
    map.createPane("cachedSurface").style.zIndex = "201";
    map.createPane("regionalSurface").style.zIndex = "202";
    map.createPane("elevationSurface").style.zIndex = "203";
    map.createPane("slopeSurface").style.zIndex = "204";
    L.tileLayer(tileUrl("Mars_Viking_MDIM21_ClrMosaic_global_232m", "jpg"), { maxNativeZoom: 7, maxZoom: 13, className: "mars-surface" }).addTo(map);
    const local = L.imageOverlay("/data/jezero-context.svg", [[17.9296875, 76.9921875], [18.80859375, 78.046875]], { className: "mars-surface", pane: "cachedSurface", interactive: false }).addTo(map);
    const surface = L.tileLayer(tileUrl("Jezero_CTX_BlockAdj_dd", "png"), {
      maxNativeZoom: 12, maxZoom: 13, minZoom: 8, bounds: [[15.9058, 75.1538], [19.4453, 78.8717]], className: "mars-surface", pane: "regionalSurface",
    }).addTo(map);
    const elevation = L.tileLayer(tileUrl("Mars_MGS_MOLA_ClrShade_merge_global_463m", "jpg"), { maxNativeZoom: 7, maxZoom: 13, pane: "elevationSurface" });
    elevation.on("tileerror", () => setElevationError(true));
    elevation.on("tileload", () => setElevationError(false));
    mapRef.current = map; surfaceRef.current = surface; localRef.current = local; elevationRef.current = elevation;
    setReady(true);
    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(containerRef.current);
    return () => {
      window.clearTimeout(timer); observer.disconnect(); map.remove();
      mapRef.current = null; surfaceRef.current = null; localRef.current = null; elevationRef.current = null; slopeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current; const surface = surfaceRef.current; const local = localRef.current; const elevation = elevationRef.current;
    if (!ready || !map || !surface || !local || !elevation) return;
    if (basemap === "elevation") { map.removeLayer(surface); map.removeLayer(local); elevation.addTo(map); }
    else { map.removeLayer(elevation); local.addTo(map); surface.addTo(map); }
  }, [basemap, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !grid) return;
    const { meta } = grid;
    const overlay = L.imageOverlay(makeSlopeImage(grid), [[meta.south, meta.west], [meta.north, meta.east]], { pane: "slopeSurface", interactive: false });
    slopeRef.current = overlay;
    if (showSlope) overlay.addTo(map);
    return () => { map.removeLayer(overlay); slopeRef.current = null; };
  }, [grid, ready]);

  useEffect(() => {
    const map = mapRef.current; const overlay = slopeRef.current;
    if (!ready || !map || !overlay) return;
    if (showSlope) overlay.addTo(map); else map.removeLayer(overlay);
  }, [showSlope, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const overlays = L.layerGroup().addTo(map);
    if (showTraverse && data) {
      const lines = data.traverse.features.filter((feature) => feature.geometry?.type === "LineString")
        .map((feature) => feature.geometry.coordinates.filter(validCoordinates).map(asPoint)).filter((line) => line.length > 1);
      if (lines.length) {
        L.polyline(lines, { color: "#1a211e", opacity: 0.5, weight: 6, interactive: false }).addTo(overlays);
        L.polyline(lines, { color: "#f7d79e", opacity: 1, weight: 2.5, interactive: false }).addTo(overlays);
      }
    }
    if (showSamples && data) {
      data.samples.features.forEach((sample, index) => {
        if (!validCoordinates(sample.geometry?.coordinates)) return;
        L.marker(asPoint(sample.geometry.coordinates), { icon: scienceIcon(), title: sample.properties.sample_name || "NASA sample", interactive: !placing })
          .on("click", () => { setSelectedSample(String(index)); onViewChange("science"); }).addTo(overlays);
      });
    }
    const startIsRover = start && roverPoint && marsDistance(start, roverPoint) < 0.001;
    if (latestWaypoint && roverPoint && !startIsRover) {
      L.marker(roverPoint, { icon: routeIcon("R", "PERSEVERANCE", "rover-marker"), title: `Last reported rover position, sol ${latestWaypoint.properties.sol}`, interactive: !placing })
        .bindPopup(`Perseverance: sol ${Number(latestWaypoint.properties.sol)}. Last position in the NASA dataset.`).addTo(overlays);
    }
    if (start && destination) {
      const line = terrainRoute?.points || [start, destination];
      L.polyline(line, { color: "#1b1b1a", opacity: 0.4, weight: 6, interactive: false }).addTo(overlays);
      L.polyline(line, { color: "#a8e5ed", opacity: 1, weight: 3, dashArray: terrainRoute ? undefined : "7 8", interactive: false }).addTo(overlays);
    }
    if (start) L.marker(start, { icon: routeIcon("A", "START"), title: "Selected start point", interactive: !placing }).addTo(overlays);
    if (destination) L.marker(destination, { icon: routeIcon("B", "DESTINATION", "route-marker-end"), title: "Selected destination", interactive: !placing }).addTo(overlays);
    return () => { overlays.remove(); };
  }, [ready, data, latestWaypoint, showTraverse, showSamples, start, destination, placing, terrainRoute, onViewChange]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !placing) return;
    const handleClick = (event: L.LeafletMouseEvent) => {
      const next: Point = [event.latlng.lat, event.latlng.lng];
      if (placing === "start") setStart(next); else { setDestination(next); setSelectedSample(""); }
      setPlacing(null);
    };
    map.on("click", handleClick);
    return () => { map.off("click", handleClick); };
  }, [placing, ready]);

  const clearPlan = () => { setStart(null); setDestination(null); setSelectedSample(""); setPlacing(null); };
  const resetView = () => mapRef.current?.setView(CENTER, initialZoom());
  const selectPoint = (point: Exclude<Placing, null>) => {
    setPlacing(placing === point ? null : point);
    if (placing !== point && window.matchMedia("(max-width: 760px)").matches) containerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const chooseSample = (index: string) => {
    setSelectedSample(index);
    const sample = data?.samples.features[Number(index)];
    if (index !== "" && sample && validCoordinates(sample.geometry.coordinates)) {
      const point = asPoint(sample.geometry.coordinates);
      setDestination(point); setPlacing(null); mapRef.current?.flyTo(point, 12);
    }
  };
  const focusSample = (index: string) => {
    const sample = data?.samples.features[Number(index)];
    if (sample && validCoordinates(sample.geometry.coordinates)) {
      setSelectedSample(index); setShowSamples(true); mapRef.current?.flyTo(asPoint(sample.geometry.coordinates), 12);
    }
  };
  const calculateRoute = async () => {
    if (!grid || !start || !destination) return;
    const controller = new AbortController();
    planningRef.current?.abort(); planningRef.current = controller;
    setPlanning(true); setPlanningError(""); setTerrainRoute(null); setShowSlope(true);
    try {
      const result = await planTerrainRoute(grid, start, destination, slopeLimit, controller.signal);
      if (controller.signal.aborted) return;
      setTerrainRoute(result);
      mapRef.current?.fitBounds(L.latLngBounds(result.points), { padding: [45, 45], maxZoom: 12 });
    } catch (error) {
      if (!controller.signal.aborted) setPlanningError(error instanceof Error ? error.message : "The route could not be calculated.");
    } finally {
      if (planningRef.current === controller) { planningRef.current = null; setPlanning(false); }
    }
  };
  const exportPlan = () => {
    if (!start || !destination) return;
    const payload = {
      title: "Mars Walk planning measurement", created_at: new Date().toISOString(),
      start: { latitude: start[0], longitude: start[1] }, destination: { latitude: destination[0], longitude: destination[1] },
      straight_line_km: Number(marsDistance(start, destination).toFixed(3)), direct_line_slope_samples: slope,
      terrain_route: terrainRoute ? { distance_km: terrainRoute.distanceKm, maximum_sampled_slope_degrees: terrainRoute.maxSlope, assumed_slope_limit_degrees: terrainRoute.slopeLimit, coordinates_lat_lon: terrainRoute.points } : null,
      slope_source: SLOPE_SOURCE, rover_data_updated: data?.waypoints.lastModified,
      warning: "Planning estimate, not a verified safe route. Slope data is incomplete and resampled; rocks, weather and current conditions are not assessed.",
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "marswalk-plan.json"; link.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="mission-map-block">
      <div className={`map-workspace ${view === "sources" ? "sources-view" : ""}`}>
        <div className={`map-viewport ${placing ? "is-placing" : ""}`}>
          <div ref={containerRef} className="map-canvas" aria-label="Interactive NASA map of Jezero Crater" />
          <div className="map-location"><span className="map-location-dot" /><div><strong>JEZERO CRATER</strong><small>{basemap === "surface" ? "MRO / CTX IMAGERY" : "MGS / MOLA ELEVATION"}</small></div></div>
          <div className="map-north" aria-hidden="true"><span>N</span><span className="north-arrow" /></div>
          <div className="map-controls" aria-label="Map controls">
            <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="Zoom in"><Plus size={18} /></button>
            <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="Zoom out"><Minus size={18} /></button>
            <button type="button" onClick={resetView} aria-label="Reset map view"><LocateFixed size={16} /></button>
          </div>
          {showSlope && <div className="slope-legend"><strong>SLOPE / DEGREES</strong><span><i className="legend-low" />0-5</span><span><i className="legend-mid" />5-10</span><span><i className="legend-high" />10-15</span><span><i className="legend-steep" />15+</span><small>Blank = no coverage</small></div>}
          {placing && <div className="placement-instruction"><Crosshair size={15} /> Select your {placing === "start" ? "start point" : "destination"} on the map <button type="button" onClick={() => setPlacing(null)} aria-label="Cancel point selection"><X size={15} /></button></div>}
          <div className="map-bottom"><span>DRAG TO EXPLORE <span className="map-bottom-separator">/</span> SCROLL TO ZOOM</span><a href="https://trek.nasa.gov/mars/" target="_blank" rel="noreferrer">NASA / JPL-CALTECH / MSSS / USGS</a></div>
        </div>

        <aside ref={panelRef} className="map-panel" aria-label="Mission workspace controls">
          <div className="panel-content" key={view}>
            {view === "map" && <>
              <div className="panel-topline"><span>MISSION WORKSPACE</span><span>01 / 04</span></div>
              <div className="panel-heading"><h2>Map layers<span>.</span></h2><p>Explore Jezero through orbital and surface observations.</p></div>
              <div className="panel-label">BASE MAP <span>NASA MARS TREK</span></div>
              <div className="basemap-toggle" role="group" aria-label="Choose a basemap">
                <button type="button" className={basemap === "surface" ? "active" : ""} aria-pressed={basemap === "surface"} onClick={() => setBasemap("surface")}><span>Surface</span><small>CTX IMAGERY</small></button>
                <button type="button" className={basemap === "elevation" ? "active" : ""} aria-pressed={basemap === "elevation"} onClick={() => setBasemap("elevation")}><span>Elevation</span><small>MOLA</small></button>
              </div>
              {basemap === "elevation" && <p className="layer-caption">{elevationError ? "Elevation tiles unavailable. Check your connection." : "MOLA is a coarse, archived elevation layer."}</p>}
              <div className="panel-label layer-label">DATA LAYERS <span>3 AVAILABLE</span></div>
              <div className="layer-row"><span className="layer-icon"><Satellite size={16} /></span><span className="layer-copy"><strong>Perseverance traverse</strong><small>{data ? `${data.traverse.mode === "feed" ? "NASA feed" : "NASA snapshot"} / ${formatDate(data.traverse.lastModified)}` : "Mars 2020 rover path"}</small></span><MapSwitch checked={showTraverse} onClick={() => setShowTraverse(!showTraverse)} label="Toggle Perseverance path" /></div>
              <div className="layer-row"><span className="layer-icon science-layer"><FlaskConical size={16} /></span><span className="layer-copy"><strong>Rock sample sites</strong><small>{data ? `${data.samples.features.length} locations / ${formatDate(data.samples.lastModified)}` : "Mars 2020 science data"}</small></span><MapSwitch checked={showSamples} onClick={() => setShowSamples(!showSamples)} label="Toggle rock sample sites" /></div>
              <div className="layer-row"><span className="layer-icon slope-layer"><Mountain size={16} /></span><span className="layer-copy"><strong>Terrain slope</strong><small>{grid ? "USGS / CTX, 2017" : "Loading terrain data"}</small></span><MapSwitch checked={showSlope} onClick={() => setShowSlope(!showSlope)} label="Toggle terrain slope" disabled={!grid} /></div>
              <div className="map-key"><div className="panel-label">MAP KEY</div><div><span className="key-line" /> Rover traverse</div><div><span className="key-diamond" /> Sample location</div><div><span className="key-route" /> Planned route</div></div>
              <button type="button" className="primary-action" onClick={() => onViewChange("route")}>Plan a Marswalk <ArrowRight size={16} /></button>
            </>}

            {view === "route" && <>
              <div className="panel-topline"><span>MISSION WORKSPACE</span><span>02 / 04</span></div>
              <div className="panel-heading"><h2>Route planner<span>.</span></h2><p>Set your points and assess terrain along the way.</p></div>
              <div className="panel-label">WAYPOINTS <button type="button" className="subtle-button" onClick={clearPlan}><RotateCcw size={12} /> Clear</button></div>
              <button type="button" className={`point-field ${placing === "start" ? "selecting" : ""}`} onClick={() => selectPoint("start")} aria-pressed={placing === "start"}><span className="point-letter point-a">A</span><span><small>START POINT</small><strong>{formatPoint(start)}</strong></span><Crosshair size={16} /></button>
              <button type="button" className={`point-field ${placing === "destination" ? "selecting" : ""}`} onClick={() => selectPoint("destination")} aria-pressed={placing === "destination"}><span className="point-letter point-b">B</span><span><small>DESTINATION</small><strong>{formatPoint(destination)}</strong></span><Crosshair size={16} /></button>
              <button type="button" className="use-rover" disabled={!roverPoint} onClick={() => { if (roverPoint) { setStart(roverPoint); setPlacing(null); mapRef.current?.flyTo(roverPoint, 11); } }}><LocateFixed size={14} /> Use last reported rover position</button>
              <label className="sample-select-label" htmlFor="sample-select">OR CHOOSE A SCIENCE SITE</label>
              <select id="sample-select" className="sample-select" value={selectedSample} onChange={(event) => chooseSample(event.target.value)} disabled={!data}><option value="">Select a rock sample</option>{data?.samples.features.map((sample, index) => <option value={String(index)} key={`${sample.properties.sample_num}-${index}`}>{sample.properties.sample_name} / {sample.properties.outcrop_name}</option>)}</select>
              <div className="route-metrics"><div><span>STRAIGHT-LINE DISTANCE</span><strong>{start && destination ? marsDistance(start, destination).toFixed(1) : "--"} <small>km</small></strong></div><div><span>DIRECT LINE MAX SLOPE</span><strong>{start && destination && slope?.maximum != null ? `${slope.maximum.toFixed(1)}\u00b0` : "--"}</strong></div></div>
              {start && destination && <p className="coverage-note">{slope ? `Slope coverage: ${slope.available} of ${slope.total} sampled points` : "Terrain slope data unavailable"}</p>}
              <div className="terrain-planner"><label htmlFor="slope-limit">MAXIMUM SLOPE <span>PLANNING ASSUMPTION</span></label><select id="slope-limit" value={slopeLimit} onChange={(event) => setSlopeLimit(Number(event.target.value))}>{[10, 15, 20, 25].map((limit) => <option value={limit} key={limit}>{limit}&deg;</option>)}</select></div>
              <button type="button" className="primary-action route-action" onClick={calculateRoute} disabled={!grid || !start || !destination || planning}>{planning ? "Calculating route..." : "Calculate terrain route"} <ArrowRight size={16} /></button>
              <div aria-live="polite">{terrainRoute && <p className="terrain-result"><Check size={15} /> Estimated path <strong>{terrainRoute.distanceKm.toFixed(1)} km</strong> / max sampled slope {terrainRoute.maxSlope.toFixed(1)}&deg;</p>}{planningError && <p className="terrain-error">{planningError}</p>}</div>
              <button type="button" className="secondary-action" onClick={exportPlan} disabled={!start || !destination}><Download size={15} /> Export plan</button>
              <p className="map-disclaimer"><span>i</span> Terrain-based estimate only. Rocks, weather and missing data may affect travel. Not a verified safe route.</p>
            </>}

            {view === "science" && <>
              <div className="panel-topline"><span>MISSION WORKSPACE</span><span>03 / 04</span></div>
              {selectedSite ? <>
                <button type="button" className="back-link" onClick={() => setSelectedSample("")}><ArrowLeft size={14} /> All science sites</button>
                <div className="site-detail-heading"><span className="sample-index">SAMPLE {selectedSite.properties.sample_num}</span><h2>{selectedSite.properties.sample_name.replace(/_/g, " ")}<span>.</span></h2><p>{selectedSite.properties.outcrop_name} / {selectedSite.properties.sample_location}</p></div>
                <dl className="site-details"><div><dt>Sample type</dt><dd>{selectedSite.properties.sample_type || "Unavailable"}</dd></div><div><dt>Rock type</dt><dd>{selectedSite.properties.rock_type || "Unavailable"}</dd></div><div><dt>Mission sol</dt><dd>{selectedSite.properties.sol || "Unavailable"}</dd></div><div><dt>Recorded date</dt><dd>{selectedSite.properties.date || "Unavailable"}</dd></div><div><dt>Coordinates</dt><dd>{formatPoint(asPoint(selectedSite.geometry.coordinates))}</dd></div></dl>
                <button type="button" className="primary-action" onClick={() => { chooseSample(selectedSample); onViewChange("route"); }}>Set as destination <ArrowRight size={16} /></button>
                <a className="source-link" href={SAMPLE_SOURCE} target="_blank" rel="noreferrer">NASA sample archive <ArrowUpRight size={14} /></a>
              </> : <>
                <div className="panel-heading"><h2>Science sites<span>.</span></h2><p>Rock samples recorded by the Perseverance rover.</p></div>
                <label className="site-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search samples or locations" aria-label="Search science sites" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={14} /></button>}</label>
                <div className="panel-label site-list-label">SAMPLE LOCATIONS <span>{filteredSamples.length} SITES</span></div>
                <div className="site-list">{filteredSamples.map(({ sample, index }) => <button type="button" className="site-row" key={`${sample.properties.sample_num}-${index}`} onClick={() => focusSample(String(index))}><span className="site-row-icon"><FlaskConical size={15} /></span><span><strong>{sample.properties.sample_name.replace(/_/g, " ")}</strong><small>{sample.properties.outcrop_name} / Sol {sample.properties.sol}</small></span><ArrowUpRight size={15} /></button>)}{!filteredSamples.length && <p className="empty-state">No matching science sites found.</p>}</div>
              </>}
            </>}

            {view === "sources" && <>
              <div className="panel-topline"><span>MISSION WORKSPACE</span><span>04 / 04</span></div>
              <div className="panel-heading"><h2>Data sources<span>.</span></h2><p>Mission observations, imagery and terrain used in this workspace.</p></div>
              <div className="data-source-list">
                <a href="https://trek.nasa.gov/mars/" target="_blank" rel="noreferrer"><span><strong>Mars Trek / MRO CTX</strong><small>Orbital surface imagery</small></span><ArrowUpRight size={16} /></a>
                <a href="https://science.nasa.gov/photojournal/regional-topographic-views-of-mars-from-mola/" target="_blank" rel="noreferrer"><span><strong>Mars Global Surveyor / MOLA</strong><small>Global elevation imagery</small></span><ArrowUpRight size={16} /></a>
                <a href="https://science.nasa.gov/mission/mars-2020-perseverance/location-map/" target="_blank" rel="noreferrer"><span><strong>Mars 2020 / MMGIS</strong><small>Rover path and rock samples</small></span><ArrowUpRight size={16} /></a>
                <a href={SLOPE_SOURCE} target="_blank" rel="noreferrer"><span><strong>USGS / CTX slope</strong><small>Jezero terrain, 2017</small></span><ArrowUpRight size={16} /></a>
                <a href="https://mars.nasa.gov/rss/api/?feed=weather&category=mars2020&feedtype=json" target="_blank" rel="noreferrer"><span><strong>Perseverance / MEDA</strong><small>Recorded weather observations</small></span><ArrowUpRight size={16} /></a>
              </div>
              <p className="map-disclaimer"><span>i</span> Orbital imagery and terrain are historical. Weather observations are dated and are not live conditions.</p>
            </>}
          </div>
        </aside>
      </div>

      <div className="mission-readings">
        <div className="mission-reading"><span className="reading-icon"><Satellite size={17} /></span><div><div className="reading-label">PERSEVERANCE <span>LAST REPORTED</span></div>{dataLoading && !data ? <p>Loading mission data...</p> : latestWaypoint && data ? <><strong>Sol {latestWaypoint.properties.sol} <span>/ {latestWaypoint.properties.dist_km} km driven</span></strong><small>{formatPoint(roverPoint)} <button type="button" className="reading-link" onClick={() => roverPoint && mapRef.current?.flyTo(roverPoint, 11.5)}>Locate <ArrowUpRight size={11} /></button></small></> : <p>Rover position unavailable.</p>}</div></div>
        <div className="mission-reading"><span className="reading-icon weather-icon"><Sun size={17} /></span><div><div className="reading-label">MEDA WEATHER <span>RECORDED</span></div>{dataLoading && !data ? <p>Loading weather...</p> : data?.weather ? <><strong>{displayReading(data.weather.latest.min_temp, "\u00b0C")} <span>to</span> {displayReading(data.weather.latest.max_temp, "\u00b0C")}</strong><small>{formatDate(data.weather.latest.terrestrial_date)} / historical observation</small></> : <p>Weather record unavailable.</p>}</div></div>
        <div className="mission-reading data-reading"><span className="reading-icon data-icon"><Layers3 size={17} /></span><div><div className="reading-label">MISSION DATA <span>STATUS</span></div><strong>{dataError && !data ? "Unavailable" : dataLoading && !data ? "Connecting" : data?.waypoints.mode === "feed" ? "NASA feed" : "NASA snapshot"}</strong><small>{data ? `Updated ${formatDate(data.waypoints.lastModified)}` : "Source: NASA / JPL-Caltech"}</small></div><button type="button" className="refresh-button" onClick={() => setRefresh(refresh + 1)} disabled={dataLoading} aria-label="Refresh NASA mission data"><RefreshCw size={15} className={dataLoading ? "refreshing" : ""} /></button></div>
      </div>
    </div>
  );
}