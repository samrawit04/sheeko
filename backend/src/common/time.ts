const TZ = 'Africa/Addis_Ababa';

/** "14:05" in Addis Ababa time. */
export const hhmm = (d: Date) => d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

/** "2026-12-05" in Addis Ababa time (day only: no exact timestamps shown). */
export const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });
