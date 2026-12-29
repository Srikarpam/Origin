
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import okartLogo from "../assets/images/okart-logo-transparent.png";
interface OrderItem {
  id: string;
  name: string;
  image?: string;
  quantity: number;
  price: number;
}

interface OrderData {
  _id?: string;
  id?: string;
  orderId?: string;
  customer?: {
    fullName?: string;
    email?: string;
    phone?: string;
  };
  deliveryAddress?: {
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items?: OrderItem[];
  subtotal?: number;
  delivery?: number;
  total?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  status?: string;
  createdAt?: string;
}

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

const formatPrice = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const OrderSuccessPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    const fetchConfirmedOrder = async () => {
      try {
        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please sign in to view your order.");
        }

        const token = await user.getIdToken();

        // The checkout page should pass the saved MongoDB order ID.
        const navigationState = location.state as
          | (OrderData & { order?: OrderData })
          | null;

        const orderId =
          navigationState?.orderId ||
          navigationState?._id ||
          navigationState?.id ||
          navigationState?.order?._id ||
          navigationState?.order?.orderId;

        if (!orderId) {
          throw new Error(
            "Order reference not found. Please check your order history."
          );
        }

        // Fetch the customer's saved orders from the backend.
        const response = await fetch(`${API_URL}/orders`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to retrieve your confirmed order.");
        }

        const result = await response.json();

        // Supports either an array response or { orders: [...] }.
        const orders: OrderData[] = Array.isArray(result)
          ? result
          : Array.isArray(result.orders)
          ? result.orders
          : [];

        const confirmedOrder = orders.find(
          (item) =>
            String(item._id) === String(orderId) ||
            String(item.orderId) === String(orderId) ||
            String(item.id) === String(orderId)
        );

        if (!confirmedOrder) {
          throw new Error(
            "We couldn't find this order in your saved orders."
          );
        }

        if (isActive) {
          setOrder(confirmedOrder);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading your order."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchConfirmedOrder();

    return () => {
      isActive = false;
    };
  }, [location.state]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500" />
          <p className="mt-5 text-gray-600 font-medium">
            Confirming your O-Kart order...
          </p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="text-5xl">📦</div>
          <h1 className="mt-5 text-2xl font-bold text-gray-900">
            Order details unavailable
          </h1>
          <p className="mt-3 text-gray-600">
            {error || "We couldn't load your order details."}
          </p>
          <button
            onClick={() => navigate("/home")}
            className="mt-7 rounded-xl bg-orange-500 px-7 py-3 font-semibold text-white transition hover:bg-orange-600"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  const isPaid = order.paymentStatus === "Paid";
  const isCOD = order.paymentMethod === "COD";

  return (
    <div className="min-h-screen bg-[#FFF9F3] px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">

        {/* Success banner */}
        <section className="relative overflow-hidden rounded-3xl bg-white px-6 py-10 text-center shadow-sm sm:px-12 sm:py-14">
          <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-orange-100/70" />
          <div className="absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-green-50" />

          <div className="relative">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-white p-2 shadow-lg ring-4 ring-orange-50">
  <img
    src={okartLogo}
    alt="O-Kart Logo"
    className="h-full w-full rounded-full object-contain"
  />
</div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.25em] text-orange-500">
              Thank you for choosing O-Kart
            </p>

            <h1 className="mt-3 text-3xl font-extrabold text-gray-900 sm:text-5xl">
              Your order is confirmed!
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-gray-500 sm:text-lg">
              We’re preparing something delicious for you.
              Thank you for supporting the traditional taste of Atreyapuram.
            </p>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-green-50 px-5 py-2.5 text-sm font-semibold text-green-700">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              Order {order.status || "Placed"}
            </div>
          </div>
        </section>

        {/* Order ID and payment */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Order reference</p>
            <p className="mt-2 break-all text-lg font-bold text-gray-900">
              {order._id || order.orderId || order.id}
            </p>
          </div>

          <div className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Payment status</p>
            <p
              className={`mt-2 text-lg font-bold ${
                isPaid ? "text-green-600" : "text-orange-600"
              }`}
            >
              {order.paymentStatus || (isCOD ? "Pending" : "Processing")}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {isCOD
                ? "Pay when your order is delivered."
                : `Payment method: ${order.paymentMethod || "Online"}`}
            </p>
          </div>
        </section>

        {/* Main order details */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">

          {/* Delivery information */}
          <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-xl">
                📍
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Delivery details
                </h2>
                <p className="text-sm text-gray-500">
                  Your order will be delivered here
                </p>
              </div>
            </div>

            <div className="mt-7 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Customer
                </p>
                <p className="mt-1 font-semibold text-gray-900">
                  {order.customer?.fullName || "Customer"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Email
                </p>
                <p className="mt-1 break-all font-medium text-gray-700">
                  {order.customer?.email || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Phone
                </p>
                <p className="mt-1 font-medium text-gray-700">
                  {order.customer?.phone || "-"}
                </p>
              </div>

              <div className="border-t border-dashed border-gray-200 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Shipping address
                </p>
                <p className="mt-2 font-semibold text-gray-900">
                  {order.deliveryAddress?.address || "-"}
                </p>
                <p className="mt-1 leading-6 text-gray-600">
                  {order.deliveryAddress?.city || ""}
                  {order.deliveryAddress?.city &&
                  order.deliveryAddress?.state
                    ? ", "
                    : ""}
                  {order.deliveryAddress?.state || ""}
                  {order.deliveryAddress?.pincode
                    ? ` - ${order.deliveryAddress.pincode}`
                    : ""}
                </p>
              </div>
            </div>
          </section>

          {/* Order summary */}
          <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8 lg:col-span-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Your order
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {order.items?.length || 0} product type(s)
                </p>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-600">
                O-KART
              </span>
            </div>

            <div className="mt-6 divide-y divide-gray-100">
              {order.items?.map((item, index) => (
                <div
                  key={`${item.id}-${index}`}
                  className="flex items-center gap-4 py-5 first:pt-0 last:pb-2"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-20 w-20 rounded-2xl border border-gray-100 bg-orange-50 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-50 text-3xl">
                      🍬
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-gray-900">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Quantity: {item.quantity}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {formatPrice(item.price)} each
                    </p>
                  </div>

                  <p className="whitespace-nowrap font-bold text-gray-900">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-3 border-t border-dashed border-gray-200 pt-5">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">
                  {formatPrice(order.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm text-gray-600">
                <span>Delivery charges</span>
                <span className="font-semibold text-gray-900">
                  {order.delivery === 0
                    ? "FREE"
                    : formatPrice(order.delivery)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="text-lg font-extrabold text-gray-900">
                  Total paid / payable
                </span>
                <span className="text-2xl font-extrabold text-orange-600">
                  {formatPrice(order.total)}
                </span>
              </div>

              <p className="pt-1 text-xs text-gray-400">
                Prices shown are from your saved O-Kart order.
              </p>
            </div>
          </section>
        </div>

        {/* Footer message */}
        <section className="mt-6 rounded-3xl bg-[#082D50] px-6 py-9 text-center text-white sm:px-10">
          <p className="text-3xl">❤️</p>
          <h2 className="mt-3 text-2xl font-bold">
            A little tradition, delivered with love.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-blue-100">
            From their origin, to your doorstep. Thank you for being part
            of the O-Kart journey and supporting authentic traditional
            flavours.
          </p>
          <button
            onClick={() => navigate("/home")}
            className="mt-7 rounded-xl bg-orange-500 px-8 py-3.5 font-bold text-white shadow-lg transition hover:bg-orange-600"
          >
            Continue Shopping →
          </button>
        </section>

        <p className="mt-6 text-center text-xs text-gray-400">
          Thank you for shopping with O-Kart.
        </p>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
