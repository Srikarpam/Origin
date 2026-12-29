
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, updateProfile } from "firebase/auth";
import { auth } from "../lib/firebase";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api"
).replace(/\/$/, "");

interface Address {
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

interface Preferences {
  orderUpdates: boolean;
  deliveryUpdates: boolean;
  promotionalOffers: boolean;
}

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string | null;
  preferences: Preferences;
  addresses: Address[];
  createdAt: string;
}

const defaultPreferences: Preferences = {
  orderUpdates: true,
  deliveryUpdates: true,
  promotionalOffers: false,
};

const EditProfilePage = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =====================================================
  // FETCH LOGGED-IN USER PROFILE
  // =====================================================

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const user = auth.currentUser;

        if (!user) {
          navigate("/login");
          return;
        }

        const token = await user.getIdToken();

        const response = await fetch(
          `${API_URL}/users/profile`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load your profile"
          );
        }

        if (!isMounted) return;

        const userData: UserProfile = result.data;

        setProfile(userData);
        setFullName(userData.name || "");
        setPhone(userData.phone || "");

        setDateOfBirth(
          userData.dateOfBirth
            ? new Date(userData.dateOfBirth)
                .toISOString()
                .slice(0, 10)
            : ""
        );

        setPreferences({
          ...defaultPreferences,
          ...(userData.preferences || {}),
        });
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading your profile"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  // =====================================================
  // UPDATE NOTIFICATION PREFERENCES
  // =====================================================

  const togglePreference = (key: keyof Preferences) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  // =====================================================
  // SAVE PROFILE
  // =====================================================

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const user = auth.currentUser;

    if (!user) {
      navigate("/login");
      return;
    }

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }

    if (
      cleanPhone &&
      !/^\+?[0-9\s-]{10,15}$/.test(cleanPhone)
    ) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (dateOfBirth && dateOfBirth > new Date().toISOString().slice(0, 10)) {
      setError("Date of birth cannot be in the future.");
      return;
    }

    try {
      setSaving(true);

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/users/profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: cleanName,
            phone: cleanPhone,
            dateOfBirth: dateOfBirth || null,
            preferences,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save your profile"
        );
      }

      // Keep Firebase display name in sync with MongoDB.
      let firebaseSyncFailed = false;

      if (user.displayName !== cleanName) {
        try {
          await updateProfile(user, {
            displayName: cleanName,
          });
        } catch (firebaseError) {
          console.error(
            "Firebase display name update failed:",
            firebaseError
          );

          firebaseSyncFailed = true;
        }
      }

      setProfile(result.data);

      setSuccess(
        firebaseSyncFailed
          ? "Your profile was saved, but your Firebase display name could not be updated. Please try again later."
          : "Your profile has been updated successfully!"
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving your profile"
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // PASSWORD RESET
  // =====================================================

  const handlePasswordReset = async () => {
    const email = auth.currentUser?.email;

    setError("");
    setSuccess("");

    if (!email) {
      setError("No email address is associated with your account.");
      return;
    }

    try {
      setResetLoading(true);

      await sendPasswordResetEmail(auth, email);

      setSuccess(
        `Password reset instructions have been sent to ${email}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send password reset email"
      );
    } finally {
      setResetLoading(false);
    }
  };

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#082D50] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  const defaultAddress = profile?.addresses?.find(
    (address) => address.isDefault
  );

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const customerSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      })
    : "O-Kart customer";

  // =====================================================
  // MAIN PAGE
  // =====================================================

  return (
    <div className="min-h-screen bg-[#F7F8FA]">

      {/* PAGE HEADER */}

      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">

          <div className="flex items-center gap-2 text-sm text-gray-400 mb-3">
            <Link
              to="/"
              className="hover:text-[#E87924] transition"
            >
              Home
            </Link>

            <span>/</span>

            <Link
              to="/profile"
              className="hover:text-[#E87924] transition"
            >
              My Account
            </Link>

            <span>/</span>

            <span className="text-[#082D50] font-medium">
              Edit Profile
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#082D50]">
              Account Settings
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Manage your personal information and preferences.
            </p>
          </div>

        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">

          {/* LEFT PROFILE CARD */}

          <aside className="lg:col-span-4">

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

              <div className="h-24 bg-gradient-to-r from-[#082D50] to-[#14517D]" />

              <div className="px-6 pb-6">

                <div className="-mt-11 mb-4">
                  <div className="w-22 h-22 w-[88px] h-[88px] rounded-2xl bg-[#F08A35] border-4 border-white flex items-center justify-center text-white text-2xl font-bold shadow-sm">
                    {initials || "OK"}
                  </div>
                </div>

                <h2 className="text-xl font-bold text-[#082D50] break-words">
                  {fullName || "O-Kart Customer"}
                </h2>

                <p className="text-sm text-gray-500 mt-1 break-all">
                  {profile?.email || auth.currentUser?.email}
                </p>

                <div className="mt-5 border-t border-gray-100 pt-5">

                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="text-sm text-gray-500">
                      Account status
                    </span>

                    <span className="text-xs font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
                      Active
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-500">
                      Customer since
                    </span>

                    <span className="text-sm font-semibold text-[#082D50] text-right">
                      {customerSince}
                    </span>
                  </div>

                </div>

                <div className="mt-6 p-4 rounded-xl bg-[#F7F9FC]">
                  <p className="text-sm font-semibold text-[#082D50]">
                    Welcome to O-Kart!
                  </p>

                  <p className="text-xs text-gray-500 mt-2 leading-5">
                    Keep your account details updated for a smoother
                    shopping and delivery experience.
                  </p>
                </div>

              </div>
            </div>

            {/* QUICK LINKS */}

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mt-5">

              <h3 className="font-bold text-[#082D50] mb-4">
                Account Navigation
              </h3>

              <div className="space-y-3">

                <Link
                  to="/profile"
                  className="flex items-center justify-between text-sm text-gray-600 hover:text-[#E87924] transition"
                >
                  My Profile
                  <span>→</span>
                </Link>

                <Link
                  to="/saved-addresses"
                  className="flex items-center justify-between text-sm text-gray-600 hover:text-[#E87924] transition"
                >
                  Saved Addresses
                  <span>→</span>
                </Link>

                <Link
                  to="/orders"
                  className="flex items-center justify-between text-sm text-gray-600 hover:text-[#E87924] transition"
                >
                  My Orders
                  <span>→</span>
                </Link>

              </div>
            </div>

          </aside>

          {/* RIGHT CONTENT */}

          <section className="lg:col-span-8">

            <form onSubmit={handleSave} className="space-y-6">

              {/* ALERT MESSAGES */}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                  {success}
                </div>
              )}

              {/* PERSONAL INFORMATION */}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7">

                <div className="mb-6">
                  <h2 className="text-lg font-bold text-[#082D50]">
                    Personal Information
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Update your basic account details.
                  </p>
                </div>

                <div className="space-y-5">

                  {/* FULL NAME */}

                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-sm font-semibold text-gray-700 mb-2"
                    >
                      Full Name <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      maxLength={100}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#E87924] focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  {/* EMAIL */}

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-semibold text-gray-700 mb-2"
                    >
                      Email Address
                    </label>

                    <input
                      id="email"
                      type="email"
                      value={profile?.email || auth.currentUser?.email || ""}
                      readOnly
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500 outline-none cursor-not-allowed"
                    />

                    <p className="text-xs text-gray-400 mt-2">
                      Your email is managed by your Firebase account
                      and cannot be changed here.
                    </p>
                  </div>

                  {/* PHONE */}

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-sm font-semibold text-gray-700 mb-2"
                    >
                      Phone Number
                    </label>

                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                      maxLength={15}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#E87924] focus:ring-2 focus:ring-orange-100"
                    />
                  </div>

                  {/* DATE OF BIRTH */}

                  <div>
                    <label
                      htmlFor="dateOfBirth"
                      className="block text-sm font-semibold text-gray-700 mb-2"
                    >
                      Date of Birth
                    </label>

                    <input
                      id="dateOfBirth"
                      type="date"
                      value={dateOfBirth}
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#E87924] focus:ring-2 focus:ring-orange-100"
                    />

                    <p className="text-xs text-gray-400 mt-2">
                      Optional. Your date of birth is stored securely
                      with your account details.
                    </p>
                  </div>

                </div>
              </div>

              {/* DEFAULT DELIVERY ADDRESS */}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7">

                <div className="flex items-center justify-between gap-3 mb-5">

                  <div>
                    <h2 className="text-lg font-bold text-[#082D50]">
                      Delivery Address
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                      Your currently selected default address.
                    </p>
                  </div>

                  <Link
                    to="/saved-addresses"
                    className="text-sm font-semibold text-[#E87924] hover:underline whitespace-nowrap"
                  >
                    Manage →
                  </Link>

                </div>

                {defaultAddress ? (
                  <div className="rounded-xl border border-gray-200 p-4">

                    <div className="flex items-center justify-between gap-2 mb-3">

                      <span className="font-semibold text-[#082D50]">
                        {defaultAddress.label}
                      </span>

                      <span className="text-xs font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
                        Default
                      </span>

                    </div>

                    <p className="text-sm font-semibold text-gray-700">
                      {defaultAddress.fullName}
                    </p>

                    <p className="text-sm text-gray-500 mt-1 leading-6">
                      {defaultAddress.houseNumber},{" "}
                      {defaultAddress.street},{" "}
                      {defaultAddress.city},{" "}
                      {defaultAddress.state} - {defaultAddress.pinCode}
                    </p>

                    <p className="text-sm text-gray-500 mt-2">
                      Phone: {defaultAddress.phone}
                    </p>

                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">

                    <p className="text-sm font-semibold text-[#082D50]">
                      No default delivery address
                    </p>

                    <p className="text-xs text-gray-500 mt-2">
                      Add an address to make checkout easier.
                    </p>

                    <Link
                      to="/saved-addresses"
                      className="inline-block mt-4 bg-[#082D50] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#12466D] transition"
                    >
                      Manage Addresses
                    </Link>

                  </div>
                )}

              </div>

              {/* NOTIFICATION PREFERENCES */}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7">

                <div className="mb-6">
                  <h2 className="text-lg font-bold text-[#082D50]">
                    Notification Preferences
                  </h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Choose which updates you would like to receive.
                  </p>
                </div>

                <div className="divide-y divide-gray-100">

                  {/* ORDER UPDATES */}

                  <PreferenceRow
                    title="Order Updates"
                    description="Receive updates about your orders and purchases."
                    checked={preferences.orderUpdates}
                    onChange={() => togglePreference("orderUpdates")}
                  />

                  {/* DELIVERY UPDATES */}

                  <PreferenceRow
                    title="Delivery Updates"
                    description="Get notified about shipping and delivery progress."
                    checked={preferences.deliveryUpdates}
                    onChange={() => togglePreference("deliveryUpdates")}
                  />

                  {/* PROMOTIONAL OFFERS */}

                  <PreferenceRow
                    title="Promotional Offers"
                    description="Receive offers, discounts and special promotions."
                    checked={preferences.promotionalOffers}
                    onChange={() => togglePreference("promotionalOffers")}
                  />

                </div>

              </div>

              {/* ACCOUNT SECURITY */}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                  <div>
                    <h2 className="text-lg font-bold text-[#082D50]">
                      Account Security
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                      Keep your account secure by updating your password.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={resetLoading || !auth.currentUser?.email}
                    className="rounded-xl border border-[#082D50] px-5 py-2.5 text-sm font-semibold text-[#082D50] hover:bg-[#082D50] hover:text-white transition disabled:opacity-50"
                  >
                    {resetLoading
                      ? "Sending..."
                      : "Reset Password"}
                  </button>

                </div>

                <p className="text-xs text-gray-400 mt-4">
                  We'll send a password reset link to your registered email.
                </p>

              </div>

              {/* SAVE / CANCEL */}

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">

                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 bg-white px-7 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#E87924] px-8 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#D66B1D] transition disabled:opacity-60"
                >
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>

              </div>

            </form>

          </section>

        </div>
      </main>
    </div>
  );
};

// =====================================================
// REUSABLE NOTIFICATION PREFERENCE ROW
// =====================================================

interface PreferenceRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}

const PreferenceRow = ({
  title,
  description,
  checked,
  onChange,
}: PreferenceRowProps) => {
  return (
    <div className="flex items-center justify-between gap-4 py-5">

      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-gray-800">
          {title}
        </h3>

        <p className="text-xs text-gray-500 mt-1 leading-5">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={onChange}
        className={`relative flex-shrink-0 w-12 h-6 rounded-full transition-colors duration-200 ${
          checked ? "bg-[#E87924]" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? "translate-x-6" : "translate-x-0"
          }`}
        />
      </button>

    </div>
  );
};

export default EditProfilePage;
