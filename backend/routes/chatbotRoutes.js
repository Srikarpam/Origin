
const express = require("express");
const Order = require("../models/Order");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");

const router = express.Router();

// O-Kart product information.
// Prices and descriptions are taken from src/data/products.ts.
const products = [
  {
    id: "1",
    name: "Traditional Plain Pootharekulu",
    description:
      "Authentic Atreyapuram Pootharekulu with delicate rice-paper layers and traditional sweetness.",
    price: 199,
    category: "Traditional",
  },
  {
    id: "2",
    name: "Sugar Plain Pootharekulu",
    description: "Traditional paper sweet with a delicious sugar filling.",
    price: 219,
    category: "Sugar",
  },
  {
    id: "3",
    name: "Bellam Pootharekulu",
    description: "Traditional Pootharekulu sweetened with jaggery.",
    price: 229,
    category: "Jaggery",
  },
  {
    id: "4",
    name: "Dry Fruits Pootharekulu",
    description: "Delicate Pootharekulu with a delicious dry-fruit filling.",
    price: 279,
    category: "Dry Fruits",
  },
  {
    id: "5",
    name: "Sugar Dry Fruits Pootharekulu",
    description: "A sweet traditional treat with a rich dry-fruit filling.",
    price: 299,
    category: "Dry Fruits",
  },
  {
    id: "6",
    name: "Bellam Dry Fruits Pootharekulu",
    description: "Jaggery-sweetened Pootharekulu with dry fruits.",
    price: 319,
    category: "Dry Fruits",
  },
  {
    id: "7",
    name: "Sugar Kaju Pootharekulu",
    description: "Traditional Pootharekulu with a rich cashew filling.",
    price: 319,
    category: "Kaju",
  },
  {
    id: "8",
    name: "Bellam Kaju Pootharekulu",
    description: "A delicious combination of jaggery and cashews.",
    price: 329,
    category: "Kaju",
  },
  {
    id: "9",
    name: "Kaju Badam Pootharekulu",
    description: "A delightful combination of cashews and almonds.",
    price: 349,
    category: "Dry Fruits",
  },
  {
    id: "10",
    name: "Kaju Badam Pista Pootharekulu",
    description: "A nutty treat with cashews, almonds and pistachios.",
    price: 379,
    category: "Dry Fruits",
  },
  {
    id: "11",
    name: "Chocolate Dry Fruits Pootharekulu",
    description: "A modern variation combining chocolate flavour and dry fruits.",
    price: 349,
    category: "Chocolate",
  },
  {
    id: "12",
    name: "Dates and Dry Fruits Pootharekulu",
    description: "A specialty variation with dates and dry-fruit filling.",
    price: 349,
    category: "Dry Fruits",
  },
  {
    id: "13",
    name: "Exotic Assorted Pootharekulu Gift Box",
    description:
      "A premium assortment of Pootharekulu varieties for gifting and celebrations.",
    price: 599,
    category: "Gift Box",
  },
];

// Generate a product list response.

// Generate a product response.
const getProductsAnswer = (message) => {
  const text = message.toLowerCase();

  // Show all products.
  if (
    text.includes("all variet") ||
    text.includes("what are the variet") ||
    text.includes("list products") ||
    text.includes("all products")
  ) {
    return (
      "Here are our 13 Pootharekulu varieties:\n\n" +
      products
        .map(
          (product, index) =>
            `${index + 1}. ${product.name} - ₹${product.price}`
        )
        .join("\n")
    );
  }

  // Check exact product names first.
  const exactMatch = products.find((product) =>
    text.includes(product.name.toLowerCase())
  );

  if (exactMatch) {
    return (
      `${exactMatch.name}\n\n` +
      `Price: ₹${exactMatch.price}\n` +
      `Category: ${exactMatch.category}\n\n` +
      exactMatch.description
    );
  }

  // Kaju products.
  if (
    text.includes("kaju variet") ||
    text.includes("kaju products") ||
    text.includes("cashew variet")
  ) {
    const matched = products.filter(
      (product) => product.category === "Kaju"
    );

    return (
      "Our Kaju varieties:\n\n" +
      matched
        .map(
          (product) =>
            `${product.name} - ₹${product.price}`
        )
        .join("\n")
    );
  }

  // Dry fruit products.
  if (
    text.includes("dry fruit variet") ||
    text.includes("dry fruits variet")
  ) {
    const matched = products.filter(
      (product) => product.category === "Dry Fruits"
    );

    return (
      "Our Dry Fruits varieties:\n\n" +
      matched
        .map(
          (product) =>
            `${product.name} - ₹${product.price}`
        )
        .join("\n")
    );
  }

  // Match specific product keywords.
  const keywords = [
    "bellam",
    "jaggery",
    "sugar",
    "chocolate",
    "dates",
    "badam",
    "pista",
    "kaju",
    "gift box",
    "plain",
    "dry fruit",
  ];

  const matchedKeywords = keywords.filter((word) =>
    text.includes(word)
  );

  if (matchedKeywords.length > 0) {
    const matched = products.filter((product) => {
      const productName = product.name.toLowerCase();

      return matchedKeywords.some((word) =>
        productName.includes(word)
      );
    });

    if (matched.length > 0) {
      return (
        "Here are the matching products:\n\n" +
        matched
          .map(
            (product) =>
              `${product.name} - ₹${product.price}\n${product.description}`
          )
          .join("\n\n")
      );
    }
  }

  // Default product list.
  return (
    "Here are our 13 Pootharekulu varieties:\n\n" +
    products
      .map(
        (product, index) =>
          `${index + 1}. ${product.name} - ₹${product.price}`
      )
      .join("\n")
  );
};


// Handle customer messages.
const getAnswer = (message) => {
  const text = message.toLowerCase();

  // Lowest-priced product.
  if (
    text.includes("cheapest") ||
    text.includes("lowest price") ||
    text.includes("low cost") ||
    text.includes("least expensive") ||
    text.includes("most affordable")
  ) {
    const product = [...products].sort(
      (a, b) => a.price - b.price
    )[0];

    return (
      `Our lowest-priced product is ${product.name}.\n\n` +
      `Price: ₹${product.price}\n` +
      `Category: ${product.category}\n\n` +
      product.description
    );
  }

  // Highest-priced product.
  if (
    text.includes("most expensive") ||
    text.includes("highest price") ||
    text.includes("high cost") ||
    text.includes("costliest") ||
    text.includes("highest cost")
  ) {
    const product = [...products].sort(
      (a, b) => b.price - a.price
    )[0];

    return (
      `Our highest-priced product is ${product.name}.\n\n` +
      `Price: ₹${product.price}\n` +
      `Category: ${product.category}\n\n` +
      product.description
    );
  }

  // Product questions.
  if (
    text.includes("variet") ||
    text.includes("pootharekulu") ||
    text.includes("product") ||
    text.includes("price") ||
    text.includes("cost") ||
    text.includes("bellam") ||
    text.includes("sugar") ||
    text.includes("kaju") ||
    text.includes("badam") ||
    text.includes("pista") ||
    text.includes("chocolate") ||
    text.includes("gift box")
  ) {
    return getProductsAnswer(message);
  }

  // Ingredients and freshness.
  if (
    text.includes("ingredient") ||
    text.includes("fresh") ||
    text.includes("shelf life") ||
    text.includes("expiry")
  ) {
    return (
      "Our Pootharekulu varieties have different ingredients and fillings. " +
      "Please check the product description for available details. " +
      "For exact ingredients, expiry dates or shelf-life information, " +
      "please contact O-Kart support."
    );
  }

  // Order tracking.
  if (
    text.includes("track") ||
    text.includes("delivery") ||
    text.includes("order status") ||
    text.includes("where is my order")
  ) {
    return null;
  }

  // Payment and refunds.
  if (
    text.includes("refund") ||
    text.includes("payment") ||
    text.includes("money")
  ) {
    return (
      "For payment issues or refund requests, please contact O-Kart support " +
      "with your Order ID. Refund eligibility depends on your order and payment status. " +
      "Please do not share your bank details or passwords in this chat."
    );
  }

  // Contact support.
  if (
    text.includes("contact") ||
    text.includes("support") ||
    text.includes("help")
  ) {
    return (
      "We're happy to help! Our WhatsApp, phone and email support details " +
      "will be added once they are officially available."
    );
  }

  return (
    "Thank you for contacting O-Kart! I can help with product varieties, " +
    "prices, ingredients, freshness, order tracking and payment questions. " +
    "Please try asking one of these questions."
  );
};

// Handle customer messages.


// POST /api/chatbot/message
router.post("/message", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid question.",
      });
    }

    const answer = getAnswer(message.trim());

    if (answer === null) {
      return res.status(200).json({
        success: true,
        requiresLogin: true,
        answer:
          "To protect your privacy, please log in to O-Kart to view your order details.",
      });
    }

    return res.status(200).json({
      success: true,
      answer,
    });
  } catch (error) {
    console.error("Chatbot message error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your question right now.",
    });
  }
});

// GET /api/chatbot/orders
// Only returns orders belonging to the authenticated customer.
router.get("/orders", verifyFirebaseToken, async (req, res) => {
  try {
    const orders = await Order.find({
      userId: req.user.uid,
    })
      .select(
        "items total status paymentStatus createdAt"
      )
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    if (!orders.length) {
      return res.status(200).json({
        success: true,
        message: "No orders found for your account.",
        orders: [],
      });
    }

    const safeOrders = orders.map((order) => ({
      orderId: order._id,
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
      })),
      total: order.total,
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
    }));

    return res.status(200).json({
      success: true,
      message: "Your recent orders were fetched successfully.",
      orders: safeOrders,
    });
  } catch (error) {
    console.error("Chatbot order tracking error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your orders right now.",
    });
  }
});

module.exports = router;
