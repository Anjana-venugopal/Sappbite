
const mongoose = require("mongoose");
const User = require("../models/User");

const adminAuth = async (req, res, next) => {
  try {
    if (!req.userId || !mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication"
      });
    }

    const user = await User.findById(req.userId).select("_id isAdmin");

    if (!user || !user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied"
      });
    }

    next();
  } catch (error) {
    console.error("Admin authorization error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authorization failed"
    });
  }
};

module.exports = adminAuth;
