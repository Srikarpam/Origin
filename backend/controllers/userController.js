
const User = require("../models/User");

// =====================================================
// CREATE A NEW USER
// =====================================================

const createUser = async (req, res) => {
  try {
    const { uid, name, email, phone, photoURL } = req.body;

    if (!uid || !name || !email) {
      return res.status(400).json({
        success: false,
        message: "UID, name and email are required",
      });
    }

    const existingUser = await User.findOne({ uid });

    if (existingUser) {
      return res.status(200).json({
        success: true,
        message: "User already exists",
        data: existingUser,
      });
    }

    const user = await User.create({
      uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || "",
      photoURL: photoURL || "",
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user,
    });
  } catch (error) {
    console.error("Create User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create user",
    });
  }
};

// =====================================================
// GET ALL USERS
// =====================================================

const getUsers = async (req, res) => {
  try {
    const users = await User.find();

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get Users Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// =====================================================
// GET LOGGED-IN USER PROFILE
// Requires Firebase authentication
// =====================================================

const getMyProfile = async (req, res) => {
  try {
    const uid = req.user.uid;

    const user = await User.findOne({ uid }).select("-__v");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: user,
    });
  } catch (error) {
    console.error("Get Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// =====================================================
// UPDATE LOGGED-IN USER PROFILE
// Requires Firebase authentication
// =====================================================

const updateMyProfile = async (req, res) => {
  try {
    const uid = req.user.uid;

    const {
      name,
      phone,
      dateOfBirth,
      preferences,
    } = req.body;

    const user = await User.findOne({ uid });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    // Validate name
    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name is required",
      });
    }

    // Validate phone number
    if (phone !== undefined) {
      if (typeof phone !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number",
        });
      }

      const cleanPhone = phone.trim();

      if (
        cleanPhone &&
        !/^\+?[0-9\s-]{10,15}$/.test(cleanPhone)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid phone number",
        });
      }

      user.phone = cleanPhone;
    }

    // Validate date of birth
    if (dateOfBirth !== undefined) {
      if (dateOfBirth === "" || dateOfBirth === null) {
        user.dateOfBirth = null;
      } else {
        if (
          typeof dateOfBirth !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid date of birth",
          });
        }

        const parsedDate = new Date(
          `${dateOfBirth}T00:00:00.000Z`
        );

        if (
          Number.isNaN(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== dateOfBirth ||
          parsedDate > new Date()
        ) {
          return res.status(400).json({
            success: false,
            message: "Please enter a valid date of birth",
          });
        }

        user.dateOfBirth = parsedDate;
      }
    }

    // Update full name
    user.name = name.trim();

    // Update notification preferences
    if (preferences !== undefined) {
      if (
        !preferences ||
        typeof preferences !== "object" ||
        Array.isArray(preferences)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid notification preferences",
        });
      }

      const allowedPreferences = [
        "orderUpdates",
        "deliveryUpdates",
        "promotionalOffers",
      ];

      for (const key of Object.keys(preferences)) {
        if (
          !allowedPreferences.includes(key) ||
          typeof preferences[key] !== "boolean"
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid preference: ${key}`,
          });
        }

        user.preferences[key] = preferences[key];
      }
    }

    const updatedUser = await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

// =====================================================
// ADD A SAVED ADDRESS
// =====================================================

const addAddress = async (req, res) => {
  try {
    const { uid } = req.params;

    const {
      label,
      fullName,
      phone,
      houseNumber,
      street,
      city,
      state,
      pinCode,
      isDefault,
    } = req.body;

    if (
      !label ||
      !fullName ||
      !phone ||
      !houseNumber ||
      !street ||
      !city ||
      !state ||
      !pinCode
    ) {
      return res.status(400).json({
        success: false,
        message: "All address fields are required",
      });
    }

    const user = await User.findOne({ uid });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const shouldBeDefault =
      user.addresses.length === 0 || isDefault === true;

    if (shouldBeDefault) {
      user.addresses.forEach((address) => {
        address.isDefault = false;
      });
    }

    user.addresses.push({
      label,
      fullName,
      phone,
      houseNumber,
      street,
      city,
      state,
      pinCode,
      isDefault: shouldBeDefault,
    });

    const updatedUser = await user.save();

    const savedAddress =
      updatedUser.addresses[updatedUser.addresses.length - 1];

    return res.status(201).json({
      success: true,
      message: "Address saved successfully",
      data: savedAddress,
    });
  } catch (error) {
    console.error("Add Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save address",
    });
  }
};

// =====================================================
// GET SAVED ADDRESSES
// =====================================================

const getAddresses = async (req, res) => {
  try {
    const { uid } = req.params;

    const user = await User.findOne({ uid });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      count: user.addresses.length,
      data: user.addresses,
    });
  } catch (error) {
    console.error("Get Addresses Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch addresses",
    });
  }
};

// =====================================================
// DELETE A SAVED ADDRESS
// =====================================================

const deleteAddress = async (req, res) => {
  try {
    const { uid, addressId } = req.params;

    const user = await User.findOne({ uid });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const addressExists = user.addresses.some(
      (address) => address._id.toString() === addressId
    );

    if (!addressExists) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    user.addresses = user.addresses.filter(
      (address) => address._id.toString() !== addressId
    );

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("Delete Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete address",
    });
  }
};

// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
  createUser,
  getUsers,
  getMyProfile,
  updateMyProfile,
  addAddress,
  getAddresses,
  deleteAddress,
};
