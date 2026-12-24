
const mongoose = require("mongoose");
const Food = require("../models/Food");
const Order = require("../models/Order");

// Place a new order
const placeOrder = async (req, res) => {
  try {
    const { items, address, phone } = req.body || {};

    if (
      !Array.isArray(items) ||
      items.length < 1 ||
      items.length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Your order must contain between 1 and 50 items"
      });
    }

    if (
      typeof address !== "string" ||
      address.trim().length < 10 ||
      address.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid delivery address"
      });
    }

    if (
      typeof phone !== "string" ||
      !/^\+?[0-9\s-]{7,20}$/.test(phone.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid phone number"
      });
    }

    // Validate all cart items before querying the database
    for (const item of items) {
      if (
        !item ||
        !mongoose.isObjectIdOrHexString(item.foodId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid food item or quantity"
        });
      }
    }

    // Fetch all requested food items in one query
    const foodIds = [
      ...new Set(items.map((item) => item.foodId.toString()))
    ];

    const foods = await Food.find({
      _id: { $in: foodIds }
    });

    const foodMap = new Map(
      foods.map((food) => [food._id.toString(), food])
    );

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const food = foodMap.get(item.foodId.toString());

      if (!food) {
        return res.status(404).json({
          success: false,
          message: "A food item in your cart no longer exists"
        });
      }

      if (
        !Number.isFinite(food.price) ||
        food.price < 0 ||
        food.price > 1000000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid food price"
        });
      }

      const itemTotal = food.price * item.quantity;

      if (!Number.isFinite(itemTotal)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order total"
        });
      }

      totalAmount += itemTotal;

      orderItems.push({
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity: item.quantity
      });
    }

    if (
      !Number.isFinite(totalAmount) ||
      totalAmount > 50000000
    ) {
      return res.status(400).json({
        success: false,
        message: "Order total is invalid or exceeds the allowed limit"
      });
    }

    const order = await Order.create({
      userId: req.userId,
      items: orderItems,
      amount: totalAmount,
      address: address.trim(),
      phone: phone.trim()
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order
    });
  } catch (error) {
    console.error("Place order error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to place order"
    });
  }
};

// Get logged-in user's orders
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      userId: req.userId
    })
      .select("-__v")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    console.error("Get my orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your orders"
    });
  }
};

// Get all orders (admin), with pagination
const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 50)
    );

    const skip = (page - 1) * limit;

    const [orders, totalOrders] = await Promise.all([
      Order.find()
        .populate("userId", "name email")
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments()
    ]);

    return res.status(200).json({
      success: true,
      count: orders.length,
      totalOrders,
      page,
      totalPages: Math.ceil(totalOrders / limit),
      orders
    });
  } catch (error) {
    console.error("Get all orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve orders"
    });
  }
};

// Update order status (admin)
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const { id } = req.params;

    const allowedStatuses = [
      "Pending",
      "Confirmed",
      "Preparing",
      "Out for Delivery",
      "Delivered",
      "Cancelled"
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status"
      });
    }

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    // Atomic condition prevents cancelling an order
    // if payment becomes Paid at the same time.
    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        status: { $ne: "Cancelled" },
        ...(status === "Cancelled"
          ? { paymentStatus: { $ne: "Paid" } }
          : {})
      },
      {
        $set: { status }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!order) {
      const existingOrder = await Order.findById(id)
        .select("status paymentStatus")
        .lean();

      if (!existingOrder) {
        return res.status(404).json({
          success: false,
          message: "Order not found"
        });
      }

      if (existingOrder.paymentStatus === "Paid" && status === "Cancelled") {
        return res.status(400).json({
          success: false,
          message: "Paid orders require a refund before cancellation"
        });
      }

      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be updated"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order
    });
  } catch (error) {
    console.error("Update order status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status"
    });
  }
};

module.exports = {
  placeOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus
};
