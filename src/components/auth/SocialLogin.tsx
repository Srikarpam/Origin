
import { signInWithPopup } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { auth, googleProvider } from "../../lib/firebase";

const SocialLogin = () => {
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);

      console.log("Google login successful:", result.user.email);

      navigate("/home");
    } catch (error: any) {
      console.error("Google login error:", error);

      if (error.code === "auth/popup-closed-by-user") {
        return;
      }

      alert(error.message || "Google sign-in failed. Please try again.");
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4">
        <div className="flex-1 h-px bg-slate-300"></div>

        <span className="text-slate-500 text-sm">OR</span>

        <div className="flex-1 h-px bg-slate-300"></div>
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full mt-6 border border-slate-300 rounded-xl py-3 hover:bg-slate-100 transition flex items-center justify-center gap-3"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.05 13.22l7.98 6.19C11.92 13.72 17.52 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.91 46.98 31.72 46.98 24.55z"
          />
          <path
            fill="#FBBC05"
            d="M10.03 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.48 0-12.08-4.22-14.03-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>

        Continue with Google
      </button>
    </div>
  );
};

export default SocialLogin;
