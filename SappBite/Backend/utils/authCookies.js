const REFRESH_COOKIE_NAME = "sappbite_refresh";
const REFRESH_COOKIE_PATH = "/api/auth";
const VALID_SAME_SITE_VALUES = new Set(["strict", "lax", "none"]);

const getRefreshCookieOptions = () => {
  const sameSite = (process.env.AUTH_COOKIE_SAME_SITE || "lax").trim().toLowerCase();

  if (!VALID_SAME_SITE_VALUES.has(sameSite)) {
    throw new Error("AUTH_COOKIE_SAME_SITE has an invalid value");
  }

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: REFRESH_COOKIE_PATH
  };
};

const setRefreshCookie = (res, refreshToken, expiresAt) => {
  if (!(expiresAt instanceof Date) || Number.isNaN(expiresAt.getTime())) {
    throw new TypeError("Refresh session expiry is invalid");
  }

  const maxAge = Math.max(0, expiresAt.getTime() - Date.now());

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge
  });
};

const clearRefreshCookie = (res) => {
  // Keep the cookie identity and security attributes aligned with issuance.
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
};

module.exports = {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  clearRefreshCookie,
  getRefreshCookieOptions,
  setRefreshCookie
};
