
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../lib/firebase";
import {
  Minus,
  Maximize2,
  Minimize2,
  X,
  MessageCircle,
  Phone,
  Mail,
  CalendarDays,
} from "lucide-react";

type ChatMessage = {
  sender: "bot" | "user";
  text: string;
  showContactOptions?: boolean;
  showOrderButton?: boolean;
};

type FormPanel = "none" | "support" | "callback";

type SupportForm = {
  name: string;
  email: string;
  phone: string;
  issue: string;
  message: string;
};

type CallbackForm = {
  name: string;
  email: string;
  phone: string;
  appointmentDate: string;
  appointmentTime: string;
};

const API_URL =
  import.meta.env.VITE_API_URL || "https://okart-backend-li2v.onrender.com/api";

const SUPPORT_WHATSAPP =
  import.meta.env.VITE_OKART_SUPPORT_WHATSAPP || "";

const SUPPORT_EMAIL =
  import.meta.env.VITE_OKART_SUPPORT_EMAIL || "okartorigin@gmail.com";
const questions = [
  "Explore Pootharekulu varieties",
  "Ingredients & freshness",
  "Track my order",
  "Payment & refunds",
  "Contact support",
];

const initialSupportForm: SupportForm = {
  name: "",
  email: "",
  phone: "",
  issue: "Order",
  message: "",
};

const initialCallbackForm: CallbackForm = {
  name: "",
  email: "",
  phone: "",
  appointmentDate: "",
  appointmentTime: "",
};

// Generate 30-minute appointment slots from 8 PM to 7 AM.
const CALLBACK_TIME_SLOTS = [
  ...Array.from({ length: 8 }, (_, index) => {
    const totalMinutes = 20 * 60 + index * 30;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return {
      value: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
      label: `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} PM`,
    };
  }),

  ...Array.from({ length: 14 }, (_, index) => {
    const hours = Math.floor(index / 2);
    const minutes = (index % 2) * 30;

    return {
      value: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
      label: `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} AM (next day)`,
    };
  }),
];

const getTodayISTDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const isFutureCallbackSlot = (date: string, time: string) => {
  if (!date || !time) return false;

  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);

  const nextDay = hours < 7 ? 1 : 0;

  const slotUtc =
    Date.UTC(year, month - 1, day + nextDay, hours, minutes) -
    330 * 60 * 1000;

  return slotUtc > Date.now();
};

const Chatbot = () => {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState(auth.currentUser);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [activePanel, setActivePanel] = useState<FormPanel>("none");

  const [supportForm, setSupportForm] =
    useState<SupportForm>(initialSupportForm);

  const [callbackForm, setCallbackForm] =
    useState<CallbackForm>(initialCallbackForm);

  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [callbackSubmitting, setCallbackSubmitting] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "bot",
      text: "Namaskaram! 👋 Welcome to O-Kart. How can we help you today?",
    },
  ]);

  // Listen for Firebase login/logout and prefill customer details.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);

      if (user) {
        setSupportForm((previous) => ({
          ...previous,
          name: user.displayName || previous.name,
          email: user.email || previous.email,
        }));

        setCallbackForm((previous) => ({
          ...previous,
          name: user.displayName || previous.name,
          email: user.email || previous.email,
        }));
      } else {
        setCallbackForm((previous) => ({
          ...previous,
          name: "",
          email: "",
        }));
      }
    });

    return () => unsubscribe();
  }, []);

  const addMessage = (message: ChatMessage) => {
    setMessages((previous) => [...previous, message]);
  };

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    const user = auth.currentUser;

    if (user) {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  };

  // Track customer orders.
  const trackCustomerOrders = async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        addMessage({
          sender: "bot",
          text: "Please log in to your O-Kart account to track your orders.",
        });
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch(`${API_URL}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch your orders.");
      }

      if (!data.orders || data.orders.length === 0) {
        addMessage({
          sender: "bot",
          text: "You don't have any orders yet. Once you place an order, you can track it here.",
        });
        return;
      }

      const orderText = data.orders
        .map((order: any, index: number) => {
          const items = (order.items || [])
            .map(
              (item: any) =>
                `${item.name} (Quantity: ${item.quantity})`
            )
            .join(", ");

          return (
            `Order ${index + 1}\n` +
            `Order ID: ${order.orderId}\n` +
            `Products: ${items}\n` +
            `Total: ₹${order.total}\n` +
            `Order Status: ${order.status}\n` +
            `Payment Status: ${order.paymentStatus}`
          );
        })
        .join("\n\n--------------------\n\n");

      addMessage({
        sender: "bot",
        text: `Here are your recent orders:\n\n${orderText}`,
        showOrderButton: true,
      });
    } catch (error) {
      console.error("Order tracking error:", error);

      addMessage({
        sender: "bot",
        text: "Sorry, I couldn't fetch your orders right now. Please try again or visit My Orders.",
        showOrderButton: true,
      });
    }
  };

  // Get an answer from the chatbot backend.
  const getBackendAnswer = async (message: string) => {
    try {
      const response = await fetch(`${API_URL}/chatbot/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to process your question.");
      }

      addMessage({
        sender: "bot",
        text: data.answer || "Sorry, I couldn't find an answer.",
      });
    } catch (error) {
      console.error("Chatbot API error:", error);

      addMessage({
        sender: "bot",
        text: "Sorry, I'm unable to connect to O-Kart support right now. Please try again.",
      });
    }
  };

  const processQuestion = async (message: string) => {
    const normalized = message.toLowerCase();

    if (
      normalized.includes("track") ||
      normalized.includes("delivery") ||
      normalized.includes("order status") ||
      normalized.includes("where is my order")
    ) {
      await trackCustomerOrders();
      return;
    }

    if (
      normalized.includes("contact support") ||
      normalized === "contact us"
    ) {
      setActivePanel("none");

      addMessage({
        sender: "bot",
        text: "We're happy to help! Choose how you'd like to contact O-Kart.",
        showContactOptions: true,
      });

      return;
    }

    await getBackendAnswer(message);
  };

  const handleQuestion = async (question: string) => {
    if (isSending) return;

    addMessage({ sender: "user", text: question });

    setIsSending(true);

    try {
      await processQuestion(question);
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const message = input.trim();

    if (!message || isSending) return;

    addMessage({ sender: "user", text: message });
    setInput("");
    setIsSending(true);

    try {
      await processQuestion(message);
    } finally {
      setIsSending(false);
    }
  };

  const updateSupportForm = (
    field: keyof SupportForm,
    value: string
  ) => {
    setSupportForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateCallbackForm = (
    field: keyof CallbackForm,
    value: string
  ) => {
    setCallbackForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "appointmentDate" ? { appointmentTime: "" } : {}),
    }));
  };

  // Submit existing support ticket.
  const handleSupportSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (supportSubmitting) return;

    setSupportSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/support`, {
        method: "POST",
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          name: supportForm.name.trim(),
          email: supportForm.email.trim(),
          phone: supportForm.phone.trim(),
          issue: supportForm.issue,
          message: supportForm.message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit support request.");
      }

      setActivePanel("none");

      addMessage({
        sender: "bot",
        text: data.ticketId
          ? `Thank you for contacting O-Kart!\n\nYour support ticket ID is: ${data.ticketId}\n\nOur team will contact you.`
          : "Your support request has been submitted successfully. Our team will contact you.",
      });

      setSupportForm({
        ...initialSupportForm,
        name: firebaseUser?.displayName || "",
        email: firebaseUser?.email || "",
      });
    } catch (error) {
      console.error("Support request error:", error);

      addMessage({
        sender: "bot",
        text:
          error instanceof Error
            ? `Unable to submit your support request: ${error.message}`
            : "Unable to submit your support request. Please try again.",
      });
    } finally {
      setSupportSubmitting(false);
    }
  };

  // Submit callback appointment.
  const handleCallbackSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (callbackSubmitting) return;

    const customerName =
      firebaseUser?.displayName?.trim() || callbackForm.name.trim();

    const customerEmail =
      firebaseUser?.email?.trim() || callbackForm.email.trim();

    if (!customerName) {
      addMessage({
        sender: "bot",
        text: "Please enter your name.",
      });
      return;
    }

    if (!callbackForm.phone.trim()) {
      addMessage({
        sender: "bot",
        text: "Please enter your phone number.",
      });
      return;
    }

    if (!callbackForm.appointmentDate || !callbackForm.appointmentTime) {
      addMessage({
        sender: "bot",
        text: "Please select an appointment date and time.",
      });
      return;
    }

    if (
      !isFutureCallbackSlot(
        callbackForm.appointmentDate,
        callbackForm.appointmentTime
      )
    ) {
      addMessage({
        sender: "bot",
        text: "That appointment time has already passed. Please choose a future time.",
      });
      return;
    }

    setCallbackSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/support/callbacks`, {
        method: "POST",
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          name: customerName,
          email: customerEmail,
          phone: callbackForm.phone.trim(),
          issue: "Other",
          message: "",
          appointmentDate: callbackForm.appointmentDate,
          appointmentTime: callbackForm.appointmentTime,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit your callback request."
        );
      }

      setActivePanel("none");

      addMessage({
        sender: "bot",
        text:
          `Your callback request has been submitted successfully!\n\n` +
          `Callback ID: ${data.callbackId}\n` +
          `Appointment date: ${callbackForm.appointmentDate}\n` +
          `Appointment time: ${callbackForm.appointmentTime} IST\n` +
          `Status: Pending admin confirmation\n\n` +
          `Our O-Kart team will call you after confirming your appointment.`,
      });

      setCallbackForm({
        ...initialCallbackForm,
        name: firebaseUser?.displayName || "",
        email: firebaseUser?.email || "",
      });
    } catch (error) {
      console.error("Callback request error:", error);

      addMessage({
        sender: "bot",
        text:
          error instanceof Error
            ? `Unable to submit your callback request: ${error.message}`
            : "Unable to submit your callback request. Please try again.",
      });
    } finally {
      setCallbackSubmitting(false);
    }
  };

  const openCallbackForm = () => {
    setActivePanel("callback");

    setCallbackForm((previous) => ({
      ...previous,
      name: firebaseUser?.displayName || previous.name,
      email: firebaseUser?.email || previous.email,
    }));
  };

  const openSupportForm = () => {
    setActivePanel("support");

    setSupportForm((previous) => ({
      ...previous,
      name: firebaseUser?.displayName || previous.name,
      email: firebaseUser?.email || previous.email,
    }));
  };

  
return (
    <div
      className={
        isMaximized
          ? "fixed inset-3 z-[100]"
          : "fixed bottom-24 right-5 z-[100] sm:right-7"
      }
    >
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open O-Kart support"
          className="group relative flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-white/80 bg-[#F47721] text-white shadow-[0_8px_30px_rgba(8,45,80,0.28)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:bg-orange-600 hover:shadow-[0_12px_35px_rgba(244,119,33,0.4)] active:scale-95"
        >
          <MessageCircle
            size={27}
            strokeWidth={2.3}
            className="transition-transform duration-300 group-hover:scale-110"
          />

          {/* Online indicator */}
          <span className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-400" />

          {/* Tooltip */}
          <span className="pointer-events-none absolute right-[76px] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#0B3154] px-4 py-2.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100 sm:block">
            Chat with O-Kart
          </span>
        </button>
      )}


      {isOpen && (
        <div
  className={`flex flex-col overflow-hidden border border-white/70 bg-white shadow-[0_20px_70px_rgba(8,45,80,0.25)] ${
    isMaximized
      ? "h-full w-full rounded-2xl"
      : isMinimized
        ? "h-auto w-[340px] max-w-[calc(100vw-32px)] rounded-2xl"
        : "h-[min(650px,calc(100dvh-120px))] w-[420px] max-w-[calc(100vw-32px)] rounded-2xl"
  }`}
>
          {/* Header */}
          
<div className="relative flex shrink-0 items-center justify-between overflow-hidden bg-gradient-to-r from-[#082D50] to-[#16466D] px-4 py-4 text-white">

  <div className="pointer-events-none absolute -right-8 -top-12 h-32 w-32 rounded-full bg-orange-400/10 blur-2xl" />

  <div className="relative flex items-center gap-3">

    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-orange-300/30 bg-[#F47721] shadow-lg">
      <MessageCircle size={22} strokeWidth={2.3} />
    </div>

    <div>
      <h3 className="text-base font-extrabold tracking-wide">
        O-Kart Assistant
      </h3>

      <p className="mt-1 flex items-center gap-1.5 text-xs text-blue-100">
        <span className="h-2 w-2 rounded-full bg-green-400" />
        Here to help with your sweet selection
      </p>
    </div>

  </div>


            <div className="flex items-center gap-2">
              <button
                type="button"
                title="Minimize"
                onClick={() => setIsMinimized((previous) => !previous)}
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15"
              >
                {isMinimized ? <Maximize2 size={18} /> : <Minus size={18} />}
              </button>

              <button
                type="button"
                title="Maximize"
                onClick={() => {
                  setIsMinimized(false);
                  setIsMaximized((previous) => !previous);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15"
              >
                {isMaximized ? (
                  <Minimize2 size={18} />
                ) : (
                  <Maximize2 size={18} />
                )}
              </button>

              <button
                type="button"
                title="Close"
                onClick={() => {
                  setIsOpen(false);
                  setIsMinimized(false);
                  setIsMaximized(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Message history */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${
                      message.sender === "user"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[95%] whitespace-pre-line break-words rounded-2xl p-3 text-sm leading-relaxed shadow-sm ${
                        message.sender === "user"
                          ? "rounded-tr-none bg-orange-500 text-white"
                          : "rounded-tl-none bg-white text-gray-700"
                      }`}
                    >
                      {message.text}

                      {message.showOrderButton && (
                        <button
                          type="button"
                          onClick={() => navigate("/orders")}
                          className="mt-3 block rounded-lg bg-orange-500 px-4 py-2 font-medium text-white hover:bg-orange-600"
                        >
                          View My Orders →
                        </button>
                      )}

                      {message.showContactOptions && (
                        <div className="mt-4 space-y-3">
                          <p className="font-semibold text-gray-800">
                            Contact O-Kart directly
                          </p>

                          <button
                            type="button"
                            onClick={openCallbackForm}
                            className="flex w-full items-center gap-3 rounded-xl border border-blue-200 p-3 text-left text-gray-700 hover:bg-blue-50"
                          >
                            <Phone className="text-blue-600" size={20} />
                            <span>Request a Callback</span>
                          </button>

                          <button
                            type="button"
                            onClick={openSupportForm}
                            className="flex w-full items-center gap-3 rounded-xl border border-orange-200 p-3 text-left text-gray-700 hover:bg-orange-50"
                          >
                            <Mail className="text-orange-600" size={20} />
                            <span>Submit a Support Ticket</span>
                          </button>

                          {SUPPORT_WHATSAPP && (
                            <a
                              href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent("Hello O-Kart Support, I need help.")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 rounded-xl border border-green-200 p-3 text-gray-700 hover:bg-green-50"
                            >
                              <MessageCircle
                                className="text-green-600"
                                size={20}
                              />
                              WhatsApp Support
                            </a>
                          )}

{SUPPORT_EMAIL && (
  <a
    href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      "O-Kart Customer Support"
    )}`}
    className="flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-left text-gray-700 transition hover:border-blue-300 hover:bg-blue-100"
  >
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
      <Mail className="text-[#0B3154]" size={20} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="font-semibold text-[#0B3154]">
        Email Support
      </p>
      <p className="mt-0.5 break-all text-xs text-gray-500">
        {SUPPORT_EMAIL}
      </p>
    </div>
  </a>
)}

                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isSending && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl bg-white p-3 text-sm text-gray-500 shadow-sm">
                      O-Kart is typing...
                    </div>
                  </div>
                )}
              </div>

              {/* One active form only */}
              {activePanel === "callback" && (
                <div className="max-h-[55%] shrink-0 overflow-y-auto border-t bg-white p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-[#0B3154]">
                        Schedule a Callback
                      </h4>
                      <p className="mt-1 text-xs text-gray-500">
                        Choose a convenient time for our team to call you.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePanel("none")}
                      aria-label="Close callback form"
                      className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <form onSubmit={handleCallbackSubmit} className="space-y-3">
                    {!firebaseUser && (
                      <>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={callbackForm.name}
                            onChange={(event) =>
                              updateCallbackForm("name", event.target.value)
                            }
                            placeholder="Enter your name"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Email Address (Optional)
                          </label>
                          <input
                            type="email"
                            maxLength={254}
                            value={callbackForm.email}
                            onChange={(event) =>
                              updateCallbackForm("email", event.target.value)
                            }
                            placeholder="Enter your email"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                          />
                        </div>
                      </>
                    )}

                    {firebaseUser && (
                      <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
                        Booking for {firebaseUser.displayName || firebaseUser.email}.
                        Your account details will be used automatically.
                      </p>
                    )}

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={20}
                        value={callbackForm.phone}
                        onChange={(event) =>
                          updateCallbackForm("phone", event.target.value)
                        }
                        placeholder="Enter the number we should call"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
                        <CalendarDays size={16} />
                        Appointment Date *
                      </label>
                      <input
                        type="date"
                        required
                        min={getTodayISTDate()}
                        value={callbackForm.appointmentDate}
                        onChange={(event) =>
                          updateCallbackForm(
                            "appointmentDate",
                            event.target.value
                          )
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Select the date on which the evening appointment window starts.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Available Time Slot (IST) *
                      </label>
                      <select
                        required
                        disabled={!callbackForm.appointmentDate}
                        value={callbackForm.appointmentTime}
                        onChange={(event) =>
                          updateCallbackForm(
                            "appointmentTime",
                            event.target.value
                          )
                        }
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 disabled:bg-gray-100"
                      >
                        <option value="">Select a time slot</option>

                        {CALLBACK_TIME_SLOTS.filter((slot) =>
                          isFutureCallbackSlot(
                            callbackForm.appointmentDate,
                            slot.value
                          )
                        ).map((slot) => (
                          <option key={slot.value} value={slot.value}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <p className="rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
                      Every day · 30-minute slots · 8:00 PM to 7:00 AM IST.
                      Maximum 3 requests per slot. Your appointment is pending
                      until an admin confirms it.
                    </p>

                    <button
                      type="submit"
                      disabled={callbackSubmitting}
                      className="w-full rounded-lg bg-[#F47721] px-4 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {callbackSubmitting
                        ? "Submitting..."
                        : "Request a Callback"}
                    </button>
                  </form>
                </div>
              )}

              {/* Existing support ticket form */}
              {activePanel === "support" && (
                <div className="max-h-[55%] shrink-0 overflow-y-auto border-t bg-white p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-[#0B3154]">
                        Submit a Support Ticket
                      </h4>
                      <p className="mt-1 text-xs text-gray-500">
                        Tell us how we can help.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePanel("none")}
                      aria-label="Close support form"
                      className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <form onSubmit={handleSupportSubmit} className="space-y-3">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={supportForm.name}
                        onChange={(event) =>
                          updateSupportForm("name", event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        maxLength={254}
                        value={supportForm.email}
                        onChange={(event) =>
                          updateSupportForm("email", event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Phone Number (Optional)
                      </label>
                      <input
                        type="tel"
                        maxLength={20}
                        value={supportForm.phone}
                        onChange={(event) =>
                          updateSupportForm("phone", event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Select Issue *
                      </label>
                      <select
                        value={supportForm.issue}
                        onChange={(event) =>
                          updateSupportForm("issue", event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      >
                        <option value="Order">Order</option>
                        <option value="Delivery">Delivery</option>
                        <option value="Payment">Payment</option>
                        <option value="Refund">Refund</option>
                        <option value="Product">Product</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Your Message *
                      </label>
                      <textarea
                        required
                        maxLength={2000}
                        rows={3}
                        value={supportForm.message}
                        onChange={(event) =>
                          updateSupportForm("message", event.target.value)
                        }
                        placeholder="Describe your issue..."
                        className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={supportSubmitting}
                      className="w-full rounded-lg bg-[#F47721] px-4 py-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                    >
                      {supportSubmitting
                        ? "Submitting..."
                        : "Submit Support Request"}
                    </button>
                  </form>
                </div>
              )}

              {/* Quick Questions */}
              <div className="shrink-0 border-t bg-white px-3 pb-2 pt-3">
                <p className="mb-2 text-xs font-semibold text-gray-500">
                  QUICK QUESTIONS
                </p>

                <div className="flex gap-2 overflow-x-auto pb-2">
                  {questions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={
                        isSending ||
                        supportSubmitting ||
                        callbackSubmitting
                      }
                      onClick={() => handleQuestion(question)}
                      className="shrink-0 rounded-full border border-orange-200 px-3 py-2 text-xs text-gray-700 transition hover:border-orange-500 hover:bg-orange-50 disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat input */}
              <form
                onSubmit={handleSend}
                className="flex shrink-0 items-center gap-2 border-t border-gray-100 bg-white p-4"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Type your question..."
                  className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-orange-500"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isSending}
                  aria-label="Send message"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F47721] text-white shadow-md transition hover:scale-105 hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ➤
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Chatbot;
