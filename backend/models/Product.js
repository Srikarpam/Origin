
const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    campaignName: {
      type: String,
      trim: true,
      default: "",
    },

    discountPercent: {
      type: Number,
      min: 1,
      max: 90,
      default: 0,
    },

    startAt: {
      type: Date,
      default: null,
    },

    endAt: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    // Preserve your existing React product IDs: "1" to "13".
    productId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    // This is the original/base product price in INR.
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    origin: {
      type: String,
      default: "Atreyapuram, Andhra Pradesh",
    },

    // Store a URL or public asset path, never a React import object.
    image: {
      type: String,
      default: "",
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    offer: {
      type: offerSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

// Frequently used product queries.
productSchema.index({ isAvailable: 1, category: 1 });

// Return the current selling price without changing the original price.
productSchema.methods.getSellingPrice = function (currentTime = new Date()) {
  const offer = this.offer;

  const hasValidOffer =
    offer &&
    offer.isActive === true &&
    offer.discountPercent > 0 &&
    offer.startAt &&
    offer.endAt &&
    currentTime >= offer.startAt &&
    currentTime <= offer.endAt;

  if (!hasValidOffer) {
    return this.price;
  }

  const discountedPrice =
    this.price * (1 - offer.discountPercent / 100);

  return Math.round(discountedPrice);
};

module.exports = mongoose.model("Product", productSchema);
