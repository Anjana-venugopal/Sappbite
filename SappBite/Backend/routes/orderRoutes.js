
const express = require("express");
const router = express.Router();

const {
  placeOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
} = require("../controllers/orderController");

const authMiddleware = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// Customer routes
router.post("/place", authMiddleware, placeOrder);
router.get("/my-orders", authMiddleware, getMyOrders);

// Admin routes
router.get("/all", authMiddleware, adminAuth, getAllOrders);
router.put("/status/:id", authMiddleware, adminAuth, updateOrderStatus);

module.exports = router;
