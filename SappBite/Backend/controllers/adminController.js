
const Food = require("../models/Food");

// Add a new food item
const addFood = async (req, res) => {
  try {
    const { name, description, price, image, category } = req.body;

    if (!name || !description || price === undefined || !image || !category) {
      return res.status(400).json({
        success: false,
        message: "All food fields are required"
      });
    }

    const food = await Food.create({
      name,
      description,
      price,
      image,
      category
    });

    res.status(201).json({
      success: true,
      message: "Food added successfully",
      food
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to add food"
    });
  }
};

// Delete a food item
const removeFood = async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food item not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Food deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete food"
    });
  }
};

module.exports = { addFood, removeFood };
