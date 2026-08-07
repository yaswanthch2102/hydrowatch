// Firebase push ID character set — must match Firebase's official order exactly
// Official set: 64 chars including '-', digits, uppercase, '_', lowercase
const PUSH_CHARS =
  "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";

export function decodeFirebasePushId(id: string): number {
  // If the key is not a standard Firebase push ID (e.g. custom integer keys from ESP32),
  // fall back to current time so data always appears in recent ranges.
  if (!id || id.length < 8) return Date.now();

  let timestamp = 0;
  for (let i = 0; i < 8; i++) {
    const idx = PUSH_CHARS.indexOf(id[i]);
    if (idx === -1) {
      // Non-standard key — use current time as fallback
      return Date.now();
    }
    timestamp = timestamp * 64 + idx;
  }

  // Sanity check: decoded timestamp should be within the last 10 years
  const now = Date.now();
  const tenYearsMs = 10 * 365 * 24 * 60 * 60 * 1000;
  if (timestamp < now - tenYearsMs || timestamp > now + 60_000) {
    return Date.now();
  }

  return timestamp;
}
