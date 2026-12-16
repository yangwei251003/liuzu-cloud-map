// Shift the whole fictional timeline together. Chromium geolocation fixes keep their
// native timestamps, and an expired fixture stays expired relative to the sample trip.
export function fictionalRouteTime(now = Date.now()) {
  const offset = now - Date.parse("2026-08-16T02:00:00.000Z");
  const at = (iso: string) => new Date(Date.parse(iso) + offset).toISOString();
  function copy<T>(data: T): T {
    return JSON.parse(JSON.stringify(data), (_key, value: unknown) =>
      typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
        ? at(value)
        : value,
    );
  }
  return { at, copy };
}
