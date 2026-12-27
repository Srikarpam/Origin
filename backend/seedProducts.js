
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const products = [
  {
    productId: "1",
    name: "Traditional Plain Pootharekulu",
    description: "Authentic Atreyapuram Pootharekulu with delicate rice-paper layers and traditional sweetness.",
    price: 199,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Traditional",
  },
  {
    productId: "2",
    name: "Sugar Plain Pootharekulu",
    description: "Traditional paper sweet with a delicious sugar filling.",
    price: 219,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Sugar",
  },
  {
    productId: "3",
    name: "Bellam Pootharekulu",
    description: "Traditional Pootharekulu sweetened with jaggery.",
    price: 229,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Jaggery",
  },
  {
    productId: "4",
    name: "Dry Fruits Pootharekulu",
    description: "Delicate Pootharekulu with a delicious dry-fruit filling.",
    price: 279,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "5",
    name: "Sugar Dry Fruits Pootharekulu",
    description: "A sweet traditional treat with a rich dry-fruit filling.",
    price: 299,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "6",
    name: "Bellam Dry Fruits Pootharekulu",
    description: "Jaggery-sweetened Pootharekulu with dry fruits.",
    price: 319,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "7",
    name: "Sugar Kaju Pootharekulu",
    description: "Traditional Pootharekulu with a rich cashew filling.",
    price: 319,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Kaju",
  },
  {
    productId: "8",
    name: "Bellam Kaju Pootharekulu",
    description: "A delicious combination of jaggery and cashews.",
    price: 329,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Kaju",
  },
  {
    productId: "9",
    name: "Kaju Badam Pootharekulu",
    description: "A delightful combination of cashews and almonds.",
    price: 349,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "10",
    name: "Kaju Badam Pista Pootharekulu",
    description: "A nutty treat with cashews, almonds and pistachios.",
    price: 379,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "11",
    name: "Chocolate Dry Fruits Pootharekulu",
    description: "A modern variation combining chocolate flavour and dry fruits.",
    price: 349,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Chocolate",
  },
  {
    productId: "12",
    name: "Dates and Dry Fruits Pootharekulu",
    description: "A specialty variation with dates and dry-fruit filling.",
    price: 349,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Dry Fruits",
  },
  {
    productId: "13",
    name: "Exotic Assorted Pootharekulu Gift Box",
    description: "A premium assortment of Pootharekulu varieties for gifting and celebrations.",
    price: 599,
    origin: "Atreyapuram, Andhra Pradesh",
    category: "Gift Box",
  },
];

async function seedProducts() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from your backend .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected for product seeding");

    const operations = products.map((product) => ({
      updateOne: {
        filter: { productId: product.productId },
        update: {
          $set: {
            ...product,
            isAvailable: true,
            offer: {
              campaignName: "",
              discountPercent: 0,
              startAt: null,
              endAt: null,
              isActive: false,
            },
          },
        },
        upsert: true,
      },
    }));

    const result = await Product.bulkWrite(operations);

    console.log("Product seeding completed!");
    console.log("Products in seed list:", products.length);
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);

  } catch (error) {
    console.error("Product seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
