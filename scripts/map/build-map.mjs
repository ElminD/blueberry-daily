// Builds the bundled world map for "Where's Blueberry?" (src/map/data/world-map.ts).
//
//   npm run map:build            (uses the 50m data, simplified)
//
// Source: Natural Earth 1:50m countries (public domain), as TopoJSON from the
// `world-atlas` npm package (ISC). Only the land outline and the borders between
// countries are kept: no names, no labels, nothing that could give an answer away.
//
// Output is SVG path data in "map units": x = longitude + 180 (0 to 360) and
// y = 90 - latitude (0 to 180), so the plain equirectangular projection used by
// the Game (src/map/projection.ts) needs no extra transform. The path numbers are
// whole tenths of a map unit (about 11 km at the equator, far finer than a finger),
// so the map component draws them with a scale(0.1) transform.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature, mesh } from 'topojson-client';
import { presimplify, quantile, simplify } from 'topojson-simplify';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(root, 'src/map/data/world-map.ts');

/** Rings entirely south of this are dropped (Antarctica): the map view stops at 60 S. */
const SOUTH_CUTOFF = -60;
/** Share of the (most important) points the simplifier keeps. */
const SIMPLIFY_QUANTILE = 0.38;
/** Rings smaller than this (square map units) are dropped as specks. */
const MIN_RING_AREA = 0.02;

const topo = JSON.parse(readFileSync(resolve(root, 'node_modules/world-atlas/countries-50m.json'), 'utf8'));
const pre = presimplify(topo);
const simple = simplify(pre, quantile(pre, SIMPLIFY_QUANTILE));

/** Points are stored in tenths of a map unit, as whole numbers, and drawn relative to the last one. */
let crossings = 0;
const toTenths = ([lon, lat]) => [Math.round((lon + 180) * 10), Math.round((90 - lat) * 10)];

function ringArea(points) {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    sum += (points[j][0] + points[i][0]) * (points[j][1] - points[i][1]);
  }
  return Math.abs(sum / 2);
}

/** A signed number for a path, with no separator needed before a minus sign. */
const num = (n, first) => (n < 0 || first ? `${n}` : ` ${n}`);

/**
 * Path data in tenths of a map unit: "M x y" then relative "l dx dy ..." steps, with repeated
 * points removed. Null if the line is too short to draw.
 */
function pathFor(points, closed) {
  const mapped = [];
  for (const point of points) {
    const p = toTenths(point);
    const last = mapped[mapped.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) mapped.push(p);
  }
  if (mapped.length < (closed ? 3 : 2)) return null;
  let d = '';
  let inLine = false;
  for (let i = 0; i < mapped.length; i++) {
    const [x, y] = mapped[i];
    const prev = mapped[i - 1];
    // A border line crossing the date line would draw a streak across the whole map: lift the pen.
    if (!prev || Math.abs(prev[0] - x) > 1800) {
      d += `M${x}${num(y)}`;
      inLine = false;
    } else {
      d += `${inLine ? '' : 'l'}${num(x - prev[0], !inLine)}${num(y - prev[1])}`;
      inLine = true;
    }
  }
  return closed ? d + 'z' : d;
}

/**
 * Land rings that cross the date line (Russia's far east, Fiji) are "unwrapped" so each
 * step stays short, which may carry them past the map's edge; a second copy shifted by
 * 360 degrees covers the other side. The map clips its land to the edges.
 */
function ringPaths(ring) {
  const unwrapped = [];
  for (const [lon, lat] of ring) {
    const prev = unwrapped[unwrapped.length - 1];
    let x = lon;
    if (prev) while (x - prev[0] > 180) x -= 360;
    if (prev) while (prev[0] - x > 180) x += 360;
    unwrapped.push([x, lat]);
  }
  const copies = [unwrapped];
  if (unwrapped.some(([lon]) => lon > 180)) copies.push(unwrapped.map(([lon, lat]) => [lon - 360, lat]));
  if (unwrapped.some(([lon]) => lon < -180)) copies.push(unwrapped.map(([lon, lat]) => [lon + 360, lat]));
  if (copies.length > 1) crossings++;
  return copies.map((points) => pathFor(points, true)).filter(Boolean);
}


const landParts = [];
const land = feature(simple, simple.objects.land);
for (const f of land.features ?? [land]) {
  const g = f.geometry;
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      if (ring.every(([, lat]) => lat < SOUTH_CUTOFF)) continue;
      if (ringArea(ring) < MIN_RING_AREA) continue;
      landParts.push(...ringPaths(ring));
    }
  }
}

// Borders shared by two countries only (coastlines come from the land fill).
const borders = mesh(simple, simple.objects.countries, (a, b) => a !== b);
const borderParts = [];
for (const line of borders.coordinates) {
  if (line.every(([, lat]) => lat < SOUTH_CUTOFF)) continue;
  const d = pathFor(line, false);
  if (d) borderParts.push(d);
}

const LAND = landParts.join('');
const BORDERS = borderParts.join('');

const source = `// Generated by scripts/map/build-map.mjs from Natural Earth 1:50m countries
// (public domain, via the world-atlas package). Do not edit by hand.
// Path numbers are tenths of a map unit (x = longitude + 180, y = 90 - latitude):
// draw with scale(0.1). Fill with the even-odd rule so lakes stay open.

/** Filled land, every ring north of 60 S. */
export const LAND_PATH =
  ${JSON.stringify(LAND)};

/** Borders between countries, drawn as thin lines. */
export const BORDER_PATH =
  ${JSON.stringify(BORDERS)};
`;
writeFileSync(OUT, source);
console.log(
  `Wrote ${OUT}: ${(source.length / 1024).toFixed(1)} KB (land ${landParts.length} rings, ${borderParts.length} border lines, ${crossings} rings crossing the date line)`,
);
