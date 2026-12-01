// Kept apart from the rest of the Game so src/main.tsx can check the address
// without loading the map data into the main bundle.

/** True when the address asks for the standalone map Game (?map or ?map=<day>). */
export function isMapPreview(search: string): boolean {
  return new URLSearchParams(search).has('map');
}
