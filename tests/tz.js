/* Dev-only: every test runs in the user's time zone, Europe/Amsterdam, whatever machine runs it
   (a cloud container or CI is in UTC). Local times in tests such as the fixed clock
   new Date('2026-10-18T10:00:00') then mean the same instant everywhere. Loaded by
   playwright.config.js (Node side; the browser gets timezoneId there) and by `npm test`. */
process.env.TZ = 'Europe/Amsterdam';
