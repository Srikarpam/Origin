
const mongoose = require("mongoose");

const productIssueSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    productId: {
      type: String,
      required: true,
    },

    productName: {
      type: String,
      required: true,
    },

    productImage: {
      type: String,
      default: "",
    },
    evidenceImage: {
  type: String,
  default: "",
},

    issueType: {
      type: String,
      enum: [
        "Damaged Item",
        "Wrong Item",
        "Missing Item",
        "Quality Issue",
        "Other",
      ],
      required: true,
    },
    description: {
  type: String,
  default: "",
  maxlength: 1000,
},

    customer: {
      fullName: String,
      email: String,
      phone: String,
    },

    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
      index: true,
    },

    adminNote: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    refund: {
      status: {
        type: String,
        enum: [
          "Not Requested",
          "Requested",
          "Approved",
          "Rejected",
          "Processing",
          "Refunded",
          "Failed",
          "Manual Payout Pending",
        ],
        default: "Not Requested",
      },

      requestedQuantity: {
        type: Number,
        min: 1,
      },

      approvedQuantity: {
        type: Number,
        min: 1,
      },

      amount: {
        type: Number,
        min: 0,
        default: 0,
      },

      reason: {
        type: String,
        default: "",
        maxlength: 500,
      },

      adminNote: {
        type: String,
        default: "",
        maxlength: 1000,
      },

      razorpayRefundId: {
        type: String,
        default: "",
      },

      requestedAt: Date,
      processedAt: Date,
    },

  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("ProductIssue", productIssueSchema);
