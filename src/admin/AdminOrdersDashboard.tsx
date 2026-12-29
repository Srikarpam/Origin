
import { useCallback, useEffect, useMemo, useState } from "react";
import { auth } from "../lib/firebase";

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";
import { products } from "../data/products";
interface OrderItem {
  id: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
}

interface Order {
  _id: string;
  userId: string;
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
  paymentStatus: string;
  subtotal: number;
  delivery: number;
  total: number;
  status: string;
  createdAt: string;
}
interface Analytics {
  totalOrders: number;
  paidRevenue: number;
  statusCounts: {
    _id: string;
    count: number;
  }[];
  dailyRevenue: {
    _id: string;
    revenue: number;
  }[];
  monthlyRevenue: {
    _id: string;
    revenue: number;
  }[];
  paymentMethods: {
    _id: string;
    count: number;
  }[];
  topProducts: {
    _id: string;
    name: string;
    image?: string;
    quantitySold: number;
    revenue: number;
  }[];
}
const STATUS_OPTIONS = [
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function AdminOrdersDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
const [analyticsLoading, setAnalyticsLoading] = useState(true);
const [analyticsError, setAnalyticsError] = useState("");
const [revenuePeriod, setRevenuePeriod] = useState<"daily" | "monthly">("daily");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingOrder, setUpdatingOrder] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please log in as an administrator.");
      }

      const token = await user.getIdToken();

      // This endpoint will be added to orderRoutes.js in Step 2.
      const response = await fetch(`${API_URL}/orders/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to fetch orders.");
      }

      setOrders(result.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);
  const fetchAnalytics = useCallback(async () => {
  try {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in as an administrator.");
    }

    const token = await user.getIdToken();

    const response = await fetch(
      `${API_URL}/orders/admin/analytics`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Unable to fetch analytics."
      );
    }

    setAnalytics(result.analytics);
  } catch (err) {
    setAnalyticsError(
      err instanceof Error
        ? err.message
        : "Failed to load analytics."
    );
  } finally {
    setAnalyticsLoading(false);
  }
}, []);

  useEffect(() => {
    fetchOrders();
    fetchAnalytics();
  }, [fetchOrders, fetchAnalytics]);

  const stats = useMemo(() => {
    return {
      totalOrders: orders.length,
      totalRevenue: orders
        .filter((order) => order.paymentStatus === "Paid")
        .reduce((sum, order) => sum + order.total, 0),
      pendingOrders: orders.filter(
        (order) => order.status === "Placed"
      ).length,
      shippedOrders: orders.filter(
        (order) =>
          order.status === "Shipped" ||
          order.status === "Out for Delivery"
      ).length,
      deliveredOrders: orders.filter(
        (order) => order.status === "Delivered"
      ).length,
      cancelledOrders: orders.filter(
        (order) => order.status === "Cancelled"
      ).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        order._id.toLowerCase().includes(searchText) ||
        order.customer.fullName.toLowerCase().includes(searchText) ||
        order.customer.email.toLowerCase().includes(searchText) ||
        order.customer.phone.includes(searchText);

      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const updateOrderStatus = async (
    orderId: string,
    status: string
  ) => {
    try {
      setUpdatingOrder(orderId);

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please log in again.");
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to update order status."
        );
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId ? result.order : order
        )
      );

      alert("Order status updated successfully!");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Status update failed."
      );
    } finally {
      setUpdatingOrder("");
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-700";
      case "Shipped":
        return "bg-blue-100 text-blue-700";
      case "Out for Delivery":
        return "bg-orange-100 text-orange-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      case "Payment Failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const statCards = [
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: "📦",
    },
    {
      title: "Paid Revenue",
      value: formatCurrency(stats.totalRevenue),
      icon: "💰",
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders,
      icon: "⏳",
    },
    {
      title: "Shipped / In Transit",
      value: stats.shippedOrders,
      icon: "🚚",
    },
    {
      title: "Delivered",
      value: stats.deliveredOrders,
      icon: "✅",
    },
    {
      title: "Cancelled",
      value: stats.cancelledOrders,
      icon: "❌",
    },
    
  ];
const revenueData =
  revenuePeriod === "daily"
    ? analytics?.dailyRevenue || []
    : analytics?.monthlyRevenue || [];

const maxRevenue = Math.max(
  ...revenueData.map((item) => item.revenue),
  1
);

const statusData = analytics?.statusCounts || [];
const paymentData = analytics?.paymentMethods || [];
const productsData = (analytics?.topProducts || [])
  .map((item) => {
    const currentProduct = products.find(
      (product) => product.id === item._id
    );

    if (!currentProduct) {
      return null;
    }

    return {
      ...item,
      name: currentProduct.name,
      image: currentProduct.image,
    };
  })
  .filter((item): item is NonNullable<typeof item> => item !== null);

const statusTotal = statusData.reduce(
  (sum, item) => sum + item.count,
  0
);

const paymentTotal = paymentData.reduce(
  (sum, item) => sum + item.count,
  0
);

const statusColors: Record<string, string> = {
  Placed: "#F47721",
  Shipped: "#2563EB",
  "Out for Delivery": "#8B5CF6",
  Delivered: "#16A34A",
  Cancelled: "#EF4444",
  "Payment Failed": "#991B1B",
};

const paymentColors: Record<string, string> = {
  COD: "#F47721",
  UPI: "#2563EB",
  CARD: "#16A34A",
};

const statusGradient = (() => {
  if (statusTotal === 0) return "#E5E7EB";

  let current = 0;

  const segments = statusData.map((item) => {
    const start = current;
    current += (item.count / statusTotal) * 100;

    return `${statusColors[item._id] || "#94A3B8"} ${start}% ${current}%`;
  });

  return `conic-gradient(${segments.join(", ")})`;
})();

const paymentGradient = (() => {
  if (paymentTotal === 0) return "#E5E7EB";

  let current = 0;

  const segments = paymentData.map((item) => {
    const start = current;
    current += (item.count / paymentTotal) * 100;

    return `${paymentColors[item._id] || "#94A3B8"} ${start}% ${current}%`;
  });

  return `conic-gradient(${segments.join(", ")})`;
})();
  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#F47721]">
              O-Kart Administration
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#0B3154] md:text-3xl">
              Orders Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor orders, payments and deliveries.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            className="rounded-lg bg-[#0B3154] px-5 py-2.5 font-medium text-white transition hover:bg-[#16466F] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "↻ Refresh Orders"}
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>
                <span className="text-2xl">{card.icon}</span>
              </div>

              <h2 className="mt-3 text-2xl font-bold text-[#0B3154]">
                {card.value}
              </h2>
            </div>
          ))}
        </div>

{/* Analytics Section */}
<div className="mb-8 space-y-6">

  {analyticsLoading ? (
    <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
      Loading sales analytics...
    </div>
  ) : analyticsError ? (
    <div className="rounded-xl bg-red-50 p-5 text-center text-red-700">
      <p>{analyticsError}</p>
      <button
        onClick={fetchAnalytics}
        className="mt-3 rounded-lg bg-[#0B3154] px-4 py-2 text-white"
      >
        Retry Analytics
      </button>
    </div>
  ) : analytics ? (
    <>
      {/* Revenue Chart */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#0B3154]">
              Revenue Overview
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Paid revenue over time
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setRevenuePeriod("daily")}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                revenuePeriod === "daily"
                  ? "bg-[#0B3154] text-white"
                  : "border border-gray-300 text-gray-600"
              }`}
            >
              Last 7 Days
            </button>

            <button
              onClick={() => setRevenuePeriod("monthly")}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                revenuePeriod === "monthly"
                  ? "bg-[#0B3154] text-white"
                  : "border border-gray-300 text-gray-600"
              }`}
            >
              Last 6 Months
            </button>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-2xl font-bold text-[#0B3154]">
            {formatCurrency(analytics.paidRevenue)}
          </p>
          <p className="text-xs text-gray-500">
            Total paid revenue across all orders
          </p>
        </div>

        {revenueData.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            No paid revenue data available for this period.
          </div>
        ) : (
          <div className="flex h-64 items-end gap-3 overflow-x-auto border-b border-gray-200 px-2 pt-5">
            {revenueData.map((item) => {
              const height = Math.max(
                (item.revenue / maxRevenue) * 100,
                3
              );

              const label =
                revenuePeriod === "daily"
                  ? new Date(`${item._id}T12:00:00`).toLocaleDateString(
                      "en-IN",
                      { day: "numeric", month: "short" }
                    )
                  : new Date(`${item._id}-01T12:00:00`).toLocaleDateString(
                      "en-IN",
                      { month: "short", year: "2-digit" }
                    );

              return (
                <div
                  key={item._id}
                  className="flex h-full min-w-[45px] flex-1 flex-col items-center justify-end gap-2"
                  title={`${label}: ${formatCurrency(item.revenue)}`}
                >
                  <span className="whitespace-nowrap text-[10px] text-gray-500">
                    {formatCurrency(item.revenue)}
                  </span>

                  <div
                    className="w-full max-w-[48px] rounded-t-md bg-[#F47721] transition-all hover:bg-[#0B3154]"
                    style={{ height: `${height}%` }}
                  />

                  <span className="whitespace-nowrap text-[10px] text-gray-500">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Status and Payment Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Order Status Doughnut */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-bold text-[#0B3154]">
            Order Status
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Distribution of all customer orders
          </p>

          <div className="flex flex-col items-center gap-6 py-6 sm:flex-row sm:justify-around">
            <div
              className="relative h-44 w-44 shrink-0 rounded-full"
              style={{ background: statusGradient }}
            >
              <div className="absolute inset-[25%] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold text-[#0B3154]">
                  {statusTotal}
                </span>
                <span className="text-xs text-gray-500">
                  Orders
                </span>
              </div>
            </div>

            <div className="w-full space-y-3">
              {statusData.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor:
                          statusColors[item._id] || "#94A3B8",
                      }}
                    />
                    <span className="text-gray-600">
                      {item._id}
                    </span>
                  </div>

                  <span className="font-semibold text-[#0B3154]">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment Methods Doughnut */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-bold text-[#0B3154]">
            Payment Methods
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Customer payment method distribution
          </p>

          <div className="flex flex-col items-center gap-6 py-6 sm:flex-row sm:justify-around">
            <div
              className="relative h-44 w-44 shrink-0 rounded-full"
              style={{ background: paymentGradient }}
            >
              <div className="absolute inset-[25%] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold text-[#0B3154]">
                  {paymentTotal}
                </span>
                <span className="text-xs text-gray-500">
                  Payments
                </span>
              </div>
            </div>

            <div className="w-full space-y-3">
              {paymentData.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor:
                          paymentColors[item._id] || "#94A3B8",
                      }}
                    />
                    <span className="text-gray-600">
                      {item._id}
                    </span>
                  </div>

                  <span className="font-semibold text-[#0B3154]">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-[#0B3154]">
          Top 5 Best-Selling Products
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Products ranked by quantity sold
        </p>

        {productsData.length === 0 ? (
          <p className="py-10 text-center text-gray-400">
            No product sales data available.
          </p>
        ) : (
          <div className="mt-5 space-y-5">
            {productsData.map((product, index) => {
              const maxQuantity = Math.max(
                ...productsData.map((item) => item.quantitySold),
                1
              );

              return (
                <div
                  key={product._id}
                  className="flex items-center gap-4"
                >
                  <span className="w-6 font-bold text-[#F47721]">
                    {index + 1}
                  </span>

                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
                      📦
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap justify-between gap-2">
                      <span className="truncate font-semibold text-gray-800">
                        {product.name}
                      </span>
                      <span className="text-sm font-semibold text-[#0B3154]">
                        {product.quantitySold} sold
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-[#F47721]"
                        style={{
                          width: `${
                            (product.quantitySold / maxQuantity) * 100
                          }%`,
                        }}
                      />
                    </div>

                    <p className="mt-1 text-xs text-gray-500">
                      Product revenue: {formatCurrency(product.revenue)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  ) : null}
</div>

        {/* Orders section */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#0B3154]">
                All Orders
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredOrders.length} orders found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                placeholder="Search order, customer, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-[#F47721]"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-[#F47721]"
              >
                <option value="All">All Statuses</option>
                <option value="Placed">Placed</option>
                <option value="Shipped">Shipped</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Payment Failed">Payment Failed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-gray-500">
              Loading orders...
            </div>
          ) : error ? (
            <div className="rounded-lg bg-red-50 p-5 text-center">
              <p className="font-medium text-red-700">{error}</p>
              <button
                onClick={fetchOrders}
                className="mt-3 rounded-lg bg-[#0B3154] px-4 py-2 text-white"
              >
                Try Again
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              No orders found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-gray-500">
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Update Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order._id}
                      className="border-b last:border-0 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 font-medium text-[#0B3154]">
                        #{order._id.slice(-8).toUpperCase()}
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-800">
                          {order.customer.fullName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.customer.email}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.customer.phone}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="px-4 py-4 font-semibold text-gray-800">
                        {formatCurrency(order.total)}
                      </td>

                      <td className="px-4 py-4">
                        <p>{order.paymentMethod}</p>
                        <span className="text-xs text-gray-500">
                          {order.paymentStatus}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {order.status === "Cancelled" ||
                        order.status === "Delivered" ||
                        order.status === "Payment Failed" ? (
                          <span className="text-xs text-gray-400">
                            No updates available
                          </span>
                        ) : (
                          <select
                            value=""
                            disabled={updatingOrder === order._id}
                            onChange={(e) => {
                              if (e.target.value) {
                                updateOrderStatus(
                                  order._id,
                                  e.target.value
                                );
                              }
                            }}
                            className="max-w-[170px] rounded-lg border border-gray-300 px-2 py-2 text-xs outline-none focus:border-[#F47721] disabled:opacity-50"
                          >
                            <option value="">
                              {updatingOrder === order._id
                                ? "Updating..."
                                : "Change status"}
                            </option>

                            {STATUS_OPTIONS.filter(
                              (status) => status !== order.status
                            ).map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminOrdersDashboard;
