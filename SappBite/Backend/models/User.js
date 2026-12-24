
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },

    cartData: {
      type: Map,
      of: {
        type: Number,
        min: 0,
        max: 100,
        validate: {
          validator: Number.isInteger,
          message: "Cart quantity must be a whole number"
        }
      },
      default: {}
    },

    isAdmin: {
      type: Boolean,
      default: false,
      select: false
    }
  },
  {
    timestamps: true
  }
);

// Normalize email before validation
userSchema.pre("validate", function () {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
});

const User = mongoose.model("User", userSchema);

module.exports = User;
