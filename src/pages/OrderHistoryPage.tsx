
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import { products as localProducts } from "../data/products";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api"
).replace(/\/$/, "");

interface OrderItem {
  id: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  _id?: string;
}
const getProductImage = (item: OrderItem): string | undefined => {
  const localProduct = localProducts.find(
    (product) => String(product.id) === String(item.id)
  );

  return item.image || localProduct?.image;
};

interface Order {
  _id: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  deliveryAddress: {
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  paymentMethod: string;
  subtotal: number;
  delivery: number;
  total: number;
  status: string;
  createdAt: string;
}

type StatusFilter =
  | "All"
  | "Placed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

type IssueType =
  | "Damaged Item"
  | "Wrong Item"
  | "Missing Item"
  | "Quality Issue"
  | "Other";

const statusFilters: StatusFilter[] = [
  "All",
  "Placed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const issueOptions: {
  label: IssueType;
  description: string;
  icon: string;
}[] = [
  {
    label: "Damaged Item",
    description: "The product arrived damaged.",
    icon: "📦",
  },
  {
    label: "Wrong Item",
    description: "I received a different product.",
    icon: "🔄",
  },
  {
    label: "Missing Item",
    description: "An item is missing from my order.",
    icon: "❗",
  },
  {
    label: "Quality Issue",
    description: "The product quality was not as expected.",
    icon: "⭐",
  },
  {
    label: "Other",
    description: "I have another issue to report.",
    icon: "💬",
  },
];

const trackingSteps = [
  { key: "placed", label: "Order Placed", icon: "🧾" },
  { key: "shipped", label: "Shipped", icon: "📦" },
  { key: "outfordelivery", label: "Out for Delivery", icon: "🛵" },
  { key: "delivered", label: "Delivered", icon: "✓" },
];

const formatCurrency = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const OrderHistoryPage = () => {
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(
    new Set()
  );

  const [issueModal, setIssueModal] = useState<{
    order: Order;
    item: OrderItem;
  } | null>(null);

  const [selectedIssue, setSelectedIssue] = useState<IssueType | "">("");
  const [issueDescription, setIssueDescription] = useState("");
  const [issueSubmitting, setIssueSubmitting] = useState(false);
  const [issueMessage, setIssueMessage] = useState("");
  const [issueError, setIssueError] = useState("");
const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
const [evidencePreview, setEvidencePreview] = useState("");
  // --------------------------------------------------
  // FETCH ORDERS
  // --------------------------------------------------

  useEffect(() => {
    let isActive = true;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError("");

        await auth.authStateReady();

        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please log in to view your orders.");
        }

        const token = await user.getIdToken();

        const response = await fetch(`${API_URL}/orders`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch orders.");
        }

        if (isActive) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        console.error("Error fetching orders:", err);

        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your orders."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    void fetchOrders();

    return () => {
      isActive = false;
    };
  }, []);

  // Refresh orders every 10 seconds
  useEffect(() => {
    let isActive = true;

    const refreshOrders = async () => {
      try {
        await auth.authStateReady();

        const user = auth.currentUser;
        if (!user) return;

        const token = await user.getIdToken();

        const response = await fetch(`${API_URL}/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) return;

        const data = await response.json();

        if (isActive) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        console.error("Order refresh failed:", err);
      }
    };

    const intervalId = window.setInterval(() => {
      void refreshOrders();
    }, 10000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, []);
useEffect(() => {
  if (!evidenceFile) {
    setEvidencePreview("");
    return;
  }

  const previewUrl = URL.createObjectURL(evidenceFile);
  setEvidencePreview(previewUrl);

  return () => {
    URL.revokeObjectURL(previewUrl);
  };
}, [evidenceFile]);
  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const normalizeStatus = (status: string) => {
    const value = status?.toLowerCase().trim();

    if (value === "completed") return "delivered";
    if (value === "cancel") return "cancelled";

    return value;
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const getDeliveryDate = (date: string) => {
    const orderDate = new Date(date);

    const minDate = new Date(orderDate);
    minDate.setDate(minDate.getDate() + 2);

    const maxDate = new Date(orderDate);
    maxDate.setDate(maxDate.getDate() + 4);

    const format = (value: Date) =>
      value.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

    return `${format(minDate)} – ${format(maxDate)}`;
  };

  const getStatusStyles = (status: string) => {
    switch (normalizeStatus(status)) {
      case "delivered":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";

      case "shipped":
      case "outfordelivery":
        return "bg-blue-50 text-blue-700 border-blue-200";

      case "cancelled":
        return "bg-red-50 text-red-700 border-red-200";

      default:
        return "bg-orange-50 text-orange-700 border-orange-200";
    }
  };

  const getStatusDot = (status: string) => {
    switch (normalizeStatus(status)) {
      case "delivered":
        return "bg-emerald-500";

      case "shipped":
      case "outfordelivery":
        return "bg-blue-500";

      case "cancelled":
        return "bg-red-500";

      default:
        return "bg-orange-500";
    }
  };

  const getTrackingIndex = (status: string) => {
    const value = normalizeStatus(status).replace(/[\s_-]/g, "");

    switch (value) {
      case "delivered":
        return 3;
      case "outfordelivery":
        return 2;
      case "shipped":
        return 1;
      default:
        return 0;
    }
  };

  // --------------------------------------------------
  // SEARCH AND FILTER
  // --------------------------------------------------

  const filteredOrders = useMemo(() => {
    const query = search.toLowerCase().trim();

    return orders.filter((order) => {
      const normalizedStatus = normalizeStatus(order.status);

      const matchesStatus =
        statusFilter === "All" ||
        normalizedStatus === statusFilter.toLowerCase();

      const matchesSearch =
        !query ||
        order._id.toLowerCase().includes(query) ||
        order.items.some((item) =>
          (item.name || "").toLowerCase().includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const getStatusCount = (status: StatusFilter) => {
    if (status === "All") return orders.length;

    return orders.filter(
      (order) =>
        normalizeStatus(order.status) === status.toLowerCase()
    ).length;
  };

  

  // --------------------------------------------------
  // ORDER ACTIONS
  // --------------------------------------------------

  const toggleOrder = (orderId: string) => {
    setExpandedOrders((previous) => {
      const next = new Set(previous);

      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }

      return next;
    });
  };

  const handleCancelOrder = async (order: Order) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel order #${order._id}?`
    );

    if (!confirmed) return;

    try {
      const user = auth.currentUser;

      if (!user) {
        alert("Please log in to cancel your order.");
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/orders/${order._id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to cancel order.");
      }

      setOrders((previous) =>
        previous.map((existingOrder) =>
          existingOrder._id === order._id
            ? { ...existingOrder, status: "Cancelled" }
            : existingOrder
        )
      );

      alert("Order cancelled successfully.");
    } catch (err) {
      console.error("Cancel order error:", err);

      alert(
        err instanceof Error
          ? err.message
          : "Unable to cancel the order. Please try again."
      );
    }
  };

  const handleTrackOrder = (order: Order) => {
    toggleOrder(order._id);
  };

  const handleBuyAgain = (order: Order) => {
    alert(
      `Buy Again selected.\n\n${order.items
        .map((item) => `${item.name} × ${item.quantity}`)
        .join("\n")}`
    );
  };

  // --------------------------------------------------
  // ISSUE MODAL
  // --------------------------------------------------

  const openIssueModal = (order: Order, item: OrderItem) => {
    setIssueModal({ order, item });
    setSelectedIssue("");
    setIssueDescription("");
    setIssueMessage("");
    setIssueError("");
    setEvidenceFile(null);
  };

  const closeIssueModal = () => {
    if (issueSubmitting) return;

    setIssueModal(null);
    setSelectedIssue("");
    setIssueDescription("");
    setIssueMessage("");
    setIssueError("");
    setEvidenceFile(null);
  };
const handleEvidenceChange = (
  event: React.ChangeEvent<HTMLInputElement>
) => {
  const file = event.target.files?.[0];

  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    setIssueError("Please upload a JPG, PNG or WEBP image.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setIssueError("Image size must be 5 MB or smaller.");
    event.target.value = "";
    return;
  }

  setEvidenceFile(file);
  setIssueError("");
};
  const handleSubmitIssue = async () => {
    if (!issueModal || !selectedIssue || issueSubmitting) return;
    if (!evidenceFile) {
  setIssueError("Please upload an evidence photo before submitting.");
  return;
}
    if (selectedIssue === "Other" && !issueDescription.trim()) {
      setIssueError("Please describe your issue before submitting.");
      return;
    }

    if (issueDescription.trim().length > 1000) {
      setIssueError("Description cannot exceed 1000 characters.");
      return;
    }

    try {
      setIssueSubmitting(true);
      setIssueError("");
      setIssueMessage("");

      await auth.authStateReady();

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please log in to report a product issue.");
      }

      const token = await user.getIdToken();

      const formData = new FormData();

formData.append("orderId", issueModal.order._id);
formData.append("productId", issueModal.item.id);
formData.append("issueType", selectedIssue);
formData.append("description", issueDescription.trim());
formData.append("evidenceImage", evidenceFile);

const response = await fetch(`${API_URL}/product-issues`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
  },
  body: formData,
});

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit your issue. Please try again."
        );
      }

      setIssueMessage(
        data.message || "Your issue has been submitted successfully."
      );
      setEvidenceFile(null);

      setSelectedIssue("");
      setIssueDescription("");

      window.setTimeout(() => {
        setIssueModal(null);
        setIssueMessage("");
        setIssueError("");
      }, 1800);
    } catch (err) {
      console.error("Submit product issue error:", err);

      setIssueError(
        err instanceof Error
          ? err.message
          : "Unable to submit your issue. Please try again."
      );
    } finally {
      setIssueSubmitting(false);
    }
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-[#082D50] flex items-center justify-center text-3xl shadow-lg shadow-blue-950/15 animate-pulse">
            📦
          </div>

          <p className="mt-5 text-lg font-bold text-[#082D50]">
            Loading your orders
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Getting your O-Kart order details ready...
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // ERROR
  // --------------------------------------------------

  if (error) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 text-center max-w-md w-full">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 flex items-center justify-center text-3xl">
            ⚠️
          </div>

          <h2 className="text-2xl font-bold text-[#082D50] mt-5">
            Unable to load orders
          </h2>

          <p className="text-gray-500 mt-3">{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="mt-7 bg-[#F47721] hover:bg-[#df6818] text-white px-7 py-3 rounded-xl font-bold transition"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN PAGE
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 md:py-10">

        {/* BACK NAVIGATION */}
        <button
          onClick={() => navigate("/home")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#082D50] hover:text-[#F47721] transition mb-7"
        >
          <span className="text-lg">←</span>
          Back to Shopping
        </button>

        {/* PAGE HEADER */}
        <div className="relative overflow-hidden rounded-3xl bg-[#082D50] px-6 py-8 md:px-10 md:py-10 mb-7 shadow-xl shadow-blue-950/10">
          <div className="absolute -right-12 -top-20 w-64 h-64 rounded-full border-[35px] border-white/5" />
          <div className="absolute right-28 -bottom-24 w-52 h-52 rounded-full bg-[#F47721]/15" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-7">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-semibold text-orange-200 mb-4">
                <span className="w-2 h-2 rounded-full bg-[#F47721]" />
                YOUR O-KART ACCOUNT
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                My Orders
              </h1>

              <p className="text-blue-100/80 mt-3 text-sm sm:text-base max-w-lg">
                Keep track of your purchases, follow deliveries and manage
                your orders in one place.
              </p>
            </div>

           
          </div>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 mb-7">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex-1 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                🔎
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by order ID or product name..."
                className="w-full h-12 sm:h-14 rounded-xl border border-gray-200 bg-gray-50 pl-12 pr-4 text-sm text-gray-800 outline-none transition focus:bg-white focus:border-[#F47721] focus:ring-4 focus:ring-orange-100"
              />

              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#082D50]"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {statusFilters.map((status) => {
                const active = statusFilter === status;

                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                      active
                        ? "bg-[#082D50] text-white shadow-md shadow-blue-950/15"
                        : "bg-gray-100 text-gray-600 hover:bg-orange-50 hover:text-[#F47721]"
                    }`}
                  >
                    {status}

                    <span
                      className={`text-xs rounded-full px-2 py-0.5 ${
                        active
                          ? "bg-white/15 text-white"
                          : "bg-white text-gray-500"
                      }`}
                    >
                      {getStatusCount(status)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RESULTS SUMMARY */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-[#082D50]">
              Your Order History
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>

          {(search || statusFilter !== "All") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
              }}
              className="text-sm font-semibold text-[#F47721] hover:text-[#082D50] transition"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* EMPTY STATE */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-6 py-14 sm:py-20 text-center">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-orange-50 flex items-center justify-center text-4xl">
              {search || statusFilter !== "All" ? "🔎" : "🛍️"}
            </div>

            <h2 className="text-2xl font-extrabold text-[#082D50] mt-6">
              {search || statusFilter !== "All"
                ? "No matching orders"
                : "Your journey starts here"}
            </h2>

            <p className="text-gray-500 mt-2 max-w-md mx-auto text-sm">
              {search || statusFilter !== "All"
                ? "We couldn't find any orders matching your search. Try another search or change the filter."
                : "You haven't placed any orders yet. Explore our delicious collection and find something you love."}
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-3 mt-7">
              {(search || statusFilter !== "All") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                  }}
                  className="px-6 py-3 rounded-xl border border-gray-200 text-[#082D50] font-bold hover:bg-gray-50 transition"
                >
                  Clear Filters
                </button>
              )}

              <button
                onClick={() => navigate("/home")}
                className="px-7 py-3 rounded-xl bg-[#F47721] hover:bg-[#df6818] text-white font-bold transition shadow-md shadow-orange-500/15"
              >
                Explore O-Kart →
              </button>
            </div>
          </div>
        ) : (
          /* ORDER LIST */
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const status = normalizeStatus(order.status);
              const isExpanded = expandedOrders.has(order._id);
              const trackingIndex = getTrackingIndex(order.status);

              const firstItems = order.items.slice(0, 2);
              const remainingItems = Math.max(order.items.length - 2, 0);

              return (
                <article
                  key={order._id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden transition duration-300 hover:shadow-lg hover:shadow-blue-950/5"
                >
                  {/* ORDER CARD HEADER */}
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-5">

                      {/* PRODUCT PREVIEW */}
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="flex items-center shrink-0">
                          {firstItems.map((item, index) => (
                            <div
                              key={item._id || item.id}
                              className={`w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-2xl overflow-hidden border-2 border-white shadow-md bg-orange-50 ${
                                index > 0 ? "-ml-5" : ""
                              }`}
                            >
                              {getProductImage(item) ? (
  <img
    src={getProductImage(item) || ""}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl">
                                  🍬
                                </div>
                              )}
                            </div>
                          ))}

                          {remainingItems > 0 && (
                            <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-2xl bg-[#082D50] border-2 border-white -ml-5 flex items-center justify-center text-sm font-bold text-white shadow-md">
                              +{remainingItems}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="font-extrabold text-[#082D50] text-base sm:text-lg truncate">
                            {order.items[0]?.name || "Your Order"}
                            {order.items.length > 1 &&
                              ` + ${order.items.length - 1} more`}
                          </h3>

                          <p className="text-xs sm:text-sm text-gray-500 mt-1 break-all">
                            Order ID: #{order._id}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            {order.items.length}{" "}
                            {order.items.length === 1 ? "item" : "items"}
                          </p>
                        </div>
                      </div>

                      {/* ORDER DATE */}
                      <div className="lg:w-32">
                        <p className="text-[11px] uppercase tracking-wider font-bold text-gray-400">
                          Order Date
                        </p>
                        <p className="font-semibold text-gray-800 mt-1 text-sm">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>

                      {/* TOTAL */}
                      <div className="lg:w-32">
                        <p className="text-[11px] uppercase tracking-wider font-bold text-gray-400">
                          Total Amount
                        </p>
                        <p className="font-extrabold text-[#F47721] text-lg mt-1">
                          {formatCurrency(order.total)}
                        </p>
                      </div>

                      {/* STATUS */}
                      <div>
                        <span
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-bold ${getStatusStyles(
                            order.status
                          )}`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${getStatusDot(
                              order.status
                            )}`}
                          />
                          {order.status}
                        </span>
                      </div>

                      {/* VIEW DETAILS */}
                      <button
                        onClick={() => toggleOrder(order._id)}
                        className={`shrink-0 px-5 py-3 rounded-xl text-sm font-bold transition ${
                          isExpanded
                            ? "bg-orange-50 text-[#F47721] border border-orange-200"
                            : "bg-[#082D50] text-white hover:bg-[#10436f]"
                        }`}
                      >
                        {isExpanded ? "Hide Details ↑" : "View Details ↓"}
                      </button>
                    </div>
                  </div>

                  {/* EXPANDED ORDER DETAILS */}
                  {isExpanded && (
                    <div className="border-t border-gray-100">

                      {/* DELIVERY ESTIMATE */}
                      <div className="px-5 sm:px-7 py-5 bg-[#F7F9FC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Estimated Delivery
                          </p>
                          <p className="text-lg font-extrabold text-[#082D50] mt-1">
                            🚚 {getDeliveryDate(order.createdAt)}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Payment Method
                          </p>
                          <p className="font-bold text-gray-800 mt-1">
                            {order.paymentMethod}
                          </p>
                        </div>
                      </div>

                      {/* TRACKING TIMELINE */}
                      {status !== "cancelled" && (
                        <div className="px-5 sm:px-7 py-7 border-b border-gray-100">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-7">
                            <div>
                              <h3 className="text-lg font-extrabold text-[#082D50]">
                                Order Tracking
                              </h3>
                              <p className="text-sm text-gray-500 mt-1">
                                Your order is currently{" "}
                                <span className="font-bold text-[#F47721]">
                                  {order.status}
                                </span>
                              </p>
                            </div>

                            <button
                              onClick={() => handleTrackOrder(order)}
                              className="text-sm font-bold text-[#F47721] hover:text-[#082D50] transition"
                            >
                              {isExpanded ? "Collapse Details ↑" : "View Details →"}
                            </button>
                          </div>

                          {/* DESKTOP TRACKING */}
                          <div className="hidden sm:block relative pt-1">
                            <div className="absolute left-[10%] right-[10%] top-5 h-1 bg-gray-200 rounded-full" />

                            <div
                              className="absolute left-[10%] top-5 h-1 bg-[#F47721] rounded-full transition-all duration-500"
                              style={{
                                width: `${(trackingIndex / 3) * 80}%`,
                              }}
                            />

                            <div className="relative flex justify-between">
                              {trackingSteps.map((step, index) => {
                                const completed = index <= trackingIndex;

                                return (
                                  <div
                                    key={step.key}
                                    className="flex-1 text-center"
                                  >
                                    <div
                                      className={`relative z-10 mx-auto w-10 h-10 rounded-full border-4 flex items-center justify-center text-sm ${
                                        completed
                                          ? "bg-[#F47721] border-orange-100 text-white"
                                          : "bg-white border-gray-200 text-gray-400"
                                      }`}
                                    >
                                      {step.icon}
                                    </div>

                                    <p
                                      className={`text-xs font-bold mt-3 ${
                                        completed
                                          ? "text-[#082D50]"
                                          : "text-gray-400"
                                      }`}
                                    >
                                      {step.label}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* MOBILE TRACKING */}
                          <div className="sm:hidden space-y-5">
                            {trackingSteps.map((step, index) => {
                              const completed = index <= trackingIndex;

                              return (
                                <div
                                  key={step.key}
                                  className="flex items-center gap-4"
                                >
                                  <div
                                    className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${
                                      completed
                                        ? "bg-orange-100 text-[#F47721]"
                                        : "bg-gray-100 text-gray-400"
                                    }`}
                                  >
                                    {step.icon}
                                  </div>

                                  <div>
                                    <p
                                      className={`text-sm font-bold ${
                                        completed
                                          ? "text-[#082D50]"
                                          : "text-gray-400"
                                      }`}
                                    >
                                      {step.label}
                                    </p>

                                    {index === trackingIndex && (
                                      <p className="text-xs text-[#F47721] font-semibold mt-0.5">
                                        Current status
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* CANCELLED NOTICE */}
                      {status === "cancelled" && (
                        <div className="px-5 sm:px-7 py-5 bg-red-50 border-b border-red-100">
                          <p className="text-red-700 font-bold text-sm">
                            ✕ This order has been cancelled.
                          </p>
                        </div>
                      )}

                      {/* ORDERED ITEMS */}
                      <div className="p-5 sm:p-7">
                        <div className="flex items-center justify-between gap-3 mb-5">
                          <div>
                            <h3 className="text-lg font-extrabold text-[#082D50]">
                              Ordered Items
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                              Products included in this order
                            </p>
                          </div>

                          <span className="text-xs font-bold bg-orange-50 text-[#F47721] px-3 py-2 rounded-lg">
                            {order.items.length}{" "}
                            {order.items.length === 1 ? "Item" : "Items"}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {order.items.map((item) => (
                            <div
                              key={item._id || item.id}
                              className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-[#F7F9FC] border border-gray-100"
                            >
                              <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-gray-100 shrink-0">
                               {getProductImage(item) ? (
  <img
    src={getProductImage(item) || ""}
                                    alt={item.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-3xl">
                                    🍬
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <h4 className="font-extrabold text-[#082D50]">
                                  {item.name}
                                </h4>

                                <p className="text-sm text-gray-500 mt-1">
                                  {formatCurrency(item.price)} ×{" "}
                                  {item.quantity}
                                </p>

                                <p className="font-extrabold text-[#F47721] mt-2 text-sm">
                                  Item Total:{" "}
                                  {formatCurrency(item.price * item.quantity)}
                                </p>
                              </div>

                              {status === "delivered" && (
                                <button
                                  onClick={() => openIssueModal(order, item)}
                                  className="shrink-0 px-4 py-2.5 rounded-xl border border-orange-200 bg-white text-[#F47721] hover:bg-orange-50 font-bold text-sm transition"
                                >
                                  ⚠ Report an Issue
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* ADDRESS AND PAYMENT */}
                      <div className="px-5 sm:px-7 pb-7">
                        <div className="grid md:grid-cols-2 gap-4">

                          {/* DELIVERY ADDRESS */}
                          <div className="rounded-2xl border border-gray-100 bg-[#F7F9FC] p-5 sm:p-6">
                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-xl">
                                📍
                              </div>

                              <h3 className="font-extrabold text-[#082D50]">
                                Delivery Address
                              </h3>
                            </div>

                            <p className="text-sm font-semibold text-gray-800">
                              {order.customer.fullName}
                            </p>

                            <p className="text-sm text-gray-600 mt-2">
                              {order.deliveryAddress.address}
                            </p>

                            <p className="text-sm text-gray-600">
                              {order.deliveryAddress.city},{" "}
                              {order.deliveryAddress.state}
                            </p>

                            <p className="text-sm text-gray-600 mt-1">
                              PIN: {order.deliveryAddress.pincode}
                            </p>

                            <p className="text-sm text-gray-500 mt-2">
                              {order.customer.phone}
                            </p>
                          </div>

                          {/* PAYMENT */}
                          <div className="rounded-2xl border border-gray-100 bg-[#F7F9FC] p-5 sm:p-6">
                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-xl">
                                💳
                              </div>

                              <h3 className="font-extrabold text-[#082D50]">
                                Payment Details
                              </h3>
                            </div>

                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                              Payment Method
                            </p>

                            <p className="font-bold text-gray-800 mt-1">
                              {order.paymentMethod}
                            </p>

                            <div className="mt-5 pt-4 border-t border-gray-200">
                              <p className="text-xs text-gray-500">
                                Order Reference
                              </p>
                              <p className="text-sm font-semibold text-[#082D50] mt-1 break-all">
                                #{order._id}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* PRICE SUMMARY */}
                        <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50/70 p-5 sm:p-6">
                          <h3 className="font-extrabold text-[#082D50] mb-5">
                            Order Summary
                          </h3>

                          <div className="space-y-3 text-sm">
                            <div className="flex justify-between gap-3 text-gray-600">
                              <span>Subtotal</span>
                              <span className="font-semibold text-gray-800">
                                {formatCurrency(order.subtotal)}
                              </span>
                            </div>

                            <div className="flex justify-between gap-3 text-gray-600">
                              <span>Delivery Charges</span>
                              <span className="font-semibold text-gray-800">
                                {formatCurrency(order.delivery)}
                              </span>
                            </div>
                          </div>

                          <div className="border-t border-orange-200 mt-5 pt-5 flex justify-between items-center gap-3">
                            <span className="font-extrabold text-[#082D50]">
                              Total Amount
                            </span>

                            <span className="text-2xl font-extrabold text-[#F47721]">
                              {formatCurrency(order.total)}
                            </span>
                          </div>
                        </div>

                        {/* ORDER ACTIONS */}
                        <div className="mt-6 flex flex-col sm:flex-row sm:justify-end gap-3">
                          {status === "placed" && (
                            <>
                              <button
                                onClick={() => handleCancelOrder(order)}
                                className="px-6 py-3 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-bold text-sm transition"
                              >
                                ✕ Cancel Order
                              </button>

                              <button
                                onClick={() => handleTrackOrder(order)}
                                className="px-6 py-3 rounded-xl bg-[#082D50] hover:bg-[#10436f] text-white font-bold text-sm transition"
                              >
                                🚚 Track Order
                              </button>
                            </>
                          )}

                          {status === "shipped" && (
                            <button
                              onClick={() => handleTrackOrder(order)}
                              className="px-6 py-3 rounded-xl bg-[#082D50] hover:bg-[#10436f] text-white font-bold text-sm transition"
                            >
                              🚚 Track Order
                            </button>
                          )}

                          {status === "delivered" && (
                            <>
                              <button
                                onClick={() => handleBuyAgain(order)}
                                className="px-6 py-3 rounded-xl border border-[#082D50] text-[#082D50] hover:bg-blue-50 font-bold text-sm transition"
                              >
                                🛒 Buy Again
                              </button>

                              <button
                                onClick={() => {
                                  const firstItem = order.items[0];
                                  if (firstItem) openIssueModal(order, firstItem);
                                }}
                                className="px-6 py-3 rounded-xl bg-[#F47721] hover:bg-[#df6818] text-white font-bold text-sm transition"
                              >
                                ⚠ Report an Issue
                              </button>
                            </>
                          )}

                          {status === "cancelled" && (
                            <button
                              onClick={() => toggleOrder(order._id)}
                              className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-bold text-sm transition"
                            >
                              Hide Details ↑
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* FOOTER NOTE */}
        {orders.length > 0 && (
          <div className="mt-8 text-center">
            <p className="text-xs sm:text-sm text-gray-400">
              Need help with an order? Use the Report an Issue option on a
              delivered item.
            </p>
            <p className="text-xs font-semibold text-[#082D50] mt-2">
              O-Kart · From Their Origin, To Your Doorstep.
            </p>
          </div>
        )}
      </div>

      {/* ================================================
          REPORT ISSUE MODAL
      ================================================= */}

      {issueModal && (
        <div
          className="fixed inset-0 z-50 bg-[#061D33]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeIssueModal();
          }}
        >
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">

            {/* MODAL HEADER */}
            <div className="relative shrink-0 bg-[#082D50] px-5 sm:px-7 py-5 sm:py-6 overflow-hidden">
              <div className="absolute -right-8 -top-14 w-36 h-36 rounded-full border-[22px] border-white/5" />

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-orange-200 text-xs font-bold uppercase tracking-wider mb-2">
                    <span className="w-2 h-2 rounded-full bg-[#F47721]" />
                    O-Kart Customer Support
                  </div>

                  <h2 className="text-2xl font-extrabold text-white">
                    Report an Issue
                  </h2>

                  <p className="text-sm text-blue-100/75 mt-1">
                    Tell us what went wrong. We'll look into it.
                  </p>
                </div>

                <button
                  onClick={closeIssueModal}
                  disabled={issueSubmitting}
                  className="w-9 h-9 shrink-0 rounded-xl bg-white/10 text-white hover:bg-white/20 transition flex items-center justify-center text-xl disabled:opacity-50"
                  aria-label="Close issue form"
                >
                  ×
                </button>
              </div>
            </div>

            {/* SCROLLABLE MODAL CONTENT */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6">

              {/* PRODUCT INFORMATION */}
              <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-[#F7F9FC] p-4 mb-6">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-100 shrink-0">
                  {getProductImage(issueModal.item) ? (
  <img
    src={getProductImage(issueModal.item) || ""}
                      alt={issueModal.item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl">
                      🍬
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Selected Product
                  </p>

                  <p className="font-extrabold text-[#082D50] mt-1 truncate">
                    {issueModal.item.name}
                  </p>

                  <p className="text-xs text-gray-500 mt-1 break-all">
                    Order #{issueModal.order._id}
                  </p>
                </div>
              </div>

              {/* ISSUE TYPE */}
              <div>
                <h3 className="font-extrabold text-[#082D50]">
                  What is the issue?
                </h3>

                <p className="text-sm text-gray-500 mt-1 mb-4">
                  Select the option that best describes your concern.
                </p>

                <div className="space-y-2.5">
                  {issueOptions.map((issue) => {
                    const selected = selectedIssue === issue.label;

                    return (
                      <button
                        key={issue.label}
                        type="button"
                        disabled={issueSubmitting}
                        onClick={() => {
                          setSelectedIssue(issue.label);
                          setIssueError("");
                        }}
                        className={`w-full flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl border text-left transition ${
                          selected
                            ? "border-[#F47721] bg-orange-50 ring-2 ring-orange-100"
                            : "border-gray-200 hover:border-orange-200 hover:bg-orange-50/40"
                        } disabled:opacity-60`}
                      >
                        <span className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center text-xl shrink-0">
                          {issue.icon}
                        </span>

                        <span className="flex-1 min-w-0">
                          <span
                            className={`block text-sm font-extrabold ${
                              selected ? "text-[#F47721]" : "text-[#082D50]"
                            }`}
                          >
                            {issue.label}
                          </span>

                          <span className="block text-xs text-gray-500 mt-0.5">
                            {issue.description}
                          </span>
                        </span>

                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected
                              ? "border-[#F47721]"
                              : "border-gray-300"
                          }`}
                        >
                          {selected && (
                            <span className="w-2.5 h-2.5 rounded-full bg-[#F47721]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ISSUE DESCRIPTION */}
              <div className="mt-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="issue-description"
                    className="text-sm font-extrabold text-[#082D50]"
                  >
                    Describe Your Issue
                    {selectedIssue === "Other" && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </label>

                  <span className="text-xs text-gray-400">
                    {issueDescription.length}/1000
                  </span>
                </div>

                <textarea
                  id="issue-description"
                  value={issueDescription}
                  onChange={(e) => {
                    setIssueDescription(e.target.value);
                    setIssueError("");
                  }}
                  placeholder={
                    selectedIssue === "Other"
                      ? "Please explain what went wrong..."
                      : "Tell us more about the issue (optional)..."
                  }
                  maxLength={1000}
                  rows={4}
                  disabled={issueSubmitting}
                  className="w-full border border-gray-200 rounded-2xl p-4 text-sm text-gray-800 outline-none resize-none bg-gray-50 focus:bg-white focus:border-[#F47721] focus:ring-4 focus:ring-orange-100 transition disabled:opacity-60"
                />

                <p className="text-xs text-gray-400 mt-2">
                  {selectedIssue === "Other"
                    ? "Please provide details so our support team can understand your concern."
                    : "Adding more details is optional but can help us resolve your issue faster."}
                </p>
              </div>
{/* Mandatory Evidence Photo Upload */}
<div className="mt-6">
  <label
    htmlFor="issue-evidence"
    className="block text-sm font-semibold text-gray-800 mb-2"
  >
    Upload Evidence Photo <span className="text-red-500">*</span>
  </label>

  <p className="text-xs text-gray-500 mb-3">
    Please upload a photo showing the issue. JPG, PNG or WEBP.
    Maximum file size: 5 MB.
  </p>

  <input
    id="issue-evidence"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleEvidenceChange}
    disabled={issueSubmitting}
    className="block w-full text-sm text-gray-600
      file:mr-4 file:rounded-lg file:border-0
      file:bg-orange-50 file:px-4 file:py-2
      file:text-sm file:font-semibold file:text-orange-700
      hover:file:bg-orange-100"
  />

  {evidencePreview && (
    <div className="mt-4">
      <p className="text-sm font-medium text-gray-700 mb-2">
        Selected Evidence Photo
      </p>

      <img
        src={evidencePreview}
        alt="Evidence preview"
        className="h-40 w-40 rounded-lg object-cover border border-gray-200"
      />

      <button
        type="button"
        onClick={() => setEvidenceFile(null)}
        disabled={issueSubmitting}
        className="mt-2 block text-sm font-medium text-red-600 hover:text-red-700"
      >
        Remove Photo
      </button>
    </div>
  )}
</div>

              {/* ERROR MESSAGE */}
              {issueError && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {issueError}
                </div>
              )}

              {/* SUCCESS MESSAGE */}
              {issueMessage && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 font-semibold">
                  ✓ {issueMessage}
                </div>
              )}
            </div>

            {/* STICKY MODAL FOOTER */}
            <div className="shrink-0 border-t border-gray-100 bg-white px-5 sm:px-7 py-4 sm:py-5">
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={closeIssueModal}
                  disabled={issueSubmitting}
                  className="flex-1 px-5 py-3.5 rounded-xl border border-gray-200 text-[#082D50] font-bold text-sm hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSubmitIssue}
                  disabled={
                    !selectedIssue ||
                    issueSubmitting ||
                     !evidenceFile ||
                    (selectedIssue === "Other" && !issueDescription.trim())
                  }
                  className="flex-1 px-5 py-3.5 rounded-xl bg-[#F47721] hover:bg-[#df6818] text-white font-extrabold text-sm shadow-md shadow-orange-500/15 transition disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  {issueSubmitting
                    ? "Submitting..."
                    : issueMessage
                    ? "Submitted ✓"
                    : "Submit Issue →"}
                </button>
              </div>

              <p className="text-[11px] text-center text-gray-400 mt-3">
                Your feedback helps us improve your O-Kart experience.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderHistoryPage;
