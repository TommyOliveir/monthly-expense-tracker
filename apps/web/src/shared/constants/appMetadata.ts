/** Shared by the web manifest, the root layout metadata and the generated icons. */
export const APP_NAME = "IPON Ledger";
export const APP_SHORT_NAME = "IPON";
export const APP_DESCRIPTION = "Rentals and money for your Iloilo condo.";
// Where the installed app and the "back" links open.
export const APP_START_URL = "/dashboard";
// The installed app's identity. It stays "/tracker", the first start URL:
// changing it would make browsers treat the app as a different one.
export const APP_ID = "/tracker";

export const MANIFEST_ICON_SIZES = [192, 512] as const;
export type ManifestIconSize = (typeof MANIFEST_ICON_SIZES)[number];
