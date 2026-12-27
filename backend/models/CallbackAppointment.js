
const mongoose = require("mongoose");

const callbackAppointmentSchema = new mongoose.Schema(
  {
    callbackId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    userId: {
      type: String,
      default: null,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    // Email is optional for guest customers.
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 254,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    issue: {
      type: String,
      required: true,
      enum: ["Order", "Delivery", "Payment", "Refund", "Product", "Other"],
      default: "Other",
    },

    message: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    appointmentDate: {
      type: String,
      required: true,
    },

    appointmentTime: {
      type: String,
      required: true,
    },

    // Actual appointment instant stored in UTC.
    appointmentAt: {
      type: Date,
      required: true,
    },

    // Unique identifier for the selected 30-minute slot.
    slotKey: {
      type: String,
      required: true,
    },

    // Three possible booking positions per slot.
    slotNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Rescheduled",
        "Completed",
        "Cancelled",
        "Missed",
      ],
      default: "Pending",
    },

    assignedTo: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Maximum three active bookings per 30-minute slot.
// Cancelled and completed appointments do not occupy a slot.
callbackAppointmentSchema.index(
  {
    slotKey: 1,
    slotNumber: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["Pending", "Confirmed", "Rescheduled"],
      },
    },
  }
);

module.exports = mongoose.model(
  "CallbackAppointment",
  callbackAppointmentSchema
);
