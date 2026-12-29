import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface SavedAddress {
  _id: string;
  label: string;
  fullName: string;
  phone: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

const CheckoutPage = () => {
  const { cart, clearCart } = useCart();
  const navigate = useNavigate();

  // =====================================================
  // AUTHENTICATION
  // =====================================================

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please log in before placing an order.");
    }

    const token = await user.getIdToken();

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // =====================================================
  // DELIVERY DETAILS
  // =====================================================

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [isEmailFromAccount, setIsEmailFromAccount] = useState(false);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);

  // =====================================================
  // SELECT SAVED ADDRESS
  // =====================================================

  const selectSavedAddress = (savedAddress: SavedAddress) => {
    setSelectedAddressId(savedAddress._id);
    setFullName(savedAddress.fullName || "");
    setPhone(savedAddress.phone || "");

    setAddress(
      [savedAddress.houseNumber, savedAddress.street]
        .filter(Boolean)
        .join(", ")
    );

    setCity(savedAddress.city || "");
    setState(savedAddress.state || "");
    setPincode(savedAddress.pinCode || "");
  };

  // =====================================================
  // FETCH FIREBASE USER AND SAVED ADDRESSES
  // =====================================================

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setEmail("");
        setIsEmailFromAccount(false);
        setIsLoadingAddresses(false);
        return;
      }

      setEmail(user.email || "");
      setIsEmailFromAccount(Boolean(user.email));

      try {
        const token = await user.getIdToken();

        const response = await fetch(
          `${API_URL}/users/${user.uid}/addresses`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch addresses");
        }

        const addresses: SavedAddress[] = data.data || [];

        setSavedAddresses(addresses);

        const defaultAddress = addresses.find(
          (savedAddress) => savedAddress.isDefault
        );

        if (defaultAddress) {
          selectSavedAddress(defaultAddress);
        }
      } catch (error) {
        console.error("Error fetching saved addresses:", error);
      } finally {
        setIsLoadingAddresses(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // =====================================================
  // PAYMENT
  // =====================================================

  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [isProcessing, setIsProcessing] = useState(false);

  // =====================================================
  // ORDER TOTAL
  // These are display estimates only.
  // Backend independently calculates the final amount.
  // =====================================================

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const delivery = subtotal > 0 ? 50 : 0;
  const total = subtotal + delivery;

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  // =====================================================
  // EXPECTED DELIVERY
  // =====================================================

  const getExpectedDelivery = () => {
    const today = new Date();

    const minDate = new Date(today);
    minDate.setDate(minDate.getDate() + 2);

    const maxDate = new Date(today);
    maxDate.setDate(maxDate.getDate() + 4);

    const format = (date: Date) =>
      date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

    return `${format(minDate)} – ${format(maxDate)}`;
  };

  // =====================================================
  // LOAD RAZORPAY SCRIPT
  // =====================================================

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");

      script.src = "https://checkout.razorpay.com/v1/checkout.js";

      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  // =====================================================
  // VALIDATE DELIVERY DETAILS
  // =====================================================

  const validateDeliveryDetails = () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !pincode.trim()
    ) {
      alert("Please fill in all delivery details.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      alert("Please enter a valid email address.");
      return false;
    }

    if (phone.replace(/\D/g, "").length !== 10) {
      alert("Please enter a valid 10-digit phone number.");
      return false;
    }

    if (pincode.replace(/\D/g, "").length !== 6) {
      alert("Please enter a valid 6-digit pincode.");
      return false;
    }

    return true;
  };

  // =====================================================
  // CREATE ORDER IN MONGODB
  // Backend fetches trusted product prices.
  // =====================================================

  const saveOrder = async () => {
    const orderData = {
      customer: {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },

      deliveryAddress: {
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      },

      paymentMethod,

      items: cart.map((item) => ({
        id: String(item.id),
        quantity: item.quantity,
      })),
    };

    const response = await fetch(`${API_URL}/orders`, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify(orderData),
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.order?._id) {
      throw new Error(
        data.message || data.error || "Failed to create order."
      );
    }

    return data;
  };

  // =====================================================
  // NAVIGATE TO SUCCESS PAGE
  // =====================================================

  const goToSuccessPage = (orderId: string) => {
    clearCart();

    navigate("/order-success", {
      state: {
        orderId,
      },
    });
  };

  // =====================================================
  // MARK PAYMENT AS FAILED
  // =====================================================

  const markPaymentFailed = async (orderId: string) => {
    try {
      const response = await fetch(
        `${API_URL}/orders/${orderId}/payment-failed`,
        {
          method: "PATCH",
          headers: await getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Unable to update payment failure:", data);
      }
    } catch (error) {
      console.error("Payment failure update error:", error);
    }
  };

  // =====================================================
  // CASH ON DELIVERY
  // =====================================================

  const handleCODOrder = async () => {
    try {
      setIsProcessing(true);

      const data = await saveOrder();

      goToSuccessPage(data.order._id);
    } catch (error) {
      console.error("COD order error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to place order. Please try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // =====================================================
  // RAZORPAY PAYMENT
  // =====================================================

  const handleRazorpayPayment = async () => {
    let mongoOrderId = "";

    try {
      setIsProcessing(true);

      // STEP 1: Load Razorpay.

      const loaded = await loadRazorpayScript();

      if (!loaded) {
        throw new Error(
          "Razorpay failed to load. Please check your internet connection."
        );
      }

      // STEP 2: Get Razorpay Key ID.

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;

      if (!razorpayKey) {
        throw new Error(
          "Razorpay Key ID is missing. Please check your frontend .env file."
        );
      }

      // STEP 3: Create O-Kart order in MongoDB.

      const mongoOrderData = await saveOrder();

      mongoOrderId = mongoOrderData.order._id;

      console.log("O-Kart MongoDB Order ID:", mongoOrderId);

      // STEP 4: Create Razorpay order through backend.

      const paymentOrderResponse = await fetch(
        `${API_URL}/orders/create-payment-order`,
        {
          method: "POST",
          headers: await getAuthHeaders(),
          body: JSON.stringify({
            orderId: mongoOrderId,
          }),
        }
      );

      const paymentOrderData = await paymentOrderResponse.json();

      if (!paymentOrderResponse.ok || !paymentOrderData.order?.id) {
        throw new Error(
          paymentOrderData.message ||
            paymentOrderData.error ||
            "Unable to create Razorpay payment order."
        );
      }

      const razorpayOrder = paymentOrderData.order;

      console.log("Razorpay Order ID:", razorpayOrder.id);

      // STEP 5: Configure Razorpay checkout.

      const options = {
        key: razorpayKey,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || "INR",
        name: "O-Kart",
        description: "O-Kart Order Payment",
        order_id: razorpayOrder.id,

        prefill: {
          name: fullName,
          email,
          contact: phone,
        },

        notes: {
          address: `${address}, ${city}, ${state} - ${pincode}`,
          order_id: mongoOrderId,
        },

        theme: {
          color: "#E87924",
        },

        // STEP 6: Verify payment on backend.

        handler: async function (response: any) {
          try {
            console.log("Razorpay Payment Response:", response);

            const verifyResponse = await fetch(
              `${API_URL}/orders/verify-payment`,
              {
                method: "POST",
                headers: await getAuthHeaders(),
                body: JSON.stringify({
                  orderId: mongoOrderId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            console.log("Payment Verification Response:", verifyData);

            if (
              !verifyResponse.ok ||
              !verifyData.success ||
              !verifyData.order
            ) {
              throw new Error(
                verifyData.message || "Payment verification failed."
              );
            }

            console.log("Payment verified successfully.");

            goToSuccessPage(verifyData.order._id);
          } catch (error) {
            console.error("Payment verification error:", error);

            alert(
              error instanceof Error
                ? error.message
                : "Payment verification failed. Please contact support if money was deducted."
            );

            setIsProcessing(false);
          }
        },

        // STEP 7: Handle Razorpay modal close.

        modal: {
          ondismiss: async () => {
            console.log("Razorpay payment window closed.");

            if (mongoOrderId) {
              await markPaymentFailed(mongoOrderId);
            }

            setIsProcessing(false);
          },
        },
      };

      // STEP 8: Open Razorpay checkout.

      const razorpay = new window.Razorpay(options);

      // STEP 9: Handle payment failure.

      razorpay.on("payment.failed", async (response: any) => {
        console.error("Razorpay payment failed:", response);

        if (mongoOrderId) {
          await markPaymentFailed(mongoOrderId);
        }

        alert(
          response?.error?.description ||
            "Payment failed. Please try again."
        );

        setIsProcessing(false);
      });

      razorpay.open();
    } catch (error) {
      console.error("Razorpay payment error:", error);

      if (mongoOrderId) {
        await markPaymentFailed(mongoOrderId);
      }

      alert(
        error instanceof Error
          ? error.message
          : "Unable to start payment. Please try again."
      );

      setIsProcessing(false);
    }
  };

  // =====================================================
  // PLACE ORDER
  // =====================================================

  const handlePlaceOrder = async () => {
    if (!validateDeliveryDetails()) {
      return;
    }

    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    if (paymentMethod === "COD") {
      await handleCODOrder();
    } else {
      await handleRazorpayPayment();
    }
  };

  // =====================================================
  // REUSABLE INPUT STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm text-[#082D50] placeholder:text-gray-400 outline-none transition focus:border-[#E87924] focus:ring-2 focus:ring-orange-100";

  const sectionTitleClass =
    "text-xl font-bold tracking-tight text-[#082D50]";

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#F6F8FB] pb-12">

      {/* =================================================
          TOP HEADER
      ================================================= */}

      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">

          <button
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 text-sm font-semibold text-[#082D50] transition hover:text-[#E87924]"
          >
            <span className="text-lg">←</span>
            Back to Shopping
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold tracking-tight text-[#082D50]">
              O-KART
            </span>
            <span className="rounded-md bg-orange-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#C65E14]">
              Secure Checkout
            </span>
          </div>

          <div className="hidden items-center gap-2 text-xs font-medium text-gray-500 sm:flex">
            <span className="text-green-600">🔒</span>
            Secure shopping
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-10">

        {/* =================================================
            PAGE TITLE
        ================================================= */}

        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#E87924]">
            Almost there!
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#082D50] sm:text-4xl">
            Complete your order
          </h1>

          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Just a few details and your favourite treats will be on their way.
          </p>
        </div>

        {/* =================================================
            CHECKOUT PROGRESS
        ================================================= */}

        <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="grid grid-cols-3 gap-3">

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
                ✓
              </div>
              <div>
                <p className="text-xs font-bold text-green-700 sm:text-sm">
                  Cart
                </p>
                <p className="hidden text-xs text-gray-400 sm:block">
                  Items selected
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#082D50] text-sm font-bold text-white">
                2
              </div>
              <div>
                <p className="text-xs font-bold text-[#082D50] sm:text-sm">
                  Checkout
                </p>
                <p className="hidden text-xs text-gray-400 sm:block">
                  Delivery and payment
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-500">
                3
              </div>
              <div>
                <p className="text-xs font-bold text-gray-500 sm:text-sm">
                  Confirmation
                </p>
                <p className="hidden text-xs text-gray-400 sm:block">
                  Order placed
                </p>
              </div>
            </div>

          </div>

          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-2/3 rounded-full bg-[#E87924]" />
          </div>
        </div>

        {/* =================================================
            MAIN CHECKOUT LAYOUT
        ================================================= */}

        <div className="grid items-start gap-7 lg:grid-cols-[1.5fr_0.9fr]">

          {/* =================================================
              LEFT: DELIVERY AND PAYMENT
          ================================================= */}

          <div className="space-y-7">

            {/* DELIVERY CARD */}

            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">

              <div className="mb-7 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl">
                  📍
                </div>

                <div>
                  <h2 className={sectionTitleClass}>
                    Delivery Information
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Tell us where you would like your order delivered.
                  </p>
                </div>
              </div>

              {/* SAVED ADDRESSES */}

              {isLoadingAddresses && (
                <div className="mb-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                  Loading your saved addresses...
                </div>
              )}

              {!isLoadingAddresses && savedAddresses.length > 0 && (
                <div className="mb-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#082D50]">
                      Your saved addresses
                    </h3>

                    <span className="text-xs text-gray-400">
                      Select an address
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((savedAddress) => {
                      const isSelected =
                        selectedAddressId === savedAddress._id;

                      return (
                        <button
                          type="button"
                          key={savedAddress._id}
                          onClick={() => selectSavedAddress(savedAddress)}
                          className={`rounded-xl border p-4 text-left transition ${
                            isSelected
                              ? "border-[#E87924] bg-orange-50 ring-1 ring-[#E87924]"
                              : "border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-50/40"
                          }`}
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">
                                {savedAddress.label?.toLowerCase() === "home"
                                  ? "🏠"
                                  : savedAddress.label?.toLowerCase() === "work"
                                  ? "🏢"
                                  : "📍"}
                              </span>

                              <span className="text-sm font-bold text-[#082D50]">
                                {savedAddress.label || "Saved Address"}
                              </span>
                            </div>

                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                                isSelected
                                  ? "border-[#E87924] bg-[#E87924] text-white"
                                  : "border-gray-300 text-transparent"
                              }`}
                            >
                              ✓
                            </span>
                          </div>

                          {savedAddress.isDefault && (
                            <span className="mb-2 inline-block rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-green-700">
                              Default
                            </span>
                          )}

                          <p className="text-sm font-semibold text-gray-800">
                            {savedAddress.fullName}
                          </p>

                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            {savedAddress.houseNumber}
                            {savedAddress.street
                              ? `, ${savedAddress.street}`
                              : ""}
                            <br />
                            {savedAddress.city}, {savedAddress.state} -{" "}
                            {savedAddress.pinCode}
                          </p>

                          <p className="mt-2 text-xs text-gray-500">
                            Phone: {savedAddress.phone}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* DELIVERY FORM */}

              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#082D50]">
                  Delivery details
                </h3>

                <span className="text-xs text-gray-400">
                  * Required fields
                </span>
              </div>

              <div className="space-y-5">

                {/* NAME AND PHONE */}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-700">
                      Full name *
                    </label>

                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-700">
                      Phone number *
                    </label>

                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, ""))
                      }
                      maxLength={10}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* EMAIL */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-gray-700">
                    Email address *
                  </label>

                  <input
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    readOnly={isEmailFromAccount}
                    className={`${inputClass} ${
                      isEmailFromAccount
                        ? "cursor-not-allowed bg-gray-50 text-gray-500"
                        : ""
                    }`}
                  />

                  {isEmailFromAccount && (
                    <p className="mt-1.5 text-xs text-gray-400">
                      Your email is linked to your O-Kart account.
                    </p>
                  )}
                </div>

                {/* ADDRESS */}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-gray-700">
                    House number and street *
                  </label>

                  <textarea
                    placeholder="House / flat number, building, street, area"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                {/* CITY AND STATE */}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-700">
                      City *
                    </label>

                    <input
                      type="text"
                      placeholder="Enter city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-700">
                      State *
                    </label>

                    <input
                      type="text"
                      placeholder="Enter state"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* PINCODE */}

                <div className="sm:w-1/2">
                  <label className="mb-2 block text-xs font-semibold text-gray-700">
                    PIN code *
                  </label>

                  <input
                    type="text"
                    placeholder="6-digit PIN code"
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, ""))
                    }
                    maxLength={6}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* =================================================
                PAYMENT METHOD CARD
            ================================================= */}

            <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">

              <div className="mb-7 flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-2xl">
                  💳
                </div>

                <div>
                  <h2 className={sectionTitleClass}>
                    Payment Method
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Choose how you would like to pay.
                  </p>
                </div>
              </div>

              <div className="space-y-3">

                {/* COD */}

                <label
                  className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                    paymentMethod === "COD"
                      ? "border-[#E87924] bg-orange-50 ring-1 ring-[#E87924]"
                      : "border-gray-200 hover:border-orange-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-4 w-4 accent-[#E87924]"
                  />

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm">
                    💵
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#082D50]">
                      Cash on Delivery
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Pay when your order arrives.
                    </p>
                  </div>

                  {paymentMethod === "COD" && (
                    <span className="text-xs font-bold text-[#E87924]">
                      Selected
                    </span>
                  )}
                </label>

                {/* UPI */}

                <label
                  className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                    paymentMethod === "UPI"
                      ? "border-[#E87924] bg-orange-50 ring-1 ring-[#E87924]"
                      : "border-gray-200 hover:border-orange-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="UPI"
                    checked={paymentMethod === "UPI"}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-4 w-4 accent-[#E87924]"
                  />

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm">
                    📱
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#082D50]">
                      UPI
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Google Pay, PhonePe, Paytm and more.
                    </p>
                  </div>

                  {paymentMethod === "UPI" && (
                    <span className="text-xs font-bold text-[#E87924]">
                      Selected
                    </span>
                  )}
                </label>

                {/* CARD */}

                <label
                  className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                    paymentMethod === "CARD"
                      ? "border-[#E87924] bg-orange-50 ring-1 ring-[#E87924]"
                      : "border-gray-200 hover:border-orange-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="CARD"
                    checked={paymentMethod === "CARD"}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-4 w-4 accent-[#E87924]"
                  />

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm">
                    💳
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#082D50]">
                      Credit / Debit Card
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Visa, Mastercard and other supported cards.
                    </p>
                  </div>

                  {paymentMethod === "CARD" && (
                    <span className="text-xs font-bold text-[#E87924]">
                      Selected
                    </span>
                  )}
                </label>
              </div>

              {/* RAZORPAY MESSAGE */}

              {paymentMethod !== "COD" && (
                <div className="mt-5 flex gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4">
                  <span className="text-xl">🔐</span>

                  <div>
                    <p className="text-sm font-bold text-[#082D50]">
                      Secure online payment
                    </p>

                    <p className="mt-1 text-xs leading-5 text-gray-600">
                      Your payment will be completed through Razorpay's secure
                      checkout. You can select the available payment option
                      there.
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* =================================================
              RIGHT: ORDER SUMMARY
          ================================================= */}

          <aside className="lg:sticky lg:top-6">
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

              {/* SUMMARY HEADER */}

              <div className="bg-[#082D50] p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">
                      Your purchase
                    </p>

                    <h2 className="mt-2 text-2xl font-bold">
                      Order Summary
                    </h2>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-2xl">
                    🛒
                  </div>
                </div>

                <p className="mt-3 text-sm text-blue-100">
                  {cart.length} {cart.length === 1 ? "product" : "products"} in
                  your cart
                </p>
              </div>

              <div className="p-5 sm:p-6">

                {/* EMPTY CART */}

                {cart.length === 0 ? (
                  <div className="py-8 text-center">
                    <div className="mb-3 text-5xl">🛒</div>

                    <h3 className="font-bold text-[#082D50]">
                      Your cart is empty
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      Add some delicious treats before checking out.
                    </p>

                    <button
                      onClick={() => navigate("/home")}
                      className="mt-5 rounded-xl bg-[#E87924] px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  <>
                    {/* PRODUCTS */}

                    <div className="space-y-4">
                      {cart.map((item) => (
                        <div
                          key={item.id}
                          className="flex gap-3 border-b border-gray-100 pb-4 last:border-0"
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-[#F8F7F4]">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-3xl">
                                🍬
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-sm font-bold text-[#082D50]">
                              {item.name}
                            </h3>

                            <p className="mt-2 text-xs text-gray-500">
                              {formatPrice(item.price)} × {item.quantity}
                            </p>

                            <p className="mt-1 text-sm font-bold text-[#E87924]">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* DELIVERY ESTIMATE */}

                    <div className="my-5 flex items-center gap-3 rounded-xl bg-green-50 p-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xl">
                        🚚
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-500">
                          Estimated delivery
                        </p>

                        <p className="mt-1 text-sm font-bold text-green-700">
                          {getExpectedDelivery()}
                        </p>
                      </div>
                    </div>

                    {/* PRICE BREAKDOWN */}

                    <div className="space-y-3 border-t border-gray-100 pt-5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          Subtotal
                        </span>

                        <span className="font-semibold text-gray-800">
                          {formatPrice(subtotal)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          Delivery charges
                        </span>

                        <span className="font-semibold text-gray-800">
                          {formatPrice(delivery)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-dashed border-gray-200 pt-4">
                        <div>
                          <p className="text-base font-bold text-[#082D50]">
                            Total amount
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            Including delivery charges
                          </p>
                        </div>

                        <p className="text-2xl font-extrabold text-[#E87924]">
                          {formatPrice(total)}
                        </p>
                      </div>
                    </div>

                    {/* PLACE ORDER BUTTON */}

                    <button
                      onClick={handlePlaceOrder}
                      disabled={isProcessing || cart.length === 0}
                      className={`mt-7 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-bold text-white shadow-lg transition ${
                        isProcessing || cart.length === 0
                          ? "cursor-not-allowed bg-gray-400 shadow-none"
                          : "bg-[#E87924] shadow-orange-200 hover:-translate-y-0.5 hover:bg-[#D66B1D] hover:shadow-xl"
                      }`}
                    >
                      {isProcessing ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                          {paymentMethod === "COD"
                            ? "Placing your order..."
                            : "Processing secure payment..."}
                        </>
                      ) : (
                        <>
                          {paymentMethod === "COD"
                            ? `Place Order • ${formatPrice(total)}`
                            : `Pay Now • ${formatPrice(total)}`}

                          <span className="text-lg">→</span>
                        </>
                      )}
                    </button>

                    {/* SECURITY MESSAGE */}

                    <div className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-gray-400">
                      <span>🔒</span>
                      <span>Your order details are securely processed.</span>
                    </div>

                    <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4 text-center">
                      <p className="text-xs font-semibold text-[#082D50]">
                        Made with care, delivered with love.
                      </p>

                      <p className="mt-1 text-[11px] text-gray-400">
                        From Their Origin, To Your Doorstep.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </section>
          </aside>
        </div>

        {/* =================================================
            BOTTOM TRUST MESSAGE
        ================================================= */}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border border-gray-100 bg-white px-5 py-5 text-xs font-medium text-gray-500 shadow-sm">
          <span className="flex items-center gap-2">
            <span className="text-green-600">✓</span>
            Carefully packed products
          </span>

          <span className="flex items-center gap-2">
            <span className="text-green-600">✓</span>
            Secure checkout
          </span>

          <span className="flex items-center gap-2">
            <span className="text-green-600">✓</span>
            Order tracking
          </span>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;