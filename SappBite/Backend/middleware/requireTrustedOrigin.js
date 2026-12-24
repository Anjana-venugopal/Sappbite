const getTrustedOrigins = require("../utils/trustedOrigins");

const requireTrustedOrigin = (req, res, next) => {
  const requestOrigin = req.get("origin");

  if (!requestOrigin || !getTrustedOrigins().includes(requestOrigin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed"
    });
  }

  return next();
};

module.exports = requireTrustedOrigin;
