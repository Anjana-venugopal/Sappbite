
const Food = require("../models/Food");

// Get all food items
const getFoods = async (req, res) => {
  try {
    const foods = await Food.find();

    res.status(200).json({
      success: true,
      foods
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch food items"
    });
  }
};

module.exports = { getFoods };
