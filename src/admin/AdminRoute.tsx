
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../lib/firebase";

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

function AdminRoute() {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
        console.log("ADMIN ROUTE EXECUTED");
  console.log("Firebase user:", user?.email);
  console.log("Firebase UID:", user?.uid);
      setChecking(true);
      setLoggedIn(!!user);
      setAuthorized(false);

      if (!user) {
        console.log("User is not logged in.");
        setChecking(false);
        return;
      }

      try {
        // Generate a fresh Firebase ID token.
        const token = await user.getIdToken(true);

        console.log("Fresh Firebase token generated successfully.");

        // Verify admin access through the backend.
        const response = await fetch(`${API_URL}/support`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        console.log("Admin API status:", response.status);

        const result = await response.json();
        console.log("Admin API response:", result);

        setAuthorized(response.ok);
      } catch (error) {
        console.error("Admin access check failed:", error);
        setAuthorized(false);
      } finally {
        setChecking(false);
      }
    });

    return () => unsubscribe();
  }, []);
console.log("Logged in:", loggedIn);
console.log("Admin authorized:", authorized);
console.log("Still checking:", checking);
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Checking admin access...
      </div>
    );
  }

  if (!loggedIn) {
    return <Navigate to="/" replace />;
  }

  if (!authorized) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;
