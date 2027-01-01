/**
 * App version shown by the update checker and stamped into /version.json at
 * build time (scripts/write-version.mjs). Bump it on every release you want
 * clients to be nudged about: the banner compares this against the published
 * /version.json served with the latest deploy.
 *
 * Keep it in sync with package.json when a release is meaningful.
 *
 * @example
 * import { version } from "../constants/version";
 * isNewerVersion(remote, version); // true => show the update banner
 */
export const version = "1.0.1" as const;
