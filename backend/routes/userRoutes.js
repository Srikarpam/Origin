
const express = require("express");

const router = express.Router();

const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");

const {
  createUser,
  getUsers,
  getMyProfile,
  updateMyProfile,
  addAddress,
  getAddresses,
  deleteAddress,
} = require("../controllers/userController");

// =====================================================
// USER CREATION
// =====================================================

router.post("/", createUser);

// =====================================================
// PROFILE APIs
// Protected using Firebase authentication
// =====================================================

// Get logged-in user's profile
router.get(
  "/profile",
  verifyFirebaseToken,
  getMyProfile
);

// Update logged-in user's profile
router.patch(
  "/profile",
  verifyFirebaseToken,
  updateMyProfile
);

// =====================================================
// EXISTING ADDRESS APIs
// Preserved for current React and Flutter integration
// =====================================================

// Get all users
router.get("/", getUsers);

// Add a saved address
router.post("/:uid/addresses", addAddress);

// Get saved addresses
router.get("/:uid/addresses", getAddresses);

// Delete a saved address
router.delete("/:uid/addresses/:addressId", deleteAddress);

module.exports = router;
