
const express = require("express");
const router = express.Router();

const {
  getFoods,
  addFood,
  removeFood
} = require("../controllers/foodController");

const authMiddleware = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// Public: Get all food items
router.get("/", getFoods);

// Admin: Add food item
const upload = require("../middleware/upload");

router.post(
  "/",
  authMiddleware,
  adminAuth,
  upload.single("image"),
  addFood
);

// Admin: Delete food item
router.delete("/:id", authMiddleware, adminAuth, removeFood);

module.exports = router;
