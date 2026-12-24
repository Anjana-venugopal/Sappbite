
const mongoose = require("mongoose");
const Food = require("../models/Food");
const Order = require("../models/Order");

// Get all food items
const getAllFoods = async (req, res) => {
  try {
    const foods = await Food.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: foods.length,
      foods
    });
  } catch (error) {
    console.error("Get foods error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch food items"
    });
  }
};

// Add a new food item
const addFood = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    const image = req.file ? req.file.filename : req.body.image;

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 1000 ||
      price === undefined ||
      price === null ||
      price === "" ||
      typeof category !== "string" ||
      !category.trim() ||
      category.trim().length > 50 ||
      typeof image !== "string" ||
      !image.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter all valid food details"
      });
    }

    const numericPrice = Number(price);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      numericPrice > 1000000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid food price"
      });
    }

    const food = await Food.create({
      name: name.trim(),
      description: description.trim(),
      price: numericPrice,
      image: image.trim(),
      category: category.trim()
    });

    return res.status(201).json({
      success: true,
      message: "Food added successfully",
      food
    });
  } catch (error) {
    console.error("Add food error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to add food"
    });
  }
};

// Delete a food item
const removeFood = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid food ID"
      });
    }

    const food = await Food.findById(id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: "Food item not found"
      });
    }

    // Preserve food items referenced by existing orders
    const existingOrder = await Order.exists({
      "items.foodId": food._id
    });

    if (existingOrder) {
      return res.status(409).json({
        success: false,
        message: "This food item is linked to existing orders and cannot be deleted"
      });
    }

    await Food.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Food deleted successfully"
    });
  } catch (error) {
    console.error("Delete food error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete food"
    });
  }
};

module.exports = {
  getAllFoods,
  addFood,
  removeFood
};
