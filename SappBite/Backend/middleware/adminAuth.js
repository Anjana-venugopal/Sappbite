
const User = require("../models/User");

const adminAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);

    if (!user || !user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied"
      });
    }

    next();

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Authorization failed"
    });
  }
};

module.exports = adminAuth;
