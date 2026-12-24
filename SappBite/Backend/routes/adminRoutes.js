
const express = require("express");
const router = express.Router();

const {
  getAllFoods,
  addFood,
  removeFood
} = require("../controllers/adminController");

const authMiddleware = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const upload = require("../middleware/upload");

// All admin routes require authentication and admin privileges
router.use(authMiddleware, adminAuth);

// Get all food items
router.get("/food", getAllFoods);

// Add food
router.post(
  "/food",
  upload.single("image"),
  addFood
);

// Delete food
router.delete("/food/:id", removeFood);

module.exports = router;
