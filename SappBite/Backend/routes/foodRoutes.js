
const express = require("express");
const router = express.Router();

const { getFoods } = require("../controllers/foodController");

// Get all food items
router.get("/", getFoods);

module.exports = router;
