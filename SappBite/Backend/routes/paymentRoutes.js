
const express = require("express");
const router = express.Router();

const {
  createCheckoutSession
} = require("../controllers/paymentController");

const authMiddleware = require("../middleware/auth");

// Create secure Stripe Checkout session
router.post(
  "/create-checkout-session",
  authMiddleware,
  createCheckoutSession
);

module.exports = router;
