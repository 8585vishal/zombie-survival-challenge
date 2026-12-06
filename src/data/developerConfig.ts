const envEmail =
  typeof import.meta !== 'undefined' &&
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_CONTACT_EMAIL;

/**
 * Central developer & credits configuration.
 * Supports optional VITE_CONTACT_EMAIL environment override without hunting across files.
 */
export const DEVELOPER_CREDITS = {
  gameTitle: 'Zombie Survival Challenge',
  developerName: 'Vishal Raj Purohit',
  roleTitle: 'Game Creator & Developer',
  bioLine: 'Software Developer | Game Developer',
  email: envEmail || 'vishalvrajpurohit6@gmai.com',
  tagline: 'Created with passion for interactive technology and gaming.',
} as const;
