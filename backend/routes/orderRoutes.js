
const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const razorpay = require("../config/razorpay");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");

const router = express.Router();

// =====================================================
// SHARED HELPERS
// =====================================================

const isAdmin = (req) => {
  return (
    Boolean(process.env.ADMIN_UID) &&
    req.user.uid === process.env.ADMIN_UID
  );
};

const adminOnly = (req, res) => {
  if (!isAdmin(req)) {
    res.status(403).json({
      success: false,
      message: "Admin access required",
    });
    return false;
  }

  return true;
};

const getProductSellingPrice = (product) => {
  if (typeof product.getSellingPrice === "function") {
    return product.getSellingPrice(new Date());
  }

  return product.price;
};

// =====================================================
// ADMIN: GET ALL CUSTOMER ORDERS
// =====================================================

router.get("/admin/all", verifyFirebaseToken, async (req, res) => {
  try {
    if (!adminOnly(req, res)) return;

    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "All orders fetched successfully",
      orders,
    });
  } catch (error) {
    console.error("Admin order fetching error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch all orders",
    });
  }
});

// =====================================================
// ADMIN: GET ORDER ANALYTICS
// =====================================================

router.get("/admin/analytics", verifyFirebaseToken, async (req, res) => {
  try {
    if (!adminOnly(req, res)) return;

    const now = new Date();

    const sevenDaysAgo = new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000
    );

    const sixMonthsAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 5,
      1
    );

    const [
      totalOrders,
      paidRevenueResult,
      statusCounts,
      dailyRevenue,
      monthlyRevenue,
      paymentMethods,
      topProducts,
    ] = await Promise.all([
      Order.countDocuments(),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$total" },
          },
        },
      ]),

      Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            revenue: { $sum: "$total" },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "Paid",
            createdAt: { $gte: sixMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            revenue: { $sum: "$total" },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.aggregate([
        {
          $group: {
            _id: "$paymentMethod",
            count: { $sum: 1 },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            status: {
              $nin: ["Cancelled", "Payment Failed"],
            },
          },
        },
        { $unwind: "$items" },
        {
          $match: {
            "items.id": {
              $in: [
                "1", "2", "3", "4", "5",
                "6", "7", "8", "9", "10",
                "11", "12", "13",
              ],
            },
          },
        },
        {
          $group: {
            _id: "$items.id",
            name: { $first: "$items.name" },
            image: { $first: "$items.image" },
            quantitySold: { $sum: "$items.quantity" },
            revenue: {
              $sum: {
                $multiply: [
                  "$items.price",
                  "$items.quantity",
                ],
              },
            },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 5 },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      message: "Order analytics fetched successfully",
      analytics: {
        totalOrders,
        paidRevenue: paidRevenueResult[0]?.revenue || 0,
        statusCounts,
        dailyRevenue,
        monthlyRevenue,
        paymentMethods,
        topProducts,
      },
    });
  } catch (error) {
    console.error("Admin analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order analytics",
    });
  }
});

// =====================================================
// CREATE A NEW ORDER
// SERVER-CALCULATED PRODUCT PRICES
// =====================================================

router.post("/", verifyFirebaseToken, async (req, res) => {
  try {
    const {
      customer,
      deliveryAddress,
      paymentMethod,
      items,
    } = req.body;

    // Validate customer details.
    if (
      !customer?.fullName?.trim() ||
      !customer?.email?.trim() ||
      !customer?.phone?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete customer details are required",
      });
    }

    // Validate delivery address.
    if (
      !deliveryAddress?.address?.trim() ||
      !deliveryAddress?.city?.trim() ||
      !deliveryAddress?.state?.trim() ||
      !deliveryAddress?.pincode?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete delivery address is required",
      });
    }

    // Validate payment method.
    if (!["COD", "UPI", "CARD"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // Validate cart items.
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty",
      });
    }

    const productIds = [];
    const quantitiesById = new Map();

    for (const item of items) {
      const productId = String(item.id || "").trim();
      const quantity = Number(item.quantity);

      if (
        !productId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product or quantity in cart",
        });
      }

      // Prevent duplicate product entries.
      if (quantitiesById.has(productId)) {
        return res.status(400).json({
          success: false,
          message: "Duplicate products are not allowed in the cart",
        });
      }

      productIds.push(productId);
      quantitiesById.set(productId, quantity);
    }

    // Fetch real products from MongoDB.
    const products = await Product.find({
      productId: { $in: productIds },
      isAvailable: true,
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable",
      });
    }

    // Calculate item prices using current database prices/offers.
    const serverItems = products.map((product) => {
      const quantity = quantitiesById.get(product.productId);
      const sellingPrice = getProductSellingPrice(product);

      if (
        !Number.isFinite(sellingPrice) ||
        sellingPrice < 0
      ) {
        throw new Error(
          `Invalid selling price for product ${product.productId}`
        );
      }

      return {
        id: product.productId,
        name: product.name,
        image: product.image || "",
        price: sellingPrice,
        quantity,
      };
    });

    // Calculate all totals on the server.
    const subtotal = serverItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Keep the existing O-Kart delivery charge.
    const delivery = subtotal > 0 ? 50 : 0;
    const total = subtotal + delivery;

    // Do not accept price, subtotal, delivery or total from req.body.
    const order = new Order({
      userId: req.user.uid,

      customer: {
        fullName: customer.fullName.trim(),
        email: customer.email.trim(),
        phone: customer.phone.trim(),
      },

      deliveryAddress: {
        address: deliveryAddress.address.trim(),
        city: deliveryAddress.city.trim(),
        state: deliveryAddress.state.trim(),
        pincode: deliveryAddress.pincode.trim(),
      },

      items: serverItems,
      paymentMethod,

      paymentStatus: "Pending",

      subtotal,
      delivery,
      total,

      status:
        paymentMethod === "COD"
          ? "Placed"
          : "Payment Pending",
    });

    const savedOrder = await order.save();

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: savedOrder,
    });
  } catch (error) {
    console.error("Order creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create order",
    });
  }
});

// =====================================================
// GET CUSTOMER ORDER HISTORY
// =====================================================

router.get("/", verifyFirebaseToken, async (req, res) => {
  try {
    const orders = await Order.find({
      userId: req.user.uid,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      orders,
    });
  } catch (error) {
    console.error("Order fetching error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// =====================================================
// CREATE RAZORPAY PAYMENT ORDER
// AMOUNT COMES FROM SAVED MONGODB ORDER
// =====================================================

router.post(
  "/create-payment-order",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const { orderId } = req.body;

      if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Valid O-Kart order ID is required",
        });
      }

      const order = await Order.findOne({
        _id: orderId,
        userId: req.user.uid,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "O-Kart order not found",
        });
      }

      if (order.paymentMethod === "COD") {
        return res.status(400).json({
          success: false,
          message: "COD orders do not require online payment",
        });
      }

      if (order.paymentStatus === "Paid") {
        return res.status(400).json({
          success: false,
          message: "This order has already been paid",
        });
      }

      if (order.status !== "Payment Pending") {
        return res.status(400).json({
          success: false,
          message: "This order is not awaiting payment",
        });
      }

      if (!Number.isFinite(order.total) || order.total <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid saved order total",
        });
      }

      // Reuse an existing Razorpay order if one was already created.
      if (order.razorpayOrderId) {
        try {
          const existingRazorpayOrder =
            await razorpay.orders.fetch(order.razorpayOrderId);

          if (
            existingRazorpayOrder.amount === Math.round(order.total * 100) &&
            existingRazorpayOrder.currency === "INR"
          ) {
            return res.status(200).json({
              success: true,
              message: "Existing Razorpay order retrieved",
              order: existingRazorpayOrder,
              mongoOrder: order,
            });
          }
        } catch (error) {
          console.error("Existing Razorpay order lookup failed:", error);
        }
      }

      const options = {
        amount: Math.round(order.total * 100),
        currency: "INR",
        receipt: `okart_${order._id.toString()}`,
      };

      const razorpayOrder = await razorpay.orders.create(options);

      order.razorpayOrderId = razorpayOrder.id;
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Razorpay order created successfully",
        order: razorpayOrder,
        mongoOrder: order,
      });
    } catch (error) {
      console.error("Razorpay order creation error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to create Razorpay order",
      });
    }
  }
);

// =====================================================
// VERIFY RAZORPAY PAYMENT
// =====================================================

router.post(
  "/verify-payment",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const {
        orderId,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      } = req.body;

      if (
        !orderId ||
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature
      ) {
        return res.status(400).json({
          success: false,
          message: "Payment verification details are required",
        });
      }

      if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid O-Kart order ID",
        });
      }

      if (!process.env.RAZORPAY_KEY_SECRET) {
        console.error("RAZORPAY_KEY_SECRET is missing");

        return res.status(500).json({
          success: false,
          message: "Payment configuration error",
        });
      }

      const order = await Order.findOne({
        _id: orderId,
        userId: req.user.uid,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "O-Kart order not found",
        });
      }

      if (
        order.paymentStatus === "Paid" &&
        order.razorpayPaymentId
      ) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified",
          order,
        });
      }

      // The Razorpay order must belong to this saved O-Kart order.
      if (order.razorpayOrderId !== razorpay_order_id) {
        return res.status(400).json({
          success: false,
          message: "Razorpay order does not match this O-Kart order",
        });
      }

      // Fetch the Razorpay order from Razorpay servers.
      const razorpayOrder =
        await razorpay.orders.fetch(razorpay_order_id);

      if (
        razorpayOrder.id !== razorpay_order_id ||
        razorpayOrder.amount !== Math.round(order.total * 100) ||
        razorpayOrder.currency !== "INR"
      ) {
        return res.status(400).json({
          success: false,
          message: "Payment amount or order details do not match",
        });
      }

      // Verify the payment signature.
      const generatedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      const generatedBuffer = Buffer.from(
        generatedSignature,
        "hex"
      );

      const receivedBuffer = Buffer.from(
        razorpay_signature,
        "hex"
      );

      if (
        generatedBuffer.length !== receivedBuffer.length ||
        generatedBuffer.length === 0 ||
        !crypto.timingSafeEqual(
          generatedBuffer,
          receivedBuffer
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Payment signature verification failed",
        });
      }

      // Fetch the actual payment details from Razorpay.
      const payment =
        await razorpay.payments.fetch(razorpay_payment_id);

      if (
        payment.order_id !== razorpay_order_id ||
        payment.amount !== Math.round(order.total * 100) ||
        payment.currency !== "INR" ||
        payment.status !== "captured"
      ) {
        return res.status(400).json({
          success: false,
          message: "Payment has not been successfully captured",
        });
      }

      // Update MongoDB only after all checks pass.
      order.paymentStatus = "Paid";
      order.razorpayOrderId = razorpay_order_id;
      order.razorpayPaymentId = razorpay_payment_id;
      order.razorpaySignature = razorpay_signature;
      order.status = "Placed";

      const updatedOrder = await order.save();

      return res.status(200).json({
        success: true,
        message: "Payment verified successfully",
        order: updatedOrder,
        payment: {
          razorpay_order_id,
          razorpay_payment_id,
        },
      });
    } catch (error) {
      console.error("Payment verification error:", error);

      return res.status(500).json({
        success: false,
        message: "Payment verification failed",
      });
    }
  }
);

// =====================================================
// MARK PAYMENT AS FAILED
// =====================================================

router.patch(
  "/:orderId/payment-failed",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const { orderId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID",
        });
      }

      const order = await Order.findOne({
        _id: orderId,
        userId: req.user.uid,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "O-Kart order not found",
        });
      }

      if (order.paymentStatus === "Paid") {
        return res.status(400).json({
          success: false,
          message: "Paid order cannot be marked as failed",
        });
      }

      order.paymentStatus = "Failed";
      order.status = "Payment Failed";

      const updatedOrder = await order.save();

      return res.status(200).json({
        success: true,
        message: "Payment marked as failed",
        order: updatedOrder,
      });
    } catch (error) {
      console.error("Mark payment failed error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update payment status",
      });
    }
  }
);

// =====================================================
// CUSTOMER: CANCEL ORDER
// =====================================================

router.patch(
  "/:orderId/cancel",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const { orderId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID",
        });
      }

      const order = await Order.findOne({
        _id: orderId,
        userId: req.user.uid,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      if (order.status !== "Placed") {
        return res.status(400).json({
          success: false,
          message: "Only placed orders can be cancelled",
        });
      }

      order.status = "Cancelled";
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Order cancelled successfully",
        order,
      });
    } catch (error) {
      console.error("Cancel order error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to cancel order",
      });
    }
  }
);

// =====================================================
// ADMIN: UPDATE ORDER TRACKING STATUS
// =====================================================

router.patch(
  "/:orderId/status",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      if (!adminOnly(req, res)) return;

      const { orderId } = req.params;
      const { status } = req.body;

      const allowedStatuses = [
        "Shipped",
        "Out for Delivery",
        "Delivered",
      ];

      if (!mongoose.Types.ObjectId.isValid(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID",
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status",
        });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      if (
        order.status === "Cancelled" ||
        order.status === "Payment Failed" ||
        order.paymentStatus !== "Paid" &&
          order.paymentMethod !== "COD"
      ) {
        return res.status(400).json({
          success: false,
          message: "This order cannot be moved to delivery",
        });
      }

      order.status = status;
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        order,
      });
    } catch (error) {
      console.error("Order status update error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update order status",
      });
    }
  }
);

module.exports = router;
