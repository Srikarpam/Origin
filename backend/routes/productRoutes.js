
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");

// --------------------------------------------------
// ADMIN AUTHORIZATION
// --------------------------------------------------

const verifyAdmin = (req, res, next) => {
  const adminUID = process.env.ADMIN_UID;

  if (!adminUID) {
    return res.status(500).json({
      success: false,
      message: "Admin access is not configured.",
    });
  }

  if (!req.user || req.user.uid !== adminUID) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
  }

  next();
};

// --------------------------------------------------
// COMMON HELPER
// --------------------------------------------------

const getFormattedProduct = (product, currentTime = new Date()) => {
  const offer = product.offer || {};

  const hasValidOffer =
    offer.isActive === true &&
    Number(offer.discountPercent) > 0 &&
    offer.startAt &&
    offer.endAt &&
    currentTime >= new Date(offer.startAt) &&
    currentTime <= new Date(offer.endAt);

  const sellingPrice = hasValidOffer
    ? Math.round(
        product.price * (1 - offer.discountPercent / 100)
      )
    : product.price;

  return {
    ...product,
    originalPrice: product.price,
    sellingPrice,
    discountPercent: hasValidOffer
      ? offer.discountPercent
      : 0,
    offerActive: hasValidOffer,
  };
};

// --------------------------------------------------
// GET ALL AVAILABLE PRODUCTS
// GET /api/products
// Public API
// --------------------------------------------------

router.get("/", async (req, res) => {
  try {
    const products = await Product.find({
      isAvailable: true,
    })
      .sort({ productId: 1 })
      .lean();

    const currentTime = new Date();

    const formattedProducts = products.map((product) =>
      getFormattedProduct(product, currentTime)
    );

    return res.status(200).json({
      success: true,
      count: formattedProducts.length,
      products: formattedProducts,
    });
  } catch (error) {
    console.error("Fetch products error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch products.",
    });
  }
});

// --------------------------------------------------
// CREATE OR UPDATE AN OFFER
// PUT /api/products/:productId/offer
// Admin only
// --------------------------------------------------

router.put(
  "/:productId/offer",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const {
        campaignName,
        discountPercent,
        startAt,
        endAt,
      } = req.body || {};

      // Validate campaign name
      if (
        typeof campaignName !== "string" ||
        !campaignName.trim() ||
        campaignName.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please provide a campaign name between 1 and 100 characters.",
        });
      }

      // Validate discount
      const discount = Number(discountPercent);

      if (
        !Number.isFinite(discount) ||
        discount < 1 ||
        discount > 90
      ) {
        return res.status(400).json({
          success: false,
          message: "Discount must be between 1% and 90%.",
        });
      }

      // Validate dates
      const startDate = new Date(startAt);
      const endDate = new Date(endAt);

      if (
        !startAt ||
        !endAt ||
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid offer start and end dates.",
        });
      }

      if (endDate <= startDate) {
        return res.status(400).json({
          success: false,
          message: "Offer end date must be later than start date.",
        });
      }

      // Find product
      const product = await Product.findOne({
        productId: req.params.productId,
        isAvailable: true,
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Available product not found.",
        });
      }

      // Save offer
      product.offer = {
        campaignName: campaignName.trim(),
        discountPercent: discount,
        startAt: startDate,
        endAt: endDate,
        isActive: true,
      };

      await product.save();

      return res.status(200).json({
        success: true,
        message: "Offer saved successfully.",
        product: getFormattedProduct(product.toObject()),
      });
    } catch (error) {
      console.error("Save offer error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to save offer.",
      });
    }
  }
);

// --------------------------------------------------
// ACTIVATE OR DEACTIVATE AN OFFER
// PATCH /api/products/:productId/offer/status
// Admin only
// --------------------------------------------------

router.patch(
  "/:productId/offer/status",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { isActive } = req.body || {};

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid offer status.",
        });
      }

      const product = await Product.findOne({
        productId: req.params.productId,
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }

      if (
        !product.offer ||
        !product.offer.campaignName ||
        !product.offer.startAt ||
        !product.offer.endAt ||
        !product.offer.discountPercent
      ) {
        return res.status(400).json({
          success: false,
          message: "This product does not have a complete offer.",
        });
      }

      product.offer.isActive = isActive;

      await product.save();

      return res.status(200).json({
        success: true,
        message: isActive
          ? "Offer activated successfully."
          : "Offer deactivated successfully.",
        product: getFormattedProduct(product.toObject()),
      });
    } catch (error) {
      console.error("Update offer status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update offer status.",
      });
    }
  }
);

// --------------------------------------------------
// REMOVE AN OFFER
// DELETE /api/products/:productId/offer
// Admin only
// --------------------------------------------------

router.delete(
  "/:productId/offer",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const product = await Product.findOne({
        productId: req.params.productId,
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }

      product.offer = {
        campaignName: "",
        discountPercent: 0,
        startAt: null,
        endAt: null,
        isActive: false,
      };

      await product.save();

      return res.status(200).json({
        success: true,
        message: "Offer removed successfully.",
        product: getFormattedProduct(product.toObject()),
      });
    } catch (error) {
      console.error("Remove offer error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to remove offer.",
      });
    }
  }
);

// --------------------------------------------------
// GET ONE AVAILABLE PRODUCT
// GET /api/products/:productId
// Public API
// --------------------------------------------------

router.get("/:productId", async (req, res) => {
  try {
    const product = await Product.findOne({
      productId: req.params.productId,
      isAvailable: true,
    }).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      product: getFormattedProduct(product),
    });
  } catch (error) {
    console.error("Fetch product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch product.",
    });
  }
});

module.exports = router;
