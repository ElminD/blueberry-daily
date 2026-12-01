// Kept apart from the rest of the Game so src/main.tsx can check the address
// without loading The Blueberry Show into the main bundle.

/** True when the address asks for The Blueberry Show on its own (?show or ?show=<day>). */
export function isShowRoute(search: string): boolean {
  return new URLSearchParams(search).has('show');
}
