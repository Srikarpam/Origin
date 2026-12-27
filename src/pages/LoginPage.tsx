
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";

import { auth } from "../lib/firebase";
import AuthLayout from "../components/auth/AuthLayout";
import AuthInput from "../components/auth/AuthInput";
import AuthButton from "../components/auth/AuthButton";
import SocialLogin from "../components/auth/SocialLogin";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage(
        "Please enter your email address and password."
      );
      return;
    }

    try {
      setLoading(true);

      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      navigate("/home");
    } catch (error: any) {
      console.error("Login error:", error);

      setErrorMessage(
        error.code === "auth/invalid-credential"
          ? "Invalid email address or password."
          : error.code === "auth/too-many-requests"
          ? "Too many attempts. Please try again later."
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Login to continue shopping"
    >
      <form onSubmit={handleLogin}>
        <AuthInput
          label="Email Address"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={setEmail}
        />

        <AuthInput
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={setPassword}
        />

        <div className="mb-5 text-right">
          <Link
            to="/forgot-password"
            className="text-sm text-sky-600 hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <AuthButton
          text={loading ? "Logging in..." : "Login"}
          disabled={loading}
        />
      </form>

      {/* Google Authentication */}
      <SocialLogin />

      {/* Register Navigation */}
      <p className="mt-6 text-center text-slate-600">
        Don't have an account?

        <Link
          to="/register"
          className="ml-2 font-semibold text-sky-600 hover:underline"
        >
          Register
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
