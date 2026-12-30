
const express = require("express");
const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");
const router = express.Router();

// --------------------------------------------------
// CUSTOMER EVIDENCE IMAGE UPLOAD
// --------------------------------------------------

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // Maximum 5 MB
  },
  fileFilter: (req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    callback(null, true);
  },
});

const handleEvidenceUpload = (req, res, next) => {
  upload.single("evidenceImage")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Invalid image upload.",
      });
    }

    next();
  });
};

const uploadEvidenceToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "okart/issue-evidence",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result.secure_url);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
};

const ProductIssue = require("../models/ProductIssue");
const Order = require("../models/Order");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");
const razorpay = require("../config/razorpay");
// Admin authorization
const verifyAdmin = (req, res, next) => {
  const adminUID = process.env.ADMIN_UID;

  if (!adminUID) {
    return res.status(500).json({
      success: false,
      message: "Admin access is not configured.",
    });
  }

  if (req.user.uid !== adminUID) {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }

  next();
};

// --------------------------------------------------
// CUSTOMER: SUBMIT PRODUCT ISSUE
// POST /api/product-issues
// --------------------------------------------------

router.post("/", verifyFirebaseToken,handleEvidenceUpload, async (req, res) => {
  try {
    const { orderId, productId, issueType,description = "" } = req.body || {};
if (!req.file) {
  return res.status(400).json({
    success: false,
    message: "Please upload an evidence photo before submitting your issue.",
  });
}
    const allowedIssues = [
      "Damaged Item",
      "Wrong Item",
      "Missing Item",
      "Quality Issue",
      "Other",
    ];

   if (
  typeof orderId !== "string" ||
  typeof productId !== "string" ||
  !orderId.trim() ||
  !productId.trim() ||
  !allowedIssues.includes(issueType) ||
  typeof description !== "string" ||
  description.trim().length > 1000 ||
  (issueType === "Other" && !description.trim())
) {
  return res.status(400).json({
    success: false,
    message:
      issueType === "Other"
        ? "Please describe your issue."
        : "Please provide valid order, product and issue details.",
  });
}

    // Ensure the order belongs to the logged-in customer.
    const order = await Order.findOne({
      _id: orderId,
      userId: req.user.uid,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // Only allow complaints for delivered orders.
    if (order.status?.toLowerCase() !== "delivered") {
      return res.status(400).json({
        success: false,
        message: "Issues can only be reported for delivered orders.",
      });
    }

    const item = order.items.find(
      (orderItem) => orderItem.id === productId
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this order.",
      });
    }

    // Prevent duplicate reports for the same order item and issue.
    const existingIssue = await ProductIssue.findOne({
      userId: req.user.uid,
      orderId: order._id,
      productId,
      issueType,
    });

    if (existingIssue) {
      return res.status(409).json({
        success: false,
        message: "You have already reported this issue for this item.",
      });
    }

const evidenceImage = await uploadEvidenceToCloudinary(
  req.file.buffer
);

const productIssue = await ProductIssue.create({
  userId: req.user.uid,
  orderId: order._id,
  productId: item.id,
  productName: item.name,
  productImage: item.image || "",
  evidenceImage,
  issueType,
  description: description.trim(),
  customer: {
    fullName: order.customer.fullName,
    email: order.customer.email,
    phone: order.customer.phone,
  },
});

    return res.status(201).json({
      success: true,
      message: "Product issue submitted successfully.",
      productIssue,
    });
  } catch (error) {
    console.error("Submit product issue error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit product issue.",
    });
  }
});

// --------------------------------------------------
// CUSTOMER: VIEW OWN PRODUCT ISSUES
// GET /api/product-issues/my-requests
// --------------------------------------------------

router.get("/my-requests", verifyFirebaseToken, async (req, res) => {
  try {
    const issues = await ProductIssue.find({
      userId: req.user.uid,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: issues.length,
      issues,
    });
  } catch (error) {
    console.error("Fetch customer product issues error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your reported issues.",
    });
  }
});

// --------------------------------------------------
// CUSTOMER: REQUEST PRODUCT REFUND
// POST /api/product-issues/:id/refund-request
// --------------------------------------------------

router.post(
  "/:id/refund-request",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const { requestedQuantity, reason = "" } = req.body || {};

      // 1. Validate quantity and reason
      if (
        !Number.isInteger(requestedQuantity) ||
        requestedQuantity < 1 ||
        typeof reason !== "string" ||
        reason.trim().length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid refund quantity and reason.",
        });
      }

      // 2. Find issue belonging to logged-in customer
      const issue = await ProductIssue.findOne({
        _id: req.params.id,
        userId: req.user.uid,
      });

      if (!issue) {
        return res.status(404).json({
          success: false,
          message: "Reported product issue not found.",
        });
      }

      if (issue.status === "Closed") {
        return res.status(400).json({
          success: false,
          message: "Refund requests are not allowed for closed complaints.",
        });
      }

      // 3. Check existing refund request
      const currentRefundStatus =
        issue.refund?.status || "Not Requested";

      if (
        !["Not Requested", "Rejected"].includes(currentRefundStatus)
      ) {
        return res.status(409).json({
          success: false,
          message: "A refund request already exists for this complaint.",
        });
      }

      // 4. Fetch original order
      const order = await Order.findOne({
        _id: issue.orderId,
        userId: req.user.uid,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Original order not found.",
        });
      }

      if (order.status?.toLowerCase() !== "delivered") {
        return res.status(400).json({
          success: false,
          message: "Refund requests are allowed only for delivered orders.",
        });
      }

      // 5. Find the original purchased item
      const item = order.items.find(
        (orderItem) => orderItem.id === issue.productId
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Product not found in the original order.",
        });
      }

      if (
        requestedQuantity > item.quantity ||
        !Number.isFinite(item.price) ||
        item.price <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid refund quantity or product price.",
        });
      }

      // 6. Validate payment eligibility
      if (
        order.paymentMethod !== "COD" &&
        (
          order.paymentStatus !== "Paid" ||
          !order.razorpayPaymentId
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Verified payment is required before requesting a refund.",
        });
      }

      // 7. Prevent another active refund request
      // for the same order product
      const existingProductRefund = await ProductIssue.findOne({
        _id: { $ne: issue._id },
        orderId: issue.orderId,
        productId: issue.productId,
        "refund.status": {
          $in: [
            "Requested",
            "Approved",
            "Processing",
            "Refunded",
            "Manual Payout Pending",
          ],
        },
      });

      if (existingProductRefund) {
        return res.status(409).json({
          success: false,
          message: "A refund request for this product is already being handled.",
        });
      }

      // 8. Calculate amount using ORIGINAL order price
      const refundAmount = Number(
        (item.price * requestedQuantity).toFixed(2)
      );

      // 9. Save refund request
      issue.refund = {
        status: "Requested",
        requestedQuantity,
        approvedQuantity: undefined,
        amount: refundAmount,
        reason: reason.trim(),
        adminNote: "",
        razorpayRefundId: "",
        requestedAt: new Date(),
      };

      await issue.save();

      return res.status(201).json({
        success: true,
        message: "Refund request submitted successfully.",
        refund: issue.refund,
      });

    } catch (error) {
      console.error("Customer refund request error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to submit refund request.",
      });
    }
  }
);

// --------------------------------------------------
// ADMIN: VIEW ALL PRODUCT ISSUES
// GET /api/product-issues
// --------------------------------------------------

router.get("/", verifyFirebaseToken, verifyAdmin, async (req, res) => {
  try {
    const issues = await ProductIssue.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: issues.length,
      issues,
    });
  } catch (error) {
    console.error("Fetch admin product issues error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch reported product issues.",
    });
  }
});

// --------------------------------------------------
// ADMIN: UPDATE ISSUE STATUS
// PATCH /api/product-issues/:id/status
// --------------------------------------------------

router.patch(
  "/:id/status",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { status, adminNote = "" } = req.body || {};

      const allowedStatuses = [
        "Open",
        "In Progress",
        "Resolved",
        "Closed",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid issue status.",
        });
      }

      if (
        typeof adminNote !== "string" ||
        adminNote.trim().length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Admin note must not exceed 1000 characters.",
        });
      }

      const issue = await ProductIssue.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            status,
            adminNote: adminNote.trim(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!issue) {
        return res.status(404).json({
          success: false,
          message: "Product issue not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Product issue status updated successfully.",
        issue,
      });
    } catch (error) {
      console.error("Update product issue status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update product issue status.",
      });
    }
  }
);

// --------------------------------------------------
// ADMIN: APPROVE PRODUCT REFUND
// PATCH /api/product-issues/:id/refund-approve
// --------------------------------------------------

router.patch(
  "/:id/refund-approve",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { approvedQuantity } = req.body || {};

      if (
        !Number.isInteger(approvedQuantity) ||
        approvedQuantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid approved quantity.",
        });
      }

      const issue = await ProductIssue.findById(req.params.id);

      if (!issue) {
        return res.status(404).json({
          success: false,
          message: "Product issue not found.",
        });
      }

      if (issue.refund?.status !== "Requested") {
        return res.status(409).json({
          success: false,
          message: "This refund is not awaiting approval.",
        });
      }

      const order = await Order.findById(issue.orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Original order not found.",
        });
      }

      if (order.status?.toLowerCase() !== "delivered") {
        return res.status(400).json({
          success: false,
          message: "Only delivered orders are eligible for refunds.",
        });
      }

      const item = order.items.find(
        (entry) => entry.id === issue.productId
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Product not found in original order.",
        });
      }

      if (
        approvedQuantity > issue.refund.requestedQuantity ||
        approvedQuantity > item.quantity
      ) {
        return res.status(400).json({
          success: false,
          message: "Approved quantity cannot exceed the requested or purchased quantity.",
        });
      }

      const refundAmount = Number(
        (item.price * approvedQuantity).toFixed(2)
      );

      // Check previous refunds for this order.
      const previousRefunds = await ProductIssue.find({
        orderId: order._id,
        "refund.status": "Refunded",
      });

      const alreadyRefunded = previousRefunds.reduce(
        (total, previousIssue) =>
          total + Number(previousIssue.refund?.amount || 0),
        0
      );

      if (alreadyRefunded + refundAmount > order.total) {
        return res.status(400).json({
          success: false,
          message: "Refund amount exceeds the remaining order payment.",
        });
      }

      // COD requires a manual payout.
      if (order.paymentMethod === "COD") {
        issue.refund.status = "Manual Payout Pending";
        issue.refund.approvedQuantity = approvedQuantity;
        issue.refund.amount = refundAmount;
        issue.refund.processedAt = new Date();

        await issue.save();

        return res.status(200).json({
          success: true,
          message: "Refund approved. Manual payout is pending.",
          issue,
        });
      }

      // Online payments must have a verified payment.
      if (
        order.paymentStatus !== "Paid" ||
        !order.razorpayPaymentId
      ) {
        return res.status(400).json({
          success: false,
          message: "A verified Razorpay payment is required.",
        });
      }

      // Fetch the actual payment from Razorpay.
      const payment = await razorpay.payments.fetch(
        order.razorpayPaymentId
      );

      if (
        payment.status !== "captured" ||
        payment.amount !== Math.round(order.total * 100)
      ) {
        return res.status(400).json({
          success: false,
          message: "The original payment is not captured or does not match the order.",
        });
      }

      const alreadyRefundedPaise = previousRefunds.reduce(
        (total, previousIssue) =>
          total +
          Math.round(Number(previousIssue.refund?.amount || 0) * 100),
        0
      );

      const refundPaise = Math.round(refundAmount * 100);

      if (
        alreadyRefundedPaise + refundPaise > payment.amount
      ) {
        return res.status(400).json({
          success: false,
          message: "Refund exceeds the remaining captured payment.",
        });
      }

      // Mark processing before calling Razorpay.
      issue.refund.status = "Processing";
      issue.refund.approvedQuantity = approvedQuantity;
      issue.refund.amount = refundAmount;

      await issue.save();

      try {
        const razorpayRefund = await razorpay.payments.refund(
          order.razorpayPaymentId,
          {
            amount: refundPaise,
            notes: {
              orderId: order._id.toString(),
              productIssueId: issue._id.toString(),
              productName: issue.productName,
            },
          }
        );

        issue.refund.status = "Refunded";
        issue.refund.razorpayRefundId = razorpayRefund.id;
        issue.refund.processedAt = new Date();

        await issue.save();

        return res.status(200).json({
          success: true,
          message: "Partial refund processed successfully.",
          issue,
        });
      } catch (refundError) {
        console.error("Razorpay refund error:", refundError);

        issue.refund.status = "Failed";
        await issue.save();

        return res.status(502).json({
          success: false,
          message: "Refund processing failed. Please verify the Razorpay refund status before retrying.",
        });
      }
    } catch (error) {
      console.error("Approve refund error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to approve refund.",
      });
    }
  }
);

// --------------------------------------------------
// ADMIN: REJECT PRODUCT REFUND
// PATCH /api/product-issues/:id/refund-reject
// --------------------------------------------------

router.patch(
  "/:id/refund-reject",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { adminNote = "" } = req.body || {};

      if (
        typeof adminNote !== "string" ||
        adminNote.trim().length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Rejection note must not exceed 1000 characters.",
        });
      }

      const issue = await ProductIssue.findById(req.params.id);

      if (!issue) {
        return res.status(404).json({
          success: false,
          message: "Product issue not found.",
        });
      }

      if (issue.refund?.status !== "Requested") {
        return res.status(409).json({
          success: false,
          message: "Only pending refund requests can be rejected.",
        });
      }

      issue.refund.status = "Rejected";
      issue.refund.adminNote = adminNote.trim();

      await issue.save();

      return res.status(200).json({
        success: true,
        message: "Refund request rejected.",
        issue,
      });
    } catch (error) {
      console.error("Reject refund error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to reject refund request.",
      });
    }
  }
);

module.exports = router;
