
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";

import { auth } from "../lib/firebase";
import Navbar from "../component/HomePage/Navbar";

const ProfilePage = () => {
  const navigate = useNavigate();
  const user = auth.currentUser;

  // Change password form states
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const displayName = user?.displayName || "O-Kart Customer";
  const email = user?.email || "No email available";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
    } catch (error) {
      console.error("Logout error:", error);
      setErrorMessage("Unable to log out. Please try again.");
    }
  };

  // Change password
  const handleChangePassword = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!user) {
      setErrorMessage("Please log in again.");
      return;
    }

    const hasPasswordProvider = user.providerData.some(
      (provider) => provider.providerId === "password"
    );

    if (!hasPasswordProvider) {
      setErrorMessage(
        "Your account uses Google sign-in. There is no O-Kart password to change here."
      );
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMessage("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage(
        "New password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(
        "New password and confirm password do not match."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setErrorMessage(
        "Your new password must be different from your current password."
      );
      return;
    }

    if (!user.email) {
      setErrorMessage("Your account email could not be found.");
      return;
    }

    try {
      setLoading(true);

      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setSuccessMessage(
        "Your password has been changed successfully!"
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Change password error:", error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/invalid-login-credentials"
      ) {
        setErrorMessage("Your current password is incorrect.");
      } else if (error.code === "auth/weak-password") {
        setErrorMessage("Please choose a stronger password.");
      } else if (error.code === "auth/requires-recent-login") {
        setErrorMessage(
          "Please log out and log in again before changing your password."
        );
      } else if (error.code === "auth/too-many-requests") {
        setErrorMessage(
          "Too many attempts. Please try again later."
        );
      } else {
        setErrorMessage(
          "Unable to change your password. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Reset password form
  const closePasswordForm = () => {
    setShowPasswordForm(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  // Account navigation options
  const accountLinks = [
    {
      title: "My Orders",
      description: "View and track your purchases",
      icon: "▣",
      path: "/orders",
    },
    {
      title: "My Support Requests",
      description: "Check your support conversations",
      icon: "✉",
      path: "/my-support-requests",
    },
    {
      title: "My Callback Appointments",
      description: "Manage your callback requests",
      icon: "☎",
      path: "/my-callback-appointments",
    },
    {
      title: "My Reported Issues",
      description: "Follow up on reported product issues",
      icon: "▤",
      path: "/my-reported-issues",
    },
    {
      title: "My Cart",
      description: "Continue shopping with your saved items",
      icon: "🛒",
      path: "/cart",
    },
    {
      title: "Saved Addresses",
      description: "Manage your delivery addresses",
      icon: "⌖",
      path: "/saved-addresses",
    },
    {
      title: "Edit Profile",
      description: "Update your personal information",
      icon: "✎",
      path: "/edit-profile",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#243447]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">

        {/* PAGE HEADING */}
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#E87924]">
            O-Kart Account Centre
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#082D50] sm:text-4xl">
            My Account
          </h1>

          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Manage your profile, orders and account preferences.
          </p>
        </div>

        <div className="grid items-start gap-7 lg:grid-cols-[320px_minmax(0,1fr)]">

          {/* LEFT PROFILE CARD */}
          <aside className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_8px_35px_rgba(8,45,80,0.07)]">

            {/* NAVY PROFILE HEADER */}
            <div className="relative overflow-hidden bg-[#082D50] px-6 pb-8 pt-8 text-center">

              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border-[24px] border-white/5" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#F47721]/10" />

              <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/20 bg-[#F47721] text-3xl font-extrabold text-white shadow-xl">
                {initials || "U"}
              </div>

              <div className="relative mt-5">
                <h2 className="text-xl font-bold text-white">
                  {displayName}
                </h2>

                <p className="mt-1 break-all text-sm text-blue-100">
                  {email}
                </p>
              </div>

              <div className="relative mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white">
                <span className="h-2 w-2 rounded-full bg-green-400" />
                Account Active
              </div>
            </div>

            {/* PROFILE INFORMATION */}
            <div className="p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Account Information
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs font-medium text-gray-400">
                    Full Name
                  </p>
                  <p className="mt-1 break-words text-sm font-semibold text-[#082D50]">
                    {displayName}
                  </p>
                </div>

                <div className="border-t border-gray-100 pt-4">
                  <p className="text-xs font-medium text-gray-400">
                    Email Address
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#082D50]">
                    {email}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-[#FFF5EC] p-4">
                <p className="text-sm font-bold text-[#082D50]">
                  Welcome to O-Kart!
                </p>
                <p className="mt-1 text-xs leading-5 text-gray-600">
                  Your account is your place to manage every O-Kart
                  order and delivery.
                </p>
              </div>
            </div>
          </aside>

          {/* RIGHT ACCOUNT SETTINGS */}
          <section className="space-y-6">

            {/* ACCOUNT MENU */}
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_8px_35px_rgba(8,45,80,0.06)]">

              <div className="border-b border-gray-100 px-6 py-5 sm:px-8">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E87924]">
                  Personal Dashboard
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#082D50]">
                  Account Settings
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Quick access to everything related to your account.
                </p>
              </div>

              <div className="divide-y divide-gray-100 px-3 sm:px-5">
                {accountLinks.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="group flex w-full items-center gap-4 rounded-xl px-3 py-4 text-left transition duration-200 hover:bg-[#FFF7F0] sm:px-4"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F2F6FA] text-xl font-bold text-[#082D50] transition group-hover:bg-[#F47721] group-hover:text-white">
                      {item.icon}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#082D50] transition group-hover:text-[#E87924] sm:text-base">
                        {item.title}
                      </span>

                      <span className="mt-1 block text-xs text-gray-500 sm:text-sm">
                        {item.description}
                      </span>
                    </span>

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg text-gray-400 transition group-hover:bg-[#F47721] group-hover:text-white">
                      →
                    </span>
                  </button>
                ))}

                {/* CHANGE PASSWORD */}
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordForm(!showPasswordForm);
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  className="group flex w-full items-center gap-4 rounded-xl px-3 py-4 text-left transition duration-200 hover:bg-[#FFF7F0] sm:px-4"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F2F6FA] text-xl font-bold text-[#082D50] transition group-hover:bg-[#F47721] group-hover:text-white">
                    ♙
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-[#082D50] transition group-hover:text-[#E87924] sm:text-base">
                      Change Password
                    </span>

                    <span className="mt-1 block text-xs text-gray-500 sm:text-sm">
                      Keep your account secure
                    </span>
                  </span>

                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl text-gray-400 transition group-hover:bg-[#F47721] group-hover:text-white">
                    {showPasswordForm ? "−" : "+"}
                  </span>
                </button>
              </div>
            </div>

            {/* CHANGE PASSWORD FORM */}
            {showPasswordForm && (
              <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_8px_35px_rgba(8,45,80,0.06)] sm:p-8">

                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E87924]">
                    Security Settings
                  </p>

                  <h3 className="mt-2 text-xl font-bold text-[#082D50]">
                    Change Your Password
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Enter your current password and choose a new
                    password for your O-Kart account.
                  </p>
                </div>

                <form
                  onSubmit={handleChangePassword}
                  className="space-y-5"
                >
                  <div>
                    <label
                      htmlFor="current-password"
                      className="mb-2 block text-sm font-semibold text-[#082D50]"
                    >
                      Current Password
                    </label>

                    <input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-password"
                      className="mb-2 block text-sm font-semibold text-[#082D50]"
                    >
                      New Password
                    </label>

                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="mb-2 block text-sm font-semibold text-[#082D50]"
                    >
                      Confirm New Password
                    </label>

                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-[#FAFBFC] px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>

                  {errorMessage && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      {errorMessage}
                    </div>
                  )}

                  {successMessage && (
                    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                      {successMessage}
                    </div>
                  )}

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 rounded-xl bg-[#F47721] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-100 transition hover:bg-[#DF6818] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading
                        ? "Updating Password..."
                        : "Update Password"}
                    </button>

                    <button
                      type="button"
                      onClick={closePasswordForm}
                      disabled={loading}
                      className="rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* SIGN OUT SECTION */}
            <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-red-100 bg-white p-6 shadow-[0_8px_35px_rgba(8,45,80,0.04)] sm:flex-row sm:items-center sm:px-8">

              <div>
                <h3 className="font-bold text-[#082D50]">
                  Sign out of your account
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  You can sign back in whenever you want.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#082D50] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0D416F] focus:outline-none focus:ring-4 focus:ring-blue-100 sm:w-auto"
              >
                {/* Logout SVG icon */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <path d="M16 17l5-5-5-5" />
                  <path d="M21 12H9" />
                </svg>

                Sign Out
              </button>
            </div>

          </section>
        </div>

        {/* FOOTER NOTE */}
        <div className="mt-10 text-center">
          <p className="text-xs font-medium tracking-wide text-gray-400">
            O-KART · FROM THEIR ORIGIN, TO YOUR DOORSTEP
          </p>
        </div>

      </main>
    </div>
  );
};

export default ProfilePage;
