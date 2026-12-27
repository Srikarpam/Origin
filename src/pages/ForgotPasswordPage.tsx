
import { useState } from "react";
import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";

import { auth } from "../lib/firebase";
import AuthLayout from "../components/auth/AuthLayout";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      await sendPasswordResetEmail(
        auth,
        email.trim(),
        {
          url: `${window.location.origin}/reset-password`,
          handleCodeInApp: false,
        }
      );

      setSuccessMessage(
        "If an account exists with this email, a password reset link will be sent. Please check your inbox and spam folder."
      );
    } catch (error: any) {
      console.error("Forgot password error:", error);

      setErrorMessage(
        error.code === "auth/invalid-email"
          ? "Please enter a valid email address."
          : error.code === "auth/too-many-requests"
          ? "Too many requests. Please try again later."
          : "Unable to send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password?"
      subtitle="Enter your registered email to reset your password"
    >
      <form onSubmit={handleSubmit}>
        <div className="mb-5">
          <label
            htmlFor="reset-email"
            className="mb-2 block font-medium text-[#0B3154]"
          >
            Email Address
          </label>

          <input
            id="reset-email"
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            required
            className="w-full rounded-xl border border-slate-300 bg-blue-50 px-5 py-4 outline-none transition focus:border-sky-500"
          />
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {successMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-sky-600 px-5 py-4 font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Sending Reset Link..." : "Send Reset Link"}
        </button>

        <p className="mt-6 text-center text-slate-600">
          Remember your password?

          <Link
            to="/"
            className="ml-2 font-semibold text-sky-600 hover:underline"
          >
            Back to Login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
