// The database and auth server stamp times with their own clock, which may run slightly ahead
// of the app server's. Checks that a server-stamped time has "already happened" allow this much.
export const CLOCK_SKEW_SEC = 5;
