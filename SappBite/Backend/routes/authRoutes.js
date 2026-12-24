const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
  getCurrentUser,
  registerUser,
  loginUser,
  logoutUser,
  refreshSession
} = require("../controllers/authController");
const authMiddleware = require("../middleware/auth");
const requireTrustedOrigin = require("../middleware/requireTrustedOrigin");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes."
  },
  standardHeaders: "draft-8",
  legacyHeaders: false
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later."
  },
  standardHeaders: "draft-8",
  legacyHeaders: false
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: {
    success: false,
    message: "Too many refresh attempts. Please try again later."
  },
  standardHeaders: "draft-8",
  legacyHeaders: false
});

router.post("/register", registerLimiter, requireTrustedOrigin, registerUser);
router.post("/login", loginLimiter, requireTrustedOrigin, loginUser);
router.post("/refresh", refreshLimiter, requireTrustedOrigin, refreshSession);
router.post("/logout", requireTrustedOrigin, logoutUser);
router.get("/me", authMiddleware, getCurrentUser);

module.exports = router;
