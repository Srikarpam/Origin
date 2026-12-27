
const express = require("express");
const crypto = require("crypto");

const SupportRequest = require("../models/SupportRequest");
const CallbackAppointment = require("../models/CallbackAppointment");
const adminAuth = require("../config/firebaseAdmin");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");

const router = express.Router();

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

const generateTicketId = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomCode = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `OK-SUP-${date}-${randomCode}`;
};

const generateCallbackId = () => {
  const randomCode = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `OK-CALL-${Date.now()}-${randomCode}`;
};

// Correct email validation regex.
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Check whether the logged-in Firebase user is an admin.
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
      message: "Access denied. Admin privileges required.",
    });
  }

  next();
};

// Convert an appointment date and time in IST into a UTC Date.
// The selected date represents the night on which the appointment starts.
const convertISTToUTC = (dateString, timeString) => {
  if (
    typeof dateString !== "string" ||
    typeof timeString !== "string"
  ) {
    return null;
  }

  const dateParts = dateString.split("-").map(Number);
  const timeParts = timeString.split(":").map(Number);

  if (dateParts.length !== 3 || timeParts.length !== 2) {
    return null;
  }

  const [year, month, day] = dateParts;
  const [hours, minutes] = timeParts;

  const isValidDate =
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 2026 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31;

  const isValidTime =
    Number.isInteger(hours) &&
    Number.isInteger(minutes) &&
    hours >= 0 &&
    hours <= 23 &&
    minutes >= 0 &&
    minutes <= 59;

  if (!isValidDate || !isValidTime) {
    return null;
  }

  const dateCheck = new Date(Date.UTC(year, month - 1, day));

  if (
    dateCheck.getUTCFullYear() !== year ||
    dateCheck.getUTCMonth() !== month - 1 ||
    dateCheck.getUTCDate() !== day
  ) {
    return null;
  }

  // Evening: 20:00 to 23:30.
  // Morning: 00:00 to 06:30.
  const isEveningSlot = hours >= 20 && minutes % 30 === 0;
  const isMorningSlot = hours < 7 && minutes % 30 === 0;

  if (!isEveningSlot && !isMorningSlot) {
    return null;
  }

  // After-midnight appointments fall on the following calendar day.
  const appointmentDate = new Date(
    Date.UTC(year, month - 1, day + (isMorningSlot ? 1 : 0))
  );

  // IST = UTC + 5 hours 30 minutes.
  const utcMilliseconds =
    Date.UTC(
      appointmentDate.getUTCFullYear(),
      appointmentDate.getUTCMonth(),
      appointmentDate.getUTCDate(),
      hours,
      minutes
    ) -
    330 * 60 * 1000;

  const appointmentAt = new Date(utcMilliseconds);

  if (appointmentAt <= new Date()) {
    return null;
  }

  return appointmentAt;
};

// Optional Firebase authentication for support tickets.
// Guests can still submit support tickets.
const getOptionalUserId = async (req, res) => {
  let userId = null;
  const authorization = req.headers.authorization;

  if (authorization?.startsWith("Bearer ")) {
    try {
      const token = authorization.substring(7);
      const decodedToken = await adminAuth.verifyIdToken(token);
      userId = decodedToken.uid;
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }
  }

  return userId;
};

// --------------------------------------------------
// CUSTOMER SUPPORT TICKET APIs
// --------------------------------------------------

// GET /api/support/my-requests
router.get("/my-requests", verifyFirebaseToken, async (req, res) => {
  try {
    const tickets = await SupportRequest.find({
      userId: req.user.uid,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    console.error("Fetch customer support requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your support requests.",
    });
  }
});

// GET /api/support
// Admin retrieves all support tickets.
router.get("/", verifyFirebaseToken, verifyAdmin, async (req, res) => {
  try {
    const tickets = await SupportRequest.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    console.error("Fetch support tickets error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch support tickets.",
    });
  }
});

// PATCH /api/support/:ticketId/status
router.patch(
  "/:ticketId/status",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { status } = req.body || {};

      const allowedStatuses = [
        "Open",
        "In Progress",
        "Resolved",
        "Closed",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid ticket status.",
        });
      }

      const ticket = await SupportRequest.findOneAndUpdate(
        { ticketId: req.params.ticketId },
        { $set: { status } },
        { new: true, runValidators: true }
      );

      if (!ticket) {
        return res.status(404).json({
          success: false,
          message: "Support ticket not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Support ticket status updated successfully.",
        ticket,
      });
    } catch (error) {
      console.error("Update support ticket error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update support ticket status.",
      });
    }
  }
);

// POST /api/support
// Save a customer support request. Guest submissions are allowed.
router.post("/", async (req, res) => {
  try {
    const { name, email, phone, issue, message } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof issue !== "string" ||
      typeof message !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !issue.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, issue and message are required.",
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 100 characters.",
      });
    }

    if (
      email.trim().length > 254 ||
      !isValidEmail(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (
      phone !== undefined &&
      (typeof phone !== "string" || phone.trim().length > 20)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number.",
      });
    }

    if (message.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 2000 characters.",
      });
    }

    const allowedIssues = [
      "Order",
      "Delivery",
      "Payment",
      "Refund",
      "Product",
      "Other",
    ];

    if (!allowedIssues.includes(issue)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid support issue.",
      });
    }

    const userId = await getOptionalUserId(req, res);

    if (userId === undefined) {
      return;
    }

    const supportRequest = await SupportRequest.create({
      ticketId: generateTicketId(),
      userId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone?.trim() || "",
      issue,
      message: message.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Your support request has been submitted successfully.",
      ticketId: supportRequest.ticketId,
    });
  } catch (error) {
    console.error("Support request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your support request. Please try again.",
    });
  }
});

// --------------------------------------------------
// CALLBACK APPOINTMENT APIs
// --------------------------------------------------

// POST /api/support/callbacks
// Customer requests a callback appointment.
router.post("/callbacks", verifyFirebaseToken, async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      issue = "Other",
      message = "",
      appointmentDate,
      appointmentTime,
    } = req.body || {};

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      typeof appointmentDate !== "string" ||
      typeof appointmentTime !== "string" ||
      !name.trim() ||
      !phone.trim() ||
      !appointmentDate.trim() ||
      !appointmentTime.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, phone number, appointment date and time are required.",
      });
    }

    if (name.trim().length > 100 || phone.trim().length > 20) {
      return res.status(400).json({
        success: false,
        message: "Please check the name and phone number lengths.",
      });
    }

    if (email && (
      typeof email !== "string" ||
      email.trim().length > 254 ||
      !isValidEmail(email.trim())
    )) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const allowedIssues = [
      "Order",
      "Delivery",
      "Payment",
      "Refund",
      "Product",
      "Other",
    ];

    if (!allowedIssues.includes(issue)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid callback reason.",
      });
    }

    if (
      typeof message !== "string" ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
    }

    const appointmentAt = convertISTToUTC(
      appointmentDate,
      appointmentTime
    );

    if (!appointmentAt) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid appointment. Choose a future 30-minute slot between 8:00 PM and 7:00 AM IST.",
      });
    }

    const userId = req.user.uid;
    const slotKey = appointmentAt.toISOString();

    let callback = null;

    // Atomically reserve one of three positions in this slot.
    for (let slotNumber = 1; slotNumber <= 3; slotNumber++) {
      try {
        callback = await CallbackAppointment.create({
          callbackId: generateCallbackId(),
          userId,
          name: name.trim(),
          email: email?.trim().toLowerCase() || "",
          phone: phone.trim(),
          issue,
          message: message.trim(),
          appointmentDate,
          appointmentTime,
          appointmentAt,
          slotKey,
          slotNumber,
          status: "Pending",
        });

        break;
      } catch (error) {
        if (error.code === 11000) {
          continue;
        }

        throw error;
      }
    }

    if (!callback) {
      return res.status(409).json({
        success: false,
        message: "This appointment slot is fully booked. Please choose another time.",
      });
    }

    return res.status(201).json({
      success: true,
      message:
        "Your callback request has been submitted. It is pending admin confirmation.",
      callbackId: callback.callbackId,
      appointment: {
        date: callback.appointmentDate,
        time: callback.appointmentTime,
        timezone: "Asia/Kolkata",
        status: callback.status,
      },
    });
  } catch (error) {
    console.error("Create callback appointment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your callback request. Please try again.",
    });
  }
});

// GET /api/support/callbacks/my-requests
// Customer retrieves only their own callback appointments.
router.get(
  "/callbacks/my-requests",
  verifyFirebaseToken,
  async (req, res) => {
    try {
      const callbacks = await CallbackAppointment.find({
        userId: req.user.uid,
      }).sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        count: callbacks.length,
        callbacks,
      });
    } catch (error) {
      console.error("Fetch customer callbacks error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch your callback requests.",
      });
    }
  }
);

// GET /api/support/callbacks
// Admin retrieves all callback appointments.
router.get(
  "/callbacks",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const callbacks = await CallbackAppointment.find().sort({
        appointmentAt: 1,
        createdAt: -1,
      });

      return res.status(200).json({
        success: true,
        count: callbacks.length,
        callbacks,
      });
    } catch (error) {
      console.error("Fetch callback appointments error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch callback appointments.",
      });
    }
  }
);

// PATCH /api/support/callbacks/:callbackId
// Admin can confirm, assign, cancel, complete or reschedule.
router.patch(
  "/callbacks/:callbackId",
  verifyFirebaseToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { status, assignedTo, appointmentDate, appointmentTime } =
        req.body || {};

      const callback = await CallbackAppointment.findOne({
        callbackId: req.params.callbackId,
      });

      if (!callback) {
        return res.status(404).json({
          success: false,
          message: "Callback appointment not found.",
        });
      }

      const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Rescheduled",
        "Completed",
        "Cancelled",
        "Missed",
      ];

      const updates = {};

      if (status !== undefined) {
        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid callback status.",
          });
        }

        updates.status = status;
      }

      if (assignedTo !== undefined) {
        if (
          typeof assignedTo !== "string" ||
          assignedTo.trim().length > 100
        ) {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid team member assignment.",
          });
        }

        updates.assignedTo = assignedTo.trim();
      }

      const isRescheduling =
        appointmentDate !== undefined || appointmentTime !== undefined;

      if (isRescheduling) {
        if (
          typeof appointmentDate !== "string" ||
          typeof appointmentTime !== "string"
        ) {
          return res.status(400).json({
            success: false,
            message: "Both the new appointment date and time are required.",
          });
        }

        if (
          status !== undefined &&
          status !== "Rescheduled"
        ) {
          return res.status(400).json({
            success: false,
            message: "A rescheduled appointment must use the Rescheduled status.",
          });
        }

        const newAppointmentAt = convertISTToUTC(
          appointmentDate,
          appointmentTime
        );

        if (!newAppointmentAt) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid new appointment. Choose a future 30-minute slot between 8:00 PM and 7:00 AM IST.",
          });
        }

        const newSlotKey = newAppointmentAt.toISOString();

        // Reserve a position in the new slot before releasing the old one.
        // The unique index prevents two active appointments taking the same position.
        let rescheduledCallback = null;

        for (let slotNumber = 1; slotNumber <= 3; slotNumber++) {
          try {
            rescheduledCallback =
              await CallbackAppointment.findOneAndUpdate(
                { _id: callback._id },
                {
                  $set: {
                    appointmentDate,
                    appointmentTime,
                    appointmentAt: newAppointmentAt,
                    slotKey: newSlotKey,
                    slotNumber,
                    status: "Rescheduled",
                    ...updates,
                  },
                },
                { new: true, runValidators: true }
              );

            break;
          } catch (error) {
            if (error.code === 11000) {
              continue;
            }

            throw error;
          }
        }

        if (!rescheduledCallback) {
          return res.status(409).json({
            success: false,
            message:
              "The new appointment slot is fully booked. The existing appointment has not been changed.",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Callback appointment rescheduled successfully.",
          callback: rescheduledCallback,
        });
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid callback updates were provided.",
        });
      }

      const updatedCallback =
        await CallbackAppointment.findOneAndUpdate(
          { callbackId: req.params.callbackId },
          { $set: updates },
          { new: true, runValidators: true }
        );

      return res.status(200).json({
        success: true,
        message: "Callback appointment updated successfully.",
        callback: updatedCallback,
      });
    } catch (error) {
      console.error("Update callback appointment error:", error);

      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "This appointment slot is no longer available.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to update callback appointment.",
      });
    }
  }
);

module.exports = router;
