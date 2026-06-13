import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import QRCode from "qrcode";
import "./react-overrides.css";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (window.location.port === "5173" ? "http://127.0.0.1:5000" : "")
).replace(/\/$/, "");
const SESSION_KEY = "tourPlannerIndiaSessionV1";
const THEME_KEY = "tourPlannerIndiaThemeV1";
const BOOKING_ACCESS_KEY = "tourPlannerIndiaBookingAccessV1";
const GUEST_INVITE_KEY = "tourPlannerIndiaGuestInviteV1";
const PACKAGE_PAGE_SIZE = 6;
const CONTACT_EMAIL = "mananarora0010@gmail.com";
const CONTACT_PHONE = "8923997966";
const DEFAULT_PAYMENT_CONFIG = {
  upi: { enabled: true, id: "mananarora661@okaxis", name: "Manan Arora" },
  razorpay: { enabled: false, keyId: "", mode: "demo", methods: ["Card", "UPI", "NetBanking", "Wallet"] },
  offline: { enabled: true, methods: ["Cash"], adminOnly: true },
  demoAccess: { enabled: true, note: "Local demo mode lets the payment board work for existing bookings without login." }
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const today = () => new Date().toISOString().slice(0, 10);
const statusClass = (status) => `status-${String(status).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const RAZORPAY_CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
const buildUpiLink = ({ bookingId, amount, upiId, merchantName }) => {
  const params = new URLSearchParams({
    pa: upiId,
    pn: merchantName,
    am: Number(amount || 0).toFixed(2),
    cu: "INR",
    tn: `Tour Planner India ${bookingId}`
  });
  return `upi://pay?${params.toString()}`;
};
const loadRazorpayCheckout = () => {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_CHECKOUT_SCRIPT}"]`);
    const script = existing || document.createElement("script");
    const timer = window.setTimeout(() => {
      if (window.Razorpay) resolve();
      else reject(new Error("Razorpay Checkout could not load. Check internet or use demo mode without Razorpay keys."));
    }, 8000);

    script.addEventListener("load", () => {
      window.clearTimeout(timer);
      resolve();
    }, { once: true });
    script.addEventListener("error", () => {
      window.clearTimeout(timer);
      reject(new Error("Razorpay Checkout could not load. Check internet or use demo mode without Razorpay keys."));
    }, { once: true });

    if (!existing) {
      script.src = RAZORPAY_CHECKOUT_SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
  });
};

const featureCards = [
  ["01", "Secure user registration and login", "PBKDF2 password hashing and role-safe sessions run on the Node backend."],
  ["02", "Admin authentication", "Admin-only APIs protect packages, destinations, bookings, uploads, and content."],
  ["03", "Dynamic package listing", "Packages render from SQL-backed Node APIs and update after admin changes."],
  ["04", "Search, filter, sort, paginate", "Customers can search by destination, type, budget, rating, price, and page through results."],
  ["05", "Destination-wise packages", "Indian destination cards filter the package catalog instantly."],
  ["06", "Booking and enquiry management", "Bookings and enquiries flow into admin tables and reports."],
  ["07", "Cash, Card, and UPI payments", "Razorpay Checkout works when keys are configured, with local cash/card demo and UPI QR fallback."],
  ["08", "GST invoice generation", "Bookings calculate GST and expose downloadable PDF invoices."],
  ["09", "Upload folder storage", "Admin image uploads are saved into the server uploads folder."],
  ["10", "Email and SMS confirmations", "SMTP and Twilio adapters send confirmations when credentials are configured."],
  ["11", "User profile and history", "Customers can view bookings, invoices, totals, and payment status."],
  ["12", "Responsive and dark mode", "React UI supports mobile navigation and persistent dark mode."]
];

const popularPlaces = [
  ["Golden Triangle", "Delhi, Agra, and Jaipur heritage circuit with forts, food, markets, and Taj Mahal views."],
  ["Kerala Backwaters", "Houseboat stays, tea hills, coastal leisure, and wellness retreats."],
  ["Goa Coast", "Beaches, nightlife, churches, seafood, and relaxed resort holidays."]
];

const heroStats = [
  ["50k+", "Happy travellers"],
  ["120+", "Curated Indian routes"],
  ["4.9/5", "Average trip rating"]
];

const trustBadges = [
  ["GST Ready", "Invoices and tax totals generated automatically."],
  ["Cash + Card + UPI", "Live Razorpay checkout, UPI QR, and local demo fallback."],
  ["Admin Control", "Bookings, packages, reviews, blogs, and reports in one panel."],
  ["Mobile First", "Designed for phones, tablets, laptops, and desktops."]
];

const journeySteps = [
  ["01", "Discover", "Filter packages by destination, theme, budget, and ratings."],
  ["02", "Book", "Create a GST-ready booking with customer details and travel date."],
  ["03", "Pay", "Use Razorpay card checkout, UPI QR, or admin-recorded cash."],
  ["04", "Travel", "Download invoice, track status, and manage history from the panel."]
];

const adminTabs = [
  { id: "overview", label: "Dashboard", icon: "◆" },
  { id: "packages", label: "Packages", icon: "✈" },
  { id: "destinations", label: "Destinations", icon: "⌖" },
  { id: "bookings", label: "Bookings", icon: "▣" },
  { id: "enquiries", label: "Enquiries", icon: "✉" },
  { id: "content", label: "Content", icon: "★" },
  { id: "gateway", label: "Gateway API", icon: "₹" },
  { id: "reports", label: "Reports", icon: "↗" }
];

const customerPanelTabs = [
  { id: "overview", label: "Overview" },
  { id: "bookings", label: "My Trips" },
  { id: "payments", label: "Payments" },
  { id: "support", label: "Support" }
];

const professionalAdminTabs = [
  { id: "overview", label: "Dashboard", icon: "01" },
  { id: "packages", label: "Packages", icon: "02" },
  { id: "destinations", label: "Destinations", icon: "03" },
  { id: "bookings", label: "Bookings", icon: "04" },
  { id: "enquiries", label: "Enquiries", icon: "05" },
  { id: "content", label: "Content", icon: "06" },
  { id: "gateway", label: "Gateway API", icon: "07" },
  { id: "reports", label: "Reports", icon: "08" }
];

function getStoredSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function getStoredBookingAccess() {
  try {
    return JSON.parse(localStorage.getItem(BOOKING_ACCESS_KEY)) || {};
  } catch {
    return {};
  }
}

function couponDiscountFromCode(couponCode) {
  const match = String(couponCode || "").toUpperCase().match(/^TPI-GUEST-([2-5])-[A-Z0-9]{4,10}$/);
  return match ? Number(match[1]) : 0;
}

function createGuestInvite(discountRate = Math.floor(Math.random() * 4) + 2) {
  const stableDiscountRate = Math.max(2, Math.min(5, Math.round(Number(discountRate) || 2)));
  const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  return {
    couponCode: `TPI-GUEST-${stableDiscountRate}-${inviteCode}`,
    discountRate: stableDiscountRate,
    createdAt: new Date().toISOString()
  };
}

function inviteFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const couponCode = String(params.get("invite") || "").trim().toUpperCase();
  const discountRate = couponDiscountFromCode(couponCode) || Number(params.get("discount") || 0);
  if (/^TPI-GUEST-([2-5]-)?[A-Z0-9]{4,10}$/.test(couponCode) && Number.isFinite(discountRate) && discountRate >= 2 && discountRate <= 5) {
    return { couponCode, discountRate, createdAt: new Date().toISOString() };
  }
  return null;
}

function getStoredGuestInvite() {
  const linkedInvite = inviteFromUrl();
  if (linkedInvite) return linkedInvite;
  try {
    const storedInvite = JSON.parse(localStorage.getItem(GUEST_INVITE_KEY));
    const discountRate = couponDiscountFromCode(storedInvite?.couponCode) || Number(storedInvite?.discountRate);
    if (storedInvite?.couponCode && discountRate >= 2 && discountRate <= 5) return { ...storedInvite, discountRate };
  } catch {
  }
  return createGuestInvite();
}

function inviteLinkFor(invite) {
  const url = new URL(window.location.href);
  url.searchParams.set("invite", invite.couponCode);
  url.searchParams.set("discount", invite.discountRate);
  return url.toString();
}

function profileInitials(name = "Guest") {
  const parts = String(name || "Guest").trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : parts[0]?.slice(0, 2) || "G").toUpperCase();
}

function App() {
  const [state, setState] = useState({
    users: [],
    destinations: [],
    packages: [],
    bookings: [],
    enquiries: [],
    blogs: [],
    reviews: [],
    payments: [],
    invoices: [],
    upload_files: [],
    notifications: []
  });
  const [session, setSession] = useState(getStoredSession);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState("login");
  const [authRole, setAuthRole] = useState("customer");
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || "light");
  const [toast, setToast] = useState("");
  const [paymentConfig, setPaymentConfig] = useState(DEFAULT_PAYMENT_CONFIG);
  const [bookingAccessTokens, setBookingAccessTokens] = useState(getStoredBookingAccess);
  const [profileOpen, setProfileOpen] = useState(false);
  const [filters, setFilters] = useState({ search: "", destination: "", type: "", budget: "", sort: "recommended" });
  const [packagePage, setPackagePage] = useState(1);
  const [bookingPackageId, setBookingPackageId] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [selectedPaymentBooking, setSelectedPaymentBooking] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentCouponToken, setPaymentCouponToken] = useState("");
  const [paymentNote, setPaymentNote] = useState("No booking selected yet.");
  const [upiPayment, setUpiPayment] = useState(null);
  const [cardPaymentOpen, setCardPaymentOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [adminTab, setAdminTab] = useState("overview");
  const [customerPanelTab, setCustomerPanelTab] = useState("overview");
  const [adminBookingFilters, setAdminBookingFilters] = useState({ search: "", status: "", paymentStatus: "", sort: "created-desc" });
  const [editTarget, setEditTarget] = useState(null);
  const [heroSlide, setHeroSlide] = useState(0);
  const [guestInvite, setGuestInvite] = useState(getStoredGuestInvite);

  const token = session?.token;
  const isAdmin = session?.role === "admin";
  const isCustomer = session?.role === "customer";
  const isGuest = !session;
  const merchantUpiId = paymentConfig.upi?.id || DEFAULT_PAYMENT_CONFIG.upi.id;
  const merchantUpiName = paymentConfig.upi?.name || DEFAULT_PAYMENT_CONFIG.upi.name;
  const isRazorpayLive = Boolean(paymentConfig.razorpay?.enabled);
  const hasDemoPaymentAccess = Boolean(paymentConfig.demoAccess?.enabled);
  const paymentGatewayLabel = isRazorpayLive ? "Razorpay live checkout enabled" : "Local demo gateway enabled";
  const navItems = isAdmin
    ? [
        ["admin-panel", "Admin Panel"],
        ["contact", "Contact"]
      ]
    : isCustomer
      ? [
          ["home", "Home"],
          ["packages", "Packages"],
          ["booking", "Booking"],
          ["user-panel", "User Panel"],
          ["content", "Reviews"],
          ["contact", "Contact"]
        ]
      : [
          ["home", "Home"],
          ["destinations", "Destinations"],
          ["packages", "Packages"],
          ["booking", "Booking"],
          ["contact", "Contact"]
        ];
  const guestInviteWithLink = useMemo(() => ({ ...guestInvite, inviteLink: inviteLinkFor(guestInvite) }), [guestInvite]);
  const gatewayConfigured = Boolean(paymentConfig.razorpay?.enabled && paymentConfig.razorpay?.keyId && paymentConfig.razorpay?.hasSecret);

  const scrollToRolePanel = (role) => {
    const target = role === "admin" ? "#admin-panel" : "#user-panel";
    window.setTimeout(() => document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(""), 2600);
  };

  const apiRequest = async (path, options = {}) => {
    const response = await fetch(`${API_BASE}${path}`, {
      method: options.method || "GET",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.bookingAccessToken ? { "X-Booking-Access-Token": options.bookingAccessToken } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Request failed.");
    return payload;
  };

  const refreshState = async () => {
    const payload = await fetch(`${API_BASE}/api/state`).then((response) => response.json());
    setState(payload.state);
  };

  const refreshConfig = async () => {
    const payload = await fetch(`${API_BASE}/api/config`).then((response) => response.json());
    setPaymentConfig({ ...DEFAULT_PAYMENT_CONFIG, ...(payload.payments || {}) });
  };

  useEffect(() => {
    refreshState().catch(() => showToast("Backend API is not running."));
    refreshConfig().catch(() => setPaymentConfig(DEFAULT_PAYMENT_CONFIG));
  }, []);

  useEffect(() => {
    document.body.classList.toggle("nav-open", menuOpen);
  }, [menuOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);

  useEffect(() => {
    localStorage.setItem(BOOKING_ACCESS_KEY, JSON.stringify(bookingAccessTokens));
  }, [bookingAccessTokens]);

  useEffect(() => {
    localStorage.setItem(GUEST_INVITE_KEY, JSON.stringify(guestInvite));
  }, [guestInvite]);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const animatedItems = document.querySelectorAll(
      ".section__heading, .destination-card, .package-card, .booking-card, .feature-card, .access-card, .blog-card, .review-card, .admin-shell, .place-card, .trust-strip article, .journey-studio, .journey-spotlight, .journey-steps article, .cta__inner"
    );

    animatedItems.forEach((item) => item.classList.add("motion-ready"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("motion-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
    );

    animatedItems.forEach((item) => observer.observe(item));

    return () => observer.disconnect();
  }, [session?.role, state.packages.length, state.destinations.length, state.bookings.length, state.blogs.length, state.reviews.length, adminTab, packagePage]);

  const activePackages = useMemo(() => state.packages.filter((item) => item.status !== "Archived"), [state.packages]);
  const visibleDestinations = useMemo(() => state.destinations.filter((item) => item.status !== "Hidden"), [state.destinations]);
  const heroSlides = useMemo(() => {
    const packageSlides = activePackages.slice(0, 6).map((item) => ({
      id: item.id,
      image: item.image,
      label: "Featured escape",
      title: item.title,
      meta: `${item.duration} - from ${formatCurrency(item.price)}`,
      routeLabel: "Current route",
      routeText: `${item.destination} ${item.type} Trip`
    }));
    const destinationSlides = visibleDestinations.slice(0, 4).map((item) => ({
      id: item.id,
      image: item.image,
      label: "Popular destination",
      title: item.name,
      meta: item.description,
      routeLabel: "Popular route",
      routeText: `${item.name} Travel Circuit`
    }));
    const uniqueSlides = [...packageSlides, ...destinationSlides].filter((item, index, list) => item.image && list.findIndex((slide) => slide.image === item.image) === index);
    return uniqueSlides.length
      ? uniqueSlides
      : [{ id: "fallback", image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=85", label: "Featured escape", title: "India Holiday", meta: "Plan your perfect trip", routeLabel: "Popular route", routeText: "India Holiday Circuit" }];
  }, [activePackages, visibleDestinations]);
  const activeHeroSlide = heroSlides[heroSlide % heroSlides.length] || heroSlides[0];

  useEffect(() => {
    if (heroSlides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const filteredPackages = useMemo(() => {
    const [minBudget, maxBudget] = filters.budget ? filters.budget.split("-").map(Number) : [0, Infinity];
    const filtered = activePackages.filter((item) => {
      const target = `${item.title} ${item.destination} ${item.type}`.toLowerCase();
      return (
        (!filters.search || target.includes(filters.search.toLowerCase())) &&
        (!filters.destination || item.destination === filters.destination) &&
        (!filters.type || item.type === filters.type) &&
        (!filters.budget || (Number(item.price) >= minBudget && Number(item.price) <= maxBudget))
      );
    });
    const sorters = {
      "price-asc": (a, b) => Number(a.price) - Number(b.price),
      "price-desc": (a, b) => Number(b.price) - Number(a.price),
      "rating-desc": (a, b) => Number(b.rating) - Number(a.rating),
      "title-asc": (a, b) => a.title.localeCompare(b.title),
      recommended: (a, b) => Number(b.rating) - Number(a.rating)
    };
    return [...filtered].sort(sorters[filters.sort] || sorters.recommended);
  }, [activePackages, filters]);

  const visiblePackages = filteredPackages.slice((packagePage - 1) * PACKAGE_PAGE_SIZE, packagePage * PACKAGE_PAGE_SIZE);
  const totalPackagePages = Math.max(Math.ceil(filteredPackages.length / PACKAGE_PAGE_SIZE), 1);

  const packageOptions = activePackages.map((item) => ({ value: item.id, label: `${item.title} - ${item.destination}` }));
  const packageById = (id) => state.packages.find((item) => item.id === id);
  const invoiceByBooking = (bookingId) => state.invoices.find((item) => item.bookingId === bookingId);
  const paidAmountByBooking = (bookingId, sourceState = state) =>
    sourceState.payments
      .filter((payment) => payment.bookingId === bookingId && payment.status === "Paid")
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const paymentBreakdownFor = (booking, sourceState = state) => {
    const total = Number(booking?.total || 0);
    let paid = Math.min(paidAmountByBooking(booking?.id, sourceState), total);
    if (!paid && booking?.paymentStatus === "Paid") paid = total;
    const unpaid = Math.max(total - paid, 0);
    const label = paid > 0 && unpaid > 0 ? "Partially Paid / Balance Due" : unpaid <= 0 && total > 0 ? "Paid" : booking?.paymentStatus || "Unpaid";
    const status = paid > 0 && unpaid > 0 ? "Partially Paid" : label;
    return { total, paid, unpaid, label, status };
  };

  const updateFilters = (patch) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPackagePage(1);
  };

  useEffect(() => {
    if (!activePackages.length) {
      if (bookingPackageId) setBookingPackageId("");
      return;
    }
    if (!bookingPackageId || !activePackages.some((item) => item.id === bookingPackageId)) {
      setBookingPackageId(activePackages[0].id);
    }
  }, [activePackages, bookingPackageId]);

  const choosePackageForBooking = (packageId) => {
    setBookingPackageId(packageId);
    window.setTimeout(() => document.querySelector("#booking")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const payload = await apiRequest("/api/auth/login", {
        method: "POST",
        body: {
          email: form.get("email"),
          password: form.get("password"),
          role: form.get("role")
        }
      });
      setSession(payload.user);
      setAuthOpen(false);
      scrollToRolePanel(payload.user.role);
      showToast("Login successful.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await apiRequest("/api/auth/register", {
        method: "POST",
        body: { name: form.get("name"), email: form.get("email"), password: form.get("password") }
      });
      const payload = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password"), role: "customer" }
      });
      setSession(payload.user);
      setAuthOpen(false);
      scrollToRolePanel(payload.user.role);
      showToast("Account created.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) await apiRequest("/api/auth/logout", { method: "POST", body: {} });
    } catch {
      // Local logout still succeeds.
    }
    setSession(null);
    setProfileOpen(false);
    window.setTimeout(() => document.querySelector("#home")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    showToast("Logged out.");
  };

  const requireCustomerLogin = (message) => {
    setAuthRole("customer");
    setAuthTab("login");
    setAuthOpen(true);
    showToast(message);
  };

  const handleBooking = async (event) => {
    event.preventDefault();
    if (!session) {
      requireCustomerLogin("Please login before creating a booking.");
      return;
    }
    if (session.role !== "customer") {
      showToast("Use a customer account to create bookings.");
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const bookingPayload = Object.fromEntries(form.entries());
    bookingPayload.packageId = bookingPayload.packageId || bookingPackageId || activePackages[0]?.id || "";
    if (session?.role === "customer") {
      bookingPayload.name = session.name;
      bookingPayload.email = session.email;
    }
    if (isGuest && guestInvite) {
      bookingPayload.couponCode = guestInvite.couponCode;
      bookingPayload.discountRate = guestInvite.discountRate;
    }
    if (!bookingPayload.packageId) return showToast("Packages are still loading. Please try again.");
    setBookingSubmitting(true);
    try {
      const payload = await apiRequest("/api/bookings", {
        method: "POST",
        body: bookingPayload
      });
      setState(payload.state);
      if (payload.bookingAccessToken) {
        setBookingAccessTokens((current) => ({ ...current, [payload.booking.id]: payload.bookingAccessToken }));
      }
      setSelectedPaymentBooking(payload.booking.id);
      const discountText = payload.booking.discountAmount > 0 ? ` Guest coupon ${payload.booking.couponCode} saved ${formatCurrency(payload.booking.discountAmount)}.` : "";
      setPaymentNote(`Booking ${payload.booking.id} created.${discountText} Enter the amount you want to pay, then choose Card or UPI. Cash is recorded by admin only.`);
      formElement.reset();
      showToast(`Booking ${payload.booking.id} created with GST invoice.${payload.booking.discountAmount > 0 ? " Guest coupon applied." : ""}`);
    } catch (error) {
      showToast(error.message);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleEnquiry = async (event) => {
    event.preventDefault();
    if (!session) {
      requireCustomerLogin("Please login before submitting an enquiry.");
      return;
    }
    if (session.role !== "customer") {
      showToast("Use a customer account to submit enquiries.");
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const enquiryPayload = Object.fromEntries(form.entries());
    enquiryPayload.name = session.name;
    enquiryPayload.email = session.email;
    try {
      const payload = await apiRequest("/api/enquiries", { method: "POST", body: enquiryPayload });
      setState(payload.state);
      formElement.reset();
      showToast("Enquiry submitted.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleReview = async (event) => {
    event.preventDefault();
    if (!session) {
      requireCustomerLogin("Please login before writing a review.");
      return;
    }
    if (session.role !== "customer") {
      showToast("Use a customer account to write reviews.");
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const reviewPayload = Object.fromEntries(form.entries());
    reviewPayload.name = session.name;
    try {
      const payload = await apiRequest("/api/reviews", { method: "POST", body: reviewPayload });
      setState(payload.state);
      formElement.reset();
      showToast("Review submitted for approval.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const trackPayment = () => {
    if (!selectedPayment) {
      setPaymentNote(paymentSummary);
      showToast("Choose a booking first.");
      return;
    }
    setPaymentNote(paymentSummary);
    showToast("Payment status refreshed.");
  };

  const openRazorpayCheckout = (checkout, bookingId) =>
    new Promise((resolve, reject) => {
      loadRazorpayCheckout().then(() => {
      const razorpay = new window.Razorpay({
        key: checkout.keyId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: checkout.name,
        description: checkout.description,
        order_id: checkout.orderId,
        prefill: checkout.prefill,
        theme: { color: theme === "dark" ? "#39d4cf" : "#00a6a6" },
        handler: async (response) => {
          try {
            resolve(
              await apiRequest("/api/payments/verify", {
                method: "POST",
                bookingAccessToken: selectedPaymentAccessToken,
                body: {
                  bookingId,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                  method: checkout.method || "Razorpay Checkout"
                }
              })
            );
          } catch (error) {
            reject(error);
          }
        },
        modal: { ondismiss: () => reject(new Error("Razorpay payment was cancelled.")) }
      });
      razorpay.open();
      }).catch(reject);
    });

  const applyPaymentPayload = (payload, bookingId, method, amount) => {
    if (payload.state) setState(payload.state);
    setSelectedPaymentBooking(bookingId);
    const updatedBooking = payload.state?.bookings?.find((booking) => booking.id === bookingId);
    const total = Number(updatedBooking?.total || selectedPayment?.total || 0);
    const paid = Math.min(
      (payload.state?.payments || [])
        .filter((payment) => payment.bookingId === bookingId && payment.status === "Paid")
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      total
    );
    const balance = Math.max(total - paid, 0);
    setPaymentNote(`${bookingId}: ${method} payment of ${formatCurrency(amount)} recorded. Paid ${formatCurrency(paid)}, balance ${formatCurrency(balance)}.`);
  };

  const payNow = async (method = "UPI", options = {}) => {
    if (method === "Cash") return showToast("Cash payments can only be recorded from the admin panel.");
    if (!token && !selectedPaymentAccessToken && !hasDemoPaymentAccess) {
      setAuthRole("customer");
      setAuthTab("login");
      setAuthOpen(true);
      return showToast("Login with the booking email to pay for this booking.");
    }
    if (!selectedPayment) return showToast("Choose a booking first.");
    let bookingForPayment = selectedPayment;
    let breakdownForPayment = selectedPaymentBreakdown;
    const couponCode = paymentCouponToken.trim().toUpperCase();
    if (couponCode && !bookingForPayment.discountAmount) {
      try {
        const couponPayload = await applyCouponToSelectedPayment({ silent: true });
        if (couponPayload?.booking) {
          bookingForPayment = couponPayload.booking;
          breakdownForPayment = paymentBreakdownFor(couponPayload.booking, couponPayload.state);
        }
      } catch (error) {
        return showToast(error.message);
      }
    }
    if (breakdownForPayment?.unpaid <= 0) return showToast("This booking is already fully paid.");
    let amount = Math.round(Number(paymentAmount));
    if (!Number.isFinite(amount) || amount <= 0) return showToast("Enter the amount you want to pay.");
    if (amount > breakdownForPayment.unpaid) {
      amount = Math.round(breakdownForPayment.unpaid);
      setPaymentAmount(String(amount));
      showToast(`Coupon applied. Amount adjusted to ${formatCurrency(amount)}.`);
    }
    if (method === "Card" && !gatewayConfigured) {
      if (isAdmin) setAdminTab("gateway");
      return showToast("First save Razorpay API Key ID and Secret in Admin > Gateway API.");
    }
    if (method === "Card" && !isRazorpayLive && !options.demoCardConfirmed) {
      setCardPaymentOpen(true);
      return showToast("Enter card details to continue.");
    }
    if (method === "UPI") {
      if (!merchantUpiId) return showToast("UPI merchant ID is not configured.");
      try {
        const upiLink = buildUpiLink({ bookingId: bookingForPayment.id, amount, upiId: merchantUpiId, merchantName: merchantUpiName });
        const qrDataUrl = await QRCode.toDataURL(upiLink, {
          errorCorrectionLevel: "M",
          margin: 2,
          width: 320,
          color: {
            dark: "#061525",
            light: "#ffffff"
          }
        });
        setUpiPayment({ bookingId: bookingForPayment.id, amount, upiLink, qrDataUrl });
        setPaymentNote(`Scan the UPI QR to pay ${formatCurrency(amount)} to ${merchantUpiName}, then click "I have paid".`);
        return showToast("UPI QR generated. Scan it with any UPI app.");
      } catch {
        return showToast("Could not generate UPI QR code.");
      }
    }
    try {
      setUpiPayment(null);
      const payload = await apiRequest("/api/payments/create", {
        method: "POST",
        bookingAccessToken: selectedPaymentAccessToken,
        body: {
          bookingId: bookingForPayment.id,
          method,
          amount,
          couponCode: couponCode || undefined,
          discountRate: couponCode === guestInvite.couponCode ? guestInvite.discountRate : undefined
        }
      });
      const finalPayload = payload.checkout ? await openRazorpayCheckout(payload.checkout, bookingForPayment.id) : payload;
      applyPaymentPayload(finalPayload, bookingForPayment.id, method, amount);
      setPaymentAmount("");
      setCardPaymentOpen(false);
      showToast(payload.checkout ? `${method} payment of ${formatCurrency(amount)} verified.` : `${method} payment of ${formatCurrency(amount)} recorded.`);
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleDemoCardSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const cardNumber = String(form.get("cardNumber") || "").replace(/\D/g, "");
    const cardName = String(form.get("cardName") || "").trim();
    const expiry = String(form.get("expiry") || "").trim();
    const cvv = String(form.get("cvv") || "").trim();

    if (cardName.length < 3) return showToast("Enter the card holder name.");
    if (cardNumber.length < 12 || cardNumber.length > 19) return showToast("Enter a valid demo card number.");
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return showToast("Expiry must be in MM/YY format.");
    const [month, year] = expiry.split("/").map(Number);
    const expiryDate = new Date(2000 + year, month, 0);
    if (expiryDate < new Date()) return showToast("Card expiry cannot be in the past.");
    if (!/^\d{3,4}$/.test(cvv)) return showToast("Enter a valid CVV.");

    showToast(`Demo card ending ${cardNumber.slice(-4)} accepted.`);
    payNow("Card", { demoCardConfirmed: true });
  };

  const confirmUpiPayment = async () => {
    if (!upiPayment || !selectedPayment) return showToast("Generate the UPI QR first.");
    if (upiPayment.bookingId !== selectedPayment.id) return showToast("Selected booking changed. Generate a fresh UPI QR.");
    try {
      const payload = await apiRequest("/api/payments/create", {
        method: "POST",
        bookingAccessToken: selectedPaymentAccessToken,
        body: {
          bookingId: selectedPayment.id,
          method: "UPI",
          amount: upiPayment.amount,
          demo: true,
          upiId: merchantUpiId
        }
      });
      applyPaymentPayload(payload, selectedPayment.id, "UPI", upiPayment.amount);
      setPaymentAmount("");
      setUpiPayment(null);
      showToast(`UPI payment of ${formatCurrency(upiPayment.amount)} recorded.`);
    } catch (error) {
      showToast(error.message);
    }
  };

  const downloadInvoice = async () => {
    if (!token && !selectedPaymentAccessToken && !hasDemoPaymentAccess) {
      setAuthRole("customer");
      setAuthTab("login");
      setAuthOpen(true);
      return showToast("Login with the booking email to download this invoice.");
    }
    if (!selectedPayment) return showToast("Choose a booking first.");
    if (!selectedPaymentInvoice) return showToast("Invoice is not ready yet.");
    try {
      const response = await fetch(`${API_BASE}/api/invoices/${selectedPayment.id}/pdf`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(selectedPaymentAccessToken ? { "X-Booking-Access-Token": selectedPaymentAccessToken } : {})
        }
      });
      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        throw new Error(errorPayload.error || "Invoice PDF download failed.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${selectedPaymentInvoice.invoiceNumber || selectedPayment.id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      showToast(error.message);
    }
  };

  const updateStatus = async (resource, id, key, value) => {
    try {
      const payload = await apiRequest(`/api/${resource}/${id}`, { method: "PATCH", body: { [key]: value } });
      setState(payload.state);
      showToast("Status updated.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const uploadImage = async (file, entityType, entityId) => {
    if (!file) return "";
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });
    const payload = await apiRequest("/api/uploads", {
      method: "POST",
      body: { entityType, entityId, fileName: file.name, mimeType: file.type, dataUrl }
    });
    return payload.url;
  };

  const openAdminEditor = (resource, item) => {
    setEditTarget({ resource, item });
  };

  const handleAdminEditSubmit = async (event) => {
    event.preventDefault();
    if (!editTarget) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = {};
    for (const [key, value] of form.entries()) {
      if (key === "imageFile") continue;
      if (typeof value === "string") body[key] = value.trim();
    }

    for (const key of Object.keys(body)) {
      if (!["notes", "image", "budget"].includes(key) && body[key] === "") delete body[key];
    }

    try {
      const imageFile = form.get("imageFile");
      if (imageFile?.size && ["packages", "destinations"].includes(editTarget.resource)) {
        body.image = await uploadImage(imageFile, editTarget.resource.slice(0, -1), editTarget.item.id);
      }
      const payload = await apiRequest(`/api/${editTarget.resource}/${editTarget.item.id}`, {
        method: "PATCH",
        body
      });
      setState(payload.state);
      setEditTarget(null);
      showToast("Admin record updated.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const recordAdminCashPayment = async (bookingId, amount) => {
    const booking = state.bookings.find((item) => item.id === bookingId);
    const breakdown = booking ? paymentBreakdownFor(booking) : null;
    const numericAmount = Math.round(Number(amount));
    if (!booking || !breakdown) return showToast("Booking not found.");
    if (breakdown.unpaid <= 0) return showToast("This booking is already fully paid.");
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return showToast("Enter a valid cash amount.");
    if (numericAmount > breakdown.unpaid) return showToast(`Cash amount cannot exceed ${formatCurrency(breakdown.unpaid)}.`);

    try {
      const payload = await apiRequest("/api/payments/create", {
        method: "POST",
        body: { bookingId, method: "Cash", amount: numericAmount, demo: true }
      });
      setState(payload.state);
      showToast(`Cash payment of ${formatCurrency(numericAmount)} recorded.`);
    } catch (error) {
      showToast(error.message);
    }
  };

  const refreshGuestInvite = () => {
    const nextInvite = createGuestInvite(guestInvite.discountRate);
    setGuestInvite(nextInvite);
    setPaymentCouponToken(nextInvite.couponCode);
    showToast(`New guest coupon token created. Discount stays ${nextInvite.discountRate}% off.`);
  };

  const copyGuestInvite = async () => {
    const link = inviteLinkFor(guestInvite);
    try {
      await navigator.clipboard.writeText(link);
      showToast("Guest invite link copied.");
    } catch {
      showToast(link);
    }
  };

  const applyCouponToSelectedPayment = async ({ silent = false } = {}) => {
    if (!selectedPayment) {
      if (!silent) showToast("Choose a booking first.");
      return null;
    }
    const couponCode = paymentCouponToken.trim().toUpperCase();
    if (!couponCode) {
      if (!silent) showToast("Enter a guest coupon token.");
      return null;
    }
    if (selectedPayment.discountAmount > 0) {
      if (!silent) showToast(`Coupon ${selectedPayment.couponCode} is already applied.`);
      return { booking: selectedPayment, state };
    }
    try {
      const payload = await apiRequest(`/api/bookings/${selectedPayment.id}/coupon`, {
        method: "POST",
        bookingAccessToken: selectedPaymentAccessToken,
        body: {
          couponCode,
          discountRate: couponCode === guestInvite.couponCode ? guestInvite.discountRate : undefined
        }
      });
      setState(payload.state);
      setPaymentCouponToken(payload.booking.couponCode);
      setPaymentNote(`Coupon ${payload.booking.couponCode} applied. Discount saved ${formatCurrency(payload.booking.discountAmount)}. New total is ${formatCurrency(payload.booking.total)}.`);
      if (!silent) showToast(`Coupon applied. Saved ${formatCurrency(payload.booking.discountAmount)}.`);
      return payload;
    } catch (error) {
      if (!silent) showToast(error.message);
      throw error;
    }
  };

  const handlePackageCreate = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = `PKG-${Date.now()}`;
    try {
      const upload = await uploadImage(form.get("imageFile"), "package", id);
      const payload = await apiRequest("/api/packages", {
        method: "POST",
        body: {
          id,
          title: form.get("title"),
          destination: form.get("destination"),
          type: form.get("type"),
          duration: form.get("duration"),
          guests: form.get("guests"),
          rating: form.get("rating"),
          price: form.get("price"),
          image: upload || form.get("image"),
          description: form.get("description"),
          itinerary: ["Arrival support", "Guided sightseeing", "Leisure day", "Departure assistance"]
        }
      });
      setState(payload.state);
      formElement.reset();
      showToast("Package added.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleDestinationCreate = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = `DST-${Date.now()}`;
    try {
      const upload = await uploadImage(form.get("imageFile"), "destination", id);
      const payload = await apiRequest("/api/destinations", {
        method: "POST",
        body: {
          id,
          name: form.get("name"),
          country: "India",
          description: form.get("description"),
          image: upload || form.get("image")
        }
      });
      setState(payload.state);
      formElement.reset();
      showToast("Destination added.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handleBlogCreate = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const payload = await apiRequest("/api/blogs", { method: "POST", body: Object.fromEntries(form.entries()) });
      setState(payload.state);
      formElement.reset();
      showToast("Blog published.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const handlePaymentSettingsSave = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = {
      razorpayKeyId: form.get("razorpayKeyId"),
      razorpayKeySecret: form.get("razorpayKeySecret"),
      razorpayWebhookSecret: form.get("razorpayWebhookSecret"),
      upiId: form.get("upiId"),
      upiName: form.get("upiName")
    };
    try {
      const payload = await apiRequest("/api/settings/payments", { method: "POST", body });
      setPaymentConfig({ ...DEFAULT_PAYMENT_CONFIG, ...(payload.payments || {}) });
      formElement.reset();
      showToast("Payment API settings saved permanently.");
    } catch (error) {
      showToast(error.message);
    }
  };

  const adminBookings = useMemo(() => {
    const result = state.bookings.filter((booking) => {
      const travelPackage = packageById(booking.packageId);
      const target = `${booking.id} ${booking.name} ${booking.email} ${booking.phone} ${travelPackage?.title || ""}`.toLowerCase();
      return (
        (!adminBookingFilters.search || target.includes(adminBookingFilters.search.toLowerCase())) &&
        (!adminBookingFilters.status || booking.status === adminBookingFilters.status) &&
        (!adminBookingFilters.paymentStatus || booking.paymentStatus === adminBookingFilters.paymentStatus)
      );
    });
    const sorters = {
      "created-desc": (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      "date-asc": (a, b) => String(a.date).localeCompare(String(b.date)),
      "total-desc": (a, b) => Number(b.total) - Number(a.total),
      "name-asc": (a, b) => a.name.localeCompare(b.name)
    };
    return [...result].sort(sorters[adminBookingFilters.sort]);
  }, [adminBookingFilters, state.bookings, state.packages]);

  const customerBookings = useMemo(() => {
    if (!isCustomer || !session?.email) return [];
    return state.bookings.filter((item) => item.email.toLowerCase() === session.email.toLowerCase());
  }, [isCustomer, session?.email, state.bookings]);

  const guestPaymentBookings = useMemo(() => {
    if (!isGuest) return [];
    return state.bookings.filter((item) => Boolean(bookingAccessTokens[item.id]));
  }, [bookingAccessTokens, isGuest, state.bookings]);

  const customerPanelStats = useMemo(() => {
    const totals = customerBookings.reduce(
      (summary, booking) => {
        const breakdown = paymentBreakdownFor(booking);
        return {
          total: summary.total + Number(booking.total || 0),
          paid: summary.paid + breakdown.paid,
          balance: summary.balance + breakdown.unpaid,
          upcoming: summary.upcoming + (booking.status !== "Completed" && booking.status !== "Cancelled" ? 1 : 0)
        };
      },
      { total: 0, paid: 0, balance: 0, upcoming: 0 }
    );
    return { ...totals, invoices: customerBookings.filter((booking) => invoiceByBooking(booking.id)).length };
  }, [customerBookings, state.payments, state.invoices]);

  const openCustomerBookingPayment = (bookingId) => {
    setSelectedPaymentBooking(bookingId);
    setCustomerPanelTab("payments");
    window.setTimeout(() => document.querySelector("#booking")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };

  const paymentBookings = useMemo(() => {
    if (isAdmin) return state.bookings;
    if (isCustomer) return customerBookings;
    return guestPaymentBookings;
  }, [customerBookings, guestPaymentBookings, isAdmin, isCustomer, state.bookings]);
  const selectedPayment = useMemo(() => paymentBookings.find((item) => item.id === selectedPaymentBooking), [paymentBookings, selectedPaymentBooking]);
  const selectedPaymentInvoice = selectedPayment ? invoiceByBooking(selectedPayment.id) : null;
  const selectedPaymentPackage = selectedPayment ? packageById(selectedPayment.packageId) : null;
  const selectedPaymentRecord = selectedPayment
    ? [...state.payments].reverse().find((item) => item.bookingId === selectedPayment.id)
    : null;
  const selectedPaymentBreakdown = selectedPayment ? paymentBreakdownFor(selectedPayment) : null;
  const selectedPaymentAccessToken = selectedPayment ? bookingAccessTokens[selectedPayment.id] : "";
  const paymentSummary = selectedPayment
    ? `${selectedPayment.id}: ${selectedPaymentPackage?.title || "Travel Package"} booking is ${selectedPayment.status}. Payment is ${selectedPaymentBreakdown.label}. Paid ${formatCurrency(selectedPaymentBreakdown.paid)}, unpaid ${formatCurrency(selectedPaymentBreakdown.unpaid)}.${selectedPaymentRecord?.method ? ` Method: ${selectedPaymentRecord.method}.` : ""}${selectedPaymentInvoice ? ` Invoice ${selectedPaymentInvoice.invoiceNumber}.` : " Invoice pending."}${token ? "" : " Login to pay or download PDF."}`
    : paymentBookings.length
      ? "Choose a booking to view payment status."
      : "No bookings found yet. Create a booking first.";
  const canUsePaymentActions = Boolean(selectedPayment);

  useEffect(() => {
    if (!selectedPayment) {
      setPaymentCouponToken(isGuest ? guestInvite.couponCode : "");
      return;
    }
    setPaymentCouponToken(selectedPayment.couponCode || (isGuest ? guestInvite.couponCode : ""));
  }, [guestInvite.couponCode, isGuest, selectedPayment?.couponCode, selectedPayment?.id]);

  useEffect(() => {
    if (!paymentBookings.length) {
      if (selectedPaymentBooking) setSelectedPaymentBooking("");
      return;
    }
    if (!selectedPaymentBooking || !paymentBookings.some((booking) => booking.id === selectedPaymentBooking)) {
      setSelectedPaymentBooking(paymentBookings[0].id);
    }
  }, [paymentBookings, selectedPaymentBooking]);

  useEffect(() => {
    setPaymentNote(paymentSummary);
  }, [paymentSummary]);

  useEffect(() => {
    setPaymentAmount("");
    setUpiPayment(null);
  }, [selectedPaymentBooking]);

  useEffect(() => {
    if (upiPayment && Number(paymentAmount) !== Number(upiPayment.amount)) setUpiPayment(null);
  }, [paymentAmount, upiPayment]);

  const stats = useMemo(() => {
    const paidPayments = state.payments.filter((item) => item.status === "Paid");
    return {
      packages: state.packages.length,
      destinations: state.destinations.length,
      bookings: state.bookings.length,
      revenue: paidPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      enquiries: state.enquiries.length,
      reviews: state.reviews.length
    };
  }, [state]);

  return (
    <>
      <header className={`site-header is-scrolled ${menuOpen ? "is-open" : ""}`} data-header>
        <nav className="nav container" aria-label="Primary navigation">
          <a className="brand" href="#home">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 48 48" role="img">
                <path d="M10 29 38 8 28 40l-6-12-12 1Z" />
              </svg>
            </span>
            <span>Tour Planner India</span>
          </a>
          <button className="nav__toggle" type="button" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <span></span>
            <span></span>
            <span></span>
          </button>
          <div className={`nav__menu ${menuOpen ? "is-open" : ""}`}>
            <ul className="nav__list" onClick={() => setMenuOpen(false)}>
              {navItems.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ul>
            <div className="nav__actions">
              <ProfileMenu
                session={session}
                stats={customerPanelStats}
                guestInvite={guestInviteWithLink}
                open={profileOpen}
                onToggle={() => setProfileOpen((open) => !open)}
                onCopyInvite={copyGuestInvite}
                onRefreshInvite={refreshGuestInvite}
                onLogin={() => { setAuthOpen(true); setProfileOpen(false); }}
                onLogout={handleLogout}
              />
              <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                <span className="theme-toggle__icon">{theme === "dark" ? "🌙" : "☀️"}</span>
                <span>{theme === "dark" ? "Dark" : "Light"}</span>
              </button>
              {!session && (
                <button className="btn btn--small" type="button" onClick={() => setAuthOpen(true)}>
                  Login
                </button>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main>
        {!isAdmin && (
          <>
        <section className="hero" id="home">
          <div className="hero__overlay"></div>
          <div className="container hero__inner reveal is-visible">
            <div className="hero__content">
              <p className="eyebrow">Premium India holidays, powered by React + Node.js</p>
              <h1>Plan brighter trips across India.</h1>
              <p className="hero__text">A modern travel agency platform for discovering Indian destinations, booking GST-ready packages, tracking payments, and managing every trip from one admin panel.</p>
              <div className="hero__actions">
                <a className="btn" href="#packages">Explore Packages</a>
                <a className="btn btn--ghost" href="#booking">Start Booking</a>
              </div>
              <div className="hero__stats" aria-label="Tour Planner India highlights">
                {heroStats.map(([value, label]) => (
                  <article key={label}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </article>
                ))}
              </div>
              <div className="hero-route-pills" aria-label="Quick destination filters">
                {visibleDestinations.slice(0, 5).map((destination) => (
                  <button key={destination.id} type="button" onClick={() => { updateFilters({ destination: destination.name, search: "" }); document.querySelector("#packages")?.scrollIntoView({ behavior: "smooth" }); }}>
                    {destination.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="hero__visual" aria-label="Featured Indian travel routes">
              <article className="hero-trip hero-trip--main">
                <div className="hero-slideshow" aria-label="Animated destination slideshow">
                  {heroSlides.map((slide, index) => (
                    <img
                      key={slide.id}
                      className={index === heroSlide % heroSlides.length ? "is-active" : ""}
                      src={slide.image}
                      alt={slide.title}
                    />
                  ))}
                </div>
                <div>
                  <span>{activeHeroSlide.label}</span>
                  <h2>{activeHeroSlide.title}</h2>
                  <p>{activeHeroSlide.meta}</p>
                  <div className="hero-slide-dots" aria-label="Choose hero slide">
                    {heroSlides.map((slide, index) => (
                      <button
                        key={slide.id}
                        className={index === heroSlide % heroSlides.length ? "is-active" : ""}
                        type="button"
                        aria-label={`Show ${slide.title}`}
                        onClick={() => setHeroSlide(index)}
                      />
                    ))}
                  </div>
                </div>
              </article>
              <article className="hero-trip hero-trip--floating">
                <strong>Live admin</strong>
                <span>{stats.bookings} bookings - {stats.enquiries} enquiries</span>
              </article>
              <article className="hero-trip hero-trip--route">
                <span>{activeHeroSlide.routeLabel}</span>
                <strong>{activeHeroSlide.routeText}</strong>
              </article>
            </div>
          </div>
        </section>

        <section className="search-panel">
          <form
            className="trip-search container"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              updateFilters({ search: form.get("destination"), type: form.get("type") });
              document.querySelector("#packages")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <label><span>Destination</span><input name="destination" type="text" placeholder="Where to?" /></label>
            <label>
              <span>Travel Type</span>
              <select name="type"><option value="">Any Type</option><option>Beach</option><option>Family</option><option>Heritage</option><option>Mountain</option></select>
            </label>
            <label><span>Date</span><input name="date" type="date" min={today()} /></label>
            <button className="btn" type="submit">Search Tours</button>
          </form>
        </section>

        <section className="trust-strip" aria-label="Platform capabilities">
          <div className="container trust-strip__grid">
            {trustBadges.map(([title, text]) => (
              <article key={title}>
                <strong>{title}</strong>
                <span>{text}</span>
              </article>
            ))}
          </div>
        </section>

        <JourneyStudio activePackages={activePackages} visibleDestinations={visibleDestinations} stats={stats} paymentGatewayLabel={paymentGatewayLabel} updateFilters={updateFilters} />

        <section className="section section--intro" id="destinations">
          <div className="container">
            <div className="section__heading"><p className="eyebrow">Destination-wise packages</p><h2>Explore India by region and travel style</h2></div>
            <div className="destination-grid">
              {visibleDestinations.map((destination, index) => (
                <button key={destination.id} className={`destination-card ${index === 0 ? "destination-card--large" : ""}`} type="button" onClick={() => updateFilters({ destination: destination.name, search: "" })}>
                  <img src={destination.image} alt={destination.name} />
                  <div className="destination-card__body">
                    <span>{destination.name}</span>
                    <h3>{destination.description}</h3>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--packages" id="packages">
          <div className="container">
            <div className="section__heading"><p className="eyebrow">Dynamic package listing</p><h2>Search, filter, sort, and book packages</h2></div>
            <div className="catalog-toolbar">
              <label><span>Search</span><input type="search" value={filters.search} onChange={(event) => updateFilters({ search: event.target.value })} /></label>
              <label><span>Destination</span><select value={filters.destination} onChange={(event) => updateFilters({ destination: event.target.value })}><option value="">All Destinations</option>{visibleDestinations.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
              <label><span>Type</span><select value={filters.type} onChange={(event) => updateFilters({ type: event.target.value })}><option value="">All Types</option>{[...new Set(activePackages.map((item) => item.type))].map((type) => <option key={type}>{type}</option>)}</select></label>
              <label><span>Budget</span><select value={filters.budget} onChange={(event) => updateFilters({ budget: event.target.value })}><option value="">Any Budget</option><option value="0-30000">Under INR 30,000</option><option value="30000-60000">INR 30,000 - INR 60,000</option><option value="60000-999999">INR 60,000+</option></select></label>
              <label><span>Sort</span><select value={filters.sort} onChange={(event) => updateFilters({ sort: event.target.value })}><option value="recommended">Recommended</option><option value="price-asc">Price: Low to High</option><option value="price-desc">Price: High to Low</option><option value="rating-desc">Highest Rated</option><option value="title-asc">Name A-Z</option></select></label>
            </div>
            <div className="catalog-summary"><span>{filteredPackages.length} packages available • page {packagePage} of {totalPackagePages}</span><button className="text-button" type="button" onClick={() => updateFilters({ search: "", destination: "", type: "", budget: "", sort: "recommended" })}>Clear filters</button></div>
            <div className="package-grid package-grid--catalog">
              {visiblePackages.map((item) => (
                <article className="package-card" key={item.id}>
                  <div className="package-card__image"><span className="package-card__badge">{item.type}</span><img src={item.image} alt={item.title} /></div>
                  <div className="package-card__content">
                    <div className="package-card__meta"><span>{item.duration}</span><span>{item.guests} Guests</span><span>{item.rating} Rating</span></div>
                    <h3>{item.title}</h3><p>{item.description}</p>
                    <div className="package-card__footer"><strong>{formatCurrency(item.price)} <span>/ person</span></strong><span className={`status-pill ${statusClass(item.status)}`}>{item.status}</span></div>
                    <div className="package-card__actions"><button className="btn btn--outline" type="button" onClick={() => setSelectedPackage(item)}>View Details</button><button className="btn" type="button" onClick={() => choosePackageForBooking(item.id)}>Book Trip</button></div>
                  </div>
                </article>
              ))}
            </div>
            <div className="pagination-controls">
              {totalPackagePages > 1 && <><button className="btn btn--small btn--outline" disabled={packagePage === 1} onClick={() => setPackagePage((page) => Math.max(page - 1, 1))}>Previous</button><span>Showing page {packagePage}</span><button className="btn btn--small" disabled={packagePage === totalPackagePages} onClick={() => setPackagePage((page) => Math.min(page + 1, totalPackagePages))}>Next</button></>}
            </div>
          </div>
        </section>

        <section className="section section--booking" id="booking">
          <div className="container">
            <div className="section__heading"><p className="eyebrow">Booking and enquiry management</p><h2>Customer workflows connected to Node APIs</h2></div>
            <div className="booking-layout">
              <form className="booking-card" onSubmit={handleBooking} noValidate>
                <h3>Book a trip</h3>
                <div className="form-grid">
                  <label><span>Full Name</span><input name="name" required defaultValue={session?.role === "customer" ? session.name : ""} /></label>
                  <label><span>Email</span><input name="email" type="email" required defaultValue={session?.role === "customer" ? session.email : ""} /></label>
                  <label><span>Phone</span><input name="phone" type="tel" required placeholder={CONTACT_PHONE} /></label>
                  <label><span>Package</span><select name="packageId" required value={bookingPackageId} onChange={(event) => setBookingPackageId(event.target.value)}>{packageOptions.length ? packageOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>) : <option value="">Loading packages...</option>}</select></label>
                  <label><span>Travelers</span><input name="travelers" type="number" min="1" defaultValue="2" required /></label>
                  <label><span>Travel Date</span><input name="date" type="date" min={today()} required /></label>
                </div>
                {isGuest && guestInvite && <><input type="hidden" name="couponCode" value={guestInvite.couponCode} /><input type="hidden" name="discountRate" value={guestInvite.discountRate} /></>}
                <label><span>Notes</span><textarea name="notes" rows="4"></textarea></label>
                <button className="btn" type="submit" disabled={bookingSubmitting || !bookingPackageId}>{isGuest ? "Login to Create Booking" : bookingSubmitting ? "Creating..." : "Create Booking"}</button>
              </form>
              <div className="booking-stack">
                <form className="booking-card" onSubmit={handleEnquiry} noValidate>
                  <h3>Submit enquiry</h3>
                  <div className="form-grid"><label><span>Name</span><input name="name" required /></label><label><span>Email</span><input name="email" type="email" required /></label><label><span>Destination</span><input name="destination" required /></label><label><span>Budget</span><input name="budget" /></label></div>
                  <label><span>Message</span><textarea name="message" rows="3" required></textarea></label>
                  <button className="btn btn--outline" type="submit">{isGuest ? "Login to Submit Enquiry" : "Submit Enquiry"}</button>
                </form>
                <div className="booking-card">
                  <h3>Payment status tracking</h3>
                  <div className="tracker-row"><select value={selectedPaymentBooking} onChange={(event) => setSelectedPaymentBooking(event.target.value)} disabled={!paymentBookings.length}><option value="">{paymentBookings.length ? "Select Booking" : "No bookings available"}</option>{paymentBookings.map((booking) => <option key={booking.id} value={booking.id}>{booking.id} - {booking.name}</option>)}</select><button className="btn btn--small" type="button" onClick={trackPayment} disabled={!selectedPayment}>Refresh</button></div>
                  {selectedPayment && <div className="payment-summary-grid"><article><span>Booking</span><strong>{selectedPayment.id}</strong></article><article><span>Status</span><strong>{selectedPaymentBreakdown.label}</strong></article><article><span>Total</span><strong>{formatCurrency(selectedPayment.total)}</strong></article><article><span>Paid</span><strong>{formatCurrency(selectedPaymentBreakdown.paid)}</strong></article><article><span>Balance Due</span><strong>{formatCurrency(selectedPaymentBreakdown.unpaid)}</strong></article><article><span>Invoice</span><strong>{selectedPaymentInvoice?.invoiceNumber || "Pending"}</strong></article></div>}
                  {selectedPayment && <div className="booking-detail-strip"><article><span>Customer</span><strong>{selectedPayment.name}</strong><small>{selectedPayment.email}</small></article><article><span>Package</span><strong>{selectedPaymentPackage?.title || "Package unavailable"}</strong><small>{selectedPaymentPackage?.destination || "India"}</small></article><article><span>Trip</span><strong>{selectedPayment.date}</strong><small>{selectedPayment.travelers} traveler(s)</small></article></div>}
                  {!token && <p className="helper-text">{selectedPaymentAccessToken ? "You can pay and download this invoice from this browser because you created this booking." : hasDemoPaymentAccess ? "Local demo mode is enabled, so this board can record payments for existing bookings." : "Login as the booking customer to pay or download this invoice."}</p>}
                  {selectedPayment && <div className="gateway-status"><span>{paymentGatewayLabel}</span><span>UPI: {merchantUpiId}</span></div>}
                  {selectedPayment && <div className="coupon-token-box"><label><span>Guest coupon token</span><input value={paymentCouponToken} onChange={(event) => setPaymentCouponToken(event.target.value.toUpperCase())} placeholder="TPI-GUEST-4-ABC123" disabled={selectedPayment.discountAmount > 0} /></label><button className="btn btn--small btn--outline" type="button" onClick={() => applyCouponToSelectedPayment()} disabled={!canUsePaymentActions || selectedPayment.discountAmount > 0}>{selectedPayment.discountAmount > 0 ? "Coupon Applied" : "Apply Coupon"}</button>{selectedPayment.discountAmount > 0 && <p>Coupon <strong>{selectedPayment.couponCode}</strong> saved {formatCurrency(selectedPayment.discountAmount)} on this bill.</p>}</div>}
                  {selectedPaymentBreakdown?.unpaid <= 0 ? <div className="payment-complete"><strong>Payment Done</strong><span>{selectedPaymentRecord?.method ? `Paid by ${selectedPaymentRecord.method}` : "Payment received successfully"}</span></div> : <><label className="payment-amount-field"><span>Amount to pay</span><input type="number" min="1" max={selectedPaymentBreakdown?.unpaid || 1} value={paymentAmount} placeholder={`Up to ${formatCurrency(selectedPaymentBreakdown?.unpaid || 0)}`} onChange={(event) => setPaymentAmount(event.target.value)} /></label><div className="gateway-first-note"><strong>Gateway first:</strong> Admin must save Razorpay Key ID and Secret once before card checkout works.</div><div className="payment-methods" aria-label="Choose online payment method"><button className="btn btn--small" type="button" onClick={() => payNow("Card")} disabled={!canUsePaymentActions}>{gatewayConfigured ? "Pay Card Online" : "Setup API First"}</button><button className="btn btn--small" type="button" onClick={() => payNow("UPI")} disabled={!canUsePaymentActions}>Show UPI QR</button></div><p className="helper-text">Cash collection is available to admins only from the admin bookings panel.</p>{upiPayment && selectedPayment && upiPayment.bookingId === selectedPayment.id && <div className="upi-qr-card"><div className="upi-qr-card__header"><div><span>Scan to pay with any UPI app</span><strong>{merchantUpiName}</strong></div><em>{formatCurrency(upiPayment.amount)}</em></div><img src={upiPayment.qrDataUrl} alt={`UPI QR code for ${formatCurrency(upiPayment.amount)} to ${merchantUpiName}`} /><p>UPI ID: <strong>{merchantUpiId}</strong></p><div className="upi-qr-card__actions"><a className="btn btn--small" href={upiPayment.upiLink}>Open UPI App</a><button className="btn btn--small" type="button" onClick={confirmUpiPayment}>I have paid</button><button className="btn btn--small btn--outline" type="button" onClick={() => setUpiPayment(null)}>Cancel</button></div></div>}</>}
                  <div className="tracker-row tracker-row--actions"><button className="btn btn--small btn--outline" type="button" onClick={downloadInvoice} disabled={!canUsePaymentActions || !selectedPaymentInvoice}>Download PDF</button></div>
                  <p className="status-note">{paymentNote}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section section--management">
          <div className="container">
            <div className="feature-grid">{featureCards.map(([number, title, text]) => <article className="feature-card" key={number}><span className="feature-card__icon">{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
          </div>
        </section>

        {isCustomer && (
        <section className="section section--profile" id="user-panel">
          <div className="container">
            <CustomerPanel session={session} activeTab={customerPanelTab} setActiveTab={setCustomerPanelTab} bookings={customerBookings} stats={customerPanelStats} packageById={packageById} invoiceByBooking={invoiceByBooking} paymentBreakdownFor={paymentBreakdownFor} onPay={openCustomerBookingPayment} />
          </div>
        </section>
        )}

        <section className="section section--content" id="content">
          <div className="container content-layout">
            <div><p className="eyebrow">Blogs</p><h2>Travel stories and offers</h2><div className="blog-list">{state.blogs.map((blog) => <article className="blog-card" key={blog.id}><span>{blog.category}</span><h3>{blog.title}</h3><p>{blog.excerpt}</p></article>)}</div></div>
            <form className="review-card" onSubmit={handleReview} noValidate>
              <p className="eyebrow">Customer reviews</p><h2>Share a review</h2>
              <div className="form-grid"><label><span>Name</span><input name="name" required /></label><label><span>Rating</span><select name="rating"><option>5</option><option>4</option><option>3</option></select></label><label><span>Package</span><select name="packageId">{packageOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label></div>
              <label><span>Message</span><textarea name="message" rows="4" required></textarea></label>
              <button className="btn" type="submit">{isGuest ? "Login to Submit Review" : "Submit Review"}</button>
              <div className="review-list">{state.reviews.filter((item) => item.status === "Approved").map((review) => <article className="review-item" key={review.id}><span>{review.rating} / 5</span><h3>{review.name}</h3><p>{review.message}</p></article>)}</div>
            </form>
          </div>
        </section>

          </>
        )}

        {isAdmin && (
        <section className="section section--admin" id="admin-panel">
          <div className="container">
            <div className="section__heading"><p className="eyebrow">Centralized admin panel</p><h2>Manage packages, bookings, payments, customers, content, and reports</h2></div>
              <div className="admin-shell">
                <aside className="admin-sidebar"><div className="admin-sidebar__brand"><span>TP</span><div><strong>Admin Console</strong><small>{paymentGatewayLabel}</small></div></div>{professionalAdminTabs.map((tab) => <button key={tab.id} className={`admin-tab ${adminTab === tab.id ? "is-active" : ""}`} type="button" onClick={() => setAdminTab(tab.id)}><span>{tab.icon}</span>{tab.label}</button>)}</aside>
                <div className="admin-main">
                  {adminTab === "overview" && <section className="admin-panel is-active"><div className="admin-overview-hero"><div><p className="eyebrow">Live command center</p><h3>Business snapshot</h3><p>Monitor inventory, bookings, revenue, enquiries, reviews, and live payment gateway readiness.</p></div><div className="gateway-chip"><span>{isRazorpayLive ? "Live" : "Demo"}</span><strong>{isRazorpayLive ? "Razorpay connected" : "Add Razorpay API"}</strong></div></div><div className="stat-grid">{Object.entries(stats).map(([key, value]) => <article className="stat-card" key={key}><span>{key}</span><strong>{key === "revenue" ? formatCurrency(value) : value}</strong></article>)}</div></section>}
                  {adminTab === "packages" && <section className="admin-panel is-active"><div className="panel-heading"><h3>Packages</h3></div><form className="admin-form" onSubmit={handlePackageCreate}><input name="title" placeholder="Title" required /><input name="destination" placeholder="Destination" required /><input name="type" placeholder="Type" required /><input name="duration" placeholder="Duration" required /><input name="guests" type="number" placeholder="Guests" required /><input name="rating" type="number" step="0.1" placeholder="Rating" defaultValue="4.8" /><input name="price" type="number" placeholder="Price" required /><input name="image" type="url" placeholder="Image URL" /><input name="imageFile" type="file" accept="image/*" /><textarea name="description" placeholder="Description" required></textarea><button className="btn" type="submit">Add Package</button></form><AdminPackageTable packages={state.packages} updateStatus={updateStatus} onEdit={openAdminEditor} /></section>}
                  {adminTab === "destinations" && <section className="admin-panel is-active"><div className="panel-heading"><h3>Destinations</h3></div><form className="admin-form" onSubmit={handleDestinationCreate}><input name="name" placeholder="Destination name" required /><input name="image" type="url" placeholder="Image URL" /><input name="imageFile" type="file" accept="image/*" /><textarea name="description" placeholder="Description" required></textarea><button className="btn" type="submit">Add Destination</button></form><AdminDestinationTable destinations={state.destinations} updateStatus={updateStatus} onEdit={openAdminEditor} /></section>}
                  {adminTab === "bookings" && <section className="admin-panel is-active"><div className="panel-heading"><h3>Manage trip bookings</h3><p>Record offline cash here, edit customer/package details, and keep balances accurate.</p></div><AdminBookingFilters filters={adminBookingFilters} setFilters={setAdminBookingFilters} /><AdminBookingTable bookings={adminBookings} packageById={packageById} paymentBreakdownFor={paymentBreakdownFor} updateStatus={updateStatus} onEdit={openAdminEditor} onRecordCash={recordAdminCashPayment} /></section>}
                  {adminTab === "enquiries" && <section className="admin-panel is-active"><AdminEnquiryTable enquiries={state.enquiries} updateStatus={updateStatus} onEdit={openAdminEditor} /></section>}
                  {adminTab === "content" && <section className="admin-panel is-active"><div className="panel-heading"><h3>Blogs and reviews</h3></div><form className="admin-form" onSubmit={handleBlogCreate}><input name="title" placeholder="Blog title" required /><input name="category" placeholder="Category" required /><textarea name="excerpt" placeholder="Excerpt" required></textarea><button className="btn" type="submit">Publish Blog</button></form><AdminBlogList blogs={state.blogs} onEdit={openAdminEditor} /><AdminReviewList reviews={state.reviews} updateStatus={updateStatus} onEdit={openAdminEditor} /></section>}
                  {adminTab === "gateway" && <PaymentGatewayPanel paymentConfig={paymentConfig} onSubmit={handlePaymentSettingsSave} />}
                  {adminTab === "reports" && <section className="admin-panel is-active"><div className="report-grid"><article className="report-card"><span>Total Revenue</span><strong>{formatCurrency(stats.revenue)}</strong></article><article className="report-card"><span>Paid / Partial</span><strong>{state.bookings.filter((item) => item.paymentStatus === "Paid").length}/{state.bookings.filter((item) => item.paymentStatus === "Partially Paid").length}</strong></article><article className="report-card"><span>Open Enquiries</span><strong>{state.enquiries.filter((item) => item.status !== "Resolved").length}</strong></article><article className="report-card"><span>Reviews</span><strong>{stats.reviews}</strong></article></div></section>}
                </div>
              </div>
          </div>
        </section>
        )}

        {!isAdmin && (
        <section className="section section--places">
          <div className="container split-section">
            <div className="split-section__content"><p className="eyebrow">Popular places</p><h2>India trips customers ask for most</h2><p>Use these as starting points for custom packages and destination-wise search.</p><a className="btn" href="#booking">Create Custom Route</a></div>
            <div className="place-list">{popularPlaces.map(([title, text], index) => <article className="place-card" key={title}><img src={activePackages[index]?.image || activePackages[0]?.image} alt={title} /><div><span>Curated Route</span><h3>{title}</h3><p>{text}</p></div></article>)}</div>
          </div>
        </section>
        )}

        <section className="cta" id="contact"><div className="container cta__inner"><div><p className="eyebrow">{isAdmin ? "Admin workspace" : "Ready to travel?"}</p><h2>{isAdmin ? "Your admin panel is separated from the customer website." : "Plan your next Indian holiday with Tour Planner India."}</h2></div><a className="btn btn--light" href={isAdmin ? "#admin-panel" : "#booking"}>{isAdmin ? "Back to Admin Panel" : "Start Booking"}</a></div></section>
      </main>

      <footer className="footer"><div className="container footer__grid"><div><a className="brand brand--footer" href="#home"><span className="brand__mark"><svg viewBox="0 0 48 48"><path d="M10 29 38 8 28 40l-6-12-12 1Z" /></svg></span><span>Tour Planner India</span></a><p>React + Node.js travel agency website with SQL-backed admin workflows.</p></div><div><h2>Modules</h2><ul><li>Packages</li><li>Bookings</li><li>Payments</li><li>Reports</li></ul></div><div><h2>Contact</h2><p>{CONTACT_EMAIL}<br />{CONTACT_PHONE}</p></div></div><div className="container footer__bottom"><span>© 2026 Tour Planner India.</span><a href="#home">Back to top</a></div></footer>

      {selectedPackage && <PackageModal travelPackage={selectedPackage} onBook={choosePackageForBooking} onClose={() => setSelectedPackage(null)} />}
      {authOpen && <AuthModal authTab={authTab} setAuthTab={setAuthTab} authRole={authRole} setAuthRole={setAuthRole} onClose={() => setAuthOpen(false)} onLogin={handleLogin} onRegister={handleRegister} />}
      {cardPaymentOpen && selectedPayment && <DemoCardModal booking={selectedPayment} amount={Math.round(Number(paymentAmount))} onClose={() => setCardPaymentOpen(false)} onSubmit={handleDemoCardSubmit} />}
      {editTarget && <AdminEditModal editTarget={editTarget} packages={state.packages} onClose={() => setEditTarget(null)} onSubmit={handleAdminEditSubmit} />}
      <div className={`toast ${toast ? "is-visible" : ""}`}>{toast}</div>
    </>
  );
}

function ProfileMenu({ session, stats, guestInvite, open, onToggle, onCopyInvite, onRefreshInvite, onLogin, onLogout }) {
  const isAdminProfile = session?.role === "admin";
  const displayName = session?.name || "Guest Traveller";
  const displayEmail = session?.email || "Create or login to manage trips";
  const roleLabel = session ? (isAdminProfile ? "Administrator" : "Customer") : "Guest";
  const showCoupon = !isAdminProfile;
  return (
    <div className={`nav-profile ${open ? "is-open" : ""}`}>
      <button className="profile-trigger" type="button" onClick={onToggle} aria-expanded={open}>
        <span className="profile-avatar">{profileInitials(displayName)}</span>
        <span className="profile-trigger__text">
          <strong>{displayName}</strong>
          <small>{roleLabel}</small>
        </span>
        <span className="profile-trigger__chevron">⌄</span>
      </button>
      <div className="profile-menu">
        <div className="profile-menu__head">
          <span className="profile-menu__avatar">{profileInitials(displayName)}</span>
          <div>
            <span>{roleLabel} Profile</span>
            <strong>{displayName}</strong>
            <small>{displayEmail}</small>
          </div>
        </div>
        {session?.role === "customer" && (
          <div className="profile-menu__stats">
            <article><span>Trips</span><strong>{stats.upcoming}</strong></article>
            <article><span>Paid</span><strong>{formatCurrency(stats.paid)}</strong></article>
            <article><span>Balance</span><strong>{formatCurrency(stats.balance)}</strong></article>
          </div>
        )}
        {showCoupon && (
          <article className="profile-coupon-card">
            <span>{session ? "Customer coupon" : "Guest coupon"}</span>
            <strong>{guestInvite.couponCode}</strong>
            <p>{guestInvite.discountRate}% discount token. Use it in the bill payment coupon box before paying.</p>
            <div className="profile-coupon-actions">
              <button className="btn btn--small" type="button" onClick={onCopyInvite}>Copy Link</button>
              <button className="btn btn--small btn--outline" type="button" onClick={onRefreshInvite}>New Token</button>
            </div>
          </article>
        )}
        <div className="profile-menu__actions">
          {session ? (
            <>
              <a className="btn btn--small btn--outline" href={isAdminProfile ? "#admin-panel" : "#user-panel"} onClick={onToggle}>{isAdminProfile ? "Admin Panel" : "My Panel"}</a>
              <button className="btn btn--small" type="button" onClick={onLogout}>Logout</button>
            </>
          ) : (
            <button className="btn btn--small" type="button" onClick={onLogin}>Login / Register</button>
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerPanel({ session, activeTab, setActiveTab, bookings, stats, packageById, invoiceByBooking, paymentBreakdownFor, onPay }) {
  const latestBooking = bookings[0];
  return <div className="customer-panel"><div className="customer-panel__hero"><div><p className="eyebrow">Customer workspace</p><h2>Welcome back, {session.name}</h2><p>{session.email} • manage trips, invoices, balances, and support from one panel.</p></div><a className="btn" href="#booking">Book Another Trip</a></div><nav className="customer-panel__nav" aria-label="Customer panel navigation">{customerPanelTabs.map((tab) => <button key={tab.id} className={activeTab === tab.id ? "is-active" : ""} type="button" onClick={() => setActiveTab(tab.id)}>{tab.label}</button>)}</nav><div className="customer-panel__content">{activeTab === "overview" && <><div className="customer-stat-grid"><article><span>Upcoming Trips</span><strong>{stats.upcoming}</strong></article><article><span>Total Travel Value</span><strong>{formatCurrency(stats.total)}</strong></article><article><span>Paid</span><strong>{formatCurrency(stats.paid)}</strong></article><article><span>Balance Due</span><strong>{formatCurrency(stats.balance)}</strong></article></div><div className="customer-split"><article className="customer-panel-card"><span className="customer-panel-card__label">Latest booking</span>{latestBooking ? <><h3>{packageById(latestBooking.packageId)?.title || "Travel Package"}</h3><p>{latestBooking.date} • {latestBooking.travelers} traveler(s)</p><button className="btn btn--small" type="button" onClick={() => onPay(latestBooking.id)}>View Payment</button></> : <><h3>No booking yet</h3><p>Start with a package and your trip dashboard will come alive.</p></>} </article><article className="customer-panel-card customer-panel-card--accent"><span className="customer-panel-card__label">Gateway</span><h3>Invoices and payments</h3><p>{stats.invoices} invoice(s) ready. Pay pending balances using Razorpay card checkout or UPI QR.</p></article></div></>}{activeTab === "bookings" && <div className="customer-trip-list">{bookings.map((booking) => <CustomerTripCard key={booking.id} booking={booking} travelPackage={packageById(booking.packageId)} invoice={invoiceByBooking(booking.id)} breakdown={paymentBreakdownFor(booking)} onPay={onPay} />)}{!bookings.length && <article className="customer-panel-card"><h3>No trips yet</h3><p>Create your first booking to see a professional travel timeline here.</p></article>}</div>}{activeTab === "payments" && <div className="customer-trip-list">{bookings.map((booking) => { const breakdown = paymentBreakdownFor(booking); return <article className="customer-payment-row" key={booking.id}><div><span>{booking.id}</span><strong>{packageById(booking.packageId)?.title || "Travel Package"}</strong><small>Invoice {invoiceByBooking(booking.id)?.invoiceNumber || "Pending"}</small></div><div><span>Paid</span><strong>{formatCurrency(breakdown.paid)}</strong></div><div><span>Balance</span><strong>{formatCurrency(breakdown.unpaid)}</strong></div><button className="btn btn--small" type="button" onClick={() => onPay(booking.id)}>{breakdown.unpaid > 0 ? "Pay Now" : "Receipt"}</button></article>; })}</div>}{activeTab === "support" && <div className="customer-split"><article className="customer-panel-card"><span className="customer-panel-card__label">Support desk</span><h3>Need changes?</h3><p>Email {CONTACT_EMAIL} or call {CONTACT_PHONE} with your booking ID.</p></article><article className="customer-panel-card"><span className="customer-panel-card__label">Documents</span><h3>GST-ready invoices</h3><p>Download invoices from the payment tracker. Admin can also update bookings and receipts.</p></article></div>}</div></div>;
}

function JourneyStudio({ activePackages, visibleDestinations, stats, paymentGatewayLabel, updateFilters }) {
  const spotlight = activePackages[0] || {};
  const featuredRoutes = visibleDestinations.slice(0, 6);
  return <section className="section section--journey"><div className="container journey-studio"><div className="journey-studio__intro"><p className="eyebrow">Dynamic journey studio</p><h2>Design, book, pay, and manage every trip in one flow.</h2><p>Use destination chips to reshape the live package catalog, then move from booking to payment to invoice without leaving the experience.</p><div className="journey-route-cloud">{featuredRoutes.map((destination) => <button key={destination.id} type="button" onClick={() => { updateFilters({ destination: destination.name, search: "" }); document.querySelector("#packages")?.scrollIntoView({ behavior: "smooth" }); }}>{destination.name}</button>)}</div></div><div className="journey-studio__panel"><article className="journey-spotlight"><img src={spotlight.image || visibleDestinations[0]?.image} alt={spotlight.title || "Featured Indian route"} /><div><span>Spotlight package</span><h3>{spotlight.title || "Curated India Holiday"}</h3><p>{spotlight.description || "Choose a destination and start building a professional itinerary."}</p><strong>{spotlight.price ? `${formatCurrency(spotlight.price)} / person` : "Live pricing"}</strong></div></article><div className="journey-steps">{journeySteps.map(([number, title, text]) => <article key={number}><span>{number}</span><div><strong>{title}</strong><p>{text}</p></div></article>)}</div><div className="journey-metrics"><article><span>Bookings</span><strong>{stats.bookings}</strong></article><article><span>Packages</span><strong>{stats.packages}</strong></article><article><span>Gateway</span><strong>{paymentGatewayLabel}</strong></article></div></div></div></section>;
}

function CustomerTripCard({ booking, travelPackage, invoice, breakdown, onPay }) {
  return <article className="customer-trip-card"><div><span className={`status-pill ${statusClass(booking.status)}`}>{booking.status}</span><span className={`status-pill ${statusClass(breakdown.status)}`}>{breakdown.label}</span></div><h3>{travelPackage?.title || "Travel Package"}</h3><p>{booking.date} • {booking.travelers} traveler(s) • {travelPackage?.destination || "India"}</p><div className="customer-trip-card__money"><span>Total <strong>{formatCurrency(booking.total)}</strong></span><span>Paid <strong>{formatCurrency(breakdown.paid)}</strong></span><span>Balance <strong>{formatCurrency(breakdown.unpaid)}</strong></span></div><div className="customer-trip-card__footer"><span>Invoice: <strong>{invoice?.invoiceNumber || "Pending"}</strong></span><button className="btn btn--small btn--outline" type="button" onClick={() => onPay(booking.id)}>{breakdown.unpaid > 0 ? "Pay / Invoice" : "View Receipt"}</button></div></article>;
}

function PaymentGatewayPanel({ paymentConfig, onSubmit }) {
  const razorpayLive = Boolean(paymentConfig.razorpay?.enabled);
  return <section className="admin-panel is-active"><div className="panel-heading"><h3>Payment Gateway API</h3><p>Enter Razorpay API once. It is saved in the SQL database and reused by the backend after restart. Secrets are never shown back in the browser.</p></div><div className="gateway-admin-grid"><article className="gateway-status-card"><span className={razorpayLive ? "gateway-dot is-live" : "gateway-dot"}></span><p className="eyebrow">Razorpay status</p><h3>{razorpayLive ? "Live checkout connected" : "Demo checkout active"}</h3><p>Key ID: <strong>{paymentConfig.razorpay?.keyId || "Not saved"}</strong></p><p>Secret: <strong>{paymentConfig.razorpay?.hasSecret ? "Saved securely" : "Missing"}</strong></p><p>Webhook: <strong>{paymentConfig.razorpay?.hasWebhookSecret ? "Saved" : "Optional / missing"}</strong></p></article><form className="gateway-settings-form" onSubmit={onSubmit}><label><span>Razorpay Key ID</span><input name="razorpayKeyId" placeholder="rzp_live_xxxxx" defaultValue={paymentConfig.razorpay?.keyId || ""} /></label><label><span>Razorpay Key Secret</span><input name="razorpayKeySecret" type="password" placeholder={paymentConfig.razorpay?.hasSecret ? "Saved - leave blank to keep" : "Enter key secret"} /></label><label><span>Webhook Secret</span><input name="razorpayWebhookSecret" type="password" placeholder={paymentConfig.razorpay?.hasWebhookSecret ? "Saved - leave blank to keep" : "Enter webhook secret"} /></label><label><span>UPI ID</span><input name="upiId" placeholder="merchant@upi" defaultValue={paymentConfig.upi?.id || ""} /></label><label><span>UPI Display Name</span><input name="upiName" placeholder="Merchant Name" defaultValue={paymentConfig.upi?.name || ""} /></label><button className="btn" type="submit">Save API Forever</button><p className="helper-text">For security, only Key ID and saved/missing status are displayed after saving.</p></form></div></section>;
}

function PackageModal({ travelPackage, onBook, onClose }) {
  return <div className="modal" onClick={onClose}><div className="modal__panel" onClick={(event) => event.stopPropagation()}><button className="modal__close" type="button" onClick={onClose}>&times;</button><div className="package-detail"><img src={travelPackage.image} alt={travelPackage.title} /><div className="package-detail__body"><p className="eyebrow">{travelPackage.destination}</p><h2>{travelPackage.title}</h2><p>{travelPackage.description}</p><ul className="itinerary-list">{(travelPackage.itinerary || []).map((item) => <li key={item}>{item}</li>)}</ul><button className="btn" type="button" onClick={() => { onBook(travelPackage.id); onClose(); }}>Book this trip</button></div></div></div></div>;
}

function AuthModal({ authTab, setAuthTab, authRole, setAuthRole, onClose, onLogin, onRegister }) {
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal__panel modal__panel--small auth-modal-panel" onClick={(event) => event.stopPropagation()}>
        <button className="modal__close" type="button" onClick={onClose}>&times;</button>
        <p className="eyebrow">Login option</p>
        <h2>Account access</h2>
        <div className="auth-tabs">
          <button className={`auth-tab ${authTab === "login" ? "is-active" : ""}`} type="button" onClick={() => setAuthTab("login")}>Login</button>
          <button className={`auth-tab ${authTab === "register" ? "is-active" : ""}`} type="button" onClick={() => setAuthTab("register")}>Register</button>
        </div>
        <form className={`auth-form ${authTab === "login" ? "is-active" : ""}`} onSubmit={onLogin}>
          <input name="role" type="hidden" value="customer" />
          <label><span>Email</span><input name="email" type="email" defaultValue="customer@tourplannerindia.com" required /></label>
          <label><span>Password</span><input name="password" type="password" defaultValue="customer123" required /></label>
          <button className="btn" type="submit">Login</button>
        </form>
        <form className={`auth-form ${authTab === "register" ? "is-active" : ""}`} onSubmit={onRegister}>
          <label><span>Name</span><input name="name" required /></label>
          <label><span>Email</span><input name="email" type="email" required /></label>
          <label><span>Password</span><input name="password" type="password" minLength="6" required /></label>
          <button className="btn" type="submit">Create Customer Account</button>
        </form>
      </div>
    </div>
  );
}

function DemoCardModal({ booking, amount, onClose, onSubmit }) {
  return <div className="modal" onClick={onClose}><div className="modal__panel modal__panel--small demo-card-modal" onClick={(event) => event.stopPropagation()}><button className="modal__close" type="button" onClick={onClose}>&times;</button><p className="eyebrow">Demo card checkout</p><h2>Pay {formatCurrency(amount)}</h2><div className="demo-card-preview"><span>Tour Planner India</span><strong>•••• •••• •••• 4242</strong><small>{booking.id} • {booking.name}</small></div><form className="demo-card-form" onSubmit={onSubmit}><label><span>Card holder name</span><input name="cardName" placeholder="Aarav Sharma" autoComplete="cc-name" required /></label><label><span>Card number</span><input name="cardNumber" inputMode="numeric" placeholder="4111 1111 1111 1111" autoComplete="cc-number" required /></label><div className="form-grid demo-card-form__row"><label><span>Expiry</span><input name="expiry" placeholder="12/30" autoComplete="cc-exp" required /></label><label><span>CVV</span><input name="cvv" inputMode="numeric" placeholder="123" autoComplete="cc-csc" required /></label></div><p className="helper-text">Demo only: card details are validated in the browser and are not stored.</p><button className="btn" type="submit">Pay {formatCurrency(amount)}</button></form></div></div>;
}

function AdminPackageTable({ packages, updateStatus, onEdit }) {
  return <div className="table-wrap"><table><thead><tr><th>Package</th><th>Destination</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>{packages.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><br />{item.id}</td><td>{item.destination}<br /><small>{item.type} • {item.duration}</small></td><td>{formatCurrency(item.price)}<br /><small>{item.guests} guest(s)</small></td><td><select className="table-select" value={item.status} onChange={(event) => updateStatus("packages", item.id, "status", event.target.value)}>{["Active", "In Review", "Archived"].map((status) => <option key={status}>{status}</option>)}</select></td><td><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("packages", item)}>Edit details</button></td></tr>)}</tbody></table></div>;
}

function AdminDestinationTable({ destinations, updateStatus, onEdit }) {
  return <div className="table-wrap"><table><thead><tr><th>Destination</th><th>Country</th><th>Status</th><th>Actions</th></tr></thead><tbody>{destinations.map((item) => <tr key={item.id}><td><strong>{item.name}</strong><br /><small>{item.description}</small></td><td>{item.country}</td><td><select className="table-select" value={item.status} onChange={(event) => updateStatus("destinations", item.id, "status", event.target.value)}>{["Featured", "Active", "Hidden"].map((status) => <option key={status}>{status}</option>)}</select></td><td><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("destinations", item)}>Edit details</button></td></tr>)}</tbody></table></div>;
}

function AdminBookingFilters({ filters, setFilters }) {
  const patch = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  return <div className="admin-filters"><label><span>Search</span><input value={filters.search} onChange={(event) => patch("search", event.target.value)} /></label><label><span>Booking Status</span><select value={filters.status} onChange={(event) => patch("status", event.target.value)}><option value="">All Statuses</option><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></label><label><span>Payment Status</span><select value={filters.paymentStatus} onChange={(event) => patch("paymentStatus", event.target.value)}><option value="">All Payments</option><option>Unpaid</option><option>Partially Paid</option><option>Paid</option><option>Failed</option><option>Refunded</option></select></label><label><span>Sort</span><select value={filters.sort} onChange={(event) => patch("sort", event.target.value)}><option value="created-desc">Newest First</option><option value="date-asc">Travel Date</option><option value="total-desc">Highest Total</option><option value="name-asc">Customer A-Z</option></select></label></div>;
}

function AdminBookingTable({ bookings, packageById, paymentBreakdownFor, updateStatus, onEdit, onRecordCash }) {
  return <div className="admin-booking-list">{bookings.map((booking) => {
    const breakdown = paymentBreakdownFor(booking);
    const cashDisabled = breakdown.unpaid <= 0;
    return <article className="admin-booking-card" key={booking.id}><div className="admin-booking-card__head"><div><span>Booking</span><h4>{booking.id}</h4><p>{booking.date} • {booking.travelers} traveler(s)</p></div><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("bookings", booking)}>Edit details</button></div><div className="admin-booking-card__grid"><article><span>Customer</span><strong>{booking.name}</strong><small>{booking.email}</small><small>{booking.phone}</small></article><article><span>Package</span><strong>{packageById(booking.packageId)?.title || "Package unavailable"}</strong><small>{packageById(booking.packageId)?.destination || "India"}</small></article><article><span>Total</span><strong>{formatCurrency(booking.total)}</strong></article><article><span>Paid</span><strong>{formatCurrency(breakdown.paid)}</strong></article><article><span>Balance</span><strong>{formatCurrency(breakdown.unpaid)}</strong></article></div><div className="admin-booking-card__controls"><label><span>Booking status</span><select className="table-select" value={booking.status} onChange={(event) => updateStatus("bookings", booking.id, "status", event.target.value)}>{["Pending", "Confirmed", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select></label><label><span>Payment status</span><select className="table-select" value={booking.paymentStatus} onChange={(event) => updateStatus("bookings", booking.id, "paymentStatus", event.target.value)}>{["Unpaid", "Partially Paid", "Paid", "Failed", "Refunded"].map((status) => <option key={status}>{status}</option>)}</select></label><form className="cash-form" onSubmit={(event) => { event.preventDefault(); onRecordCash(booking.id, new FormData(event.currentTarget).get("amount")); }}><label><span>Admin cash</span><input key={`${booking.id}-${breakdown.unpaid}`} name="amount" type="number" min="1" max={Math.max(breakdown.unpaid, 1)} defaultValue={cashDisabled ? "" : breakdown.unpaid} placeholder="Amount" disabled={cashDisabled} /></label><button className="btn btn--small btn--cash" type="submit" disabled={cashDisabled}>{cashDisabled ? "Fully paid" : "Record Cash"}</button></form></div></article>;
  })}</div>;
}

function AdminEnquiryTable({ enquiries, updateStatus, onEdit }) {
  return <div className="table-wrap"><table><thead><tr><th>ID</th><th>Customer</th><th>Destination</th><th>Budget</th><th>Status</th><th>Actions</th></tr></thead><tbody>{enquiries.map((item) => <tr key={item.id}><td><strong>{item.id}</strong><br />{item.createdAt}</td><td>{item.name}<br />{item.email}</td><td>{item.destination}</td><td>{item.budget || "-"}</td><td><select className="table-select" value={item.status} onChange={(event) => updateStatus("enquiries", item.id, "status", event.target.value)}>{["New", "Contacted", "Resolved", "Rejected"].map((status) => <option key={status}>{status}</option>)}</select></td><td><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("enquiries", item)}>Edit details</button></td></tr>)}</tbody></table></div>;
}

function AdminBlogList({ blogs, onEdit }) {
  return <div className="admin-columns admin-columns--content">{blogs.map((blog) => <article className="admin-card" key={blog.id}><span className="admin-card__meta">{blog.category}</span><h4>{blog.title}</h4><p>{blog.excerpt}</p><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("blogs", blog)}>Edit blog</button></article>)}</div>;
}

function AdminReviewList({ reviews, updateStatus, onEdit }) {
  return <div className="admin-columns admin-columns--content">{reviews.map((review) => <article className="admin-card" key={review.id}><span className="admin-card__meta">{review.rating} / 5</span><h4>{review.name}</h4><p>{review.message}</p><div className="admin-card__actions"><select className="table-select" value={review.status} onChange={(event) => updateStatus("reviews", review.id, "status", event.target.value)}>{["Pending", "Approved", "Rejected"].map((status) => <option key={status}>{status}</option>)}</select><button className="btn btn--small btn--outline admin-action-btn" type="button" onClick={() => onEdit("reviews", review)}>Edit review</button></div></article>)}</div>;
}

function AdminEditModal({ editTarget, packages, onClose, onSubmit }) {
  const { resource, item } = editTarget;
  const title = {
    packages: "Edit Package",
    destinations: "Edit Destination",
    bookings: "Edit Booking",
    enquiries: "Edit Enquiry",
    blogs: "Edit Blog",
    reviews: "Edit Review"
  }[resource] || "Edit Record";
  const fields = adminEditFields(resource, packages);

  return <div className="modal" onClick={onClose}><div className="modal__panel admin-edit-modal" onClick={(event) => event.stopPropagation()}><button className="modal__close" type="button" onClick={onClose}>&times;</button><p className="eyebrow">Professional admin editor</p><h2>{title}</h2><form className="admin-edit-form" onSubmit={onSubmit}>{fields.map((field) => <AdminEditField key={field.name} field={field} value={item[field.name]} />)}<div className="admin-edit-actions"><button className="btn" type="submit">Save Changes</button><button className="btn btn--outline" type="button" onClick={onClose}>Cancel</button></div></form></div></div>;
}

function AdminEditField({ field, value }) {
  const commonProps = {
    name: field.name,
    required: field.required !== false
  };
  const label = <span>{field.label}</span>;
  if (field.type === "textarea") return <label className={field.full ? "is-full" : ""}>{label}<textarea {...commonProps} rows={field.rows || 4} defaultValue={value || ""}></textarea></label>;
  if (field.type === "select") return <label className={field.full ? "is-full" : ""}>{label}<select {...commonProps} defaultValue={value || ""}>{field.options.map((option) => <option key={option.value || option} value={option.value || option}>{option.label || option}</option>)}</select></label>;
  if (field.type === "file") return <label className={field.full ? "is-full" : ""}>{label}<input name={field.name} type="file" accept={field.accept || "image/*"} /></label>;
  return <label className={field.full ? "is-full" : ""}>{label}<input {...commonProps} type={field.type || "text"} step={field.step} min={field.min} max={field.max} defaultValue={value || ""} /></label>;
}

function adminEditFields(resource, packages) {
  const packageOptions = packages.map((item) => ({ value: item.id, label: `${item.title} - ${item.destination}` }));
  const statusOptions = {
    packages: ["Active", "In Review", "Archived"],
    destinations: ["Featured", "Active", "Hidden"],
    bookings: ["Pending", "Confirmed", "Completed", "Cancelled"],
    payments: ["Unpaid", "Partially Paid", "Paid", "Failed", "Refunded"],
    enquiries: ["New", "Contacted", "Resolved", "Rejected"],
    reviews: ["Pending", "Approved", "Rejected"]
  };
  const fields = {
    packages: [
      { name: "title", label: "Package title" },
      { name: "destination", label: "Destination" },
      { name: "type", label: "Travel type" },
      { name: "duration", label: "Duration" },
      { name: "guests", label: "Guest capacity", type: "number", min: 1 },
      { name: "rating", label: "Rating", type: "number", min: 1, max: 5, step: 0.1 },
      { name: "price", label: "Price per traveler", type: "number", min: 1 },
      { name: "status", label: "Status", type: "select", options: statusOptions.packages },
      { name: "image", label: "Image URL", type: "url", required: false, full: true },
      { name: "imageFile", label: "Upload new image", type: "file", required: false, full: true },
      { name: "description", label: "Description", type: "textarea", full: true }
    ],
    destinations: [
      { name: "name", label: "Destination name" },
      { name: "country", label: "Country" },
      { name: "status", label: "Status", type: "select", options: statusOptions.destinations },
      { name: "image", label: "Image URL", type: "url", required: false, full: true },
      { name: "imageFile", label: "Upload new image", type: "file", required: false, full: true },
      { name: "description", label: "Description", type: "textarea", full: true }
    ],
    bookings: [
      { name: "name", label: "Customer name" },
      { name: "email", label: "Email", type: "email" },
      { name: "phone", label: "Phone" },
      { name: "packageId", label: "Package", type: "select", options: packageOptions },
      { name: "travelers", label: "Travelers", type: "number", min: 1 },
      { name: "date", label: "Travel date", type: "date" },
      { name: "status", label: "Booking status", type: "select", options: statusOptions.bookings },
      { name: "paymentStatus", label: "Payment status", type: "select", options: statusOptions.payments },
      { name: "notes", label: "Notes", type: "textarea", required: false, full: true }
    ],
    enquiries: [
      { name: "name", label: "Customer name" },
      { name: "email", label: "Email", type: "email" },
      { name: "destination", label: "Destination" },
      { name: "budget", label: "Budget", required: false },
      { name: "status", label: "Status", type: "select", options: statusOptions.enquiries },
      { name: "message", label: "Message", type: "textarea", full: true }
    ],
    blogs: [
      { name: "title", label: "Blog title" },
      { name: "category", label: "Category" },
      { name: "excerpt", label: "Excerpt", type: "textarea", full: true }
    ],
    reviews: [
      { name: "name", label: "Reviewer name" },
      { name: "packageId", label: "Package", type: "select", options: packageOptions },
      { name: "rating", label: "Rating", type: "number", min: 1, max: 5 },
      { name: "status", label: "Status", type: "select", options: statusOptions.reviews },
      { name: "message", label: "Message", type: "textarea", full: true }
    ]
  };
  return fields[resource] || [];
}

createRoot(document.getElementById("root")).render(<App />);
