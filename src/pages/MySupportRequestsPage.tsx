
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import Navbar from "../component/HomePage/Navbar";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api"
).replace(/\/$/, "");

type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed";

type StatusFilter = "All" | TicketStatus;

interface SupportTicket {
  _id: string;
  ticketId: string;
  name: string;
  email: string;
  issue: string;
  message: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

const filters: StatusFilter[] = [
  "All",
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
];

const statusStyles: Record<TicketStatus, string> = {
  Open: "bg-amber-50 text-amber-700 border-amber-200",
  "In Progress": "bg-blue-50 text-blue-700 border-blue-200",
  Resolved: "bg-green-50 text-green-700 border-green-200",
  Closed: "bg-gray-100 text-gray-600 border-gray-200",
};

const statusDots: Record<TicketStatus, string> = {
  Open: "bg-amber-500",
  "In Progress": "bg-blue-500",
  Resolved: "bg-green-500",
  Closed: "bg-gray-400",
};

const getTicketStatus = (status: string): TicketStatus => {
  if (
    status === "Open" ||
    status === "In Progress" ||
    status === "Resolved" ||
    status === "Closed"
  ) {
    return status;
  }

  return "Open";
};

const formatDate = (date: string) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const MySupportRequestsPage = () => {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  // Fetch support requests
  const fetchMyTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const user = auth.currentUser;

      if (!user) {
        navigate("/");
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/support/my-requests`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load your support requests."
        );
      }

      setTickets(data.tickets || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchMyTickets();
  }, [fetchMyTickets]);

  // Ticket counts
  const counts = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      progress: tickets.filter(
        (t) => t.status === "In Progress"
      ).length,
      resolved: tickets.filter(
        (t) => t.status === "Resolved"
      ).length,
      closed: tickets.filter(
        (t) => t.status === "Closed"
      ).length,
    };
  }, [tickets]);

  // Search and filter
  const filteredTickets = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesStatus =
        statusFilter === "All" ||
        ticket.status === statusFilter;

      const matchesSearch =
        !query ||
        ticket.ticketId.toLowerCase().includes(query) ||
        ticket.issue.toLowerCase().includes(query) ||
        ticket.message.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [tickets, search, statusFilter]);

  // Status progress
  const getProgress = (status: TicketStatus) => {
    switch (status) {
      case "Open":
        return 25;
      case "In Progress":
        return 60;
      case "Resolved":
        return 100;
      case "Closed":
        return 100;
      default:
        return 0;
    }
  };

  const getStatusMessage = (status: TicketStatus) => {
    switch (status) {
      case "Open":
        return "Your request has been received. Our support team will review it.";
      case "In Progress":
        return "Our support team is currently working on your request.";
      case "Resolved":
        return "Your support request has been resolved. Thank you for contacting O-Kart!";
      case "Closed":
        return "This support ticket has been closed.";
      default:
        return "";
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#243447]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">

        {/* PAGE HEADER */}
        <div className="mb-8 overflow-hidden rounded-3xl bg-[#082D50] shadow-lg">
          <div className="relative px-6 py-8 sm:px-9 sm:py-10">

            <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-28 right-32 h-64 w-64 rounded-full bg-[#F47721]/10" />

            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

              <div>
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-orange-200">
                  <span className="h-2 w-2 rounded-full bg-[#F47721]" />
                  O-Kart Customer Care
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  My Support Requests
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                  Stay updated on your complaints and support
                  requests. We are here to help you every step
                  of the way.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchMyTickets}
                disabled={loading}
                className="relative inline-flex shrink-0 items-center justify-center gap-3 rounded-xl bg-[#F47721] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#DF6818] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={loading ? "animate-spin" : ""}
                  aria-hidden="true"
                >
                  <path d="M20 7v5h-5" />
                  <path d="M4 17v-5h5" />
                  <path d="M5.64 9A8 8 0 0 1 19 7l1 5" />
                  <path d="M18.36 15A8 8 0 0 1 5 17l-1-5" />
                </svg>

                {loading ? "Refreshing..." : "Refresh Requests"}
              </button>
            </div>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          {/* TOTAL */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF1F8] text-xl text-[#082D50]">
                <span>▤</span>
              </div>
              <span className="text-xs font-semibold text-gray-400">
                All requests
              </span>
            </div>

            <p className="mt-5 text-3xl font-extrabold text-[#082D50]">
              {counts.total}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-500">
              Total Tickets
            </p>
          </div>

          {/* OPEN */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-600">
                ◷
              </div>
              <span className="text-xs font-semibold text-gray-400">
                Awaiting review
              </span>
            </div>

            <p className="mt-5 text-3xl font-extrabold text-amber-600">
              {counts.open}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-500">
              Open Requests
            </p>
          </div>

          {/* IN PROGRESS */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
                ↻
              </div>
              <span className="text-xs font-semibold text-gray-400">
                Being handled
              </span>
            </div>

            <p className="mt-5 text-3xl font-extrabold text-blue-600">
              {counts.progress}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-500">
              In Progress
            </p>
          </div>

          {/* RESOLVED */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-xl text-green-600">
                ✓
              </div>
              <span className="text-xs font-semibold text-gray-400">
                Completed
              </span>
            </div>

            <p className="mt-5 text-3xl font-extrabold text-green-600">
              {counts.resolved}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-500">
              Resolved Requests
            </p>
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold text-red-800">
                Unable to load support requests
              </p>
              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={fetchMyTickets}
              className="shrink-0 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* SEARCH AND FILTER SECTION */}
        <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

            <div>
              <h2 className="text-lg font-bold text-[#082D50]">
                Your Tickets
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                View and manage your support history.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <svg
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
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
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket ID, issue or message..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAFBFC] py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
              />
            </div>
          </div>

          {/* FILTER BUTTONS */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {filters.map((filter) => {
              const active = statusFilter === filter;

              const count =
                filter === "All"
                  ? counts.total
                  : filter === "Open"
                    ? counts.open
                    : filter === "In Progress"
                      ? counts.progress
                      : filter === "Resolved"
                        ? counts.resolved
                        : counts.closed;

              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "border-[#082D50] bg-[#082D50] text-white shadow-sm"
                      : "border-gray-200 bg-white text-gray-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#E87924]"
                  }`}
                >
                  {filter}

                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* LOADING STATE */}
        {loading ? (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-gray-200 border-t-[#F47721]" />

            <h3 className="mt-5 text-lg font-bold text-[#082D50]">
              Loading your requests
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Please wait while we fetch your support history.
            </p>
          </div>
        ) : tickets.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FFF3E9] text-3xl text-[#E87924]">
              ✉
            </div>

            <h2 className="mt-6 text-xl font-bold text-[#082D50]">
              No support requests yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              You haven't submitted any support requests.
              If you need help with an order or product, our team
              is here to assist you.
            </p>

            <button
              type="button"
              onClick={() => navigate("/home")}
              className="mt-7 rounded-xl bg-[#F47721] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#DF6818]"
            >
              Continue Shopping
            </button>
          </div>
        ) : filteredTickets.length === 0 ? (
          /* NO SEARCH RESULTS */
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-14 text-center shadow-sm">
            <div className="text-4xl text-gray-300">⌕</div>

            <h3 className="mt-4 text-lg font-bold text-[#082D50]">
              No matching tickets found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try a different search term or select another status.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
              }}
              className="mt-5 font-bold text-[#E87924] hover:underline"
            >
              Clear Search and Filters
            </button>
          </div>
        ) : (
          /* SUPPORT TICKET LIST */
          <div className="space-y-5">

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-gray-600">
                Showing{" "}
                <span className="font-extrabold text-[#082D50]">
                  {filteredTickets.length}
                </span>{" "}
                of {tickets.length} support requests
              </p>

              <p className="text-xs font-medium text-gray-400">
                Latest requests appear first
              </p>
            </div>

            {filteredTickets.map((ticket) => {
              const status = getTicketStatus(ticket.status);
              const progress = getProgress(status);

              return (
                <article
                  key={ticket._id}
                  className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition duration-200 hover:border-orange-100 hover:shadow-md"
                >
                  {/* CARD TOP ACCENT */}
                  <div className="h-1 bg-gradient-to-r from-[#082D50] via-[#E87924] to-[#F9B36C]" />

                  <div className="p-5 sm:p-7">

                    {/* TICKET HEADER */}
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                      <div className="min-w-0">
                        <div className="mb-2 flex items-center gap-2">
                          <span className="rounded-md bg-[#F1F5F9] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#082D50]">
                            Support Ticket
                          </span>

                          <span className="text-xs text-gray-400">
                            #{ticket.ticketId.split("-").pop()}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-gray-400">
                          Ticket Reference ID
                        </p>

                        <h3 className="mt-1 break-all text-base font-extrabold tracking-wide text-[#082D50] sm:text-lg">
                          {ticket.ticketId}
                        </h3>
                      </div>

                      <span
                        className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${statusStyles[status]}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${statusDots[status]}`}
                        />
                        {status}
                      </span>
                    </div>

                    {/* TICKET DETAILS */}
                    <div className="mt-6 grid gap-4 rounded-2xl bg-[#F8FAFC] p-4 sm:grid-cols-2">

                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-[#082D50] shadow-sm">
                          ◈
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-400">
                            Issue Category
                          </p>
                          <p className="mt-1 break-words text-sm font-bold text-[#082D50]">
                            {ticket.issue}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-[#082D50] shadow-sm">
                          ◷
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-400">
                            Submitted On
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#082D50]">
                            {formatDate(ticket.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* PROGRESS */}
                    <div className="mt-6">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#082D50]">
                          Request Progress
                        </p>

                        <span className="text-xs font-bold text-gray-500">
                          {status === "Closed"
                            ? "Closed"
                            : `${progress}%`}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            status === "Closed"
                              ? "bg-gray-400"
                              : status === "Resolved"
                                ? "bg-green-500"
                                : status === "In Progress"
                                  ? "bg-blue-500"
                                  : "bg-[#F47721]"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between text-[10px] font-medium text-gray-400 sm:text-xs">
                        <span>Submitted</span>
                        <span>Under Review</span>
                        <span>Completed</span>
                      </div>
                    </div>

                    {/* CUSTOMER MESSAGE */}
                    <div className="mt-6">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                        Your Message
                      </p>

                      <div className="rounded-2xl border border-gray-100 bg-white p-4">
                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">
                          {ticket.message}
                        </p>
                      </div>
                    </div>

                    {/* STATUS INFORMATION */}
                    <div
                      className={`mt-5 rounded-2xl border p-4 ${
                        status === "Resolved"
                          ? "border-green-100 bg-green-50"
                          : status === "Closed"
                            ? "border-gray-200 bg-gray-50"
                            : status === "In Progress"
                              ? "border-blue-100 bg-blue-50"
                              : "border-amber-100 bg-amber-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-lg">
                          {status === "Resolved"
                            ? "✓"
                            : status === "Closed"
                              ? "i"
                              : status === "In Progress"
                                ? "↻"
                                : "◷"}
                        </span>

                        <div>
                          <p
                            className={`text-sm font-bold ${
                              status === "Resolved"
                                ? "text-green-800"
                                : status === "Closed"
                                  ? "text-gray-700"
                                  : status === "In Progress"
                                    ? "text-blue-800"
                                    : "text-amber-800"
                            }`}
                          >
                            {status === "Resolved"
                              ? "Request Resolved"
                              : status === "Closed"
                                ? "Ticket Closed"
                                : status === "In Progress"
                                  ? "Our Team Is Working on It"
                                  : "Request Received"}
                          </p>

                          <p className="mt-1 text-xs leading-5 text-gray-600 sm:text-sm">
                            {getStatusMessage(status)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* CARD FOOTER */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                      <p className="text-xs text-gray-400">
                        Last updated: {formatDate(ticket.updatedAt)}
                      </p>

                      <span className="text-xs font-semibold text-[#082D50]">
                        O-Kart Customer Support
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* SUPPORT FOOTER */}
        <div className="mt-10 rounded-2xl border border-orange-100 bg-[#FFF8F2] px-5 py-6 text-center sm:px-8">
          <h3 className="font-bold text-[#082D50]">
            We're here to help!
          </h3>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            Thank you for choosing O-Kart. We appreciate your
            trust and are committed to making your experience better.
          </p>

          <p className="mt-4 text-xs font-bold tracking-widest text-[#E87924]">
            FROM THEIR ORIGIN, TO YOUR DOORSTEP
          </p>
        </div>

      </main>
    </div>
  );
};

export default MySupportRequestsPage;
