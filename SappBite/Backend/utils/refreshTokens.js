const crypto = require("crypto");
const mongoose = require("mongoose");
const RefreshSession = require("../models/RefreshSession");

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOKEN_PART_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const createRandomTokenPart = () => crypto.randomBytes(32).toString("base64url");

const parseRefreshToken = (refreshToken) => {
  if (typeof refreshToken !== "string") {
    return null;
  }

  const parts = refreshToken.split(".");

  if (
    parts.length !== 2 ||
    !TOKEN_PART_PATTERN.test(parts[0]) ||
    !TOKEN_PART_PATTERN.test(parts[1])
  ) {
    return null;
  }

  return {
    sessionId: parts[0],
    refreshToken
  };
};

const hashRefreshToken = (refreshToken) => {
  if (!parseRefreshToken(refreshToken)) {
    throw new TypeError("Invalid refresh token format");
  }

  return crypto
    .createHash("sha256")
    .update(refreshToken, "utf8")
    .digest("hex");
};

const createRefreshToken = (sessionId = createRandomTokenPart()) =>
  `${sessionId}.${createRandomTokenPart()}`;

const createRefreshSession = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new TypeError("A valid user ID is required to create a refresh session");
  }

  const sessionId = createRandomTokenPart();
  const refreshToken = createRefreshToken(sessionId);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  const session = await RefreshSession.create({
    userId,
    sessionId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt
  });

  return { refreshToken, session };
};

const getActiveRefreshSession = async (refreshToken) => {
  const parsedToken = parseRefreshToken(refreshToken);

  if (!parsedToken) {
    return null;
  }

  return RefreshSession.findOne({
    sessionId: parsedToken.sessionId,
    tokenHash: hashRefreshToken(refreshToken),
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });
};

const rotateRefreshToken = async (currentRefreshToken) => {
  const parsedToken = parseRefreshToken(currentRefreshToken);

  if (!parsedToken) {
    return null;
  }

  const now = new Date();
  const replacementToken = createRefreshToken(parsedToken.sessionId);

  // Compare-and-swap on the current hash makes concurrent rotation attempts
  // single-winner. Rotation preserves the original absolute expiry.
  const session = await RefreshSession.findOneAndUpdate(
    {
      sessionId: parsedToken.sessionId,
      tokenHash: hashRefreshToken(currentRefreshToken),
      revokedAt: null,
      expiresAt: { $gt: now }
    },
    {
      $set: { tokenHash: hashRefreshToken(replacementToken) }
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!session) {
    return null;
  }

  return { refreshToken: replacementToken, session };
};

const revokeRefreshToken = async (refreshToken) => {
  const parsedToken = parseRefreshToken(refreshToken);

  if (!parsedToken) {
    return false;
  }

  // Revocation uses the unguessable session ID so it still wins if a
  // concurrent rotation has already replaced the presented token's hash.
  const session = await RefreshSession.findOneAndUpdate(
    {
      sessionId: parsedToken.sessionId,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    },
    {
      $set: { revokedAt: new Date() }
    },
    { new: true }
  );

  return Boolean(session);
};

const revokeAllRefreshSessions = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new TypeError("A valid user ID is required to revoke refresh sessions");
  }

  const result = await RefreshSession.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  return result.modifiedCount;
};

module.exports = {
  REFRESH_TOKEN_TTL_MS,
  createRefreshSession,
  getActiveRefreshSession,
  hashRefreshToken,
  parseRefreshToken,
  revokeAllRefreshSessions,
  revokeRefreshToken,
  rotateRefreshToken
};
