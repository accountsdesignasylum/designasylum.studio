/**
 * Capability pages that are public. The site publishes one or two at a time:
 * add a slug here and the page, its footer link and every link to it on the
 * other capability pages switch on together. Until then the address is a 404 on
 * the live site and links to it show as plain text.
 */
export const liveCapabilities: string[] = [
  'logo-design', // 30 Dec 2026
  'packaging-design', // 30 Dec 2026
  'branding', // 1 Jan 2027
];

/** Safe in client components: it only reads the list above. */
export const isCapabilityLive = (slug: string) => liveCapabilities.includes(slug);
