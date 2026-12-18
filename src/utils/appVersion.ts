import pkg from "../../package.json";

export const APP_VERSION: string = pkg.version || "1.0.0";

export function formatAppVersion(
  version: string,
  commitSha?: string,
  buildNumber?: string,
): string {
  const cleanVer = version.trim().replace(/^v/i, "") || "1.0.0";
  const cleanBuild = (buildNumber ?? "").trim();
  const parts = cleanVer.split(".");
  const effectiveVer =
    /^\d+$/.test(cleanBuild) && parts.length >= 2
      ? `${parts[0]}.${parts[1]}.${cleanBuild}`
      : cleanVer;
  const shortSha = (commitSha ?? "").trim().slice(0, 7);
  return shortSha ? `v${effectiveVer} (${shortSha})` : `v${effectiveVer}`;
}

export function getAppVersionDisplay(): string {
  return formatAppVersion(
    APP_VERSION,
    process.env.EXPO_PUBLIC_APP_COMMIT,
    process.env.EXPO_PUBLIC_APP_BUILD,
  );
}
