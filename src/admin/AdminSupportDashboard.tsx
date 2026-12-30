import { useCallback, useEffect, useMemo, useState } from "react";
import { auth } from "../lib/firebase";
import logo from "../assets/images/okart-logo-transparent.png";

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed";

type CallbackStatus =
  | "Pending"
  | "Confirmed"
  | "Rescheduled"
  | "Completed"
  | "Cancelled"
  | "Missed";

interface SupportTicket {
  _id: string;
  ticketId: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string;
  issue: string;
  message: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

interface CallbackAppointment {
  _id: string;
  callbackId: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string;
  issue: string;
  message: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentAt: string;
  slotKey: string;
  slotNumber: number;
  status: CallbackStatus;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
}

type ProductIssueStatus = "Open" | "In Progress" | "Resolved" | "Closed";

interface ProductIssue {
  _id: string;
  userId?: string;
  orderId: string | { _id?: string; orderId?: string };
  productId?: string;
  productName: string;
  productImage?: string;
   evidenceImage?: string;
  issueType: string;
  name?: string;
  customerName?: string;
  email?: string;
  customerEmail?: string;
  phone?: string;
  customerPhone?: string;
  status: ProductIssueStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

interface RescheduleForm {
  appointmentDate: string;
  appointmentTime: string;
}

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const ticketStatuses: TicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
];

const productIssueStatuses: ProductIssueStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
];

const callbackStatuses: CallbackStatus[] = [
  "Pending",
  "Confirmed",
  "Rescheduled",
  "Completed",
  "Cancelled",
  "Missed",
];

const teamMembers = [
  "Team Member 1",
  "Team Member 2",
  "Team Member 3",
];

// Callback slots: 8 PM to 6:30 AM, every 30 minutes.
const callbackTimeSlots = [
  "20:00", "20:30",
  "21:00", "21:30",
  "22:00", "22:30",
  "23:00", "23:30",
  "00:00", "00:30",
  "01:00", "01:30",
  "02:00", "02:30",
  "03:00", "03:30",
  "04:00", "04:30",
  "05:00", "05:30",
  "06:00", "06:30",
];

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

function AdminSupportDashboard() {
  // Support ticket states.
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [issueFilter, setIssueFilter] = useState("All");
  const [ticketLoading, setTicketLoading] = useState(true);
  const [ticketUpdatingId, setTicketUpdatingId] = useState("");
  const [ticketError, setTicketError] = useState("");

  // Callback appointment states.
  const [callbacks, setCallbacks] = useState<CallbackAppointment[]>([]);
  const [callbackSearch, setCallbackSearch] = useState("");
  const [callbackStatusFilter, setCallbackStatusFilter] = useState("All");
  const [callbackLoading, setCallbackLoading] = useState(true);
  const [callbackUpdatingId, setCallbackUpdatingId] = useState("");
  const [callbackError, setCallbackError] = useState("");

  // Reported product issue states.
  const [productIssues, setProductIssues] = useState<ProductIssue[]>([]);
  const [productIssueLoading, setProductIssueLoading] = useState(true);
  const [productIssueSearch, setProductIssueSearch] = useState("");
  const [productIssueStatusFilter, setProductIssueStatusFilter] = useState("All");
  const [productIssueUpdatingId, setProductIssueUpdatingId] = useState("");
  const [productIssueError, setProductIssueError] = useState("");
  const [productIssueNotes, setProductIssueNotes] = useState<
  Record<string, string>
>({});

  // Reschedule modal states.
  const [rescheduleTarget, setRescheduleTarget] =
    useState<CallbackAppointment | null>(null);

  const [rescheduleForm, setRescheduleForm] =
    useState<RescheduleForm>({
      appointmentDate: "",
      appointmentTime: "",
    });

  const [rescheduleError, setRescheduleError] = useState("");

  // Dashboard tab.
  const [activeTab, setActiveTab] = useState<
    "tickets" | "callbacks" | "productIssues"
  >("tickets");

  // --------------------------------------------------
  // AUTHENTICATION HELPER
  // --------------------------------------------------

  const getAuthHeaders = useCallback(async () => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in again.");
    }

    const token = await user.getIdToken();

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, []);

  // --------------------------------------------------
  // FETCH SUPPORT TICKETS
  // --------------------------------------------------

  const fetchTickets = useCallback(async () => {
    try {
      setTicketLoading(true);
      setTicketError("");

      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/support`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load tickets.");
      }

      setTickets(data.tickets || []);
    } catch (err) {
      setTicketError(
        err instanceof Error
          ? err.message
          : "Unable to load support tickets."
      );
    } finally {
      setTicketLoading(false);
    }
  }, [getAuthHeaders]);

  // --------------------------------------------------
  // FETCH CALLBACK APPOINTMENTS
  // --------------------------------------------------

  const fetchCallbacks = useCallback(async () => {
    try {
      setCallbackLoading(true);
      setCallbackError("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/support/callbacks`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load callback appointments."
        );
      }

      setCallbacks(data.callbacks || []);
    } catch (err) {
      setCallbackError(
        err instanceof Error
          ? err.message
          : "Unable to load callback appointments."
      );
    } finally {
      setCallbackLoading(false);
    }
  }, [getAuthHeaders]);

  // --------------------------------------------------
  // REFRESH DASHBOARD
  // --------------------------------------------------

  const refreshDashboard = () => {
    fetchTickets();
    fetchCallbacks();
    fetchProductIssues();
  };

  useEffect(() => {
    refreshDashboard();
    // Initial dashboard loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --------------------------------------------------
  // UPDATE SUPPORT TICKET STATUS
  // --------------------------------------------------

  const updateTicketStatus = async (
    ticketId: string,
    status: TicketStatus
  ) => {
    try {
      setTicketUpdatingId(ticketId);
      setTicketError("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/support/${encodeURIComponent(ticketId)}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update ticket status."
        );
      }

      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.ticketId === ticketId
            ? { ...ticket, status: data.ticket.status }
            : ticket
        )
      );
    } catch (err) {
      setTicketError(
        err instanceof Error
          ? err.message
          : "Ticket status update failed."
      );
    } finally {
      setTicketUpdatingId("");
    }
  };

  // --------------------------------------------------
  // UPDATE CALLBACK STATUS OR TEAM ASSIGNMENT
  // --------------------------------------------------

  const updateCallback = async (
    callbackId: string,
    updates: {
      status?: CallbackStatus;
      assignedTo?: string;
      appointmentDate?: string;
      appointmentTime?: string;
    }
  ) => {
    try {
      setCallbackUpdatingId(callbackId);
      setCallbackError("");

      const headers = await getAuthHeaders();

      const response = await fetch(
        `${API_URL}/support/callbacks/${encodeURIComponent(callbackId)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify(updates),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update callback appointment."
        );
      }

      setCallbacks((previous) =>
        previous.map((callback) =>
          callback.callbackId === callbackId
            ? { ...callback, ...data.callback }
            : callback
        )
      );

      return true;
    } catch (err) {
      setCallbackError(
        err instanceof Error
          ? err.message
          : "Callback update failed."
      );

      // Reload to keep dashboard in sync with server.
      await fetchCallbacks();

      return false;
    } finally {
      setCallbackUpdatingId("");
    }
  };

  // --------------------------------------------------
  // OPEN RESCHEDULE FORM
  // --------------------------------------------------

  const openRescheduleForm = (
    callback: CallbackAppointment
  ) => {
    setRescheduleTarget(callback);

    setRescheduleForm({
      appointmentDate: callback.appointmentDate,
      appointmentTime: callback.appointmentTime,
    });

    setRescheduleError("");
  };

  // --------------------------------------------------
  // CLOSE RESCHEDULE FORM
  // --------------------------------------------------

  const closeRescheduleForm = () => {
    if (callbackUpdatingId) return;

    setRescheduleTarget(null);
    setRescheduleError("");

    setRescheduleForm({
      appointmentDate: "",
      appointmentTime: "",
    });
  };

  // --------------------------------------------------
  // RESCHEDULE CALLBACK
  // --------------------------------------------------

  const handleReschedule = async () => {
    if (!rescheduleTarget) return;

    if (
      !rescheduleForm.appointmentDate ||
      !rescheduleForm.appointmentTime
    ) {
      setRescheduleError(
        "Please select both appointment date and time."
      );
      return;
    }

    // Do not submit the same date and time again.
    if (
      rescheduleForm.appointmentDate ===
        rescheduleTarget.appointmentDate &&
      rescheduleForm.appointmentTime ===
        rescheduleTarget.appointmentTime
    ) {
      setRescheduleError(
        "Please select a different date or time."
      );
      return;
    }

    const success = await updateCallback(
      rescheduleTarget.callbackId,
      {
        appointmentDate: rescheduleForm.appointmentDate,
        appointmentTime: rescheduleForm.appointmentTime,
        status: "Rescheduled",
      }
    );

    if (success) {
      setRescheduleTarget(null);
      setRescheduleError("");

      setRescheduleForm({
        appointmentDate: "",
        appointmentTime: "",
      });
    } else {
      setRescheduleError(
        "Unable to reschedule this appointment. The selected slot may be full or unavailable. Please try another slot."
      );
    }
  };

  // --------------------------------------------------
  // FILTER SUPPORT TICKETS
  // --------------------------------------------------

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        ticket.ticketId.toLowerCase().includes(searchText) ||
        ticket.name.toLowerCase().includes(searchText) ||
        ticket.email.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || ticket.status === statusFilter;

      const matchesIssue =
        issueFilter === "All" || ticket.issue === issueFilter;

      return matchesSearch && matchesStatus && matchesIssue;
    });
  }, [tickets, search, statusFilter, issueFilter]);
    // --------------------------------------------------
  // FILTER CALLBACK APPOINTMENTS
  // --------------------------------------------------

  const filteredCallbacks = useMemo(() => {
    return callbacks.filter((callback) => {
      const searchText = callbackSearch.toLowerCase();

      const matchesSearch =
        callback.callbackId.toLowerCase().includes(searchText) ||
        callback.name.toLowerCase().includes(searchText) ||
        callback.phone.toLowerCase().includes(searchText) ||
        (callback.email || "").toLowerCase().includes(searchText);

      const matchesStatus =
        callbackStatusFilter === "All" ||
        callback.status === callbackStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [callbacks, callbackSearch, callbackStatusFilter]);

  // --------------------------------------------------
  // FETCH REPORTED PRODUCT ISSUES
  // --------------------------------------------------

  const fetchProductIssues = useCallback(async () => {
    try {
      setProductIssueLoading(true);
      setProductIssueError("");

      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/product-issues`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load reported product issues."
        );
      }

      setProductIssues(data.issues || []);
    } catch (err) {
      setProductIssueError(
        err instanceof Error
          ? err.message
          : "Unable to load reported product issues."
      );
    } finally {
      setProductIssueLoading(false);
    }
  }, [getAuthHeaders]);

  // --------------------------------------------------
  // UPDATE REPORTED PRODUCT ISSUE STATUS
  // --------------------------------------------------

 const updateProductIssueStatus = async (
  issueId: string,
  status: ProductIssueStatus,
  adminNote?: string
) => {
  try {
    setProductIssueUpdatingId(issueId);
    setProductIssueError("");

    const currentIssue = productIssues.find(
      (issue) => issue._id === issueId
    );

    const noteToSave =
      adminNote ??
      productIssueNotes[issueId] ??
      currentIssue?.adminNote ??
      "";

    const headers = await getAuthHeaders();

    const response = await fetch(
      `${API_URL}/product-issues/${issueId}/status`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          status,
          adminNote: noteToSave,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to update product issue."
      );
    }

    setProductIssues((previous) =>
      previous.map((issue) =>
        issue._id === issueId
          ? {
              ...issue,
              ...data.issue,
              status: data.issue?.status || status,
              adminNote: data.issue?.adminNote ?? noteToSave,
            }
          : issue
      )
    );

    setProductIssueNotes((previous) => ({
      ...previous,
      [issueId]: data.issue?.adminNote ?? noteToSave,
    }));
  } catch (err) {
    setProductIssueError(
      err instanceof Error
        ? err.message
        : "Product issue update failed."
    );

    await fetchProductIssues();
  } finally {
    setProductIssueUpdatingId("");
  }
};

  // --------------------------------------------------
  // FILTER REPORTED PRODUCT ISSUES
  // --------------------------------------------------

  const filteredProductIssues = useMemo(() => {
    return productIssues.filter((issue) => {
      const searchText = productIssueSearch.toLowerCase();

      const orderId =
        typeof issue.orderId === "string"
          ? issue.orderId
          : issue.orderId?._id || issue.orderId?.orderId || "";

      const customerName = issue.customerName || issue.name || "";
      const customerEmail = issue.customerEmail || issue.email || "";

      const matchesSearch =
        (issue.productName || "").toLowerCase().includes(searchText) ||
        (issue.issueType || "").toLowerCase().includes(searchText) ||
        customerName.toLowerCase().includes(searchText) ||
        customerEmail.toLowerCase().includes(searchText) ||
        orderId.toLowerCase().includes(searchText);

      const matchesStatus =
        productIssueStatusFilter === "All" ||
        issue.status === productIssueStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [productIssues, productIssueSearch, productIssueStatusFilter]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const countTicketStatus = (status: TicketStatus) =>
    tickets.filter((ticket) => ticket.status === status).length;

  const ticketStats = [
    { label: "Total Tickets", value: tickets.length },
    { label: "Open", value: countTicketStatus("Open") },
    { label: "In Progress", value: countTicketStatus("In Progress") },
    { label: "Resolved", value: countTicketStatus("Resolved") },
    { label: "Closed", value: countTicketStatus("Closed") },
  ];

  const countCallbackStatus = (status: CallbackStatus) =>
    callbacks.filter((callback) => callback.status === status).length;

  const callbackStats = [
    { label: "Total Requests", value: callbacks.length },
    { label: "Pending", value: countCallbackStatus("Pending") },
    { label: "Confirmed", value: countCallbackStatus("Confirmed") },
    { label: "Rescheduled", value: countCallbackStatus("Rescheduled") },
    { label: "Completed", value: countCallbackStatus("Completed") },
  ];

  const countProductIssueStatus = (status: ProductIssueStatus) =>
    productIssues.filter((issue) => issue.status === status).length;

  const productIssueStats = [
    { label: "Total Reports", value: productIssues.length },
    { label: "Open", value: countProductIssueStatus("Open") },
    { label: "In Progress", value: countProductIssueStatus("In Progress") },
    { label: "Resolved", value: countProductIssueStatus("Resolved") },
    { label: "Closed", value: countProductIssueStatus("Closed") },
  ];

  // --------------------------------------------------
  // STATUS STYLES
  // --------------------------------------------------

  const ticketStatusStyle: Record<TicketStatus, string> = {
    Open: "bg-amber-100 text-amber-800",
    "In Progress": "bg-blue-100 text-blue-800",
    Resolved: "bg-green-100 text-green-800",
    Closed: "bg-gray-200 text-gray-700",
  };

  const callbackStatusStyle: Record<CallbackStatus, string> = {
    Pending: "bg-amber-100 text-amber-800",
    Confirmed: "bg-blue-100 text-blue-800",
    Rescheduled: "bg-purple-100 text-purple-800",
    Completed: "bg-green-100 text-green-800",
    Cancelled: "bg-gray-200 text-gray-700",
    Missed: "bg-red-100 text-red-800",
  };

  const productIssueStatusStyle: Record<ProductIssueStatus, string> = {
    Open: "bg-amber-100 text-amber-800",
    "In Progress": "bg-blue-100 text-blue-800",
    Resolved: "bg-green-100 text-green-800",
    Closed: "bg-gray-200 text-gray-700",
  };

  // --------------------------------------------------
  // DATE AND TIME HELPERS
  // --------------------------------------------------

  const formatDate = (dateString: string) => {
    if (!dateString) return "—";

    const parts = dateString.split("-");

    if (parts.length !== 3) return dateString;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return "—";

    const [hours, minutes] = timeString.split(":").map(Number);

    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return timeString;
    }

    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;

    return `${displayHours}:${String(minutes).padStart(2, "0")} ${suffix}`;
  };

  // Use the Indian calendar date for the date picker minimum.
  const getTodayIST = () => {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  };

  const canReschedule = (status: CallbackStatus) =>
    status === "Pending" ||
    status === "Confirmed" ||
    status === "Rescheduled" ||
    status === "Missed";

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        {/* ADMIN HEADER */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={logo}
              alt="O-Kart Logo"
              className="h-16 w-16 shrink-0 rounded-full object-contain"
            />

            <div>
              <p className="font-semibold text-orange-600">
                O-Kart Admin
              </p>

              <h1 className="mt-1 text-3xl font-bold text-[#0B3154]">
                Support Dashboard
              </h1>

              <p className="mt-2 text-gray-500">
                Manage support tickets, callback appointments and product issues.
              </p>
            </div>
          </div>

          <button
            onClick={refreshDashboard}
            disabled={ticketLoading || callbackLoading || productIssueLoading}
            className="rounded-lg bg-[#0B3154] px-5 py-3 font-semibold text-white hover:bg-[#16466f] disabled:opacity-50"
          >
            {ticketLoading || callbackLoading || productIssueLoading
              ? "Refreshing..."
              : "Refresh Dashboard"}
          </button>
        </div>

        {/* DASHBOARD TABS */}

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() => setActiveTab("tickets")}
            className={`rounded-lg px-6 py-3 font-semibold transition ${
              activeTab === "tickets"
                ? "bg-[#0B3154] text-white shadow"
                : "border border-gray-200 bg-white text-[#0B3154] hover:bg-gray-100"
            }`}
          >
            Support Tickets ({tickets.length})
          </button>

          <button
            onClick={() => setActiveTab("callbacks")}
            className={`rounded-lg px-6 py-3 font-semibold transition ${
              activeTab === "callbacks"
                ? "bg-[#0B3154] text-white shadow"
                : "border border-gray-200 bg-white text-[#0B3154] hover:bg-gray-100"
            }`}
          >
            Callback Appointments ({callbacks.length})
          </button>

          <button
            onClick={() => setActiveTab("productIssues")}
            className={`rounded-lg px-6 py-3 font-semibold transition ${
              activeTab === "productIssues"
                ? "bg-[#0B3154] text-white shadow"
                : "border border-gray-200 bg-white text-[#0B3154] hover:bg-gray-100"
            }`}
          >
            Reported Product Issues ({productIssues.length})
          </button>
        </div>

        {/* ==========================================
            SUPPORT TICKET TAB
        ========================================== */}

        {activeTab === "tickets" && (
          <>
            {ticketError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                {ticketError}
              </div>
            )}

            {/* TICKET STATISTICS */}

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {ticketStats.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-gray-500">
                    {card.label}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-[#0B3154]">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* TICKET TABLE */}

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-[#0B3154]">
                Customer Support Tickets
              </h2>

              <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <input
                  type="text"
                  placeholder="Search ticket ID, name or email..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-lg border border-gray-300 px-4 py-3"
                >
                  <option value="All">All Statuses</option>

                  {ticketStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <select
                  value={issueFilter}
                  onChange={(event) => setIssueFilter(event.target.value)}
                  className="rounded-lg border border-gray-300 px-4 py-3"
                >
                  <option value="All">All Issues</option>

                  {[
                    "Order",
                    "Delivery",
                    "Payment",
                    "Refund",
                    "Product",
                    "Other",
                  ].map((issue) => (
                    <option key={issue} value={issue}>
                      {issue}
                    </option>
                  ))}
                </select>
              </div>

              {ticketLoading ? (
                <div className="py-12 text-center text-gray-500">
                  Loading support tickets...
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="py-12 text-center text-gray-500">
                  No support tickets found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left">
                    <thead>
                      <tr className="border-b bg-stone-50 text-sm text-gray-600">
                        <th className="p-4">Ticket ID</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Issue</th>
                        <th className="p-4">Message</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Admin Response</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredTickets.map((ticket) => (
                        <tr
                          key={ticket._id}
                          className="border-b last:border-0 hover:bg-stone-50"
                        >
                          <td className="p-4">
                            <span className="font-semibold text-[#0B3154]">
                              {ticket.ticketId}
                            </span>
                          </td>

                          <td className="p-4">
                            <p className="font-semibold text-gray-800">
                              {ticket.name}
                            </p>

                            <p className="text-sm text-gray-500">
                              {ticket.email}
                            </p>

                            <p className="text-sm text-gray-500">
                              {ticket.phone || "No phone provided"}
                            </p>
                          </td>

                          <td className="p-4 text-gray-700">
                            {ticket.issue}
                          </td>

                          <td className="max-w-xs p-4 text-sm text-gray-600">
                            <p className="line-clamp-3">
                              {ticket.message}
                            </p>
                          </td>

                          <td className="p-4 text-sm text-gray-600">
                            {new Date(ticket.createdAt).toLocaleDateString(
                              "en-IN"
                            )}
                          </td>

                          <td className="p-4">
                            <select
                              value={ticket.status}
                              disabled={
                                ticketUpdatingId === ticket.ticketId
                              }
                              onChange={(event) =>
                                updateTicketStatus(
                                  ticket.ticketId,
                                  event.target.value as TicketStatus
                                )
                              }
                              className={`rounded-lg border-0 px-3 py-2 text-sm font-semibold outline-none ${
                                ticketStatusStyle[ticket.status]
                              } disabled:opacity-50`}
                            >
                              {ticketStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>

                            {ticketUpdatingId === ticket.ticketId && (
                              <p className="mt-1 text-xs text-gray-500">
                                Updating...
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-4 text-sm text-gray-500">
                Showing {filteredTickets.length} of {tickets.length} tickets
              </p>
            </div>
          </>
        )}
                {/* ==========================================
            CALLBACK APPOINTMENT TAB
        ========================================== */}

        {activeTab === "callbacks" && (
          <>
            {callbackError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                {callbackError}
              </div>
            )}

            {/* CALLBACK STATISTICS */}

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {callbackStats.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-gray-500">
                    {card.label}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-[#0B3154]">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* CALLBACK MANAGEMENT */}

            <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#0B3154]">
                    Customer Callback Appointments
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Review appointment requests and manage customer callbacks.
                  </p>
                </div>

                <button
                  onClick={fetchCallbacks}
                  disabled={callbackLoading}
                  className="rounded-lg border border-[#0B3154] px-4 py-2 font-semibold text-[#0B3154] hover:bg-stone-100 disabled:opacity-50"
                >
                  {callbackLoading ? "Loading..." : "Refresh Callbacks"}
                </button>
              </div>

              {/* SEARCH AND FILTER */}

              <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                <input
                  type="text"
                  placeholder="Search callback ID, name, phone or email..."
                  value={callbackSearch}
                  onChange={(event) =>
                    setCallbackSearch(event.target.value)
                  }
                  className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />

                <select
                  value={callbackStatusFilter}
                  onChange={(event) =>
                    setCallbackStatusFilter(event.target.value)
                  }
                  className="rounded-lg border border-gray-300 px-4 py-3"
                >
                  <option value="All">All Callback Statuses</option>

                  {callbackStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {/* CALLBACK TABLE */}

              {callbackLoading ? (
                <div className="py-12 text-center text-gray-500">
                  Loading callback appointments...
                </div>
              ) : filteredCallbacks.length === 0 ? (
                <div className="rounded-lg bg-stone-50 py-12 text-center">
                  <p className="font-semibold text-gray-700">
                    No callback appointments found.
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    Customer callback requests will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1450px] text-left">
                    <thead>
                      <tr className="border-b bg-stone-50 text-sm text-gray-600">
                        <th className="p-4">Callback ID</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Reason</th>
                        <th className="p-4">Appointment</th>
                        <th className="p-4">Team Member</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredCallbacks.map((callback) => (
                        <tr
                          key={callback._id}
                          className="border-b last:border-0 hover:bg-stone-50"
                        >
                          {/* CALLBACK ID */}

                          <td className="p-4">
                            <p className="font-semibold text-[#0B3154]">
                              {callback.callbackId}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Slot {callback.slotNumber} of 3
                            </p>
                          </td>

                          {/* CUSTOMER DETAILS */}

                          <td className="p-4">
                            <p className="font-semibold text-gray-800">
                              {callback.name}
                            </p>

                            <p className="mt-1 text-sm text-gray-600">
                              {callback.phone}
                            </p>

                            {callback.email && (
                              <p className="text-sm text-gray-500">
                                {callback.email}
                              </p>
                            )}
                          </td>

                          {/* ISSUE AND MESSAGE */}

                          <td className="p-4">
                            <p className="font-medium text-gray-700">
                              {callback.issue}
                            </p>

                            {callback.message && (
                              <p className="mt-1 max-w-xs text-sm text-gray-500">
                                {callback.message}
                              </p>
                            )}
                          </td>

                          {/* APPOINTMENT DATE AND TIME */}

                          <td className="p-4">
                            <p className="font-semibold text-[#0B3154]">
                              {formatDate(callback.appointmentDate)}
                            </p>

                            <p className="mt-1 text-sm text-gray-600">
                              {formatTime(callback.appointmentTime)} IST
                            </p>
                          </td>

                          {/* TEAM MEMBER ASSIGNMENT */}

                          <td className="p-4">
                            <select
                              value={callback.assignedTo || ""}
                              disabled={
                                callbackUpdatingId === callback.callbackId ||
                                callback.status === "Cancelled" ||
                                callback.status === "Completed" ||
                                callback.status === "Missed"
                              }
                              onChange={(event) =>
                                updateCallback(callback.callbackId, {
                                  assignedTo: event.target.value,
                                })
                              }
                              className="w-44 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 disabled:bg-gray-100"
                            >
                              <option value="">Not Assigned</option>

                              {teamMembers.map((member) => (
                                <option key={member} value={member}>
                                  {member}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* CALLBACK STATUS */}

                          <td className="p-4">
                            <select
                              value={callback.status}
                              disabled={
                                callbackUpdatingId === callback.callbackId
                              }
                              onChange={(event) =>
                                updateCallback(callback.callbackId, {
                                  status: event.target.value as CallbackStatus,
                                })
                              }
                              className={`rounded-lg border-0 px-3 py-2 text-sm font-semibold outline-none ${
                                callbackStatusStyle[callback.status]
                              } disabled:opacity-50`}
                            >
                              {callbackStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>

                            {callbackUpdatingId === callback.callbackId && (
                              <p className="mt-1 text-xs text-gray-500">
                                Updating...
                              </p>
                            )}
                          </td>

                          {/* RESCHEDULE ACTION */}

                          <td className="p-4">
                            {canReschedule(callback.status) ? (
                              <button
                                type="button"
                                disabled={
                                  callbackUpdatingId === callback.callbackId
                                }
                                onClick={() =>
                                  openRescheduleForm(callback)
                                }
                                className="whitespace-nowrap rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
                              >
                                Reschedule Call
                              </button>
                            ) : (
                              <span className="text-sm text-gray-400">
                                Not available
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-4 text-sm text-gray-500">
                Showing {filteredCallbacks.length} of {callbacks.length} callback requests
              </p>
            </div>
          </>
        )}

        {/* ==========================================
            REPORTED PRODUCT ISSUES TAB
        ========================================== */}

        {activeTab === "productIssues" && (
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0B3154]">
                  Reported Product Issues
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Review customer-reported issues with delivered products and update their status.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchProductIssues}
                disabled={productIssueLoading}
                className="rounded-lg border border-[#0B3154] px-4 py-2 font-semibold text-[#0B3154] hover:bg-stone-100 disabled:opacity-50"
              >
                {productIssueLoading ? "Loading..." : "Refresh Issues"}
              </button>
            </div>

            {productIssueError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                {productIssueError}
              </div>
            )}

            {/* PRODUCT ISSUE STATISTICS */}

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {productIssueStats.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-gray-500">
                    {card.label}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-[#0B3154]">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* SEARCH AND FILTER */}

            <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <input
                type="text"
                placeholder="Search product, customer, order ID or issue..."
                value={productIssueSearch}
                onChange={(event) =>
                  setProductIssueSearch(event.target.value)
                }
                className="rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
              />

              <select
                value={productIssueStatusFilter}
                onChange={(event) =>
                  setProductIssueStatusFilter(event.target.value)
                }
                className="rounded-lg border border-gray-300 px-4 py-3"
              >
                <option value="All">All Issue Statuses</option>

                {productIssueStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {/* PRODUCT ISSUE TABLE */}

            {productIssueLoading ? (
              <div className="py-12 text-center text-gray-500">
                Loading reported product issues...
              </div>
            ) : filteredProductIssues.length === 0 ? (
              <div className="rounded-lg bg-stone-50 py-12 text-center">
                <p className="font-semibold text-gray-700">
                  No reported product issues found.
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Customer product issue reports will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1550px] text-left">
                  <thead>
                    <tr className="border-b bg-stone-50 text-sm text-gray-600">
                      <th className="p-4">Customer</th>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Product</th>
                      <th className="p-4">Reported Issue</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProductIssues.map((issue) => {
                      const orderId =
                        typeof issue.orderId === "string"
                          ? issue.orderId
                          : issue.orderId?._id ||
                            issue.orderId?.orderId ||
                            "—";

                      const customerName =
                        issue.customerName || issue.name || "Customer";

                      const customerEmail =
                        issue.customerEmail || issue.email || "";

                      const customerPhone =
                        issue.customerPhone || issue.phone || "";

                      return (
                        <tr
                          key={issue._id}
                          className="border-b last:border-0 hover:bg-stone-50"
                        >
                          {/* CUSTOMER */}

                          <td className="p-4">
                            <p className="font-semibold text-gray-800">
                              {customerName}
                            </p>
                            {customerEmail && (
                              <p className="text-sm text-gray-500">
                                {customerEmail}
                              </p>
                            )}
                            {customerPhone && (
                              <p className="text-sm text-gray-500">
                                {customerPhone}
                              </p>
                            )}
                          </td>

                          {/* ORDER ID */}

                          <td className="p-4 text-sm font-medium text-[#0B3154]">
                            {orderId}
                          </td>

                          {/* PRODUCT */}

                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {issue.productImage ? (
                                <img
                                  src={issue.productImage}
                                  alt={issue.productName}
                                  className="h-12 w-12 rounded-lg border object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-100 text-xs text-gray-400">
                                  No image
                                </div>
                              )}
                              <span className="font-medium text-gray-800">
                                {issue.productName}
                              </span>
                            </div>
                          </td>

                          {/* REPORTED ISSUE */}

<td className="p-4">
  <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700">
    {issue.issueType}
  </span>

  {issue.evidenceImage && (
    <div className="mt-3">
      <p className="mb-2 text-xs font-semibold text-gray-600">
        Customer Evidence
      </p>

      <a
        href={issue.evidenceImage}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          src={issue.evidenceImage}
          alt="Customer uploaded issue evidence"
          className="h-20 w-20 rounded-lg border border-orange-200 object-cover"
          loading="lazy"
        />
      </a>

      <p className="mt-1 text-xs text-gray-400">
        Click to enlarge
      </p>
    </div>
  )}

  {issue.adminNote && (
    <p className="mt-2 max-w-xs text-xs text-gray-500">
      Admin note: {issue.adminNote}
    </p>
  )}
</td>


                          {/* DATE */}

                          <td className="p-4 text-sm text-gray-600">
                            {issue.createdAt
                              ? new Date(issue.createdAt).toLocaleDateString("en-IN")
                              : "—"}
                          </td>

                          {/* STATUS */}

                          <td className="p-4">
                            <select
                              value={issue.status}
                              disabled={productIssueUpdatingId === issue._id}
                              onChange={(event) =>
                                updateProductIssueStatus(
                                  issue._id,
                                  event.target.value as ProductIssueStatus
                                )
                              }
                              className={`rounded-lg border-0 px-3 py-2 text-sm font-semibold outline-none ${
                                productIssueStatusStyle[issue.status]
                              } disabled:opacity-50`}
                            >
                              {productIssueStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                            {productIssueUpdatingId === issue._id && (
                              <p className="mt-1 text-xs text-gray-500">
                                Updating...
                              </p>
                            )}
                          </td>
                          {/* ADMIN RESPONSE */}

<td className="min-w-[300px] p-4">
  <textarea
    value={
      productIssueNotes[issue._id] ?? issue.adminNote ?? ""
    }
    onChange={(event) =>
      setProductIssueNotes((previous) => ({
        ...previous,
        [issue._id]: event.target.value,
      }))
    }
    maxLength={1000}
    rows={3}
    placeholder="Write a response for the customer..."
    disabled={productIssueUpdatingId === issue._id}
    className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-orange-500 disabled:bg-gray-100"
  />

  <p className="mb-2 text-right text-xs text-gray-400">
    {(productIssueNotes[issue._id] ?? issue.adminNote ?? "").length}/1000
  </p>

  <button
    type="button"
    disabled={productIssueUpdatingId === issue._id}
    onClick={() =>
      updateProductIssueStatus(
        issue._id,
        issue.status,
        productIssueNotes[issue._id] ?? issue.adminNote ?? ""
      )
    }
    className="rounded-lg bg-[#0B3154] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16466f] disabled:opacity-50"
  >
    {productIssueUpdatingId === issue._id
      ? "Saving..."
      : "Save Response"}
  </button>
</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-4 text-sm text-gray-500">
              Showing {filteredProductIssues.length} of {productIssues.length} reported issues
            </p>
          </div>
        )}

        {/* ==========================================
            RESCHEDULE APPOINTMENT MODAL
        ========================================== */}

        {rescheduleTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeRescheduleForm();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reschedule-title"
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-orange-600">
                    O-Kart Callback
                  </p>

                  <h2
                    id="reschedule-title"
                    className="mt-1 text-2xl font-bold text-[#0B3154]"
                  >
                    Reschedule Call
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Callback ID: {rescheduleTarget.callbackId}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeRescheduleForm}
                  disabled={Boolean(callbackUpdatingId)}
                  aria-label="Close reschedule form"
                  className="rounded-lg px-3 py-1 text-2xl text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              <div className="mb-5 rounded-lg bg-stone-50 p-4">
                <p className="font-semibold text-gray-800">
                  {rescheduleTarget.name}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {rescheduleTarget.phone}
                </p>

                <p className="mt-2 text-sm text-gray-600">
                  Current appointment:{" "}
                  <span className="font-semibold text-[#0B3154]">
                    {formatDate(rescheduleTarget.appointmentDate)} at{" "}
                    {formatTime(rescheduleTarget.appointmentTime)} IST
                  </span>
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="reschedule-date"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    New Appointment Date
                  </label>

                  <input
                    id="reschedule-date"
                    type="date"
                    min={getTodayIST()}
                    value={rescheduleForm.appointmentDate}
                    onChange={(event) => {
                      setRescheduleForm((previous) => ({
                        ...previous,
                        appointmentDate: event.target.value,
                      }));
                      setRescheduleError("");
                    }}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reschedule-time"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    New Appointment Time
                  </label>

                  <select
                    id="reschedule-time"
                    value={rescheduleForm.appointmentTime}
                    onChange={(event) => {
                      setRescheduleForm((previous) => ({
                        ...previous,
                        appointmentTime: event.target.value,
                      }));
                      setRescheduleError("");
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-orange-500"
                  >
                    <option value="">Select a time slot</option>

                    {callbackTimeSlots.map((time) => (
                      <option key={time} value={time}>
                        {formatTime(time)} IST
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <p className="text-sm font-semibold text-[#0B3154]">
                    Callback timing
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    Available every day, including weekends, from 8:00 PM
                    to 7:00 AM IST. Each slot is 30 minutes and has a
                    maximum of 3 appointments.
                  </p>
                </div>

                {rescheduleError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {rescheduleError}
                  </div>
                )}

                {callbackError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {callbackError}
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeRescheduleForm}
                    disabled={Boolean(callbackUpdatingId)}
                    className="rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleReschedule}
                    disabled={Boolean(callbackUpdatingId)}
                    className="rounded-lg bg-[#0B3154] px-5 py-3 font-semibold text-white hover:bg-[#16466f] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {callbackUpdatingId === rescheduleTarget.callbackId
                      ? "Rescheduling..."
                      : "Confirm Reschedule"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminSupportDashboard;