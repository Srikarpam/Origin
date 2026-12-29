
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../lib/firebase";
import Navbar from "../component/HomePage/Navbar";

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

type CallbackAppointment = {
  _id?: string;
  callbackId: string;
  name: string;
  email?: string;
  phone: string;
  issue: string;
  message?: string;
  appointmentDate: string;
  appointmentTime: string;
  timezone?: string;
  status:
    | "Pending"
    | "Confirmed"
    | "Rescheduled"
    | "Completed"
    | "Cancelled"
    | "Missed";
  assignedTo?: string;
  slotNumber?: number;
  createdAt?: string;
};

const statusStyles: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-green-50 text-green-700 border-green-200",
  Rescheduled: "bg-blue-50 text-blue-700 border-blue-200",
  Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-gray-100 text-gray-600 border-gray-200",
  Missed: "bg-red-50 text-red-700 border-red-200",
};

const statusMessages: Record<string, string> = {
  Pending:
    "Your callback request is waiting for admin confirmation. We will call you after confirming your appointment.",
  Confirmed:
    "Your callback appointment is confirmed! Our O-Kart team will call you at the scheduled time.",
  Rescheduled:
    "Your callback appointment has been rescheduled. Please check the updated date and time.",
  Completed:
    "Your callback has been completed. Thank you for choosing O-Kart!",
  Cancelled:
    "This callback appointment has been cancelled.",
  Missed:
    "This callback appointment was marked as missed. Please contact O-Kart support if you still need help.",
};

const statusIcons: Record<string, string> = {
  Pending: "◷",
  Confirmed: "✓",
  Rescheduled: "↻",
  Completed: "✓",
  Cancelled: "×",
  Missed: "!",
};

const formatDate = (date: string) => {
  if (!date) return "Not available";

  const parts = date.split("-");

  if (parts.length !== 3) return date;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const DetailItem = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-lg text-[#E87924]">
      {icon}
    </div>

    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-[#173653]">
        {value}
      </p>
    </div>
  </div>
);

const MyCallbackAppointmentsPage = () => {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<
    CallbackAppointment[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const user = auth.currentUser;

      if (!user) {
        setError("Please log in to view your callback appointments.");
        setAppointments([]);
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/support/callbacks/my-requests`,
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
          data.message || "Unable to fetch your callback appointments."
        );
      }

      setAppointments(data.callbacks || []);
    } catch (err) {
      console.error("Fetch callback appointments error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const pendingCount = appointments.filter(
    (item) => item.status === "Pending"
  ).length;

  const confirmedCount = appointments.filter(
    (item) => item.status === "Confirmed"
  ).length;

  const completedCount = appointments.filter(
    (item) => item.status === "Completed"
  ).length;

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-gray-800">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">

        {/* Page Header */}
        <section className="relative mb-8 overflow-hidden rounded-3xl bg-[#082D50] px-6 py-8 text-white shadow-lg sm:px-9 sm:py-10">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="absolute -bottom-24 right-32 h-52 w-52 rounded-full bg-[#F47721]/10 blur-2xl" />

          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-orange-200">
                <span className="h-2 w-2 rounded-full bg-[#F47721]" />
                MY ACCOUNT
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                My Callback Appointments
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                Keep track of your callback requests, scheduled appointments
                and confirmation updates from the O-Kart team.
              </p>
            </div>

            <button
              onClick={fetchAppointments}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F47721] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#E56712] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-lg">↻</span>
              {loading ? "Refreshing..." : "Refresh Appointments"}
            </button>
          </div>
        </section>

        {/* Summary Cards */}
        {!loading && !error && appointments.length > 0 && (
          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Total Appointments
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl">
                  ☎
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#082D50]">
                {appointments.length}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                All your callback requests
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Awaiting Confirmation
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-xl">
                  ◷
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-amber-600">
                {pendingCount}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Pending requests
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Confirmed / Completed
                </p>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-xl">
                  ✓
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-green-600">
                {confirmedCount + completedCount}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Confirmed or completed appointments
              </p>
            </div>
          </section>
        )}

        {/* Section Heading */}
        {!loading && !error && appointments.length > 0 && (
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#082D50]">
                Your Appointments
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                View the details and latest status of your requests.
              </p>
            </div>

            <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#D96818]">
              {appointments.length}{" "}
              {appointments.length === 1 ? "Request" : "Requests"}
            </span>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-orange-50 text-2xl text-[#E87924]">
              ☎
            </div>
            <h2 className="font-semibold text-[#082D50]">
              Loading your appointments
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Please wait while we retrieve your callback details.
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-500">
              !
            </div>

            <h2 className="mt-4 text-lg font-bold text-[#082D50]">
              Unable to Load Appointments
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm text-red-600">
              {error}
            </p>

            <button
              onClick={fetchAppointments}
              className="mt-6 rounded-xl bg-[#082D50] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#16466F]"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && appointments.length === 0 && (
          <div className="rounded-3xl border border-gray-100 bg-white px-6 py-14 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-50 text-4xl">
              ☎
            </div>

            <h2 className="mt-6 text-xl font-bold text-[#082D50]">
              No Callback Appointments Yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              You haven't requested a callback appointment yet.
              Whenever you need assistance, our team is happy to help.
            </p>

            <button
              onClick={() => navigate("/home")}
              className="mt-7 rounded-xl bg-[#F47721] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E56712]"
            >
              Explore O-Kart
            </button>
          </div>
        )}

        {/* Appointment Cards */}
        {!loading && !error && appointments.length > 0 && (
          <div className="space-y-6">
            {appointments.map((appointment) => (
              <article
                key={appointment._id || appointment.callbackId}
                className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                {/* Card Header */}
                <div className="flex flex-col justify-between gap-4 border-b border-gray-100 bg-gradient-to-r from-[#F8FAFD] to-white p-5 sm:flex-row sm:items-center sm:p-7">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#082D50] text-2xl text-white shadow-sm">
                      ☎
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Callback ID
                      </p>
                      <h3 className="mt-1 break-all text-base font-bold text-[#082D50] sm:text-lg">
                        {appointment.callbackId}
                      </h3>
                    </div>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold ${statusStyles[appointment.status] || "bg-gray-100 text-gray-700 border-gray-200"}`}
                  >
                    <span className="text-sm">
                      {statusIcons[appointment.status] || "•"}
                    </span>
                    {appointment.status}
                  </span>
                </div>

                {/* Appointment Details */}
                <div className="p-5 sm:p-7">
                  <div className="mb-5 flex items-center gap-2">
                    <span className="h-5 w-1 rounded-full bg-[#F47721]" />
                    <h4 className="font-bold text-[#082D50]">
                      Appointment Details
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailItem
                      label="Appointment Date"
                      value={formatDate(appointment.appointmentDate)}
                      icon="▦"
                    />

                    <DetailItem
                      label="Appointment Time"
                      value={`${appointment.appointmentTime}${appointment.timezone ? ` ${appointment.timezone}` : " IST"}`}
                      icon="◷"
                    />

                    <DetailItem
                      label="Phone Number"
                      value={appointment.phone || "Not available"}
                      icon="☎"
                    />

                    <DetailItem
                      label="Reason for Callback"
                      value={appointment.issue || "Not specified"}
                      icon="☰"
                    />

                    <DetailItem
                      label="Assigned Team Member"
                      value={appointment.assignedTo || "Not assigned yet"}
                      icon="♙"
                    />

                    {appointment.slotNumber && (
                      <DetailItem
                        label="Booking Slot"
                        value={`Slot ${appointment.slotNumber} of 3`}
                        icon="▣"
                      />
                    )}
                  </div>

                  {/* Additional Message */}
                  {appointment.message && (
                    <div className="mt-5 rounded-2xl border border-gray-100 bg-[#F8FAFC] p-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-400">
                        Additional Message
                      </p>
                      <p className="mt-2 text-sm leading-6 text-gray-700">
                        {appointment.message}
                      </p>
                    </div>
                  )}

                  {/* Status Information */}
                  <div
                    className={`mt-6 flex items-start gap-3 rounded-2xl border p-5 ${
                      appointment.status === "Pending"
                        ? "border-amber-100 bg-amber-50"
                        : appointment.status === "Confirmed"
                        ? "border-green-100 bg-green-50"
                        : appointment.status === "Rescheduled"
                        ? "border-blue-100 bg-blue-50"
                        : appointment.status === "Completed"
                        ? "border-emerald-100 bg-emerald-50"
                        : appointment.status === "Missed"
                        ? "border-red-100 bg-red-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <span className="mt-0.5 text-xl">
                      {statusIcons[appointment.status] || "•"}
                    </span>

                    <div>
                      <p className="text-sm font-bold text-[#082D50]">
                        {appointment.status === "Pending"
                          ? "Awaiting Admin Confirmation"
                          : appointment.status === "Confirmed"
                          ? "Appointment Confirmed"
                          : appointment.status === "Rescheduled"
                          ? "Appointment Rescheduled"
                          : appointment.status === "Completed"
                          ? "Callback Completed"
                          : appointment.status === "Cancelled"
                          ? "Appointment Cancelled"
                          : "Callback Missed"}
                      </p>

                      <p className="mt-1 text-sm leading-6 text-gray-600">
                        {statusMessages[appointment.status] ||
                          "Please contact O-Kart support for more information."}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Footer Help */}
        <div className="mt-8 rounded-2xl border border-orange-100 bg-orange-50/70 p-5 text-center sm:p-6">
          <p className="text-sm font-semibold text-[#082D50]">
            Need help with your callback appointment?
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Our O-Kart team is here to assist you with your requests.
          </p>
        </div>
      </main>
    </div>
  );
};

export default MyCallbackAppointmentsPage;
