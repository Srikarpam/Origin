
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import Navbar from "../component/HomePage/Navbar";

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

const addressIcons: Record<string, string> = {
  Home: "🏠",
  Work: "💼",
  Family: "👨‍👩‍👧",
  Friend: "🤝",
  Other: "📍",
};

const SavedAddressesPage = () => {
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const user = auth.currentUser;

        if (!user) {
          setError("Please log in to view your saved addresses.");
          return;
        }

        const response = await fetch(
          `https://okart-backend-li2v.onrender.com/api/users/${user.uid}/addresses`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch addresses");
        }

        setAddresses(data.data);
      } catch (error) {
        console.error("Error fetching addresses:", error);
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load saved addresses."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAddresses();
  }, []);

  const handleDelete = async (addressId: string) => {
    const user = auth.currentUser;

    if (!user) {
      setError("Please log in to delete an address.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    setDeletingId(addressId);
    setError("");

    try {
      const response = await fetch(
        `https://okart-backend-li2v.onrender.com/api/users/${user.uid}/addresses/${addressId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete address");
      }

      setAddresses((prev) =>
        prev.filter((address) => address._id !== addressId)
      );
    } catch (error) {
      console.error("Error deleting address:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete address."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-gray-800">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">

        {/* Breadcrumb */}
        <div className="mb-7 flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="text-gray-500 transition hover:text-[#F58220]"
          >
            My Profile
          </button>

          <span className="text-gray-300">/</span>

          <span className="font-semibold text-[#082D50]">
            Saved Addresses
          </span>
        </div>

        {/* Page Header */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#E66F12]">
              <span>📦</span>
              YOUR DELIVERY DETAILS
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#082D50] sm:text-4xl">
              Saved Addresses
            </h1>

            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              Manage your delivery locations for a quicker checkout.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/add-address")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F58220] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#E66F12] hover:shadow-xl"
          >
            <span className="text-lg">+</span>
            Add New Address
          </button>

        </div>

        {/* Address Count */}
        {!loading && !error && addresses.length > 0 && (
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#082D50]">
              Your Addresses
            </p>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#082D50]">
              {addresses.length} {addresses.length === 1 ? "Address" : "Addresses"}
            </span>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-orange-100 border-t-[#F58220]" />

            <p className="text-sm font-medium text-gray-500">
              Loading your saved addresses...
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && addresses.length === 0 && (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">

            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-50 text-4xl">
              🏠
            </div>

            <h2 className="text-xl font-bold text-[#082D50]">
              No addresses saved yet
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
              Add your delivery address to make your next O-Kart
              order quicker and easier.
            </p>

            <button
              type="button"
              onClick={() => navigate("/add-address")}
              className="mt-6 rounded-xl bg-[#F58220] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E66F12]"
            >
              + Add Your First Address
            </button>

          </div>
        )}

        {/* Saved Address Cards */}
        {!loading && addresses.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            {addresses.map((address) => (
              <div
                key={address._id}
                className="group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-100 hover:shadow-xl sm:p-6"
              >

                {/* Top Accent */}
                <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#082D50] to-[#F58220]" />

                {/* Card Header */}
                <div className="mb-5 flex items-start justify-between gap-3">

                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
                      {addressIcons[address.label] || "📍"}
                    </div>

                    <div>
                      <h2 className="font-bold text-[#082D50]">
                        {address.label}
                      </h2>

                      <p className="mt-0.5 text-xs text-gray-400">
                        Delivery address
                      </p>
                    </div>
                  </div>

                  {address.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                      <span>✓</span>
                      Default
                    </span>
                  )}

                </div>

                {/* Customer Details */}
                <div className="space-y-3">

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Recipient
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#082D50]">
                      {address.fullName}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>📞</span>
                    {address.phone}
                  </div>

                  <div className="rounded-2xl bg-gray-50 p-4">

                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Delivery Location
                    </p>

                    <p className="mt-2 text-sm leading-6 text-gray-700">
                      {address.houseNumber}, {address.street}
                    </p>

                    <p className="text-sm leading-6 text-gray-700">
                      {address.city}, {address.state}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#082D50]">
                      PIN Code: {address.pinCode}
                    </p>

                  </div>

                </div>

                {/* Card Actions */}
                <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">

                  <span className="text-xs text-gray-400">
                    O-Kart Delivery Address
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDelete(address._id)}
                    disabled={deletingId === address._id}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === address._id ? (
                      "Deleting..."
                    ) : (
                      <>
                        <span>🗑️</span>
                        Delete
                      </>
                    )}
                  </button>

                </div>

              </div>
            ))}

          </div>
        )}

        {/* Footer Note */}
        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
          <span className="text-lg">🔒</span>

          <p className="text-xs leading-5 text-blue-800">
            Your saved addresses are associated with your account
            and used to help deliver your O-Kart orders.
          </p>
        </div>

      </main>
    </div>
  );
};

export default SavedAddressesPage;
