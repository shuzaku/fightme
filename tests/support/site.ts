export const PORT = 8099;
export const SITE_URL = `http://localhost:${PORT}`;
// Nothing is served here. The tests answer these requests themselves, so the
// live API can't be reached even if one is missed.
export const API_URL = `${SITE_URL}/fake-api`;
