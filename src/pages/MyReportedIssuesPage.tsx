
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../component/HomePage/Navbar";
import { auth } from "../lib/firebase";
import { products as localProducts } from "../data/products";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api"
).replace(/\/$/, "");

type ProductIssueStatus =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Closed";

interface ProductIssue {
  _id: string;
  orderId: string;
  productId: string;
  productName: string;
  productImage: string;
    evidenceImage?: string;
  issueType: string;
  customer?: {
    fullName?: string;
    email?: string;
    phone?: string;
  };
  status: ProductIssueStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}
const getIssueProductImage = (issue: ProductIssue) => {
  const localProduct = localProducts.find(
    (product) => String(product.id) === String(issue.productId)
  );

  return issue.productImage || localProduct?.image;
};
const statusStyles: Record<
  ProductIssueStatus,
  { badge: string; dot: string; label: string }
> = {
  Open: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    label: "Awaiting Review",
  },
  "In Progress": {
    badge: "bg-blue-50 text-blue-800 border-blue-200",
    dot: "bg-blue-500",
    label: "In Progress",
  },
  Resolved: {
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    label: "Resolved",
  },
  Closed: {
    badge: "bg-gray-100 text-gray-700 border-gray-200",
    dot: "bg-gray-500",
    label: "Closed",
  },
};

const MyReportedIssuesPage = () => {
  const navigate = useNavigate();

  const [issues, setIssues] = useState<ProductIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchMyIssues = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please log in to view your reported issues.");
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/product-issues/my-requests`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load your reported issues."
        );
      }

      setIssues(data.issues || []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading your issues."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyIssues();
  }, [fetchMyIssues]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "—";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const openCount = issues.filter(
    (issue) => issue.status === "Open"
  ).length;

  const progressCount = issues.filter(
    (issue) => issue.status === "In Progress"
  ).length;

  const resolvedCount = issues.filter(
    (issue) => issue.status === "Resolved"
  ).length;

  const getStatusMessage = (status: ProductIssueStatus) => {
    switch (status) {
      case "Open":
        return "Your complaint has been received. Our team will review it.";
      case "In Progress":
        return "Our team is currently reviewing your complaint. Please wait for an update.";
      case "Resolved":
        return "Your complaint has been marked as resolved by our team.";
      case "Closed":
        return "This complaint has been closed.";
      default:
        return "Your complaint status is being updated.";
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F9] text-slate-800">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">

        {/* PAGE HEADER */}
        <section className="relative mb-8 overflow-hidden rounded-3xl bg-[#082D50] px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#F47721]/15 blur-2xl" />
          <div className="absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-blue-400/10 blur-2xl" />

          <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">
                <span className="h-2 w-2 rounded-full bg-[#F47721]" />
                O-Kart Customer Care
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                My Reported Issues
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                Your concerns matter to us. Track your product complaints
                and stay updated with responses from our support team.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  ← Back to Profile
                </button>

                <button
                  type="button"
                  onClick={fetchMyIssues}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F47721] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-950/20 transition hover:bg-[#df6819] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{loading ? "↻" : "⟳"}</span>
                  {loading ? "Refreshing..." : "Refresh Issues"}
                </button>
              </div>
            </div>

            <div className="hidden min-w-48 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:block">
              <p className="text-sm font-medium text-blue-100">
                Total complaints
              </p>
              <p className="mt-2 text-5xl font-bold">
                {issues.length}
              </p>
              <p className="mt-2 text-xs text-blue-200">
                Your submitted product issues
              </p>
            </div>
          </div>
        </section>

        {/* SUMMARY CARDS */}
        {!loading && !errorMessage && (
          <section className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Total Issues
                </p>
                <span className="rounded-xl bg-blue-50 p-2 text-xl">
                  📋
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#082D50]">
                {issues.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                All submissions
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Open
                </p>
                <span className="rounded-xl bg-amber-50 p-2 text-xl">
                  ◷
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-amber-600">
                {openCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Awaiting review
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  In Progress
                </p>
                <span className="rounded-xl bg-blue-50 p-2 text-xl">
                  ↻
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-blue-600">
                {progressCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Under review
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Resolved
                </p>
                <span className="rounded-xl bg-emerald-50 p-2 text-xl">
                  ✓
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-emerald-600">
                {resolvedCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Successfully resolved
              </p>
            </div>
          </section>
        )}

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium">{errorMessage}</p>
            <button
              type="button"
              onClick={fetchMyIssues}
              className="w-fit rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold hover:bg-red-200"
            >
              Try Again
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">
            <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#F47721]" />
            <h2 className="text-lg font-bold text-[#082D50]">
              Loading your complaints
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Please wait while we retrieve your issue history.
            </p>
          </div>
        ) : !errorMessage && issues.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-50 text-4xl">
              📦
            </div>

            <h2 className="mt-6 text-2xl font-bold text-[#082D50]">
              No Reported Issues Yet
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
              You haven't reported any product issues yet. If something
              isn't right with a delivered order, you can submit a
              complaint directly from your order history.
            </p>

            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="mt-7 rounded-xl bg-[#F47721] px-7 py-3.5 font-semibold text-white shadow-md transition hover:bg-[#df6819]"
            >
              View My Orders →
            </button>
          </div>
        ) : (
          /* ISSUE LIST */
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#082D50] sm:text-2xl">
                  Your Complaint History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View the details and latest updates for each reported issue.
                </p>
              </div>

              <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
                {issues.length} {issues.length === 1 ? "Complaint" : "Complaints"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {issues.map((issue) => {
                const statusStyle =
                  statusStyles[issue.status] || statusStyles.Closed;

                return (
                  <article
                    key={issue._id}
                    className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* CARD TOP ACCENT */}
                    <div className="h-1.5 bg-gradient-to-r from-[#082D50] via-[#164B75] to-[#F47721]" />

                    <div className="p-5 sm:p-6">
                      {/* PRODUCT INFORMATION */}
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-[#F7F8FA]">
                        {getIssueProductImage(issue) ? (
  <img
    src={getIssueProductImage(issue) || ""}
                              alt={issue.productName || "Reported product"}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <span className="text-4xl">📦</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#D96518]">
                              {issue.issueType}
                            </span>
                            <span className="text-xs text-slate-400">
                              Reported {formatDate(issue.createdAt)}
                            </span>
                          </div>

                          <h3 className="mt-3 text-lg font-bold leading-snug text-[#082D50]">
                            {issue.productName || "Product Complaint"}
                          </h3>

                          <p className="mt-1 text-xs text-slate-400">
                            Complaint reference: {issue._id}
                          </p>
                        </div>

                        <span
                          className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${statusStyle.badge}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${statusStyle.dot}`} />
                          {statusStyle.label}
                        </span>
                      </div>

                      {/* ORDER INFORMATION */}
                      <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-[#F5F7FA] p-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Order ID
                          </p>
                          <p className="mt-2 break-all text-sm font-semibold text-[#082D50]">
                            {issue.orderId}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                            Issue Type
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#082D50]">
                            {issue.issueType}
                          </p>
                        </div>
                      </div>

{/* CUSTOMER UPLOADED EVIDENCE */}
{issue.evidenceImage && (
  <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
    <h4 className="font-bold text-[#082D50]">
      Your Uploaded Evidence
    </h4>

    <p className="mt-1 text-xs text-slate-500">
      Photo submitted with your complaint.
    </p>

    <a
      href={issue.evidenceImage}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 inline-block"
    >
      <img
        src={issue.evidenceImage}
        alt="Customer uploaded issue evidence"
        className="h-40 w-40 rounded-xl border border-orange-200 bg-white object-cover"
        loading="lazy"
      />
    </a>

    <p className="mt-2 text-xs text-orange-700">
      Click the photo to view full size.
    </p>
  </div>
)}

                      {/* STATUS UPDATE */}
                      <div className="mt-6">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-sm text-[#082D50]">
                            ✓
                          </span>
                          <h4 className="font-bold text-[#082D50]">
                            Issue Status
                          </h4>
                        </div>

                        <div className="mt-3 rounded-xl border border-slate-100 bg-white px-4 py-3">
                          <p className="text-sm leading-6 text-slate-600">
                            {getStatusMessage(issue.status)}
                          </p>
                        </div>
                      </div>

                      {/* RESPONSE FROM O-KART */}
                      <div className="mt-5 overflow-hidden rounded-2xl border border-orange-100">
                        <div className="flex items-center gap-3 bg-[#FFF7F0] px-4 py-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                            💬
                          </span>

                          <div>
                            <h4 className="text-sm font-bold text-[#082D50]">
                              Response from O-Kart
                            </h4>
                            <p className="text-xs text-slate-500">
                              Our customer care team
                            </p>
                          </div>
                        </div>

                        <div className="bg-white px-4 py-4">
                          {issue.adminNote?.trim() ? (
                            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                              {issue.adminNote}
                            </p>
                          ) : (
                            <div className="flex items-start gap-3">
                              <span className="mt-0.5 text-lg text-orange-500">
                                ◷
                              </span>
                              <p className="text-sm leading-6 text-slate-500">
                                Our team hasn't added a response yet.
                                Please check again later for an update.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* RESOLUTION MESSAGE */}
                      {issue.status === "Resolved" && (
                        <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            ✓
                          </span>
                          <div>
                            <p className="text-sm font-bold text-emerald-800">
                              Complaint Resolved
                            </p>
                            <p className="mt-1 text-xs leading-5 text-emerald-700">
                              Thank you for giving O-Kart the opportunity
                              to assist you.
                            </p>
                          </div>
                        </div>
                      )}

                      {issue.status === "Closed" && (
                        <div className="mt-4 rounded-xl bg-slate-100 p-4 text-sm text-slate-600">
                          This complaint has been closed.
                        </div>
                      )}

                      {/* LAST UPDATED */}
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                        <p className="text-xs text-slate-400">
                          Last updated: {formatDate(issue.updatedAt || issue.createdAt)}
                        </p>

                        <span className="text-xs font-semibold text-[#082D50]">
                          O-Kart Customer Care
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* FOOTER HELP SECTION */}
        {!loading && (
          <section className="mt-9 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
            <div>
              <h3 className="font-bold text-[#082D50]">
                Need more assistance?
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Our team is here to help you with your O-Kart experience.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="w-fit rounded-xl border border-[#082D50] px-5 py-3 text-sm font-semibold text-[#082D50] transition hover:bg-[#082D50] hover:text-white"
            >
              Go to My Account →
            </button>
          </section>
        )}
      </main>
    </div>
  );
};

export default MyReportedIssuesPage;
