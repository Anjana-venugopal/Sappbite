
const express = require("express");
const router = express.Router();

const { addFood, removeFood } = require("../controllers/adminController");
const authMiddleware = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// Add food (admin only)
router.post("/food", authMiddleware, adminAuth, addFood);

// Delete food (admin only)
router.delete("/food/:id", authMiddleware, adminAuth, removeFood);

module.exports = router;
