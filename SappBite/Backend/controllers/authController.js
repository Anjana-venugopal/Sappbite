
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  createRefreshSession,
  getActiveRefreshSession,
  revokeRefreshToken,
  rotateRefreshToken
} = require("../utils/refreshTokens");
const {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  getRefreshCookieOptions,
  setRefreshCookie
} = require("../utils/authCookies");

const ACCESS_TOKEN_EXPIRES_IN = "15m";

const createAccessToken = (userId, secret) =>
  jwt.sign(
    { id: userId },
    secret,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN, algorithm: "HS256" }
  );

const toSafeUser = (user, includeAdmin = false) => {
  const safeUser = {
    id: user._id,
    name: user.name,
    email: user.email
  };

  if (includeAdmin) {
    safeUser.isAdmin = Boolean(user.isAdmin);
  }

  return safeUser;
};

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return process.env.JWT_SECRET;
};

const validatePassword = (password) => {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
};

// Register user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      !validatePassword(password)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter valid registration details. Password must be 8 characters or more and at most 72 bytes."
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 50 ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name and email address"
      });
    }

    // Validate JWT configuration before any user record can be created.
    const jwtSecret = getJwtSecret();
    getRefreshCookieOptions();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword
    });

    const token = createAccessToken(user._id, jwtSecret);
    let refreshSession;

    try {
      refreshSession = await createRefreshSession(user._id);
    } catch (error) {
      try {
        await User.deleteOne({ _id: user._id });
      } catch {
        console.error("Registration rollback failed");
      }

      throw error;
    }

    setRefreshCookie(
      res,
      refreshSession.refreshToken,
      refreshSession.session.expiresAt
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: toSafeUser(user)
    });
  } catch (error) {
    if (
      error.code === 11000 &&
      (error.keyPattern?.email || error.keyValue?.email)
    ) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    console.error("Registration failed");

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
  typeof email !== "string" ||
  typeof password !== "string" ||
  password.length === 0 ||
  Buffer.byteLength(password, "utf8") > 72
) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email and password"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address"
      });
    }

    const jwtSecret = getJwtSecret();
    getRefreshCookieOptions();

    const user = await User.findOne({
      email: normalizedEmail
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = createAccessToken(user._id, jwtSecret);
    const refreshSession = await createRefreshSession(user._id);

    setRefreshCookie(
      res,
      refreshSession.refreshToken,
      refreshSession.session.expiresAt
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: toSafeUser(user)
    });
  } catch (error) {
    console.error("Login failed");

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
};

// Rotate a refresh session and issue a new short-lived access token.
const refreshSession = async (req, res) => {
  try {
    const jwtSecret = getJwtSecret();
    getRefreshCookieOptions();

    const currentRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (!currentRefreshToken) {
      return res.status(401).json({
        success: false,
        message: "A valid refresh session is required"
      });
    }

    const activeSession = await getActiveRefreshSession(currentRefreshToken);

    if (!activeSession) {
      return res.status(401).json({
        success: false,
        message: "Refresh session is invalid or expired"
      });
    }

    const user = await User.findById(activeSession.userId)
      .select("_id name email isAdmin");

    if (!user) {
      await revokeRefreshToken(currentRefreshToken);
      clearRefreshCookie(res);
      return res.status(401).json({
        success: false,
        message: "Refresh session is invalid or expired"
      });
    }

    const rotatedSession = await rotateRefreshToken(currentRefreshToken);

    if (!rotatedSession) {
      return res.status(401).json({
        success: false,
        message: "Refresh session is invalid or expired"
      });
    }

    const token = createAccessToken(user._id, jwtSecret);

    setRefreshCookie(
      res,
      rotatedSession.refreshToken,
      rotatedSession.session.expiresAt
    );

    return res.status(200).json({
      success: true,
      token,
      user: toSafeUser(user, true)
    });
  } catch {
    console.error("Refresh request failed");

    return res.status(500).json({
      success: false,
      message: "Unable to refresh authentication"
    });
  }
};

// Return the authenticated user's profile from the database, not token claims.
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .select("_id name email isAdmin");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    return res.status(200).json({
      success: true,
      user: toSafeUser(user, true)
    });
  } catch {
    console.error("Current user lookup failed");

    return res.status(500).json({
      success: false,
      message: "Unable to load the current user"
    });
  }
};

// Revocation is idempotent; expired, missing, or already-revoked sessions
// still result in a cleared browser cookie and a successful logout response.
const logoutUser = async (req, res) => {
  try {
    getRefreshCookieOptions();

    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logout successful"
    });
  } catch {
    console.error("Logout failed");

    try {
      clearRefreshCookie(res);
    } catch {
      // Cookie configuration errors are already represented by the 500 response.
    }

    return res.status(500).json({
      success: false,
      message: "Unable to complete logout"
    });
  }
};

module.exports = {
  getCurrentUser,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser
};
