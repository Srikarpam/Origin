
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import Navbar from "../component/HomePage/Navbar";

const addressTypes = [
  { value: "Home", icon: "🏠", description: "Your home" },
  { value: "Work", icon: "💼", description: "Office address" },
  { value: "Family", icon: "👨‍👩‍👧", description: "Family home" },
  { value: "Friend", icon: "🤝", description: "Friend's place" },
  { value: "Other", icon: "📍", description: "Other location" },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-[#082D50] placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-[#F58220] focus:bg-white focus:ring-4 focus:ring-orange-100";

const AddAddressPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    houseNumber: "",
    street: "",
    city: "",
    state: "",
    pinCode: "",
    isDefault: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const user = auth.currentUser;

    if (!user) {
      setError("Please log in to add an address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!/^\d{6}$/.test(formData.pinCode)) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `https://okart-backend-li2v.onrender.com/api/users/${user.uid}/addresses`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save address");
      }

      navigate("/saved-addresses");
    } catch (error) {
      console.error("Error saving address:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to save address. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-gray-800">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">

        {/* Breadcrumb */}
        <div className="mb-7 flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="text-gray-500 transition hover:text-[#F58220]"
          >
            My Profile
          </button>

          <span className="text-gray-300">/</span>

          <button
            type="button"
            onClick={() => navigate("/saved-addresses")}
            className="text-gray-500 transition hover:text-[#F58220]"
          >
            Saved Addresses
          </button>

          <span className="text-gray-300">/</span>

          <span className="font-semibold text-[#082D50]">
            Add New Address
          </span>
        </div>

        {/* Page Heading */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#E66F12]">
              <span>📦</span>
              DELIVERY DETAILS
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#082D50] sm:text-4xl">
              Add New Address
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
              Where should we deliver your favourite treats?
              Add your address details below.
            </p>
          </div>

          <div className="hidden h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-3xl sm:flex">
            🏠
          </div>
        </div>

        {/* Form Card */}
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_12px_45px_rgba(8,45,80,0.06)]">

          {/* Card Header */}
          <div className="border-b border-gray-100 bg-gradient-to-r from-[#082D50] to-[#10436C] px-6 py-6 sm:px-9">
            <h2 className="text-xl font-bold text-white">
              Delivery Address Information
            </h2>

            <p className="mt-1 text-sm text-blue-100">
              Please provide accurate details for a smooth delivery.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 p-5 sm:p-9">

            {/* Address Type */}
            <section>
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#082D50]">
                  Address Type
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Choose a label to identify this address.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {addressTypes.map((type) => {
                  const selected = formData.label === type.value;

                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          label: type.value,
                        }))
                      }
                      className={`group rounded-2xl border p-4 text-left transition-all duration-200 ${
                        selected
                          ? "border-[#F58220] bg-orange-50 shadow-sm ring-2 ring-orange-100"
                          : "border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-50/50"
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-2xl">
                          {type.icon}
                        </span>

                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                            selected
                              ? "border-[#F58220] bg-[#F58220] text-white"
                              : "border-gray-300 text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                      </div>

                      <p className={`text-sm font-bold ${
                        selected ? "text-[#E66F12]" : "text-[#082D50]"
                      }`}>
                        {type.value}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {type.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Personal Details */}
            <section>
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-lg">
                  👤
                </div>

                <div>
                  <h3 className="font-bold text-[#082D50]">
                    Personal Details
                  </h3>

                  <p className="text-xs text-gray-500">
                    Who should receive the delivery?
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="fullName"
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    autoComplete="name"
                    maxLength={80}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Phone Number <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={(e) => {
                      const value = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10);

                      setFormData((prev) => ({
                        ...prev,
                        phone: value,
                      }));
                    }}
                    placeholder="10-digit mobile number"
                    autoComplete="tel"
                    inputMode="numeric"
                    className={inputClass}
                    required
                  />

                  <p className="mt-1.5 text-xs text-gray-400">
                    Enter your 10-digit mobile number.
                  </p>
                </div>

              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Address Details */}
            <section>
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-lg">
                  📍
                </div>

                <div>
                  <h3 className="font-bold text-[#082D50]">
                    Delivery Location
                  </h3>

                  <p className="text-xs text-gray-500">
                    Enter the complete address for delivery.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label
                    htmlFor="houseNumber"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    House / Flat Number <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="houseNumber"
                    type="text"
                    name="houseNumber"
                    value={formData.houseNumber}
                    onChange={handleChange}
                    placeholder="e.g. Flat 302, Building A"
                    autoComplete="address-line1"
                    maxLength={120}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="street"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Street / Area <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="street"
                    type="text"
                    name="street"
                    value={formData.street}
                    onChange={handleChange}
                    placeholder="Enter street or area"
                    autoComplete="address-line2"
                    maxLength={150}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="city"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    City <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="city"
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    autoComplete="address-level2"
                    maxLength={80}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="state"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    State <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="state"
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    autoComplete="address-level1"
                    maxLength={80}
                    className={inputClass}
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="pinCode"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    PIN Code <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="pinCode"
                    type="text"
                    name="pinCode"
                    value={formData.pinCode}
                    onChange={(e) => {
                      const value = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6);

                      setFormData((prev) => ({
                        ...prev,
                        pinCode: value,
                      }));
                    }}
                    placeholder="Enter 6-digit PIN code"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    maxLength={6}
                    className={inputClass}
                    required
                  />

                  <p className="mt-1.5 text-xs text-gray-400">
                    Enter the PIN code for your delivery area.
                  </p>
                </div>

              </div>
            </section>

            <div className="border-t border-gray-100" />

            {/* Default Address */}
            <section>
              <label className="flex cursor-pointer items-start gap-4 rounded-2xl border border-orange-100 bg-orange-50/60 p-4 transition hover:bg-orange-50 sm:p-5">
                <input
                  type="checkbox"
                  name="isDefault"
                  checked={formData.isDefault}
                  onChange={handleChange}
                  className="mt-1 h-5 w-5 cursor-pointer accent-[#F58220]"
                />

                <span className="flex-1">
                  <span className="block text-sm font-bold text-[#082D50]">
                    Set as default address
                  </span>

                  <span className="mt-1 block text-xs leading-5 text-gray-500">
                    Use this address as your preferred delivery
                    address for future orders.
                  </span>
                </span>

                <span className="text-xl">⭐</span>
              </label>
            </section>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <span>⚠️</span>
                <p>{error}</p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() => navigate("/saved-addresses")}
                disabled={loading}
                className="rounded-xl border border-gray-200 px-6 py-3.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#F58220] px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#E66F12] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving Address...
                  </>
                ) : (
                  <>
                    Save Address
                    <span>→</span>
                  </>
                )}
              </button>

            </div>

          </form>
        </div>

        {/* Footer Note */}
        <p className="mt-6 text-center text-xs text-gray-400">
          Your address details will be used only for order delivery.
          Thank you for shopping with O-Kart!
        </p>

      </main>
    </div>
  );
};

export default AddAddressPage;
