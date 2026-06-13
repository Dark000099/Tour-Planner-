const STORAGE_KEY = "tourPlannerIndiaMegaStateV1";
const SESSION_KEY = "tourPlannerIndiaSessionV1";
const THEME_KEY = "tourPlannerIndiaThemeV1";
const PACKAGE_PAGE_SIZE = 6;
const API_BASE_URL = window.location.protocol.startsWith("http")
  ? window.location.origin
  : "http://127.0.0.1:8000";

const packageImages = {
  himalayas:
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  goa:
    "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80",
  city:
    "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=900&q=80",
  kerala:
    "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80",
  heritage:
    "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=900&q=80",
  varanasi:
    "https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=900&q=80",
};

const defaultState = {
  users: [
    {
      id: "USR-1001",
      name: "Aarav Sharma",
      email: "customer@tourplannerindia.com",
      password: "customer123",
      role: "customer",
      phone: "+91 98765 11223",
    },
    {
      id: "ADM-1001",
      name: "Admin Manager India",
      email: "admin@tourplannerindia.com",
      password: "admin123",
      role: "admin",
      phone: "+91 98765 99887",
    },
  ],
  destinations: [
    {
      id: "DST-1001",
      name: "Goa",
      country: "India",
      description: "Beaches, Portuguese heritage lanes, sunset cruises, seafood, and relaxed resort stays.",
      status: "Featured",
      image: packageImages.goa,
    },
    {
      id: "DST-1002",
      name: "Kerala",
      country: "India",
      description: "Backwaters, houseboats, spice gardens, hill stations, beaches, and Ayurveda retreats.",
      status: "Featured",
      image: packageImages.kerala,
    },
    {
      id: "DST-1003",
      name: "Rajasthan",
      country: "India",
      description: "Palaces, forts, desert camps, heritage hotels, markets, and royal culture circuits.",
      status: "Active",
      image: packageImages.heritage,
    },
    {
      id: "DST-1004",
      name: "Himachal Pradesh",
      country: "India",
      description: "Mountain towns, pine valleys, road trips, cafes, monasteries, and adventure trails.",
      status: "Active",
      image: packageImages.himalayas,
    },
    {
      id: "DST-1005",
      name: "Kashmir",
      country: "India",
      description: "Dal Lake, houseboats, gardens, snow views, meadows, and romantic mountain escapes.",
      status: "Active",
      image: packageImages.himalayas,
    },
    {
      id: "DST-1006",
      name: "Varanasi",
      country: "India",
      description: "Ganga aarti, old city walks, ghats, temples, food lanes, and spiritual heritage.",
      status: "Active",
      image: packageImages.varanasi,
    },
  ],
  packages: [
    {
      id: "PKG-1001",
      title: "Goa Beach Holiday",
      destination: "Goa",
      type: "Beach",
      duration: "5 Days",
      guests: 12,
      rating: 4.8,
      price: 28000,
      status: "Active",
      image: packageImages.goa,
      description:
        "North and South Goa beaches, heritage lanes, resort stays, sunset cruise, and relaxed coastal dining.",
      itinerary: [
        "Arrival in Goa, resort check-in, and beach evening",
        "Old Goa churches, Fontainhas walk, and spice plantation visit",
        "North Goa beaches, fort viewpoint, and sunset cruise",
        "Leisure day for water sports, cafes, and shopping",
      ],
    },
    {
      id: "PKG-1002",
      title: "Kerala Backwater Escape",
      destination: "Kerala",
      type: "Family",
      duration: "6 Days",
      guests: 10,
      rating: 4.9,
      price: 36000,
      status: "Active",
      image: packageImages.kerala,
      description:
        "Munnar hills, Alleppey houseboat, spice gardens, coastal stays, and a soft-paced Kerala holiday.",
      itinerary: [
        "Cochin arrival and heritage evening",
        "Munnar tea gardens, viewpoints, and spice market",
        "Houseboat cruise through Alleppey backwaters",
        "Marari beach leisure and departure assistance",
      ],
    },
    {
      id: "PKG-1003",
      title: "Rajasthan Royal Heritage",
      destination: "Rajasthan",
      type: "Heritage",
      duration: "8 Days",
      guests: 16,
      rating: 4.8,
      price: 52000,
      status: "Active",
      image: packageImages.heritage,
      description:
        "Jaipur, Jodhpur, and Udaipur with forts, palaces, markets, lake views, and heritage stays.",
      itinerary: [
        "Jaipur arrival, city palace, and bazaar walk",
        "Amber Fort, stepwell, and traditional dinner",
        "Jodhpur fort, blue city lanes, and desert-style evening",
        "Udaipur lake cruise, palace visit, and departure support",
      ],
    },
    {
      id: "PKG-1004",
      title: "Himachal Mountain Adventure",
      destination: "Himachal Pradesh",
      type: "Mountain",
      duration: "7 Days",
      guests: 14,
      rating: 4.7,
      price: 43000,
      status: "Active",
      image: packageImages.himalayas,
      description:
        "Shimla, Manali, Solang Valley, cafes, pine forests, scenic drives, and optional adventure activities.",
      itinerary: [
        "Chandigarh pickup and Shimla transfer",
        "Kufri, Mall Road, and mountain viewpoints",
        "Manali road trip through Kullu Valley",
        "Solang Valley adventure day and local cafe evening",
      ],
    },
    {
      id: "PKG-1005",
      title: "Kashmir Valley Retreat",
      destination: "Kashmir",
      type: "Family",
      duration: "6 Days",
      guests: 8,
      rating: 4.9,
      price: 48000,
      status: "Active",
      image: packageImages.himalayas,
      description:
        "Srinagar houseboat stay, Mughal gardens, Gulmarg, Pahalgam, meadows, and peaceful mountain views.",
      itinerary: [
        "Srinagar arrival, houseboat check-in, and shikara ride",
        "Mughal gardens and old city food trail",
        "Gulmarg day trip with gondola option",
        "Pahalgam valley drive and riverside leisure",
      ],
    },
    {
      id: "PKG-1006",
      title: "Varanasi Spiritual Trail",
      destination: "Varanasi",
      type: "Heritage",
      duration: "4 Days",
      guests: 10,
      rating: 4.8,
      price: 24000,
      status: "Active",
      image: packageImages.varanasi,
      description:
        "Ganga aarti, sunrise boat ride, old city lanes, temple visits, Sarnath, and local food walks.",
      itinerary: [
        "Evening Ganga aarti on the ghats",
        "Sunrise boat ride and old city walk",
        "Sarnath excursion and silk market visit",
        "Temple trail, food tasting, and departure transfer",
      ],
    },
  ],
  bookings: [
    {
      id: "BK-1001",
      name: "Ananya Mehta",
      email: "ananya@example.in",
      phone: "+91 98111 22334",
      packageId: "PKG-1002",
      travelers: 2,
      date: "2026-08-18",
      notes: "Prefer a premium houseboat room if available.",
      status: "Confirmed",
      paymentStatus: "Paid",
      subtotal: 72000,
      gstRate: 5,
      gstAmount: 3600,
      total: 75600,
      createdAt: "2026-06-01",
    },
    {
      id: "BK-1002",
      name: "Rohan Iyer",
      email: "rohan@example.in",
      phone: "+91 98222 44556",
      packageId: "PKG-1004",
      travelers: 3,
      date: "2026-09-02",
      notes: "Vegetarian meals and one room with valley view preferred.",
      status: "Pending",
      paymentStatus: "Unpaid",
      subtotal: 129000,
      gstRate: 5,
      gstAmount: 6450,
      total: 135450,
      createdAt: "2026-06-02",
    },
  ],
  payments: [
    {
      id: "PAY-1001",
      bookingId: "BK-1001",
      provider: "Razorpay Demo",
      method: "UPI",
      transactionId: "rzp_demo_1001",
      amount: 75600,
      status: "Paid",
      createdAt: "2026-06-01",
    },
    {
      id: "PAY-1002",
      bookingId: "BK-1002",
      provider: "Razorpay Demo",
      method: "UPI",
      transactionId: "",
      amount: 135450,
      status: "Pending",
      createdAt: "2026-06-02",
    },
  ],
  invoices: [
    {
      id: "INV-1001",
      bookingId: "BK-1001",
      invoiceNumber: "TPI-2026-1001",
      subtotal: 72000,
      gstRate: 5,
      gstAmount: 3600,
      grandTotal: 75600,
      issuedAt: "2026-06-01",
    },
    {
      id: "INV-1002",
      bookingId: "BK-1002",
      invoiceNumber: "TPI-2026-1002",
      subtotal: 129000,
      gstRate: 5,
      gstAmount: 6450,
      grandTotal: 135450,
      issuedAt: "2026-06-02",
    },
  ],
  enquiries: [
    {
      id: "ENQ-1001",
      name: "Neha Kapoor",
      email: "neha@example.in",
      destination: "North East India",
      budget: "INR 90,000",
      message: "Looking for a 7-day family-friendly itinerary covering Meghalaya and Assam.",
      status: "New",
      createdAt: "2026-06-01",
    },
  ],
  blogs: [
    {
      id: "BLOG-1001",
      title: "How to choose the right India travel package",
      category: "Travel Tips",
      excerpt:
        "Compare season, transport time, hotel category, inclusions, and local experiences before booking an India tour.",
      createdAt: "2026-05-26",
    },
    {
      id: "BLOG-1002",
      title: "Best Indian escapes for long weekends",
      category: "Destinations",
      excerpt:
        "Goa, Jaipur, Rishikesh, Coorg, and Kerala make easy short breaks with strong travel connectivity.",
      createdAt: "2026-05-28",
    },
  ],
  reviews: [
    {
      id: "REV-1001",
      name: "Priya Shah",
      packageId: "PKG-1003",
      rating: 5,
      message:
        "The Rajasthan itinerary felt smooth, the heritage hotels were lovely, and the local guides were excellent.",
      status: "Approved",
      createdAt: "2026-05-30",
    },
  ],
  upload_files: [
    {
      id: "UPL-1001",
      entityType: "package",
      entityId: "PKG-1001",
      originalName: "goa-package-unsplash.jpg",
      storedPath:
        "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80",
      mimeType: "image/jpeg",
      size: 0,
      uploadedAt: "2026-06-01",
    },
  ],
  notifications: [
    {
      id: "NOT-1001",
      channel: "Email",
      recipient: "ananya@example.in",
      subject: "Booking confirmed - BK-1001",
      message: "Your Kerala Backwater Escape booking is confirmed.",
      status: "Sent",
      createdAt: "2026-06-01",
    },
  ],
};

const selectors = {
  header: "[data-header]",
  navToggle: "[data-nav-toggle]",
  navMenu: "[data-nav-menu]",
  tripSearch: "[data-trip-search]",
  packageGrid: "[data-package-grid]",
  destinationGrid: "[data-destination-grid]",
  packageSearch: "[data-package-search]",
  destinationFilter: "[data-destination-filter]",
  typeFilter: "[data-type-filter]",
  budgetFilter: "[data-budget-filter]",
  packageSort: "[data-package-sort]",
  clearFilters: "[data-clear-filters]",
  packageCount: "[data-package-count]",
  packagePagination: "[data-package-pagination]",
  bookingPackage: "[data-booking-package]",
  reviewPackage: "[data-review-package]",
  bookingForm: "[data-booking-form]",
  enquiryForm: "[data-enquiry-form]",
  reviewForm: "[data-review-form]",
  paymentBooking: "[data-payment-booking]",
  trackPayment: "[data-track-payment]",
  payNow: "[data-pay-now]",
  viewInvoice: "[data-view-invoice]",
  downloadInvoice: "[data-download-invoice]",
  paymentResult: "[data-payment-result]",
  profilePanel: "[data-profile-panel]",
  blogList: "[data-blog-list]",
  reviewList: "[data-review-list]",
  sessionLabel: "[data-session-label]",
  themeToggle: "[data-theme-toggle]",
  themeLabel: "[data-theme-label]",
  themeIcon: ".theme-toggle__icon",
  logout: "[data-logout]",
  toast: "[data-toast]",
  adminGate: "[data-admin-gate]",
  adminShell: "[data-admin-shell]",
  adminStats: "[data-admin-stats]",
  adminActivity: "[data-admin-activity]",
  adminSummary: "[data-admin-summary]",
  adminPackageForm: "[data-admin-package-form]",
  adminPackageTable: "[data-admin-package-table]",
  adminDestinationForm: "[data-admin-destination-form]",
  adminDestinationTable: "[data-admin-destination-table]",
  adminBookingTable: "[data-admin-booking-table]",
  adminBookingSearch: "[data-admin-booking-search]",
  adminBookingStatusFilter: "[data-admin-booking-status-filter]",
  adminPaymentStatusFilter: "[data-admin-payment-status-filter]",
  adminBookingSort: "[data-admin-booking-sort]",
  adminEnquiryTable: "[data-admin-enquiry-table]",
  adminCustomerTable: "[data-admin-customer-table]",
  adminBlogForm: "[data-admin-blog-form]",
  adminBlogList: "[data-admin-blog-list]",
  adminReviewList: "[data-admin-review-list]",
  adminReports: "[data-admin-reports]",
  previewStats: "[data-preview-stats]",
  previewActivity: "[data-preview-activity]",
  loginForm: "[data-login-form]",
  registerForm: "[data-register-form]",
  packageDetail: "[data-package-detail]",
};

const dom = Object.fromEntries(
  Object.entries(selectors).map(([key, selector]) => [key, document.querySelector(selector)])
);

const getAll = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const clone = (value) => JSON.parse(JSON.stringify(value));

const normalizeState = (storedState) => {
  const state = { ...clone(defaultState), ...storedState };
  Object.keys(defaultState).forEach((key) => {
    if (!Array.isArray(state[key])) {
      state[key] = clone(defaultState[key]);
    }
  });
  return state;
};

const loadState = () => {
  try {
    const storedState = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return storedState ? normalizeState(storedState) : clone(defaultState);
  } catch {
    return clone(defaultState);
  }
};

const loadSession = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};

let state = loadState();
let session = loadSession();
let toastTimer;
let databaseAvailable = false;
let packagePage = 1;

const hasStateRecords = (statePayload) =>
  Boolean(
    statePayload &&
      Object.keys(defaultState).some(
        (key) => Array.isArray(statePayload[key]) && statePayload[key].length > 0
      )
  );

const saveState = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const saveSession = () => {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
};

const getPreferredTheme = () => {
  try {
    const storedTheme = localStorage.getItem(THEME_KEY);
    if (storedTheme === "dark" || storedTheme === "light") {
      return storedTheme;
    }
  } catch {
    // Fall back to system preference when localStorage is unavailable.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyTheme = (theme) => {
  const activeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = activeTheme;

  if (dom.themeToggle) {
    const isDark = activeTheme === "dark";
    dom.themeToggle.setAttribute("aria-pressed", String(isDark));
    dom.themeToggle.setAttribute(
      "aria-label",
      `Switch to ${isDark ? "light" : "dark"} mode`
    );
  }

  if (dom.themeLabel) {
    dom.themeLabel.textContent = activeTheme === "dark" ? "Dark" : "Light";
  }

  if (dom.themeIcon) {
    dom.themeIcon.textContent = activeTheme === "dark" ? "🌙" : "☀️";
  }
};

const toggleTheme = () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
  showToast(`${nextTheme === "dark" ? "Dark" : "Light"} mode enabled.`);
};

const apiRequest = async (path, options = {}) => {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    ...(options.headers || {}),
  };
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Request failed.");
  }

  return payload;
};

const apiBlobRequest = async (path) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Download failed.");
  }

  return response.blob();
};

const applyServerState = (serverState) => {
  if (!hasStateRecords(serverState)) return;
  state = normalizeState(serverState);
  saveState();
  renderAll();
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const today = () => new Date().toISOString().slice(0, 10);

const makeId = (prefix, collection) => {
  const nextNumber =
    collection.reduce((max, item) => {
      const number = Number(String(item.id).split("-")[1]);
      return Number.isFinite(number) ? Math.max(max, number) : max;
    }, 1000) + 1;
  return `${prefix}-${nextNumber}`;
};

const statusClass = (status) =>
  `status-${String(status).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const showToast = (message) => {
  if (!dom.toast) return;
  window.clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, 2600);
};

const getPackage = (packageId) =>
  state.packages.find((travelPackage) => travelPackage.id === packageId);

const getActivePackages = () =>
  state.packages.filter((travelPackage) => travelPackage.status !== "Archived");

const getVisibleDestinations = () =>
  state.destinations.filter((destination) => destination.status !== "Hidden");

const setOptions = (select, options, placeholder) => {
  if (!select) return;
  const currentValue = select.value;
  select.innerHTML = [
    placeholder ? `<option value="">${escapeHtml(placeholder)}</option>` : "",
    ...options.map(
      (option) =>
        `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`
    ),
  ].join("");

  if (options.some((option) => option.value === currentValue)) {
    select.value = currentValue;
  }
};

const updateHeaderState = () => {
  if (!dom.header) return;
  dom.header.classList.toggle("is-scrolled", window.scrollY > 12);
};

const closeMenu = () => {
  if (!dom.navMenu || !dom.navToggle || !dom.header) return;
  dom.navMenu.classList.remove("is-open");
  dom.header.classList.remove("is-open");
  document.body.classList.remove("nav-open");
  dom.navToggle.setAttribute("aria-expanded", "false");
  dom.navToggle.setAttribute("aria-label", "Open navigation menu");
};

const openMenu = () => {
  if (!dom.navMenu || !dom.navToggle || !dom.header) return;
  dom.navMenu.classList.add("is-open");
  dom.header.classList.add("is-open");
  document.body.classList.add("nav-open");
  dom.navToggle.setAttribute("aria-expanded", "true");
  dom.navToggle.setAttribute("aria-label", "Close navigation menu");
};

const scrollToSection = (selector) => {
  document.querySelector(selector)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const openModal = (name) => {
  const modal = document.querySelector(`[data-modal="${name}"]`);
  if (!modal) return;
  modal.hidden = false;
  document.body.classList.add("nav-open");
};

const closeModals = () => {
  getAll("[data-modal]").forEach((modal) => {
    modal.hidden = true;
  });
  document.body.classList.remove("nav-open");
};

const setAuthTab = (tabName) => {
  getAll("[data-auth-tab]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.authTab === tabName);
  });

  if (dom.loginForm) {
    dom.loginForm.classList.toggle("is-active", tabName === "login");
  }

  if (dom.registerForm) {
    dom.registerForm.classList.toggle("is-active", tabName === "register");
  }
};

const openAuthModal = (role = "customer") => {
  closeMenu();
  setAuthTab("login");
  if (dom.loginForm) {
    dom.loginForm.elements.role.value = role;
    if (role === "admin") {
      dom.loginForm.elements.email.value = "admin@tourplannerindia.com";
      dom.loginForm.elements.password.value = "admin123";
    }
  }
  openModal("auth");
};

const updateAuthUi = () => {
  const openAuthButtons = getAll("[data-open-auth]");
  const isLoggedIn = Boolean(session);

  if (dom.sessionLabel) {
    dom.sessionLabel.textContent = isLoggedIn
      ? `${session.role === "admin" ? "Admin" : "Hi"}, ${session.name}`
      : "Guest";
  }

  openAuthButtons.forEach((button) => {
    button.hidden = isLoggedIn;
  });

  if (dom.logout) {
    dom.logout.hidden = !isLoggedIn;
  }

  if (session?.role === "customer") {
    const bookingElements = dom.bookingForm?.elements;
    const enquiryElements = dom.enquiryForm?.elements;

    if (bookingElements) {
      bookingElements.name.value ||= session.name;
      bookingElements.email.value ||= session.email;
    }

    if (enquiryElements) {
      enquiryElements.name.value ||= session.name;
      enquiryElements.email.value ||= session.email;
    }
  }
};

const getFilteredPackages = () => {
  const searchValue = dom.packageSearch?.value.trim().toLowerCase() || "";
  const destinationValue = dom.destinationFilter?.value || "";
  const typeValue = dom.typeFilter?.value || "";
  const budgetValue = dom.budgetFilter?.value || "";
  const [minBudget, maxBudget] = budgetValue
    ? budgetValue.split("-").map((value) => Number(value))
    : [0, Number.POSITIVE_INFINITY];

  return getActivePackages().filter((travelPackage) => {
    const searchTarget = `${travelPackage.title} ${travelPackage.destination} ${travelPackage.type}`.toLowerCase();
    const matchesSearch = !searchValue || searchTarget.includes(searchValue);
    const matchesDestination =
      !destinationValue || travelPackage.destination === destinationValue;
    const matchesType = !typeValue || travelPackage.type === typeValue;
    const matchesBudget =
      !budgetValue ||
      (travelPackage.price >= minBudget && travelPackage.price <= maxBudget);

    return matchesSearch && matchesDestination && matchesType && matchesBudget;
  });
};

const getSortedPackages = (packages) => {
  const sortValue = dom.packageSort?.value || "recommended";
  const sortedPackages = [...packages];

  const sorters = {
    "price-asc": (first, second) => Number(first.price) - Number(second.price),
    "price-desc": (first, second) => Number(second.price) - Number(first.price),
    "rating-desc": (first, second) => Number(second.rating) - Number(first.rating),
    "title-asc": (first, second) => first.title.localeCompare(second.title),
  };

  return sortedPackages.sort(sorters[sortValue] || sorters["rating-desc"]);
};

const renderFilters = () => {
  const activePackages = getActivePackages();
  const destinations = [
    ...new Set([
      ...activePackages.map((travelPackage) => travelPackage.destination),
      ...getVisibleDestinations().map((destination) => destination.name),
    ]),
  ]
    .sort()
    .map((destination) => ({ value: destination, label: destination }));
  const types = [...new Set(activePackages.map((travelPackage) => travelPackage.type))]
    .sort()
    .map((type) => ({ value: type, label: type }));

  setOptions(dom.destinationFilter, destinations, "All Destinations");
  setOptions(dom.typeFilter, types, "All Types");
};

const renderDestinations = () => {
  if (!dom.destinationGrid) return;

  const destinations = getVisibleDestinations();
  dom.destinationGrid.innerHTML = destinations.length
    ? destinations
        .map((destination, index) => {
          const packageCount = getActivePackages().filter(
            (travelPackage) => travelPackage.destination === destination.name
          ).length;
          return `
            <button class="destination-card ${
              index === 0 ? "destination-card--large" : ""
            }" type="button" data-destination-card="${escapeHtml(destination.name)}">
              <img src="${escapeHtml(destination.image || packageImages.goa)}" alt="${escapeHtml(
            destination.name
          )}" />
              <div class="destination-card__body">
                <span>${escapeHtml(destination.name)} - ${packageCount} package${
            packageCount === 1 ? "" : "s"
          }</span>
                <h3>${escapeHtml(destination.description)}</h3>
              </div>
            </button>
          `;
        })
        .join("")
    : '<div class="empty-state">No destinations are visible yet. Add one from the admin panel.</div>';
};

const packageCardTemplate = (travelPackage) => `
  <article class="package-card">
    <div class="package-card__image">
      <span class="package-card__badge">${escapeHtml(travelPackage.type)}</span>
      <img src="${escapeHtml(travelPackage.image || packageImages.goa)}" alt="${escapeHtml(
        travelPackage.title
      )}" />
    </div>
    <div class="package-card__content">
      <div class="package-card__meta">
        <span>${escapeHtml(travelPackage.duration)}</span>
        <span>${escapeHtml(travelPackage.guests)} Guests</span>
        <span>${escapeHtml(travelPackage.rating)} Rating</span>
      </div>
      <h3>${escapeHtml(travelPackage.title)}</h3>
      <p>${escapeHtml(travelPackage.description)}</p>
      <div class="package-card__footer">
        <strong>${formatCurrency(travelPackage.price)} <span>/ person</span></strong>
        <span class="status-pill ${statusClass(travelPackage.status)}">${escapeHtml(
          travelPackage.status
        )}</span>
      </div>
      <div class="package-card__actions">
        <button class="btn btn--outline" type="button" data-action="details" data-package-id="${escapeHtml(
          travelPackage.id
        )}">View Details</button>
        <button class="btn" type="button" data-action="book" data-package-id="${escapeHtml(
          travelPackage.id
        )}">Book Trip</button>
      </div>
    </div>
  </article>
`;

const renderPackages = () => {
  if (!dom.packageGrid) return;
  const filteredPackages = getSortedPackages(getFilteredPackages());
  const totalPages = Math.max(Math.ceil(filteredPackages.length / PACKAGE_PAGE_SIZE), 1);
  packagePage = Math.min(packagePage, totalPages);
  const startIndex = (packagePage - 1) * PACKAGE_PAGE_SIZE;
  const visiblePackages = filteredPackages.slice(startIndex, startIndex + PACKAGE_PAGE_SIZE);

  dom.packageCount.textContent = `${filteredPackages.length} package${
    filteredPackages.length === 1 ? "" : "s"
  } available • page ${packagePage} of ${totalPages}`;
  dom.packageGrid.innerHTML = visiblePackages.length
    ? visiblePackages.map(packageCardTemplate).join("")
    : '<div class="empty-state">No packages match these filters. Try another destination, type, or budget.</div>';

  if (dom.packagePagination) {
    dom.packagePagination.innerHTML =
      totalPages > 1
        ? `
          <button class="btn btn--small btn--outline" type="button" data-package-page="prev" ${
            packagePage === 1 ? "disabled" : ""
          }>Previous</button>
          <span>Showing ${startIndex + 1}-${Math.min(
            startIndex + PACKAGE_PAGE_SIZE,
            filteredPackages.length
          )} of ${filteredPackages.length}</span>
          <button class="btn btn--small" type="button" data-package-page="next" ${
            packagePage === totalPages ? "disabled" : ""
          }>Next</button>
        `
        : "";
  }
};

const renderPackageSelects = () => {
  const packageOptions = getActivePackages().map((travelPackage) => ({
    value: travelPackage.id,
    label: `${travelPackage.title} - ${travelPackage.destination}`,
  }));

  setOptions(dom.bookingPackage, packageOptions, "Select Package");
  setOptions(dom.reviewPackage, packageOptions, "Select Package");

  if (dom.paymentBooking) {
    const bookingOptions = state.bookings.map((booking) => {
      const travelPackage = getPackage(booking.packageId);
      return {
        value: booking.id,
        label: `${booking.id} - ${booking.name} (${travelPackage?.title || "Package"})`,
      };
    });
    setOptions(dom.paymentBooking, bookingOptions, "Select Booking");
  }
};

const renderBlogsAndReviews = () => {
  if (dom.blogList) {
    dom.blogList.innerHTML = state.blogs
      .map(
        (blog) => `
          <article class="blog-card">
            <span>${escapeHtml(blog.category)}</span>
            <h3>${escapeHtml(blog.title)}</h3>
            <p>${escapeHtml(blog.excerpt)}</p>
          </article>
        `
      )
      .join("");
  }

  if (dom.reviewList) {
    const approvedReviews = state.reviews.filter((review) => review.status === "Approved");
    dom.reviewList.innerHTML = approvedReviews.length
      ? approvedReviews
          .map((review) => {
            const travelPackage = getPackage(review.packageId);
            return `
              <article class="review-item">
                <span>${escapeHtml(review.rating)} / 5 rating</span>
                <h3>${escapeHtml(review.name)}</h3>
                <p>${escapeHtml(review.message)}</p>
                <p><strong>${escapeHtml(travelPackage?.title || "Tour package")}</strong></p>
              </article>
            `;
          })
          .join("")
      : '<div class="empty-state">Approved customer reviews will appear here.</div>';
  }
};

const renderProfile = () => {
  if (!dom.profilePanel) return;

  if (!session || session.role !== "customer") {
    dom.profilePanel.innerHTML = `
      <article class="booking-card">
        <h3>Profile access</h3>
        <p>Login as a customer to view booking history, GST invoices, and payment records.</p>
        <button class="btn" type="button" data-open-auth>Login to Profile</button>
      </article>
    `;
    return;
  }

  const bookings = state.bookings.filter(
    (booking) => booking.email.toLowerCase() === session.email.toLowerCase()
  );

  dom.profilePanel.innerHTML = `
    <article class="booking-card">
      <h3>${escapeHtml(session.name)}</h3>
      <p>${escapeHtml(session.email)}</p>
      <p><strong>${bookings.length}</strong> booking${bookings.length === 1 ? "" : "s"} found.</p>
    </article>
    ${
      bookings.length
        ? bookings
            .map((booking) => {
              const travelPackage = getPackage(booking.packageId);
              const invoice = state.invoices.find((item) => item.bookingId === booking.id);
              return `
                <article class="booking-card">
                  <h3>${escapeHtml(travelPackage?.title || "Travel Package")}</h3>
                  <p>${escapeHtml(booking.date)} | ${escapeHtml(booking.travelers)} traveler${
                Number(booking.travelers) === 1 ? "" : "s"
              }</p>
                  <p>
                    <span class="status-pill ${statusClass(booking.status)}">${escapeHtml(
                booking.status
              )}</span>
                    <span class="status-pill ${statusClass(booking.paymentStatus)}">${escapeHtml(
                booking.paymentStatus
              )}</span>
                  </p>
                  <p>GST Invoice: <strong>${escapeHtml(
                    invoice?.invoiceNumber || "Pending"
                  )}</strong></p>
                  <p>Total: <strong>${formatCurrency(booking.total)}</strong></p>
                </article>
              `;
            })
            .join("")
        : '<article class="booking-card"><h3>No bookings yet</h3><p>Your India trip history will appear here after booking.</p></article>'
    }
  `;
};

const getStats = () => {
  const paidBookings = state.bookings.filter((booking) => booking.paymentStatus === "Paid");
  const revenue = paidBookings.reduce((sum, booking) => sum + Number(booking.total || 0), 0);
  const pendingBookings = state.bookings.filter((booking) => booking.status === "Pending").length;
  const openEnquiries = state.enquiries.filter((enquiry) => enquiry.status !== "Resolved").length;

  return {
    packages: state.packages.length,
    destinations: state.destinations.length,
    bookings: state.bookings.length,
    revenue,
    customers: getCustomerRows().length,
    pendingBookings,
    openEnquiries,
    reviews: state.reviews.length,
    blogs: state.blogs.length,
  };
};

const getRecentActivity = () => {
  const bookingActivity = state.bookings.slice(0, 3).map((booking) => {
    const travelPackage = getPackage(booking.packageId);
    return `${booking.id}: ${booking.name} booked ${travelPackage?.title || "a package"}`;
  });
  const enquiryActivity = state.enquiries.slice(0, 2).map(
    (enquiry) => `${enquiry.id}: ${enquiry.name} asked about ${enquiry.destination}`
  );

  return [...bookingActivity, ...enquiryActivity].slice(0, 5);
};

function getCustomerRows() {
  const customerMap = new Map();

  state.users
    .filter((user) => user.role === "customer")
    .forEach((user) => {
      customerMap.set(user.email.toLowerCase(), {
        name: user.name,
        email: user.email,
        phone: user.phone || "-",
        source: "Registered",
      });
    });

  state.bookings.forEach((booking) => {
    const key = booking.email.toLowerCase();
    if (!customerMap.has(key)) {
      customerMap.set(key, {
        name: booking.name,
        email: booking.email,
        phone: booking.phone || "-",
        source: "Booking",
      });
    }
  });

  return Array.from(customerMap.values());
}

const renderPreview = () => {
  const stats = getStats();

  if (dom.previewStats) {
    dom.previewStats.innerHTML = `
      <article>
        <span>Bookings</span>
        <strong>${stats.bookings}</strong>
      </article>
      <article>
        <span>Revenue</span>
        <strong>${formatCurrency(stats.revenue)}</strong>
      </article>
      <article>
        <span>Enquiries</span>
        <strong>${state.enquiries.length}</strong>
      </article>
    `;
  }

  if (dom.previewActivity) {
    const activity = getRecentActivity();
    dom.previewActivity.innerHTML = activity.length
      ? activity.map((item) => `<li><span></span> ${escapeHtml(item)}</li>`).join("")
      : "<li><span></span> Dashboard activity will appear here</li>";
  }
};

const renderAdmin = () => {
  const isAdmin = session?.role === "admin";

  if (dom.adminGate) {
    dom.adminGate.hidden = isAdmin;
  }

  if (dom.adminShell) {
    dom.adminShell.hidden = !isAdmin;
  }

  if (!isAdmin) return;

  renderAdminOverview();
  renderAdminPackages();
  renderAdminDestinations();
  renderAdminBookings();
  renderAdminEnquiries();
  renderAdminCustomers();
  renderAdminContent();
  renderAdminReports();
};

const renderAdminOverview = () => {
  const stats = getStats();
  if (dom.adminStats) {
    dom.adminStats.innerHTML = [
      ["Packages", stats.packages],
      ["Destinations", stats.destinations],
      ["Bookings", stats.bookings],
      ["Paid Revenue", formatCurrency(stats.revenue)],
      ["Customers", stats.customers],
      ["Pending Bookings", stats.pendingBookings],
      ["Open Enquiries", stats.openEnquiries],
      ["Reviews", stats.reviews],
      ["Blogs", stats.blogs],
    ]
      .map(
        ([label, value]) => `
          <article class="stat-card">
            <span>${escapeHtml(label)}</span>
            <strong>${escapeHtml(value)}</strong>
          </article>
        `
      )
      .join("");
  }

  if (dom.adminActivity) {
    const activity = getRecentActivity();
    dom.adminActivity.innerHTML = activity.length
      ? activity.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
      : "<li>No recent activity yet.</li>";
  }

  if (dom.adminSummary) {
    const topPackage = getTopPackage();
    dom.adminSummary.innerHTML = `
      <ul class="mini-list">
        <li>Top package: ${escapeHtml(topPackage)}</li>
        <li>${stats.pendingBookings} booking(s) waiting for confirmation.</li>
        <li>${stats.openEnquiries} enquiry lead(s) need follow-up.</li>
        <li>${state.reviews.filter((review) => review.status === "Pending").length} review(s) pending moderation.</li>
      </ul>
    `;
  }
};

const renderAdminDestinations = () => {
  if (!dom.adminDestinationTable) return;
  dom.adminDestinationTable.innerHTML = state.destinations.length
    ? state.destinations
        .map((destination) => {
          const packageCount = state.packages.filter(
            (travelPackage) => travelPackage.destination === destination.name
          ).length;
          return `
            <tr>
              <td><strong>${escapeHtml(destination.name)}</strong><br>${escapeHtml(
            destination.description
          )}</td>
              <td>${escapeHtml(destination.country)}</td>
              <td>${packageCount}</td>
              <td>
                <select class="table-select" data-destination-status="${escapeHtml(
                  destination.id
                )}">
                  ${["Featured", "Active", "Hidden"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          destination.status === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </td>
            </tr>
          `;
        })
        .join("")
    : tableEmpty(4, "No destinations available.");
};

const getTopPackage = () => {
  if (!state.bookings.length) return "No bookings yet";
  const counts = state.bookings.reduce((result, booking) => {
    result[booking.packageId] = (result[booking.packageId] || 0) + 1;
    return result;
  }, {});
  const topPackageId = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  return getPackage(topPackageId)?.title || "Unknown package";
};

const tableEmpty = (colspan, message) =>
  `<tr><td colspan="${colspan}">${escapeHtml(message)}</td></tr>`;

const renderAdminPackages = () => {
  if (!dom.adminPackageTable) return;
  dom.adminPackageTable.innerHTML = state.packages.length
    ? state.packages
        .map(
          (travelPackage) => `
            <tr>
              <td><strong>${escapeHtml(travelPackage.title)}</strong><br>${escapeHtml(
            travelPackage.duration
          )}</td>
              <td>${escapeHtml(travelPackage.destination)}</td>
              <td>${escapeHtml(travelPackage.type)}</td>
              <td>${formatCurrency(travelPackage.price)}</td>
              <td>
                <select class="table-select" data-package-status="${escapeHtml(
                  travelPackage.id
                )}">
                  ${["Active", "In Review", "Archived"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          travelPackage.status === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </td>
            </tr>
          `
        )
        .join("")
    : tableEmpty(5, "No packages available.");
};

const getAdminVisibleBookings = () => {
  const searchValue = dom.adminBookingSearch?.value.trim().toLowerCase() || "";
  const bookingStatus = dom.adminBookingStatusFilter?.value || "";
  const paymentStatus = dom.adminPaymentStatusFilter?.value || "";
  const sortValue = dom.adminBookingSort?.value || "created-desc";

  const visibleBookings = state.bookings.filter((booking) => {
    const travelPackage = getPackage(booking.packageId);
    const searchTarget = `${booking.id} ${booking.name} ${booking.email} ${booking.phone} ${
      travelPackage?.title || ""
    }`.toLowerCase();
    return (
      (!searchValue || searchTarget.includes(searchValue)) &&
      (!bookingStatus || booking.status === bookingStatus) &&
      (!paymentStatus || booking.paymentStatus === paymentStatus)
    );
  });

  const sorters = {
    "created-desc": (first, second) => String(second.createdAt).localeCompare(String(first.createdAt)),
    "date-asc": (first, second) => String(first.date).localeCompare(String(second.date)),
    "total-desc": (first, second) => Number(second.total || 0) - Number(first.total || 0),
    "name-asc": (first, second) => first.name.localeCompare(second.name),
  };

  return visibleBookings.sort(sorters[sortValue] || sorters["created-desc"]);
};

const renderAdminBookings = () => {
  if (!dom.adminBookingTable) return;
  const visibleBookings = getAdminVisibleBookings();
  dom.adminBookingTable.innerHTML = visibleBookings.length
    ? visibleBookings
        .map((booking) => {
          const travelPackage = getPackage(booking.packageId);
          return `
            <tr>
              <td><strong>${escapeHtml(booking.id)}</strong><br>${escapeHtml(booking.date)}</td>
              <td>${escapeHtml(booking.name)}<br>${escapeHtml(booking.email)}</td>
              <td>${escapeHtml(travelPackage?.title || "Package unavailable")}</td>
              <td>${formatCurrency(booking.total)}</td>
              <td>
                <select class="table-select" data-booking-status="${escapeHtml(booking.id)}">
                  ${["Pending", "Confirmed", "Completed", "Cancelled"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          booking.status === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </td>
              <td>
                <select class="table-select" data-payment-status="${escapeHtml(booking.id)}">
                  ${["Unpaid", "Paid", "Failed", "Refunded"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          booking.paymentStatus === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </td>
            </tr>
          `;
        })
        .join("")
    : tableEmpty(6, "No bookings match the current filters.");
};

const renderAdminEnquiries = () => {
  if (!dom.adminEnquiryTable) return;
  dom.adminEnquiryTable.innerHTML = state.enquiries.length
    ? state.enquiries
        .map(
          (enquiry) => `
            <tr>
              <td><strong>${escapeHtml(enquiry.id)}</strong><br>${escapeHtml(enquiry.createdAt)}</td>
              <td>${escapeHtml(enquiry.name)}<br>${escapeHtml(enquiry.email)}</td>
              <td>${escapeHtml(enquiry.destination)}</td>
              <td>${escapeHtml(enquiry.budget || "-")}</td>
              <td>
                <select class="table-select" data-enquiry-status="${escapeHtml(enquiry.id)}">
                  ${["New", "Contacted", "Resolved", "Rejected"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          enquiry.status === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </td>
            </tr>
          `
        )
        .join("")
    : tableEmpty(5, "No enquiries submitted yet.");
};

const renderAdminCustomers = () => {
  if (!dom.adminCustomerTable) return;
  const customers = getCustomerRows();
  dom.adminCustomerTable.innerHTML = customers.length
    ? customers
        .map(
          (customer) => `
            <tr>
              <td>${escapeHtml(customer.name)}</td>
              <td>${escapeHtml(customer.email)}</td>
              <td>${escapeHtml(customer.phone)}</td>
              <td><span class="status-pill">${escapeHtml(customer.source)}</span></td>
            </tr>
          `
        )
        .join("")
    : tableEmpty(4, "No customer records yet.");
};

const renderAdminContent = () => {
  if (dom.adminBlogList) {
    dom.adminBlogList.innerHTML = state.blogs.length
      ? state.blogs
          .map(
            (blog) => `
              <article class="blog-card">
                <span>${escapeHtml(blog.category)}</span>
                <h3>${escapeHtml(blog.title)}</h3>
                <p>${escapeHtml(blog.excerpt)}</p>
              </article>
            `
          )
          .join("")
      : '<div class="empty-state">No blogs published yet.</div>';
  }

  if (dom.adminReviewList) {
    dom.adminReviewList.innerHTML = state.reviews.length
      ? state.reviews
          .map((review) => {
            const travelPackage = getPackage(review.packageId);
            return `
              <article class="review-item">
                <span>${escapeHtml(review.rating)} star review</span>
                <h3>${escapeHtml(review.name)}</h3>
                <p>${escapeHtml(review.message)}</p>
                <p>${escapeHtml(travelPackage?.title || "Tour package")}</p>
                <select class="table-select" data-review-status="${escapeHtml(review.id)}">
                  ${["Pending", "Approved", "Rejected"]
                    .map(
                      (status) =>
                        `<option value="${status}" ${
                          review.status === status ? "selected" : ""
                        }>${status}</option>`
                    )
                    .join("")}
                </select>
              </article>
            `;
          })
          .join("")
      : '<div class="empty-state">No reviews submitted yet.</div>';
  }
};

const renderAdminReports = () => {
  if (!dom.adminReports) return;
  const stats = getStats();
  const conversionRate = state.enquiries.length
    ? Math.round((state.bookings.length / state.enquiries.length) * 100)
    : 0;
  const paidBookings = state.bookings.filter((booking) => booking.paymentStatus === "Paid").length;
  const averageBooking = state.bookings.length
    ? Math.round(
        state.bookings.reduce((sum, booking) => sum + Number(booking.total || 0), 0) /
          state.bookings.length
      )
    : 0;

  dom.adminReports.innerHTML = [
    ["Total Revenue", formatCurrency(stats.revenue), "Paid bookings only"],
    ["Payment Success", `${paidBookings}/${state.bookings.length}`, "Paid vs all bookings"],
    ["Lead Conversion", `${conversionRate}%`, "Bookings divided by enquiries"],
    ["Average Booking", formatCurrency(averageBooking), "Across all booking records"],
    ["Top Package", getTopPackage(), "Based on booking count"],
    ["Open Follow-ups", stats.openEnquiries, "Enquiries not resolved"],
  ]
    .map(
      ([label, value, note]) => `
        <article class="report-card">
          <span>${escapeHtml(label)}</span>
          <strong>${escapeHtml(value)}</strong>
          <p>${escapeHtml(note)}</p>
        </article>
      `
    )
    .join("");
};

const renderAll = () => {
  renderDestinations();
  renderFilters();
  renderPackages();
  renderPackageSelects();
  renderBlogsAndReviews();
  renderProfile();
  renderPreview();
  updateAuthUi();
  renderAdmin();
};

const initializeDatabaseConnection = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/state`);
    if (!response.ok) {
      throw new Error("Database API unavailable.");
    }

    const payload = await response.json();
    databaseAvailable = true;

    if (hasStateRecords(payload.state)) {
      state = normalizeState(payload.state);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      renderAll();
      showToast("SQLite database connected.");
      return;
    }

    showToast("SQLite database connected. SQL seed data will load on server reset.");
  } catch {
    databaseAvailable = false;
  }
};

const openPackageDetail = (packageId) => {
  const travelPackage = getPackage(packageId);
  if (!travelPackage || !dom.packageDetail) return;

  dom.packageDetail.innerHTML = `
    <div class="package-detail">
      <img src="${escapeHtml(travelPackage.image || packageImages.goa)}" alt="${escapeHtml(
    travelPackage.title
  )}" />
      <div class="package-detail__body">
        <p class="eyebrow">${escapeHtml(travelPackage.destination)} - ${escapeHtml(
    travelPackage.type
  )}</p>
        <h2 id="package-detail-title">${escapeHtml(travelPackage.title)}</h2>
        <p>${escapeHtml(travelPackage.description)}</p>
        <div class="package-card__meta">
          <span>${escapeHtml(travelPackage.duration)}</span>
          <span>${escapeHtml(travelPackage.guests)} Guests</span>
          <span>${escapeHtml(travelPackage.rating)} Rating</span>
          <span>${formatCurrency(travelPackage.price)} / person</span>
        </div>
        <h3>Sample itinerary</h3>
        <ul class="itinerary-list">
          ${travelPackage.itinerary
            .map((item) => `<li>${escapeHtml(item)}</li>`)
            .join("")}
        </ul>
        <button class="btn" type="button" data-modal-book="${escapeHtml(
          travelPackage.id
        )}">Book This Package</button>
      </div>
    </div>
  `;
  openModal("package");
};

const selectPackageForBooking = (packageId) => {
  if (dom.bookingPackage) {
    dom.bookingPackage.value = packageId;
  }
  closeModals();
  scrollToSection("#booking");
  showToast("Package selected. Complete the booking form when you are ready.");
};

const handleBookingSubmit = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const travelPackage = getPackage(formData.get("packageId"));

  if (!travelPackage) {
    showToast("Please select a valid package.");
    return;
  }

  const travelers = Number(formData.get("travelers"));
  const subtotal = travelers * Number(travelPackage.price);
  const gstRate = 5;
  const gstAmount = Math.round((subtotal * gstRate) / 100);
  const booking = {
    id: makeId("BK", state.bookings),
    name: formData.get("name").trim(),
    email: formData.get("email").trim(),
    phone: formData.get("phone").trim(),
    packageId: travelPackage.id,
    travelers,
    date: formData.get("date"),
    notes: formData.get("notes").trim(),
    status: "Pending",
    paymentStatus: "Unpaid",
    subtotal,
    gstRate,
    gstAmount,
    total: subtotal + gstAmount,
    createdAt: today(),
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/bookings", {
        method: "POST",
        body: booking,
      });
      applyServerState(payload.state);
      event.currentTarget.reset();
      if (dom.paymentBooking) {
        dom.paymentBooking.value = payload.booking.id;
      }
      showToast(`Booking ${payload.booking.id} created with GST invoice.`);
      return;
    } catch (error) {
      showToast(error.message);
    }
  }

  state.bookings.unshift(booking);
  state.invoices.unshift({
    id: makeId("INV", state.invoices),
    bookingId: booking.id,
    invoiceNumber: `TPI-${new Date().getFullYear()}-${String(state.invoices.length + 1001)}`,
    subtotal,
    gstRate,
    gstAmount,
    grandTotal: booking.total,
    issuedAt: today(),
  });
  state.payments.unshift({
    id: makeId("PAY", state.payments),
    bookingId: booking.id,
    provider: "Razorpay Demo",
    method: "UPI",
    transactionId: "",
    amount: booking.total,
    status: "Pending",
    createdAt: today(),
  });
  saveState();
  event.currentTarget.reset();
  renderAll();

  if (dom.paymentBooking) {
    dom.paymentBooking.value = booking.id;
  }

  showToast(`Booking ${booking.id} created and sent to admin.`);
};

const handleEnquirySubmit = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const enquiry = {
    id: makeId("ENQ", state.enquiries),
    name: formData.get("name").trim(),
    email: formData.get("email").trim(),
    destination: formData.get("destination").trim(),
    budget: formData.get("budget").trim(),
    message: formData.get("message").trim(),
    status: "New",
    createdAt: today(),
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/enquiries", {
        method: "POST",
        body: enquiry,
      });
      applyServerState(payload.state);
      event.currentTarget.reset();
      showToast(`Enquiry ${payload.enquiry.id} submitted and email confirmation queued.`);
      return;
    } catch (error) {
      showToast(error.message);
    }
  }

  state.enquiries.unshift(enquiry);
  saveState();
  event.currentTarget.reset();
  renderAll();
  showToast(`Enquiry ${enquiry.id} submitted.`);
};

const handleReviewSubmit = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const review = {
    id: makeId("REV", state.reviews),
    name: formData.get("name").trim(),
    packageId: formData.get("packageId"),
    rating: Number(formData.get("rating")),
    message: formData.get("message").trim(),
    status: "Pending",
    createdAt: today(),
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/reviews", {
        method: "POST",
        body: review,
      });
      applyServerState(payload.state);
      event.currentTarget.reset();
      showToast("Review submitted for admin moderation.");
      return;
    } catch (error) {
      showToast(error.message);
    }
  }

  state.reviews.unshift(review);
  saveState();
  event.currentTarget.reset();
  renderAll();
  showToast("Review submitted for admin approval.");
};

const trackPayment = () => {
  const booking = state.bookings.find((item) => item.id === dom.paymentBooking?.value);
  if (!dom.paymentResult) return;

  if (!booking) {
    dom.paymentResult.textContent = "Choose a booking to view payment status.";
    return;
  }

  const travelPackage = getPackage(booking.packageId);
  const invoice = state.invoices.find((item) => item.bookingId === booking.id);
  dom.paymentResult.innerHTML = `
    <strong>${escapeHtml(booking.id)}</strong> for ${escapeHtml(
    travelPackage?.title || "selected package"
  )}: booking is <span class="status-pill ${statusClass(booking.status)}">${escapeHtml(
    booking.status
  )}</span> and payment is <span class="status-pill ${statusClass(
    booking.paymentStatus
  )}">${escapeHtml(booking.paymentStatus)}</span>. Total: ${formatCurrency(booking.total)}.
    ${invoice ? `Invoice: <strong>${escapeHtml(invoice.invoiceNumber)}</strong>.` : ""}
  `;
};

const openRazorpayCheckout = (checkout, bookingId) =>
  new Promise((resolve, reject) => {
    if (!window.Razorpay) {
      reject(new Error("Razorpay Checkout script is unavailable. Check your internet connection."));
      return;
    }

    const razorpay = new window.Razorpay({
      key: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.name,
      description: checkout.description,
      order_id: checkout.orderId,
      prefill: checkout.prefill,
      theme: {
        color: document.documentElement.dataset.theme === "dark" ? "#39d4cf" : "#00a6a6",
      },
      handler: async (response) => {
        try {
          const payload = await apiRequest("/api/payments/verify", {
            method: "POST",
            body: {
              bookingId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            },
          });
          resolve(payload);
        } catch (error) {
          reject(error);
        }
      },
      modal: {
        ondismiss: () => reject(new Error("Razorpay payment was cancelled.")),
      },
    });
    razorpay.open();
  });

const paySelectedBooking = async () => {
  const bookingId = dom.paymentBooking?.value;
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking) {
    showToast("Choose a booking before starting payment.");
    return;
  }

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/payments/create", {
        method: "POST",
        body: { bookingId, method: "UPI" },
      });
      const finalPayload = payload.checkout
        ? await openRazorpayCheckout(payload.checkout, bookingId)
        : payload;
      applyServerState(finalPayload.state);
      if (dom.paymentBooking) {
        dom.paymentBooking.value = bookingId;
      }
      trackPayment();
      showToast(
        payload.checkout
          ? "Razorpay payment verified successfully."
          : `Razorpay/UPI demo payment successful: ${payload.transactionId}`
      );
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  booking.paymentStatus = "Paid";
  booking.status = "Confirmed";
  state.payments.unshift({
    id: makeId("PAY", state.payments),
    bookingId,
    provider: "Razorpay Demo",
    method: "UPI",
    transactionId: `rzp_demo_${Date.now()}`,
    amount: booking.total,
    status: "Paid",
    createdAt: today(),
  });
  saveState();
  renderAll();
  if (dom.paymentBooking) {
    dom.paymentBooking.value = bookingId;
  }
  trackPayment();
  showToast("UPI demo payment marked as paid.");
};

const viewSelectedInvoice = async () => {
  const bookingId = dom.paymentBooking?.value;
  if (!bookingId) {
    showToast("Choose a booking before viewing invoice.");
    return;
  }

  let booking = state.bookings.find((item) => item.id === bookingId);
  let invoice = state.invoices.find((item) => item.bookingId === bookingId);

  if (databaseAvailable) {
    try {
      const payload = await apiRequest(`/api/invoices/${bookingId}`);
      booking = payload.booking;
      invoice = payload.invoice;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  if (!booking || !invoice) {
    showToast("Invoice not found for this booking.");
    return;
  }

  const travelPackage = getPackage(booking.packageId);
  const invoiceWindow = window.open("", "_blank", "width=760,height=900");
  if (!invoiceWindow) {
    showToast("Allow popups to open the invoice preview.");
    return;
  }

  invoiceWindow.document.write(`
    <html>
      <head>
        <title>${escapeHtml(invoice.invoiceNumber)}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 32px; color: #17324d; }
          h1 { margin-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          td, th { padding: 12px; border-bottom: 1px solid #d8e6ef; text-align: left; }
          .total { font-size: 20px; font-weight: 700; }
          .muted { color: #64748b; }
        </style>
      </head>
      <body>
        <h1>Tour Planner India Invoice</h1>
        <p class="muted">Invoice ${escapeHtml(invoice.invoiceNumber)} | Booking ${escapeHtml(booking.id)}</p>
        <p><strong>Customer:</strong> ${escapeHtml(booking.name)} (${escapeHtml(booking.email)})</p>
        <p><strong>Package:</strong> ${escapeHtml(travelPackage?.title || "Travel Package")}</p>
        <table>
          <tr><th>Description</th><th>Amount</th></tr>
          <tr><td>Package subtotal</td><td>${formatCurrency(invoice.subtotal)}</td></tr>
          <tr><td>GST (${escapeHtml(invoice.gstRate)}%)</td><td>${formatCurrency(invoice.gstAmount)}</td></tr>
          <tr><td class="total">Grand Total</td><td class="total">${formatCurrency(invoice.grandTotal)}</td></tr>
        </table>
        <p class="muted">Generated by Tour Planner India. This is a demo invoice.</p>
      </body>
    </html>
  `);
  invoiceWindow.document.close();
};

const downloadSelectedInvoice = async () => {
  const bookingId = dom.paymentBooking?.value;
  if (!bookingId) {
    showToast("Choose a booking before downloading invoice PDF.");
    return;
  }

  if (!databaseAvailable) {
    showToast("PDF download is available in backend mode.");
    return;
  }

  try {
    const blob = await apiBlobRequest(`/api/invoices/${bookingId}/pdf`);
    const invoice = state.invoices.find((item) => item.bookingId === bookingId);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice?.invoiceNumber || bookingId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Invoice PDF downloaded.");
  } catch (error) {
    showToast(error.message);
  }
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

const uploadFileToServer = async (file, entityType, entityId) => {
  const dataUrl = await readFileAsDataUrl(file);
  const payload = await apiRequest("/api/uploads", {
    method: "POST",
    body: {
      entityType,
      entityId,
      fileName: file.name,
      mimeType: file.type,
      dataUrl,
    },
  });
  return payload.url;
};

const handleAdminPackageSubmit = async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const file = form.elements.imageFile.files[0];
  let image = formData.get("image").trim();

  const packageId = makeId("PKG", state.packages);
  if (file && databaseAvailable) {
    try {
      image = await uploadFileToServer(file, "package", packageId);
    } catch (error) {
      showToast(error.message);
      return;
    }
  } else if (file) {
    image = await readFileAsDataUrl(file);
  }

  const travelPackage = {
    id: packageId,
    title: formData.get("title").trim(),
    destination: formData.get("destination").trim(),
    type: formData.get("type"),
    duration: formData.get("duration").trim(),
    guests: Number(formData.get("guests")),
    rating: 4.8,
    price: Number(formData.get("price")),
    status: "Active",
    image: image || packageImages.goa,
    description: formData.get("description").trim(),
    itinerary: [
      "Arrival support and welcome briefing",
      "Guided destination experience",
      "Leisure time with optional activities",
      "Departure assistance and customer follow-up",
    ],
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/packages", {
        method: "POST",
        body: travelPackage,
      });
      state.packages.unshift(payload.package);
      saveState();
      form.reset();
      renderAll();
      showToast(`${payload.package.title} added to package management.`);
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  state.packages.unshift(travelPackage);
  saveState();
  form.reset();
  renderAll();
  showToast(`${travelPackage.title} added to package management.`);
};

const handleAdminDestinationSubmit = async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const file = form.elements.imageFile.files[0];
  let image = formData.get("image").trim();

  const destinationId = makeId("DST", state.destinations);
  if (file && databaseAvailable) {
    try {
      image = await uploadFileToServer(file, "destination", destinationId);
    } catch (error) {
      showToast(error.message);
      return;
    }
  } else if (file) {
    image = await readFileAsDataUrl(file);
  }

  const destination = {
    id: destinationId,
    name: formData.get("name").trim(),
    country: formData.get("country").trim(),
    description: formData.get("description").trim(),
    status: formData.get("status"),
    image: image || packageImages.goa,
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/destinations", {
        method: "POST",
        body: destination,
      });
      state.destinations.unshift(payload.destination);
      saveState();
      form.reset();
      renderAll();
      showToast(`${payload.destination.name} added to destination management.`);
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  state.destinations.unshift(destination);
  saveState();
  form.reset();
  renderAll();
  showToast(`${destination.name} added to destination management.`);
};

const handleAdminBlogSubmit = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const blog = {
    id: makeId("BLOG", state.blogs),
    title: formData.get("title").trim(),
    category: formData.get("category").trim(),
    excerpt: formData.get("excerpt").trim(),
    createdAt: today(),
  };

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/blogs", {
        method: "POST",
        body: blog,
      });
      applyServerState(payload.state);
      event.currentTarget.reset();
      showToast("Blog post published.");
      return;
    } catch (error) {
      showToast(error.message);
    }
  }

  state.blogs.unshift(blog);
  saveState();
  event.currentTarget.reset();
  renderAll();
  showToast("Blog post published.");
};

const handleLogin = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const email = formData.get("email").trim().toLowerCase();
  const password = formData.get("password");
  const role = formData.get("role");

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { email, password, role },
      });
      session = payload.user;
      saveSession();
      closeModals();
      renderAll();
      showToast(`${role === "admin" ? "Admin" : "Customer"} login successful.`);
      if (role === "admin") {
        scrollToSection("#admin");
      }
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  const user = state.users.find(
    (item) =>
      item.email.toLowerCase() === email &&
      item.password === password &&
      item.role === role
  );

  if (!user) {
    showToast("Login failed. Check the role, email, and password.");
    return;
  }

  session = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  saveSession();
  closeModals();
  renderAll();
  showToast(`${user.role === "admin" ? "Admin" : "Customer"} login successful.`);

  if (user.role === "admin") {
    scrollToSection("#admin");
  }
};

const handleRegister = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const email = formData.get("email").trim().toLowerCase();

  if (databaseAvailable) {
    try {
      await apiRequest("/api/auth/register", {
        method: "POST",
        body: {
          name: formData.get("name").trim(),
          email,
          password: formData.get("password"),
        },
      });
      const payload = await apiRequest("/api/auth/login", {
        method: "POST",
        body: {
          email,
          password: formData.get("password"),
          role: "customer",
        },
      });
      session = payload.user;
      saveSession();
      event.currentTarget.reset();
      closeModals();
      renderAll();
      showToast("Customer account created with hashed backend password.");
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  if (state.users.some((user) => user.email.toLowerCase() === email)) {
    showToast("An account with this email already exists.");
    return;
  }

  const user = {
    id: makeId("USR", state.users),
    name: formData.get("name").trim(),
    email,
    password: formData.get("password"),
    role: "customer",
    phone: "-",
  };

  state.users.push(user);
  session = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  saveState();
  saveSession();
  event.currentTarget.reset();
  closeModals();
  renderAll();
  showToast("Customer account created.");
};

const updateRecordStatus = async (collection, resource, id, key, value) => {
  if (databaseAvailable) {
    try {
      const payload = await apiRequest(`/api/${resource}/${id}`, {
        method: "PATCH",
        body: { [key]: value },
      });
      applyServerState(payload.state);
      showToast("Status updated in SQL database.");
      return;
    } catch (error) {
      showToast(error.message);
      renderAll();
      return;
    }
  }

  const record = collection.find((item) => item.id === id);
  if (!record) return;
  record[key] = value;
  saveState();
  renderAll();
  showToast("Status updated.");
};

const resetDemoData = async () => {
  const shouldReset = window.confirm("Reset all demo data to the original mega project sample?");
  if (!shouldReset) return;

  if (databaseAvailable) {
    try {
      const payload = await apiRequest("/api/reset", { method: "POST", body: {} });
      session = null;
      saveSession();
      applyServerState(payload.state);
      showToast("SQL database reset from seed file.");
      return;
    } catch (error) {
      showToast(error.message);
      return;
    }
  }

  state = clone(defaultState);
  session = null;
  saveState();
  saveSession();
  renderAll();
  showToast("Demo data reset.");
};

const setMinimumDates = () => {
  getAll('input[type="date"]').forEach((input) => {
    input.min = today();
  });
};

const setupReveal = () => {
  const revealItems = getAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
};

const bindEvents = () => {
  dom.themeToggle?.addEventListener("click", toggleTheme);

  dom.navToggle?.addEventListener("click", () => {
    const isOpen = dom.navToggle.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  getAll(".nav__menu a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  window.addEventListener("scroll", updateHeaderState, { passive: true });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
      closeModals();
    }
  });

  dom.tripSearch?.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (dom.packageSearch) {
      dom.packageSearch.value = formData.get("destination").trim();
    }
    if (dom.typeFilter) {
      dom.typeFilter.value = formData.get("type");
    }
    packagePage = 1;
    renderPackages();
    scrollToSection("#packages");
    showToast("Package catalog filtered from your search.");
  });

  [dom.packageSearch, dom.destinationFilter, dom.typeFilter, dom.budgetFilter, dom.packageSort].forEach(
    (control) => {
      const updatePackages = () => {
        packagePage = 1;
        renderPackages();
      };
      control?.addEventListener("input", updatePackages);
      control?.addEventListener("change", updatePackages);
    }
  );

  dom.clearFilters?.addEventListener("click", () => {
    if (dom.packageSearch) dom.packageSearch.value = "";
    if (dom.destinationFilter) dom.destinationFilter.value = "";
    if (dom.typeFilter) dom.typeFilter.value = "";
    if (dom.budgetFilter) dom.budgetFilter.value = "";
    if (dom.packageSort) dom.packageSort.value = "recommended";
    packagePage = 1;
    renderPackages();
  });

  dom.packagePagination?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-package-page]");
    if (!button || button.disabled) return;

    const totalPages = Math.max(
      Math.ceil(getFilteredPackages().length / PACKAGE_PAGE_SIZE),
      1
    );
    packagePage =
      button.dataset.packagePage === "next"
        ? Math.min(packagePage + 1, totalPages)
        : Math.max(packagePage - 1, 1);
    renderPackages();
  });

  dom.packageGrid?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const packageId = button.dataset.packageId;
    if (button.dataset.action === "details") {
      openPackageDetail(packageId);
    }
    if (button.dataset.action === "book") {
      selectPackageForBooking(packageId);
    }
  });

  dom.destinationGrid?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-destination-card]");
    if (!card) return;

    if (dom.destinationFilter) {
      dom.destinationFilter.value = card.dataset.destinationCard;
    }
    if (dom.packageSearch) {
      dom.packageSearch.value = "";
    }
    packagePage = 1;
    renderPackages();
    scrollToSection("#packages");
    showToast(`${card.dataset.destinationCard} packages selected.`);
  });

  document.addEventListener("click", (event) => {
    if (event.target.matches("[data-open-auth]")) {
      openAuthModal("customer");
    }

    if (event.target.matches("[data-admin-login]")) {
      openAuthModal("admin");
    }

    if (event.target.matches("[data-close-modal]") || event.target.classList.contains("modal")) {
      closeModals();
    }

    const modalBookButton = event.target.closest("[data-modal-book]");
    if (modalBookButton) {
      selectPackageForBooking(modalBookButton.dataset.modalBook);
    }

    const adminTab = event.target.closest("[data-admin-tab]");
    if (adminTab) {
      const tabName = adminTab.dataset.adminTab;
      getAll("[data-admin-tab]").forEach((button) =>
        button.classList.toggle("is-active", button.dataset.adminTab === tabName)
      );
      getAll("[data-admin-panel]").forEach((panel) =>
        panel.classList.toggle("is-active", panel.dataset.adminPanel === tabName)
      );
    }

    if (event.target.matches("[data-reset-demo]")) {
      void resetDemoData();
    }
  });

  getAll("[data-auth-tab]").forEach((button) => {
    button.addEventListener("click", () => setAuthTab(button.dataset.authTab));
  });

  dom.loginForm?.addEventListener("submit", handleLogin);
  dom.registerForm?.addEventListener("submit", handleRegister);
  dom.logout?.addEventListener("click", async () => {
    if (databaseAvailable && session?.token) {
      try {
        await apiRequest("/api/auth/logout", { method: "POST", body: {} });
      } catch {
        // Local logout should still succeed if the network request fails.
      }
    }
    session = null;
    saveSession();
    renderAll();
    showToast("Logged out.");
  });

  dom.bookingForm?.addEventListener("submit", handleBookingSubmit);
  dom.enquiryForm?.addEventListener("submit", handleEnquirySubmit);
  dom.reviewForm?.addEventListener("submit", handleReviewSubmit);
  dom.trackPayment?.addEventListener("click", trackPayment);
  dom.paymentBooking?.addEventListener("change", trackPayment);
  dom.payNow?.addEventListener("click", () => void paySelectedBooking());
  dom.viewInvoice?.addEventListener("click", () => void viewSelectedInvoice());
  dom.downloadInvoice?.addEventListener("click", () => void downloadSelectedInvoice());
  dom.adminPackageForm?.addEventListener("submit", handleAdminPackageSubmit);
  dom.adminDestinationForm?.addEventListener("submit", handleAdminDestinationSubmit);
  dom.adminBlogForm?.addEventListener("submit", handleAdminBlogSubmit);

  [
    dom.adminBookingSearch,
    dom.adminBookingStatusFilter,
    dom.adminPaymentStatusFilter,
    dom.adminBookingSort,
  ].forEach((control) => {
    control?.addEventListener("input", renderAdminBookings);
    control?.addEventListener("change", renderAdminBookings);
  });

  document.addEventListener("change", (event) => {
    const target = event.target;

    if (target.matches("[data-package-status]")) {
      void updateRecordStatus(
        state.packages,
        "packages",
        target.dataset.packageStatus,
        "status",
        target.value
      );
    }

    if (target.matches("[data-destination-status]")) {
      void updateRecordStatus(
        state.destinations,
        "destinations",
        target.dataset.destinationStatus,
        "status",
        target.value
      );
    }

    if (target.matches("[data-booking-status]")) {
      void updateRecordStatus(
        state.bookings,
        "bookings",
        target.dataset.bookingStatus,
        "status",
        target.value
      );
    }

    if (target.matches("[data-payment-status]")) {
      void updateRecordStatus(
        state.bookings,
        "bookings",
        target.dataset.paymentStatus,
        "paymentStatus",
        target.value
      );
    }

    if (target.matches("[data-enquiry-status]")) {
      void updateRecordStatus(
        state.enquiries,
        "enquiries",
        target.dataset.enquiryStatus,
        "status",
        target.value
      );
    }

    if (target.matches("[data-review-status]")) {
      void updateRecordStatus(
        state.reviews,
        "reviews",
        target.dataset.reviewStatus,
        "status",
        target.value
      );
    }
  });
};

setMinimumDates();
applyTheme(getPreferredTheme());
bindEvents();
renderAll();
setupReveal();
updateHeaderState();
void initializeDatabaseConnection();
