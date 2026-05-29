// Build a Google Maps directions URL with multiple stops.
// Uses the universal URL format that opens the native Maps app on mobile and web on desktop.
//   https://www.google.com/maps/dir/?api=1&origin=...&destination=...&waypoints=...
// Each stop is the customer's address (URL-encoded). Order matters: pass stops in delivery order.
export function buildRouteUrl(stops, originLabel = "My Location") {
  const valid = stops.filter((s) => s && s.trim()).map((s) => s.trim());
  if (valid.length === 0) return null;
  const params = new URLSearchParams();
  params.set("api", "1");
  params.set("origin", originLabel);
  // Last stop = destination, rest = waypoints (limited to ~9 per URL but enough for one route)
  const destination = valid[valid.length - 1];
  const waypoints = valid.slice(0, -1);
  params.set("destination", destination);
  if (waypoints.length > 0) {
    params.set("waypoints", waypoints.join("|"));
  }
  params.set("travelmode", "driving");
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function openRoute(stops, originLabel) {
  const url = buildRouteUrl(stops, originLabel);
  if (url) window.open(url, "_blank");
  return url;
}
