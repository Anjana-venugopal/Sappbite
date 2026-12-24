const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    foodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Food",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
      validate: {
        validator: Number.isFinite,
        message: "Invalid food price"
      }
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number"
      }
    }
  },
  { _id: false }
);

const paymentReconciliationIssueSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ["webhook", "checkout"],
      required: true
    },
    referenceId: {
      type: String,
      required: true,
      maxlength: 255
    },
    stripeSessionId: {
      type: String,
      default: null
    },
    reason: {
      type: String,
      required: true,
      maxlength: 100
    },
    expectedAmount: {
      type: Number,
      default: null
    },
    receivedAmount: {
      type: Number,
      default: null
    },
    expectedCurrency: {
      type: String,
      default: null,
      maxlength: 3
    },
    receivedCurrency: {
      type: String,
      default: null,
      maxlength: 3
    },
    createdAt: {
      type: Date,
      required: true
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) =>
          Array.isArray(items) && items.length >= 1 && items.length <= 50,
        message: "An order must contain between 1 and 50 items"
      }
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      max: 50000000,
      validate: {
        validator: Number.isFinite,
        message: "Invalid order amount"
      }
    },
    address: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: /^\+?[0-9\s-]{7,20}$/
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered",
        "Cancelled"
      ],
      default: "Pending"
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending"
    },
    stripeSessionId: {
      type: String,
      default: null,
      index: true
    },
    checkoutAttemptId: {
      type: String,
      default: null
    },
    paymentReconciliationIssues: {
      type: [paymentReconciliationIssueSchema],
      default: []
    }
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
