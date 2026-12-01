import { marsDistance } from "./missionData";
import type { Point, SlopeGrid } from "./missionData";

export interface TerrainRoute {
  points: Point[];
  distanceKm: number;
  maxSlope: number;
  slopeLimit: number;
  visited: number;
}

class MinHeap {
  private items: { id: number; score: number }[] = [];
  get length() { return this.items.length; }
  push(item: { id: number; score: number }) {
    const heap = this.items;
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (heap[parent].score <= item.score) break;
      heap[i] = heap[parent]; i = parent;
    }
    heap[i] = item;
  }
  pop() {
    const heap = this.items;
    const first = heap[0];
    const last = heap.pop();
    if (heap.length && last) {
      let i = 0;
      while (true) {
        const left = i * 2 + 1; const right = left + 1;
        if (left >= heap.length) break;
        const child = right < heap.length && heap[right].score < heap[left].score ? right : left;
        if (heap[child].score >= last.score) break;
        heap[i] = heap[child]; i = child;
      }
      heap[i] = last;
    }
    return first;
  }
}

export async function planTerrainRoute(grid: SlopeGrid, start: Point, end: Point, limit: number, signal: AbortSignal): Promise<TerrainRoute> {
  const { meta, values } = grid;
  const { width, height } = meta;
  const size = width * height;
  const toCell = ([lat, lon]: Point) => ({
    x: Math.floor((lon - meta.west) / (meta.east - meta.west) * width),
    y: Math.floor((meta.north - lat) / (meta.north - meta.south) * height),
  });
  const toPoint = (x: number, y: number): Point => [
    meta.north - (y + .5) / height * (meta.north - meta.south),
    meta.west + (x + .5) / width * (meta.east - meta.west),
  ];
  const usable = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height && values[y * width + x] !== 255 && values[y * width + x] * meta.scale_degrees <= limit;
  const from = toCell(start); const to = toCell(end);
  if (!usable(from.x, from.y) || !usable(to.x, to.y)) {
    throw new Error("The start or destination has no slope data, or exceeds the selected limit. Adjust your points or slope limit.");
  }
  const startId = from.y * width + from.x; const endId = to.y * width + to.x;
  const score = new Float64Array(size); score.fill(Infinity); score[startId] = 0;
  const previous = new Int32Array(size); previous.fill(-1);
  const closed = new Uint8Array(size);
  const heap = new MinHeap();
  const xKm = 3389.5 * Math.PI / 180 * (meta.east - meta.west) / width * Math.cos((start[0] + end[0]) / 2 * Math.PI / 180);
  const yKm = 3389.5 * Math.PI / 180 * (meta.north - meta.south) / height;
  const heuristic = (x: number, y: number) => Math.hypot((x - to.x) * xKm, (y - to.y) * yKm);
  heap.push({ id: startId, score: heuristic(from.x, from.y) });
  let visited = 0;
  let found = false;
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];

  while (heap.length && visited < 250000) {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    const current = heap.pop();
    if (!current || closed[current.id]) continue;
    closed[current.id] = 1; visited++;
    if (current.id === endId) { found = true; break; }
    const x = current.id % width; const y = Math.floor(current.id / width);
    for (const [dx, dy] of directions) {
      const nx = x + dx; const ny = y + dy;
      if (!usable(nx, ny) || (dx && dy && (!usable(x + dx, y) || !usable(x, y + dy)))) continue;
      const nextId = ny * width + nx;
      if (closed[nextId]) continue;
      const slope = values[nextId] * meta.scale_degrees;
      const length = Math.hypot(dx * xKm, dy * yKm);
      const cost = score[current.id] + length * (1 + 2 * (slope / limit) ** 2);
      if (cost >= score[nextId]) continue;
      score[nextId] = cost; previous[nextId] = current.id;
      heap.push({ id: nextId, score: cost + heuristic(nx, ny) });
    }
    if (visited % 4000 === 0) await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }
  if (!found) throw new Error("No route found within the available slope data and selected limit. Adjust your points or slope limit.");

  const cells: number[] = [];
  for (let id = endId; id !== -1; id = previous[id]) cells.push(id);
  cells.reverse();
  let maxSlope = 0;
  const points: Point[] = [start];
  for (let i = 0; i < cells.length; i++) {
    const id = cells[i];
    maxSlope = Math.max(maxSlope, values[id] * meta.scale_degrees);
    const x = id % width; const y = Math.floor(id / width);
    if (i > 0 && i < cells.length - 1) {
      const before = cells[i - 1]; const after = cells[i + 1];
      const dx1 = x - before % width; const dy1 = y - Math.floor(before / width);
      const dx2 = after % width - x; const dy2 = Math.floor(after / width) - y;
      if (dx1 === dx2 && dy1 === dy2) continue;
    }
    points.push(toPoint(x, y));
  }
  points.push(end);
  const distanceKm = points.slice(1).reduce((distance, point, index) => distance + marsDistance(points[index], point), 0);
  return { points, distanceKm, maxSlope, slopeLimit: limit, visited };
}