
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const activateTestOffer = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB Atlas");

    const startAt = new Date();
    const endAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    const result = await Product.updateOne(
      { productId: "1" },
      {
        $set: {
          "offer.campaignName": "O-Kart Test Offer",
          "offer.discountPercent": 20,
          "offer.startAt": startAt,
          "offer.endAt": endAt,
          "offer.isActive": true,
        },
      }
    );

    if (result.matchedCount === 0) {
      console.log("❌ Product with ID 1 was not found.");
      return;
    }

    console.log("🎉 Test discount activated successfully!");
    console.log("Product: Traditional Plain Pootharekulu");
    console.log("Original Price: ₹199");
    console.log("Discount: 20%");
    console.log("Discounted Price: ₹159");
    console.log("Offer valid until:", endAt.toLocaleString());
  } catch (error) {
    console.error("❌ Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

activateTestOffer();
