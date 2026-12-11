/** Shared by the web manifest, the root layout metadata and the generated icons. */
// "Kwarta" is money in Hiligaynon and Bisaya: KwartaKo is "my money".
export const APP_NAME = "KwartaKo";
export const APP_SHORT_NAME = "KwartaKo";
export const APP_TAGLINE = "Kwarta Mo, Condo Mo, Apartment Mo, Kontrolado Mo.";
export const APP_TAGLINE_ENGLISH = "Your money. Your properties. Your control.";
// Written in sentence case and shown in capitals with CSS, so screen readers
// read words instead of spelling out letters.
export const APP_SERVICES = "Budget • Property • Rental management";
export const APP_DESCRIPTION = `${APP_TAGLINE_ENGLISH} A budget tracker and rental management in one app.`;
// Where the installed app and the "back" links open.
export const APP_START_URL = "/dashboard";
// The installed app's identity. It stays "/tracker", the first start URL:
// changing it would make browsers treat the app as a different one.
export const APP_ID = "/tracker";
// This build's version (the deploy's commit), or undefined in local builds.
export const APP_VERSION = process.env.APP_VERSION || undefined;

export const MANIFEST_ICON_SIZES = [192, 512] as const;
export type ManifestIconSize = (typeof MANIFEST_ICON_SIZES)[number];
