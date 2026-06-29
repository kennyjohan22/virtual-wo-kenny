import { renderDashboard } from "../../app/dashboard/components/DashboardView.mjs";
import { renderAssistant } from "../../app/assistant/components/AssistantInbox.mjs";
import { renderSections } from "../../app/sections/components/WeddingSections.mjs";
import { renderBoard, openCardModal, createBlankCard } from "../../app/board/components/PlanningBoard.mjs";
import { renderBudget } from "../../app/budget/components/BudgetTracker.mjs";
import { renderVendors } from "../../app/vendors/components/VendorTracker.mjs";
import { renderGuests, handleGuestCsvImport } from "../../app/guests/components/GuestManager.mjs";
import { renderCalendar } from "../../app/calendar/components/CalendarTimeline.mjs";
import { renderParentView } from "../../app/parent/components/ParentView.mjs";
import { renderWhatsApp } from "../../app/whatsapp/components/WhatsAppTemplates.mjs";
import { unmountReactView } from "./reactRoot.mjs";
import {
  CATEGORIES,
  CONTRACT_STATUSES,
  COST_CATEGORIES,
  GUEST_GROUPS,
  GUEST_SIDES,
  INVITATION_STATUSES,
  OWNERS,
  PAYMENT_STATUSES,
  PRIORITIES,
  REMINDER_FREQUENCIES,
  RSVP_STATUSES,
  SECTION_OPTION_STATUSES,
  SECTION_TASK_TEMPLATES,
  VENDOR_STATUSES,
  VIEW_PATHS,
  WEDDING_SECTION_DEFINITIONS,
  boardFilters,
  guestFilters,
  vendorFilters,
} from "./constants.mjs";
import { getSavedSession, loadSavedStore, saveWorkspaceStore, setSavedSession } from "./storage.mjs";
import {
  countPendingInbox,
  getCalendarItems,
  getMetrics,
  getMissingInfoItems,
  getPaymentItems,
  getRecommendations,
  getTimelineStages,
  getUpcomingItems,
  totalsByCategory,
} from "./metrics.mjs";
import {
  addDays,
  addMonths,
  clamp,
  createDemoUser,
  createInboxItem as createWorkspaceInboxItem,
  createWorkspace,
  csvEscape,
  escapeAttr,
  escapeHtml,
  formatCurrency,
  formatDate,
  formatRelative,
  isoDate,
  normalizeOption,
  normalizeWeddingSections,
  numberValue,
  parseCsv,
  randomId,
  sameLoose,
  splitList,
  startOfToday,
  stringValue,
  sum,
  unique,
} from "./workspace.mjs";

export * from "./constants.mjs";
export * from "./storage.mjs";
export * from "./metrics.mjs";
export * from "./workspace.mjs";

let store = loadSavedStore();
let currentUserId = getSavedSession();
let currentView = "dashboard";
let authMode = "login";
let currentCalendarDate = new Date();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

let isBooted = false;

export function bootDigitalis(initialView = "dashboard") {
  currentView = normalizeView(initialView);
  if (isBooted) {
    routeAfterBoot();
    return;
  }
  isBooted = true;
  init();
}

export function getDigitalisContext() {
  return digitalisContext;
}

function normalizeView(view) {
  const aliases = { checklist: "board", timeline: "calendar" };
  return aliases[view] || (VIEW_PATHS[view] ? view : "dashboard");
}

function setCurrentView(view, options = {}) {
  currentView = normalizeView(view);
  if (options.syncUrl !== false) syncRouteForView(currentView);
}

function getCurrentCalendarDate() {
  return currentCalendarDate;
}

function setCurrentCalendarDate(date) {
  currentCalendarDate = date;
}

function syncRouteForView(view) {
  if (typeof window === "undefined") return;
  const path = VIEW_PATHS[normalizeView(view)] || "/dashboard";
  if (window.location.pathname !== path) window.history.pushState({}, "", path);
}

function viewFromPath(pathname) {
  const route = pathname.replace(/^\//, "").split("/")[0] || "dashboard";
  return normalizeView(route);
}


function init() {
  bindAuth();
  bindSetup();
  bindAppChrome();
  routeAfterBoot();
}

function saveStore() {
  saveWorkspaceStore(store);
}

function setSession(userId) {
  currentUserId = userId;
  setSavedSession(userId);
}

function activeUser() {
  return store.users.find((user) => user.id === currentUserId);
}

function activeWorkspace() {
  return activeUser()?.workspace || null;
}

function createInboxItem(rawText, source = "Quick Capture") {
  return createWorkspaceInboxItem(rawText, source, { weddingDate: activeWorkspace()?.profile?.weddingDate });
}

function routeAfterBoot() {
  const user = activeUser();
  if (!user) {
    showScreen("authScreen");
    return;
  }
  if (!user.workspace) {
    prefillSetupDate();
    showScreen("setupScreen");
    return;
  }
  showApp();
}

function showScreen(screenId) {
  $$(".screen").forEach((screen) => screen.classList.toggle("is-active", screen.id === screenId));
}

function bindAuth() {
  $("#loginTab").addEventListener("click", () => setAuthMode("login"));
  $("#signupTab").addEventListener("click", () => setAuthMode("signup"));
  $("#forgotPassword").addEventListener("click", () => {
    toast("Password reset is mocked for this prototype. Create a new account or use the demo workspace.");
  });
  $("#googleLogin").addEventListener("click", () => {
    const email = $("#authEmail").value.trim() || "google.couple@digitalis.id";
    let user = store.users.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = createUser({ name: "Google Couple", email, password: randomId() });
      store.users.push(user);
      saveStore();
    }
    setSession(user.id);
    toast("Google login simulated. Your workspace is ready to set up.");
    routeAfterBoot();
  });
  $("#demoWorkspace").addEventListener("click", () => {
    const demo = createDemoUser();
    const existingIndex = store.users.findIndex((user) => user.email === demo.email);
    if (existingIndex >= 0) store.users[existingIndex] = demo;
    else store.users.push(demo);
    saveStore();
    setSession(demo.id);
    toast("Demo workspace loaded.");
    showApp();
  });
  $("#authForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#authName").value.trim();
    const email = $("#authEmail").value.trim();
    const password = $("#authPassword").value;

    if (authMode === "signup") {
      if (!name) return toast("Please add your name.");
      if (password.length < 6) return toast("Password should be at least 6 characters.");
      if (store.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
        return toast("An account with this email already exists.");
      }
      const user = createUser({ name, email, password });
      store.users.push(user);
      saveStore();
      setSession(user.id);
      toast("Account created. Let us set up your wedding workspace.");
      routeAfterBoot();
      return;
    }

    const user = store.users.find(
      (item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password,
    );
    if (!user) {
      toast("No matching account found. Create an account or try the demo workspace.");
      return;
    }
    setSession(user.id);
    toast("Welcome back to Digitalis.");
    routeAfterBoot();
  });
}

function setAuthMode(mode) {
  authMode = mode;
  $("#authScreen").classList.toggle("signup-mode", mode === "signup");
  $("#loginTab").classList.toggle("is-active", mode === "login");
  $("#signupTab").classList.toggle("is-active", mode === "signup");
  $("#authSubmit").textContent = mode === "login" ? "Login to Workspace" : "Create Account";
  $("#authPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
}

function createUser({ name, email, password }) {
  return {
    id: randomId(),
    name,
    email,
    password,
    createdAt: new Date().toISOString(),
    workspace: null,
  };
}

function bindSetup() {
  $("#backToLogin").addEventListener("click", () => {
    setSession("");
    showScreen("authScreen");
  });
  $("#setupForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const user = activeUser();
    if (!user) return;
    const form = new FormData(event.currentTarget);
    const profile = {
      id: randomId(),
      userId: user.id,
      brideName: stringValue(form.get("brideName")),
      groomName: stringValue(form.get("groomName")),
      weddingDate: stringValue(form.get("weddingDate")),
      weddingCity: stringValue(form.get("weddingCity")),
      venueName: stringValue(form.get("venueName")),
      estimatedGuestCount: numberValue(form.get("estimatedGuestCount")),
      finalGuestCount: 0,
      totalBudget: numberValue(form.get("totalBudget")),
      planningStage: stringValue(form.get("planningStage")),
      weddingTheme: stringValue(form.get("weddingTheme")),
      colorPalette: stringValue(form.get("colorPalette")),
      ceremonyType: stringValue(form.get("ceremonyType")),
      receptionType: stringValue(form.get("receptionType")),
      hasWeddingOrganizer: form.get("hasWeddingOrganizer") === "on",
      notes: stringValue(form.get("notes")),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    user.workspace = createWorkspace(profile, false, stringValue(form.get("initialCapture")));
    saveStore();
    toast("Workspace created with focused wedding sections.");
    showApp();
  });
}

function prefillSetupDate() {
  const dateInput = $("#setupForm [name='weddingDate']");
  if (!dateInput.value) dateInput.value = isoDate(addMonths(new Date(), 13));
}

function bindAppChrome() {
  $$(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      setCurrentView(button.dataset.view);
      renderCurrentView();
    });
  });
  $("#quickAddCard").addEventListener("click", () => openCardModal(null, findColumnId("To Do")));
  $("#logoutButton").addEventListener("click", () => {
    setSession("");
    showScreen("authScreen");
    toast("Logged out.");
  });
  $("#resetWorkspace").addEventListener("click", () => {
    const user = activeUser();
    if (!user) return;
    user.workspace = createWorkspace(user.workspace.profile, true);
    saveStore();
    renderCurrentView();
    toast("Workspace reset with fresh sample data.");
  });
  $("#csvImportInput").addEventListener("change", handleGuestCsvImport);
  window.addEventListener("popstate", () => {
    currentView = viewFromPath(window.location.pathname);
    renderCurrentView();
  });
}

function showApp() {
  showScreen("appScreen");
  currentView = currentView || "dashboard";
  renderCurrentView();
}

function normalizeWorkspace(workspace) {
  workspace.inbox = workspace.inbox || [];
  workspace.attachments = workspace.attachments || [];
  workspace.comments = workspace.comments || [];
  workspace.activityLogs = workspace.activityLogs || [];
  workspace.profile.planningStage = workspace.profile.planningStage || "Just started";
  normalizeWeddingSections(workspace);
}

function renderCurrentView() {
  const workspace = activeWorkspace();
  if (!workspace) return routeAfterBoot();
  unmountReactView();
  normalizeWorkspace(workspace);
  $("#workspaceCouple").textContent = `${workspace.profile.brideName} and ${workspace.profile.groomName}`;
  $("#weddingDatePill").textContent = `Wedding: ${formatDate(workspace.profile.weddingDate)}`;
  $$(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.view === currentView));

  const titles = {
    dashboard: ["Private command center", "Dashboard"],
    assistant: ["Capture first, organize later", "Assistant Inbox"],
    sections: ["Decision-first planning", "Wedding Sections"],
    board: ["Tasks, owners, deadlines", "Planning Board"],
    budget: ["Budget, costs, payments", "Budget Tracker"],
    vendors: ["Vendor decisions and contracts", "Vendor Tracker"],
    guests: ["RSVP, pax, tables", "Guest List"],
    calendar: ["Deadlines and payment dates", "Calendar"],
    parent: ["Simplified family coordination", "Parent View"],
    whatsapp: ["Copyable reminder messages", "WhatsApp Templates"],
  };
  $("#viewEyebrow").textContent = titles[currentView][0];
  $("#viewTitle").textContent = titles[currentView][1];

  const renderers = {
    dashboard: renderDashboard,
    assistant: renderAssistant,
    sections: renderSections,
    board: renderBoard,
    budget: renderBudget,
    vendors: renderVendors,
    guests: renderGuests,
    calendar: renderCalendar,
    parent: renderParentView,
    whatsapp: renderWhatsApp,
  };
  renderers[currentView]();
}

function renderCheckinButton(label, template) {
  return `<button class="checkin-button" data-checkin-template="${escapeAttr(template)}" type="button">${escapeHtml(label)}</button>`;
}

function missingInfoCard(item) {
  return `
    <article class="missing-card">
      <span class="status-pill">${escapeHtml(item.type)}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.reason)}</p>
      <small>${escapeHtml(item.action)}</small>
    </article>
  `;
}

function bindCaptureForm(formSelector, textareaSelector, source) {
  const form = $(formSelector);
  const textarea = $(textareaSelector);
  if (!form || !textarea) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = textarea.value.trim();
    if (!value) return toast("Paste a messy wedding update first.");
    const workspace = activeWorkspace();
    const item = createInboxItem(value, source);
    workspace.inbox.unshift(item);
    addGlobalActivity(`Assistant captured ${item.suggestions.length} suggested update${item.suggestions.length > 1 ? "s" : ""}.`);
    saveStore();
    toast("Digitalis turned that note into suggested updates.");
    setCurrentView("assistant");
    renderCurrentView();
  });
}

function metricCard(label, value, span) {
  return `
    <article class="metric-card ${span}">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `;
}

function deadlineItem(item) {
  return `
    <li>
      <span>
        <strong>${escapeHtml(item.title)}</strong><br />
        <small>${escapeHtml(item.type)} - ${escapeHtml(item.owner || "Both")}</small>
      </span>
      <small>${formatDate(item.date)}</small>
    </li>
  `;
}















































function applySuggestion(inboxId, suggestionId) {
  const workspace = activeWorkspace();
  const inboxItem = workspace.inbox.find((item) => item.id === inboxId);
  const suggestion = inboxItem?.suggestions.find((item) => item.id === suggestionId);
  if (!inboxItem || !suggestion || suggestion.status === "Applied") return;

  if (suggestion.type === "vendor_quote") applyVendorQuoteSuggestion(workspace, suggestion);
  if (suggestion.type === "payment") applyPaymentSuggestion(workspace, suggestion);
  if (suggestion.type === "guest_update") applyTaskSuggestion(workspace, suggestion, "Guest List");
  if (suggestion.type === "task") applyTaskSuggestion(workspace, suggestion);

  suggestion.status = "Applied";
  if (inboxItem.suggestions.every((item) => item.status === "Applied")) inboxItem.status = "Applied";
  addGlobalActivity(`Assistant applied: ${suggestion.title}.`);
  saveStore();
  renderAssistant();
  toast("Suggested update applied.");
}

function applyVendorQuoteSuggestion(workspace, suggestion) {
  const payload = suggestion.payload;
  const vendorName = payload.vendorName || `${payload.category} vendor`;
  let vendor = workspace.vendors.find((item) => sameLoose(item.name, vendorName) || item.category === payload.category);
  if (!vendor) {
    vendor = {
      id: randomId(),
      weddingProfileId: workspace.profile.id,
      name: vendorName,
      category: payload.category || "Other",
      contactPerson: "",
      phone: "",
      email: "",
      instagram: "",
      website: "",
      address: workspace.profile.weddingCity,
      packageName: "",
      quotedPrice: 0,
      finalPrice: 0,
      depositPaid: 0,
      remainingPayment: 0,
      paymentDueDate: "",
      contractStatus: "Quotation Received",
      vendorStatus: "Shortlisted",
      rating: 3,
      notes: "",
      files: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    workspace.vendors.push(vendor);
  }
  vendor.name = vendor.name || vendorName;
  vendor.category = payload.category || vendor.category;
  vendor.quotedPrice = payload.quotedPrice || vendor.quotedPrice;
  vendor.finalPrice = payload.finalPrice || vendor.finalPrice;
  vendor.contractStatus = vendor.contractStatus === "Not Requested" ? "Quotation Received" : vendor.contractStatus;
  vendor.vendorStatus = ["Researching", "Contacted"].includes(vendor.vendorStatus) ? "Shortlisted" : vendor.vendorStatus;
  vendor.notes = [vendor.notes, payload.notes].filter(Boolean).join("\n\n");
  vendor.updatedAt = new Date().toISOString();

  const relatedCard = workspace.cards.find((card) => card.category === vendor.category && !card.vendorName);
  if (relatedCard) {
    relatedCard.vendorName = vendor.name;
    relatedCard.quotationAmount = vendor.quotedPrice || relatedCard.quotationAmount;
    relatedCard.contractStatus = vendor.contractStatus;
    relatedCard.vendorNotes = [relatedCard.vendorNotes, payload.notes].filter(Boolean).join("\n\n");
    addCardActivity(relatedCard, `Assistant attached ${vendor.name} quote.`);
  }
}

function applyPaymentSuggestion(workspace, suggestion) {
  const payload = suggestion.payload;
  const vendorName = payload.vendorName || `${payload.category} vendor`;
  let vendor = workspace.vendors.find((item) => sameLoose(item.name, vendorName) || item.category === payload.category);
  if (!vendor) {
    vendor = {
      id: randomId(),
      weddingProfileId: workspace.profile.id,
      name: vendorName,
      category: payload.category || "Other",
      contactPerson: "",
      phone: "",
      email: "",
      instagram: "",
      website: "",
      address: workspace.profile.weddingCity,
      packageName: "",
      quotedPrice: 0,
      finalPrice: 0,
      depositPaid: 0,
      remainingPayment: 0,
      paymentDueDate: payload.paymentDueDate || "",
      contractStatus: "Quotation Received",
      vendorStatus: "Contacted",
      rating: 3,
      notes: "",
      files: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    workspace.vendors.push(vendor);
  }
  vendor.depositPaid += numberValue(payload.amountPaid);
  if (payload.paymentDueDate) vendor.paymentDueDate = payload.paymentDueDate;
  vendor.remainingPayment = Math.max(0, (numberValue(vendor.finalPrice) || numberValue(vendor.quotedPrice)) - numberValue(vendor.depositPaid));
  vendor.notes = [vendor.notes, payload.notes].filter(Boolean).join("\n\n");
  vendor.updatedAt = new Date().toISOString();

  const card = workspace.cards.find((item) => item.vendorName && sameLoose(item.vendorName, vendor.name));
  if (card) {
    card.amountPaid += numberValue(payload.amountPaid);
    if (payload.paymentDueDate) card.paymentDueDate = payload.paymentDueDate;
    if (card.amountPaid > 0 && card.paymentStatus === "Not Started") card.paymentStatus = "Deposit Paid";
    addCardActivity(card, "Assistant recorded payment information.");
  }
}

function applyTaskSuggestion(workspace, suggestion, categoryOverride = "") {
  const payload = suggestion.payload;
  const column = workspace.columns.find((item) => item.name === "To Do") || workspace.columns[0];
  const card = createBlankCard({
    columnId: column.id,
    status: column.name,
    position: workspace.cards.filter((item) => item.columnId === column.id).length,
  });
  card.title = payload.title || suggestion.title;
  card.description = payload.description || payload.notes || suggestion.summary;
  card.category = categoryOverride || payload.category || "Other";
  card.vendorCategory = card.category;
  card.priority = payload.priority || "Medium";
  card.dueDate = payload.dueDate || isoDate(addDays(new Date(), 7));
  card.reminderDate = isoDate(addDays(new Date(card.dueDate), -2));
  card.tags = ["Captured by Assistant"];
  card.checklist = [
    {
      id: randomId(),
      title: "Review captured note",
      owner: "Both",
      dueDate: card.dueDate,
      isCompleted: false,
      position: 0,
    },
  ];
  addCardActivity(card, "Created from Assistant Inbox capture.");
  workspace.cards.push(card);
}

function snoozeInboxItem(inboxId) {
  const workspace = activeWorkspace();
  const item = workspace.inbox.find((entry) => entry.id === inboxId);
  if (!item) return;
  item.status = item.status === "Applied" ? "Archived" : "Snoozed";
  addGlobalActivity(`Assistant ${item.status.toLowerCase()} a captured update.`);
  saveStore();
  renderAssistant();
}

function closeModal() {
  const modalLayer = $("#modalLayer");
  modalLayer.classList.remove("is-open");
  modalLayer.setAttribute("aria-hidden", "true");
  modalLayer.innerHTML = "";
  modalLayer.removeEventListener("click", closeOnLayerClick);
}

function closeOnLayerClick(event) {
  if (event.target.id === "modalLayer") closeModal();
}

function inputField(name, label, type, value, required = false) {
  return `
    <label class="field">
      <span>${escapeHtml(label)}</span>
      <input name="${escapeAttr(name)}" type="${escapeAttr(type)}" value="${escapeAttr(value || "")}" ${required ? "required" : ""} />
    </label>
  `;
}

function selectField(name, label, options, value) {
  return `
    <label class="field">
      <span>${escapeHtml(label)}</span>
      <select name="${escapeAttr(name)}">${optionList(options, value)}</select>
    </label>
  `;
}

function optionList(options, selected) {
  return unique(options)
    .map((option) => `<option value="${escapeAttr(option)}" ${option === selected ? "selected" : ""}>${escapeHtml(option)}</option>`)
    .join("");
}

function emptyTableRow(message, columns) {
  return `<tr><td colspan="${columns}"><div class="empty-state">${escapeHtml(message)}</div></td></tr>`;
}

function addCardActivity(card, actionDescription) {
  card.activity = card.activity || [];
  card.activity.push({ id: randomId(), actionDescription, createdAt: new Date().toISOString() });
}

function addGlobalActivity(actionDescription, cardId = "") {
  const workspace = activeWorkspace();
  if (!workspace) return;
  workspace.activityLogs.push({
    id: randomId(),
    cardId,
    actionType: "Workspace update",
    actionDescription,
    createdAt: new Date().toISOString(),
  });
}

function toast(message) {
  const toastElement = $("#toast");
  toastElement.textContent = message;
  toastElement.classList.add("is-visible");
  clearTimeout(toastElement.hideTimeout);
  toastElement.hideTimeout = setTimeout(() => toastElement.classList.remove("is-visible"), 3200);
}

function findColumnId(name) {
  return activeWorkspace()?.columns.find((column) => column.name === name)?.id;
}

const digitalisContext = {
  $,
  $$,
  CATEGORIES,
  CONTRACT_STATUSES,
  COST_CATEGORIES,
  GUEST_GROUPS,
  GUEST_SIDES,
  INVITATION_STATUSES,
  OWNERS,
  PAYMENT_STATUSES,
  PRIORITIES,
  REMINDER_FREQUENCIES,
  RSVP_STATUSES,
  SECTION_OPTION_STATUSES,
  SECTION_TASK_TEMPLATES,
  VENDOR_STATUSES,
  WEDDING_SECTION_DEFINITIONS,
  addCardActivity,
  addDays,
  addGlobalActivity,
  addMonths,
  activeUser,
  activeWorkspace,
  applySuggestion,
  bindCaptureForm,
  boardFilters,
  clamp,
  closeModal,
  closeOnLayerClick,
  countPendingInbox,
  createInboxItem,
  csvEscape,
  deadlineItem,
  emptyTableRow,
  escapeAttr,
  escapeHtml,
  formatCurrency,
  formatDate,
  formatRelative,
  getCalendarItems,
  getCurrentCalendarDate,
  getMetrics,
  getMissingInfoItems,
  getPaymentItems,
  getRecommendations,
  getTimelineStages,
  getUpcomingItems,
  guestFilters,
  inputField,
  isoDate,
  metricCard,
  missingInfoCard,
  normalizeOption,
  numberValue,
  optionList,
  parseCsv,
  randomId,
  renderCheckinButton,
  renderCurrentView,
  saveStore,
  selectField,
  setCurrentCalendarDate,
  setCurrentView,
  splitList,
  startOfToday,
  stringValue,
  snoozeInboxItem,
  sum,
  toast,
  totalsByCategory,
  unique,
  vendorFilters,
};
