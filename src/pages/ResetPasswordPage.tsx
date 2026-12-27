
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";

import { auth } from "../lib/firebase";
import AuthLayout from "../components/auth/AuthLayout";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();

  const oobCode = searchParams.get("oobCode");

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [checkingCode, setCheckingCode] = useState(true);
  const [validCode, setValidCode] = useState(false);
  const [loading, setLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // --------------------------------------------------
  // VERIFY FIREBASE RESET CODE
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    const verifyCode = async () => {
      if (!oobCode) {
        setErrorMessage(
          "Password reset link is missing or invalid."
        );
        setCheckingCode(false);
        return;
      }

      try {
        const verifiedEmail = await verifyPasswordResetCode(
          auth,
          oobCode
        );

        if (active) {
          setEmail(verifiedEmail);
          setValidCode(true);
        }
      } catch (error) {
        console.error("Reset code verification error:", error);

        if (active) {
          setErrorMessage(
            "This password reset link is invalid or has expired. Please request a new link."
          );
          setValidCode(false);
        }
      } finally {
        if (active) {
          setCheckingCode(false);
        }
      }
    };

    verifyCode();

    return () => {
      active = false;
    };
  }, [oobCode]);

  // --------------------------------------------------
  // UPDATE PASSWORD
  // --------------------------------------------------

  const handlePasswordUpdate = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!newPassword || !confirmPassword) {
      setErrorMessage("Please fill in both password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage(
        "Password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (!oobCode) {
      setErrorMessage("Invalid password reset request.");
      return;
    }

    try {
      setLoading(true);

      await confirmPasswordReset(
        auth,
        oobCode,
        newPassword
      );

      setSuccessMessage(
        "Your password has been updated successfully. You can now log in with your new password."
      );

      setValidCode(false);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Password update error:", error);

      setErrorMessage(
        error.code === "auth/expired-action-code"
          ? "This reset link has expired. Please request a new one."
          : error.code === "auth/weak-password"
          ? "Please choose a stronger password."
          : "Unable to update your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Create a new password for your O-Kart account"
    >
      {checkingCode ? (
        <div className="py-8 text-center text-slate-600">
          Verifying your password reset link...
        </div>
      ) : successMessage ? (
        <div>
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {successMessage}
          </div>

          <Link
            to="/"
            className="block w-full rounded-xl bg-sky-600 px-5 py-4 text-center font-semibold text-white transition hover:bg-sky-700"
          >
            Back to Login
          </Link>
        </div>
      ) : !validCode ? (
        <div>
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {errorMessage}
          </div>

          <Link
            to="/forgot-password"
            className="block w-full rounded-xl bg-sky-600 px-5 py-4 text-center font-semibold text-white transition hover:bg-sky-700"
          >
            Request New Reset Link
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePasswordUpdate}>
          <div className="mb-5 rounded-lg bg-blue-50 p-3 text-sm text-slate-700">
            Resetting password for:{" "}
            <span className="font-semibold">{email}</span>
          </div>

          <div className="mb-5">
            <label
              htmlFor="new-password"
              className="mb-2 block font-medium text-[#0B3154]"
            >
              New Password
            </label>

            <input
              id="new-password"
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-300 bg-blue-50 px-5 py-4 outline-none transition focus:border-sky-500"
            />
          </div>

          <div className="mb-5">
            <label
              htmlFor="confirm-password"
              className="mb-2 block font-medium text-[#0B3154]"
            >
              Confirm New Password
            </label>

            <input
              id="confirm-password"
              type="password"
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-300 bg-blue-50 px-5 py-4 outline-none transition focus:border-sky-500"
            />
          </div>

          {errorMessage && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-600 px-5 py-4 font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;
