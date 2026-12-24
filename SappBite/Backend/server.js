require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const multer = require("multer");

const connectDB = require("./config/db");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/authRoutes");
const foodRoutes = require("./routes/foodRoutes");
const adminRoutes = require("./routes/adminRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const getTrustedOrigins = require("./utils/trustedOrigins");

const {
  stripeWebhook
} = require("./controllers/paymentController");

const app = express();

app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: getTrustedOrigins(),
  credentials: true
}));

// Stripe webhook must receive raw body
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// General middleware
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Serve uploaded food images
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// Rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/orders", orderRoutes);

// Root route
app.get("/", (req, res) => {
  res.status(200).send("Welcome to SappBite API!");
});

// Global error handler (must remain last)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: "Image upload failed"
    });
  }

  // Invalid JSON or request body errors
  if (err.status && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      success: false,
      message: "Invalid request"
    });
  }

  console.error("Server error:", err.message);

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

// Server startup
const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`SappBite Backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
