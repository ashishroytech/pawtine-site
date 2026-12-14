// Site-wide settings. SITE_URL must match public/CNAME.
export const SITE_URL = 'https://getpawtine.com';
export const SITE_NAME = 'Pawtine';
export const SITE_DESCRIPTION =
  'Pawtine keeps your pet’s routines, reminders, meds, vaccinations, expenses and documents in one place, plus a food scanner to check what’s safe to share.';

export const APP_STORE_ID = '6821198257';
export const APP_STORE_URL = `https://apps.apple.com/app/pawtine/id${APP_STORE_ID}`;

/** Default social preview image (1200×630), made by scripts/app-images.mjs from assets/app-screens/banner-wide.png. */
export const DEFAULT_OG_IMAGE: string | null = '/images/og-image.jpg';

/**
 * AI food scanner launch switch.
 *   false: every AI scanner section shows a "Coming soon" badge and the hero/CTA wording
 *          says "Coming soon to Pawtine" instead of "Snap any food".
 *   true:  live wording everywhere, no badges.
 * The barcode scanner and every other feature are unaffected.
 */
export const aiScannerLive = false;

/**
 * Social profiles for Organization structured data (sameAs). Add full URLs, e.g.
 * 'https://www.instagram.com/pawtine'. While the list is empty, nothing about social
 * profiles appears anywhere on the site.
 */
export const SOCIAL_PROFILES: string[] = [];


/** IndexNow key (not a secret: it is published at /<key>.txt). See README › IndexNow. */
export const INDEXNOW_KEY = '757525f74528136f3840b6bded8714d9';

/**
 * Support, privacy, terms and feedback live on the separate legal site (repo pawtine-legal).
 * This site links straight to them, and /support, /privacy and /terms redirect there (astro.config.ts).
 */
const LEGAL_BASE = 'https://ashishroytech.github.io/pawtine-legal';
export const LEGAL = {
  support: `${LEGAL_BASE}/support.html`,
  privacy: `${LEGAL_BASE}/privacy-policy.html`,
  terms: `${LEGAL_BASE}/terms.html`,
  reportBug: `${LEGAL_BASE}/report-bug.html`,
  featureIdea: `${LEGAL_BASE}/feature-idea.html`,
} as const;

/** Where the "Contact" links on this site point. */
export const CONTACT_URL = LEGAL.support;
