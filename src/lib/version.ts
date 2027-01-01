/**
 * Compares two `X.Y.Z` version strings and tells whether the first is newer.
 *
 * Numeric per-segment comparison, never lexicographic: `1.0.10` is newer than
 * `1.0.2`, but as strings `10` sorts before `2`. Missing segments count as
 * zero (`1.0` equals `1.0.0`) and a non-numeric segment counts as zero too, so
 * a malformed remote value never breaks the update banner.
 *
 * @param candidate - Version to evaluate, normally the published /version.json.
 * @param current - Version this build runs, normally the `version` constant.
 * @returns `true` only when `candidate` is strictly newer than `current`.
 *
 * @example
 * isNewerVersion("1.0.1", "1.0.0");  // true
 * isNewerVersion("1.0.0", "1.0.0");  // false
 * isNewerVersion("1.0.10", "1.0.2"); // true
 * isNewerVersion("0.9.9", "1.0.0");  // false
 */
export function isNewerVersion(candidate: string, current: string): boolean {
  const a = segments(candidate);
  const b = segments(current);

  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }

  return false;
}

/** Splits a version into numbers, padding missing segments with zero. */
function segments(version: string): number[] {
  return version.split(".").map((segment) => {
    const num = Number.parseInt(segment, 10);
    return Number.isNaN(num) ? 0 : num;
  });
}
