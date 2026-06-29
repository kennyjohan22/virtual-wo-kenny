const STORAGE_KEY = "digitalis.workspace.v1";
const SESSION_KEY = "digitalis.session.v1";

const DEFAULT_COLUMNS = [
  "Ideas / Backlog",
  "To Do",
  "In Progress",
  "Waiting for Vendor",
  "Needs Decision",
  "Confirmed",
  "Done",
];

const CATEGORIES = [
  "Venue",
  "Catering",
  "Decoration",
  "Makeup & Hair",
  "Photography",
  "Videography",
  "Entertainment",
  "Invitation",
  "Guest List",
  "Legal Documents",
  "Attire",
  "Wedding Rings",
  "Transportation",
  "Accommodation",
  "Honeymoon",
  "Seserahan",
  "Sangjit",
  "Tea Pai",
  "Adat Ceremony",
  "Wedding Day Rundown",
  "Other",
];

const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const REMINDER_FREQUENCIES = ["None", "Once", "Daily", "Weekly", "Monthly"];
const OWNERS = [
  "Bride",
  "Groom",
  "Both",
  "Parent",
  "Sibling",
  "Family member",
  "Bridesmaid",
  "Groomsman",
  "Vendor",
  "Wedding organizer",
  "Custom person",
];
const PAYMENT_STATUSES = ["Not Started", "Deposit Paid", "Partially Paid", "Fully Paid", "Overdue", "Cancelled"];
const COST_CATEGORIES = ["Fixed Cost", "Variable Cost", "Optional Add-on", "Family Paid", "Couple Paid", "Sponsor Paid"];
const CONTRACT_STATUSES = [
  "Not Requested",
  "Quotation Requested",
  "Quotation Received",
  "Negotiating",
  "Contract Sent",
  "Contract Signed",
  "Confirmed",
  "Cancelled",
  "Rejected",
];
const VENDOR_STATUSES = ["Researching", "Contacted", "Shortlisted", "Negotiating", "Booked", "Rejected", "Cancelled"];
const GUEST_SIDES = ["Bride", "Groom", "Both"];
const GUEST_GROUPS = ["Family", "Friends", "Work", "VIP", "Vendor", "Other"];
const INVITATION_STATUSES = ["Not Sent", "Sent", "Opened", "Reminded"];
const RSVP_STATUSES = ["Not Responded", "Attending", "Not Attending", "Maybe"];

const boardFilters = {
  search: "",
  category: "All",
  owner: "All",
  priority: "All",
  vendor: "All",
  due: "All",
  sort: "position",
};

const guestFilters = {
  search: "",
  side: "All",
  group: "All",
  rsvp: "All",
};

const vendorFilters = {
  search: "",
  category: "All",
  status: "All",
};

let store = loadStore();
let currentUserId = localStorage.getItem(SESSION_KEY) || "";
let currentView = "dashboard";
let authMode = "login";
let currentCalendarDate = new Date();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

document.addEventListener("DOMContentLoaded", init);

function init() {
  bindAuth();
  bindSetup();
  bindAppChrome();
  routeAfterBoot();
}

function loadStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && parsed.users) return parsed;
  } catch (error) {
    console.warn("Could not parse saved Digitalis workspace", error);
  }
  return { users: [] };
}

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function setSession(userId) {
  currentUserId = userId;
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

function activeUser() {
  return store.users.find((user) => user.id === currentUserId);
}

function activeWorkspace() {
  return activeUser()?.workspace || null;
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
    toast("Workspace created with default wedding planning cards.");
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
      currentView = button.dataset.view;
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
}

function renderCurrentView() {
  const workspace = activeWorkspace();
  if (!workspace) return routeAfterBoot();
  normalizeWorkspace(workspace);
  $("#workspaceCouple").textContent = `${workspace.profile.brideName} and ${workspace.profile.groomName}`;
  $("#weddingDatePill").textContent = `Wedding: ${formatDate(workspace.profile.weddingDate)}`;
  $$(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.view === currentView));

  const titles = {
    dashboard: ["Private command center", "Dashboard"],
    assistant: ["Capture first, organize later", "Assistant Inbox"],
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

function createWorkspace(profile, includeSamples, initialCapture = "") {
  const columns = DEFAULT_COLUMNS.map((name, index) => ({
    id: randomId(),
    name,
    position: index,
    isDefault: true,
    createdAt: new Date().toISOString(),
  }));
  const cards = createDefaultCards(profile, columns);
  const vendors = includeSamples ? createSampleVendors(profile) : [];
  const guests = includeSamples ? createSampleGuests(profile) : [];

  if (includeSamples) {
    applyDemoProgress(cards, vendors, columns);
  }

  const workspace = {
    profile,
    board: { id: randomId(), name: "Wedding Planning Board", createdAt: new Date().toISOString() },
    columns,
    cards,
    vendors,
    guests,
    inbox: [],
    attachments: [],
    comments: [],
    activityLogs: [
      {
        id: randomId(),
        actionType: "Workspace created",
        actionDescription: "Default Digitalis planning board generated from wedding setup.",
        createdAt: new Date().toISOString(),
      },
    ],
  };
  if (includeSamples) {
    workspace.inbox.push(...createSampleInbox());
  }
  if (initialCapture.trim()) {
    workspace.inbox.push(createInboxItem(initialCapture, "Onboarding"));
    workspace.activityLogs.push({
      id: randomId(),
      actionType: "Inbox capture",
      actionDescription: "Messy onboarding notes converted into assistant suggestions.",
      createdAt: new Date().toISOString(),
    });
  }
  return workspace;
}

function createDemoUser() {
  const weddingDate = isoDate(addMonths(new Date(), 13));
  const profile = {
    id: randomId(),
    userId: "demo",
    brideName: "Alya",
    groomName: "Raka",
    weddingDate,
    weddingCity: "Jakarta",
    venueName: "The Langham Jakarta",
    estimatedGuestCount: 480,
    finalGuestCount: 0,
    totalBudget: 620000000,
    planningStage: "Vendors shortlisted",
    weddingTheme: "Modern adat garden",
    colorPalette: "Ivory, sage, champagne, rose",
    ceremonyType: "Akad Nikah",
    receptionType: "Standing reception",
    hasWeddingOrganizer: true,
    notes: "Family wants strong adat details, efficient RSVP tracking, and clear vendor payment reminders.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return {
    id: "demo-user",
    name: "Demo Couple",
    email: "demo@digitalis.id",
    password: "digitalis",
    createdAt: new Date().toISOString(),
    workspace: createWorkspace(profile, true),
  };
}

function createDefaultCards(profile, columns) {
  const toDo = columns.find((column) => column.name === "To Do").id;
  const backlog = columns.find((column) => column.name === "Ideas / Backlog").id;
  const waiting = columns.find((column) => column.name === "Waiting for Vendor").id;
  const decision = columns.find((column) => column.name === "Needs Decision").id;
  const confirmed = columns.find((column) => column.name === "Confirmed").id;
  const templates = [
    ["Research wedding venues", "Venue", 12, "High", backlog, ["Research 5 venues", "Save packages", "Check capacity and parking"]],
    ["Contact venues", "Venue", 11, "High", toDo, ["Send inquiry", "Ask available dates", "Request quotation"]],
    ["Schedule venue visits", "Venue", 10, "Medium", toDo, ["Choose top 3", "Book visit slots", "Invite parents if needed"]],
    ["Compare venue packages", "Venue", 10, "High", decision, ["Compare inclusions", "Check corkage", "Review overtime fees"]],
    ["Book wedding venue", "Venue", 9, "Urgent", toDo, ["Negotiate price", "Pay deposit", "Sign contract"]],
    ["Pay venue deposit", "Venue", 9, "Urgent", waiting, ["Confirm invoice", "Transfer deposit", "Upload receipt"]],
    ["Confirm venue layout", "Venue", 2, "Medium", confirmed, ["Review floor plan", "Confirm VIP area", "Confirm vendor loading route"]],
    ["Choose catering style", "Catering", 10, "High", toDo, ["Buffet or plated", "Discuss family preference", "Estimate pax"]],
    ["Request catering quotations", "Catering", 9, "High", waiting, ["Contact vendors", "Ask package details", "Collect tasting schedule"]],
    ["Schedule food tasting", "Catering", 7, "Medium", toDo, ["Pick menu shortlist", "Invite parents", "Record tasting notes"]],
    ["Finalize menu", "Catering", 3, "High", decision, ["Choose menu", "Confirm stalls", "Check halal requirements"]],
    ["Confirm guest meal count", "Catering", 1, "Urgent", toDo, ["Lock RSVP count", "Confirm vendor deadline", "Send final pax"]],
    ["Pay catering balance", "Catering", 1, "Urgent", waiting, ["Check invoice", "Transfer balance", "Upload receipt"]],
    ["Create wedding moodboard", "Decoration", 9, "Medium", backlog, ["Collect references", "Pick palette", "Share with decorator"]],
    ["Choose wedding theme", "Decoration", 8, "Medium", decision, ["Discuss with partner", "Check adat needs", "Lock direction"]],
    ["Request decoration quotation", "Decoration", 8, "High", waiting, ["Send moodboard", "Request stage design", "Ask add-on price"]],
    ["Confirm stage design", "Decoration", 4, "High", decision, ["Review mockup", "Check flower list", "Approve backdrop"]],
    ["Confirm table decoration", "Decoration", 2, "Medium", toDo, ["Choose centerpiece", "Confirm VIP table", "Confirm aisle details"]],
    ["Final decoration walkthrough", "Decoration", 0.25, "Urgent", toDo, ["Meet vendor", "Confirm setup timing", "Check power access"]],
    ["Research photo and video vendors", "Photography", 10, "High", backlog, ["Save portfolios", "Ask friends", "Shortlist 3 vendors"]],
    ["Request portfolios", "Photography", 9, "Medium", waiting, ["Ask full galleries", "Review indoor samples", "Review video tone"]],
    ["Compare packages", "Photography", 8, "High", decision, ["Compare deliverables", "Check crew count", "Check same-day edit"]],
    ["Book photo and video vendor", "Photography", 7, "Urgent", toDo, ["Negotiate package", "Pay deposit", "Sign agreement"]],
    ["Prepare shot list", "Photography", 1, "Medium", toDo, ["Family list", "Detail shots", "Must-have moments"]],
    ["Confirm wedding day schedule", "Videography", 0.5, "Urgent", waiting, ["Send rundown", "Confirm arrival", "Confirm output timeline"]],
    ["Create initial guest list", "Guest List", 8, "High", toDo, ["Bride side", "Groom side", "Family VIPs"]],
    ["Confirm family guest list", "Guest List", 6, "High", decision, ["Meet parents", "Remove duplicates", "Confirm pax limits"]],
    ["Categorize guests", "Guest List", 5, "Medium", toDo, ["Family", "Friends", "Work", "VIP"]],
    ["Send invitations", "Invitation", 2, "High", toDo, ["Export names", "Send digital invite", "Track delivery"]],
    ["Track RSVP", "Guest List", 1.5, "Urgent", toDo, ["Send reminders", "Update pax", "Flag VIP no response"]],
    ["Finalize seating arrangement", "Guest List", 0.5, "Urgent", decision, ["Assign tables", "Check family seating", "Send venue layout"]],
    ["Choose invitation design", "Invitation", 5, "Medium", backlog, ["Review templates", "Confirm wording", "Approve design"]],
    ["Prepare guest names", "Invitation", 3, "High", toDo, ["Clean spreadsheet", "Confirm titles", "Check phone numbers"]],
    ["Send digital invitation", "Invitation", 2, "High", toDo, ["Send links", "Track opened", "Record RSVP"]],
    ["Send RSVP reminder", "Invitation", 1, "High", toDo, ["Draft message", "Send WhatsApp", "Update status"]],
    ["Choose wedding dress", "Attire", 7, "High", toDo, ["Research designers", "Book appointment", "Choose silhouette"]],
    ["Choose groom suit", "Attire", 6, "Medium", toDo, ["Pick tailor", "Choose fabric", "Confirm measurements"]],
    ["Schedule fitting", "Attire", 4, "Medium", toDo, ["Bride fitting", "Groom fitting", "Family attire"]],
    ["Final fitting", "Attire", 0.75, "High", toDo, ["Check comfort", "Check shoes", "Pack accessories"]],
    ["Pick up attire", "Attire", 0.25, "Urgent", toDo, ["Pick up dress", "Pick up suit", "Steam and store"]],
    ["Prepare legal documents", "Legal Documents", 6, "Urgent", toDo, ["KTP", "KK", "N1-N4", "Photos"]],
    ["Confirm marriage requirements", "Legal Documents", 5, "High", waiting, ["Ask KUA/church", "Check deadlines", "Confirm witnesses"]],
    ["Submit required forms", "Legal Documents", 3, "Urgent", toDo, ["Submit documents", "Save proof", "Confirm schedule"]],
    ["Confirm ceremony documents", "Legal Documents", 1, "Urgent", confirmed, ["Review names", "Confirm officiant", "Bring copies"]],
    ["Create wedding day rundown", "Wedding Day Rundown", 2, "High", toDo, ["Draft timeline", "Add family slots", "Share with vendors"]],
    ["Assign family roles", "Wedding Day Rundown", 1, "Medium", decision, ["PIC bride family", "PIC groom family", "Emergency contacts"]],
    ["Confirm vendor arrival times", "Wedding Day Rundown", 0.5, "Urgent", waiting, ["Send call sheet", "Confirm loading", "Confirm meal count"]],
    ["Prepare emergency kit", "Wedding Day Rundown", 0.25, "Medium", backlog, ["Medicine", "Sewing kit", "Power bank"]],
    ["Final vendor confirmation", "Wedding Day Rundown", 0.1, "Urgent", waiting, ["Call all vendors", "Send parking info", "Confirm PIC numbers"]],
  ];

  return templates.map((template, index) => {
    const [title, category, monthsBefore, priority, columnId, checklist] = template;
    const dueDate = dateBeforeWedding(profile.weddingDate, monthsBefore);
    const columnName = columns.find((column) => column.id === columnId)?.name || "To Do";
    const budgetBase = defaultBudgetForCategory(category, profile.totalBudget);
    return {
      id: randomId(),
      boardId: "main",
      columnId,
      title,
      description: `Digitalis generated this ${category.toLowerCase()} planning card from your wedding date. Update owner, budget, vendor, checklist, and reminders as details become clearer.`,
      category,
      priority,
      status: columnName,
      tags: defaultTagsForCard(priority, category),
      startDate: dateBeforeWedding(profile.weddingDate, Math.min(monthsBefore + 1, 12)),
      dueDate,
      reminderDate: isoDate(addDays(new Date(dueDate), -7)),
      reminderFrequency: priority === "Urgent" ? "Weekly" : "Once",
      completedDate: "",
      weddingDateRelation: relationLabel(monthsBefore),
      assignedTo: index % 5 === 0 ? "Bride" : index % 5 === 1 ? "Groom" : index % 5 === 2 ? "Both" : index % 5 === 3 ? "Parent" : "Wedding organizer",
      collaborators: index % 4 === 0 ? ["Parent"] : ["Both"],
      decisionMaker: index % 3 === 0 ? "Both" : index % 3 === 1 ? "Bride" : "Groom",
      estimatedBudget: budgetBase.estimated,
      quotationAmount: budgetBase.quotation,
      finalCost: 0,
      amountPaid: 0,
      paymentStatus: "Not Started",
      paymentDueDate: priority === "Urgent" ? dueDate : "",
      costCategory: budgetBase.costCategory,
      vendorName: "",
      vendorCategory: category,
      contactPerson: "",
      phone: "",
      email: "",
      instagram: "",
      website: "",
      address: "",
      packageName: "",
      finalAgreedPrice: 0,
      contractStatus: "Not Requested",
      vendorNotes: "",
      alternativeVendors: [],
      checklist: checklist.map((item, subIndex) => ({
        id: randomId(),
        title: item,
        owner: subIndex % 2 === 0 ? "Both" : "Bride",
        dueDate: isoDate(addDays(new Date(dueDate), -Math.max(1, checklist.length - subIndex))),
        isCompleted: false,
        position: subIndex,
      })),
      attachments: [],
      comments: [],
      activity: [
        {
          id: randomId(),
          actionDescription: "Card created from Digitalis default wedding template.",
          createdAt: new Date().toISOString(),
        },
      ],
      position: index,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });
}

function applyDemoProgress(cards, vendors, columns) {
  const statusByTitle = new Map([
    ["Research wedding venues", "Done"],
    ["Contact venues", "Done"],
    ["Schedule venue visits", "Done"],
    ["Compare venue packages", "Confirmed"],
    ["Book wedding venue", "Confirmed"],
    ["Pay venue deposit", "Confirmed"],
    ["Create initial guest list", "In Progress"],
    ["Confirm family guest list", "Needs Decision"],
    ["Track RSVP", "In Progress"],
    ["Request decoration quotation", "Waiting for Vendor"],
    ["Book photo and video vendor", "Waiting for Vendor"],
    ["Prepare legal documents", "In Progress"],
  ]);
  cards.forEach((card) => {
    const nextStatus = statusByTitle.get(card.title);
    if (!nextStatus) return;
    const column = columns.find((item) => item.name === nextStatus);
    card.status = nextStatus;
    card.columnId = column?.id || card.columnId;
    if (nextStatus === "Done") {
      card.completedDate = isoDate(addDays(new Date(), -8));
      card.checklist.forEach((item) => {
        item.isCompleted = true;
      });
    }
    if (["Confirmed", "Done"].includes(nextStatus)) {
      card.finalCost = card.quotationAmount || card.estimatedBudget;
      card.amountPaid = Math.round(card.finalCost * 0.35);
      card.paymentStatus = card.amountPaid >= card.finalCost ? "Fully Paid" : "Deposit Paid";
      const matchingVendor = vendors.find((vendor) => vendor.category === card.category);
      if (matchingVendor) {
        card.vendorName = matchingVendor.name;
        card.contractStatus = matchingVendor.contractStatus;
      }
    }
  });

}

function createSampleVendors(profile) {
  const rows = [
    ["The Langham Jakarta", "Venue", "Maya", "+628111100101", "events@langham.example", "@langhamjakarta", "Grand Ballroom", 155000000, 148000000, "Contract Signed", "Booked", 5],
    ["Dewi Catering", "Catering", "Rendra", "+628128800441", "hello@dewicatering.example", "@dewicatering", "Premium buffet 500 pax", 135000000, 128000000, "Negotiating", "Shortlisted", 4],
    ["Seroja Decor", "Decoration", "Intan", "+628138700221", "studio@serojadecor.example", "@serojadecor", "Modern adat stage", 78000000, 0, "Quotation Received", "Negotiating", 4],
    ["Kirana Photo", "Photography", "Bimo", "+628151200556", "book@kiranaphoto.example", "@kiranaphoto", "Photo and cinematic video", 52000000, 48000000, "Contract Sent", "Shortlisted", 5],
  ];
  return rows.map((row, index) => {
    const [name, category, contactPerson, phone, email, instagram, packageName, quotedPrice, finalPrice, contractStatus, vendorStatus, rating] = row;
    return {
      id: randomId(),
      weddingProfileId: profile.id,
      name,
      category,
      contactPerson,
      phone,
      email,
      instagram,
      website: "https://example.com",
      address: profile.weddingCity,
      packageName,
      quotedPrice,
      finalPrice,
      depositPaid: finalPrice ? Math.round(finalPrice * 0.35) : 0,
      remainingPayment: finalPrice ? finalPrice - Math.round(finalPrice * 0.35) : 0,
      paymentDueDate: isoDate(addDays(new Date(), 18 + index * 9)),
      contractStatus,
      vendorStatus,
      rating,
      notes: "Imported into Digitalis as a sample vendor. Replace with your real vendor details.",
      files: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });
}

function createSampleGuests(profile) {
  const names = [
    ["Ibu Ratna", "Bride", "Family", "Attending", 2, "VIP-1"],
    ["Bapak Hendra", "Bride", "Family", "Attending", 2, "VIP-1"],
    ["Nadia Putri", "Bride", "Friends", "Maybe", 1, "12"],
    ["Kevin Wijaya", "Groom", "Work", "Not Responded", 1, ""],
    ["Auntie Liana", "Groom", "Family", "Attending", 2, "VIP-2"],
    ["Dimas Prasetyo", "Both", "Friends", "Not Attending", 1, ""],
    ["Sari and Partner", "Bride", "Work", "Attending", 2, "18"],
    ["Rafi Mahendra", "Groom", "Friends", "Attending", 1, "19"],
  ];
  return names.map((row, index) => {
    const [name, side, group, rsvpStatus, paxCount, tableNumber] = row;
    return {
      id: randomId(),
      weddingProfileId: profile.id,
      name,
      phone: `+62812${String(100000 + index * 337)}`,
      email: `${slugify(name)}@example.com`,
      side,
      guestGroup: group,
      invitationStatus: index % 3 === 0 ? "Opened" : index % 3 === 1 ? "Sent" : "Not Sent",
      rsvpStatus,
      paxCount,
      mealPreference: index % 2 === 0 ? "Regular" : "No seafood",
      tableNumber,
      giftReceived: false,
      notes: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });
}

function createSampleInbox() {
  return [
    createInboxItem("Dewi Catering sent final quote 128jt, DP 35%, pelunasan H-14. Need food tasting date.", "WhatsApp"),
    createInboxItem("Mom added 20 bride family guests. Need check RSVP and table allocation.", "Family update"),
    createInboxItem("Paid venue DP 51.8jt to The Langham. Receipt uploaded in chat, remaining due next month.", "Payment note"),
  ];
}

function createInboxItem(rawText, source = "Quick Capture") {
  return {
    id: randomId(),
    rawText: rawText.trim(),
    source,
    status: "New",
    suggestions: analyzeCapture(rawText).map((suggestion) => ({
      id: randomId(),
      status: "Pending",
      ...suggestion,
    })),
    createdAt: new Date().toISOString(),
  };
}

function analyzeCapture(rawText) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const category = detectCategory(lower);
  const amount = detectAmount(lower);
  const paymentAmount = detectPaymentAmount(lower);
  const dueDate = detectDueDate(lower);
  const vendorName = detectVendorName(text, category);
  const suggestions = [];

  if (/(quote|quotation|penawaran|paket|harga|deal|final price|final quote|sent final)/i.test(text)) {
    suggestions.push({
      type: "vendor_quote",
      title: `Save ${vendorName || category} quote`,
      summary: `${vendorName || "Vendor"} ${amount ? `quoted ${formatCurrency(amount)}` : "sent pricing"} for ${category}.`,
      confidence: amount ? "High" : "Medium",
      payload: {
        vendorName,
        category,
        quotedPrice: amount,
        finalPrice: /final|deal|agreed/i.test(text) ? amount : 0,
        notes: text,
      },
    });
  }

  if (/(paid|bayar|transfer|dp|deposit|pelunasan|remaining|sisa|invoice|receipt|kwitansi)/i.test(text)) {
    suggestions.push({
      type: "payment",
      title: `Record ${vendorName || category} payment info`,
      summary: `${paymentAmount ? formatCurrency(paymentAmount) : "Payment terms"} captured${dueDate ? `, due ${formatDate(dueDate)}` : ""}.`,
      confidence: paymentAmount || dueDate ? "High" : "Medium",
      payload: {
        vendorName,
        category,
        amountPaid: /(paid|bayar|transfer|dp|deposit)/i.test(text) ? paymentAmount : 0,
        paymentDueDate: dueDate,
        notes: text,
      },
    });
  }

  if (/(guest|guests|tamu|rsvp|undangan|invite|invitation|table|seating|mom|ibu|family|keluarga|pax)/i.test(text)) {
    suggestions.push({
      type: "guest_update",
      title: "Create guest list follow-up",
      summary: "Guest, RSVP, pax, or seating info needs reconciliation.",
      confidence: "Medium",
      payload: {
        title: "Reconcile guest list update",
        category: "Guest List",
        notes: text,
        dueDate: dueDate || isoDate(addDays(new Date(), 3)),
      },
    });
  }

  if (/(due|deadline|jatuh tempo|h-\d+|h \-\d+|next week|besok|tomorrow|minggu depan|final)/i.test(text)) {
    suggestions.push({
      type: "task",
      title: `Create deadline follow-up for ${category}`,
      summary: `Turn this note into a dated task${dueDate ? ` for ${formatDate(dueDate)}` : ""}.`,
      confidence: dueDate ? "High" : "Medium",
      payload: {
        title: summarizeCaptureTitle(text, category),
        category,
        priority: "High",
        dueDate: dueDate || isoDate(addDays(new Date(), 7)),
        description: text,
      },
    });
  }

  if (!suggestions.length) {
    suggestions.push({
      type: "task",
      title: "Create planning follow-up",
      summary: "Keep this messy note visible as an actionable wedding task.",
      confidence: "Low",
      payload: {
        title: summarizeCaptureTitle(text, category),
        category,
        priority: "Medium",
        dueDate: isoDate(addDays(new Date(), 7)),
        description: text,
      },
    });
  }

  return suggestions.slice(0, 4);
}

function renderDashboard() {
  const workspace = activeWorkspace();
  const metrics = getMetrics(workspace);
  const recommendations = getRecommendations(workspace, metrics);
  const upcomingTasks = getUpcomingItems(workspace).slice(0, 6);
  const recentActivity = workspace.activityLogs.slice(-6).reverse();
  const pendingInboxCount = countPendingInbox(workspace);
  const missingInfo = getMissingInfoItems(workspace).slice(0, 4);

  $("#viewRoot").innerHTML = `
    <div class="dashboard-grid">
      ${metricCard("Days until wedding", metrics.daysUntilWedding, "span-3")}
      ${metricCard("Tasks completed", `${metrics.completedTasks}/${metrics.totalTasks}`, "span-3")}
      ${metricCard("Budget used", `${metrics.budgetUsage}%`, "span-3")}
      ${metricCard("Guests attending", metrics.attendingPax, "span-3")}

      <section class="panel span-7 assistant-capture-panel">
        <div class="panel-header">
          <div>
            <p class="panel-label">Wedding admin assistant</p>
            <h2>Capture first, organize later</h2>
          </div>
          <span class="status-pill">${pendingInboxCount} pending suggestions</span>
        </div>
        <form id="dashboardCaptureForm" class="capture-form">
          <textarea
            id="dashboardCaptureText"
            rows="4"
            placeholder="Paste messy updates: vendor quote, payment note, guest change, deadline, WhatsApp snippet..."
          ></textarea>
          <div class="inline-actions">
            <button class="primary-btn" type="submit">Turn Into Suggestions</button>
            <button class="secondary-btn" data-jump-view="assistant" type="button">Open Inbox</button>
          </div>
        </form>
      </section>

      <section class="panel span-5">
        <div class="panel-header">
          <div>
            <p class="panel-label">60-second check-in</p>
            <h2>What changed recently?</h2>
          </div>
        </div>
        <div class="checkin-grid">
          ${renderCheckinButton("Vendor sent a quote", "Seroja Decor quote 78jt, DP 20jt, contract not signed yet.")}
          ${renderCheckinButton("We paid someone", "Paid venue DP 25jt today, remaining payment due next month.")}
          ${renderCheckinButton("Guest count changed", "Mom added 20 bride family guests, need RSVP and table allocation.")}
          ${renderCheckinButton("Deadline moved", "Catering final pax deadline moved to H-14, need reminder.")}
        </div>
      </section>

      <section class="panel span-7">
        <div class="panel-header">
          <div>
            <p class="panel-label">Wedding health score</p>
            <h2>${metrics.healthLabel}</h2>
          </div>
          <span class="status-pill">${metrics.overdueTasks} overdue</span>
        </div>
        <div class="health-layout">
          <div class="score-ring" style="--score:${metrics.healthScore}">
            <strong>${metrics.healthScore}</strong>
          </div>
          <div>
            <p class="muted">${metrics.healthCopy}</p>
            <div class="category-bars">
              ${healthFactor("Tasks on track", 100 - Math.min(100, metrics.overdueTasks * 12))}
              ${healthFactor("Payments current", 100 - Math.min(100, metrics.paymentsDueSoon * 15))}
              ${healthFactor("Vendors confirmed", metrics.vendorConfirmationRate)}
              ${healthFactor("RSVP progress", metrics.rsvpRate)}
              ${healthFactor("Budget control", Math.max(0, 100 - Math.max(0, metrics.budgetUsage - 100)))}
            </div>
          </div>
        </div>
      </section>

      <section class="panel span-5">
        <div class="panel-header">
          <div>
            <p class="panel-label">What should I do next?</p>
            <h2>Planner recommendations</h2>
          </div>
        </div>
        <ul class="recommendation-list">
          ${recommendations.map((item) => `<li><span>${escapeHtml(item.title)}</span><small>${escapeHtml(item.reason)}</small></li>`).join("")}
        </ul>
      </section>

      <section class="panel span-12">
        <div class="panel-header">
          <div>
            <p class="panel-label">Missing info that matters</p>
            <h2>Small gaps that can become planning problems</h2>
          </div>
          <button class="mini-btn" data-jump-view="assistant" type="button">Review all</button>
        </div>
        <div class="missing-grid">
          ${missingInfo.map((item) => missingInfoCard(item)).join("") || `<div class="empty-state">No urgent data gaps found right now.</div>`}
        </div>
      </section>

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Budget snapshot</p>
            <h2>${formatCurrency(metrics.finalCommitted)} committed</h2>
          </div>
          <span class="status-pill">${formatCurrency(metrics.remainingBudget)} left</span>
        </div>
        <div class="progress" aria-label="Budget progress"><span style="--value:${Math.min(100, metrics.budgetUsage)}%"></span></div>
        <ul class="mini-list" style="margin-top:14px">
          <li><span>Total budget</span><strong>${formatCurrency(workspace.profile.totalBudget)}</strong></li>
          <li><span>Amount paid</span><strong>${formatCurrency(metrics.amountPaid)}</strong></li>
          <li><span>Remaining payment</span><strong>${formatCurrency(metrics.remainingPayment)}</strong></li>
        </ul>
      </section>

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Upcoming deadlines</p>
            <h2>Next due items</h2>
          </div>
          <button class="mini-btn" data-jump-view="calendar" type="button">Open calendar</button>
        </div>
        <ul class="timeline-list">
          ${upcomingTasks.map((item) => deadlineItem(item)).join("") || `<li><span>No upcoming items</span><small>You are clear for now.</small></li>`}
        </ul>
      </section>

      <section class="panel span-4">
        <div class="panel-header">
          <div>
            <p class="panel-label">Vendor status</p>
            <h2>${metrics.confirmedVendors}/${metrics.totalVendors} confirmed</h2>
          </div>
        </div>
        <div class="progress"><span style="--value:${metrics.vendorConfirmationRate}%"></span></div>
        <p class="muted">${metrics.vendorConfirmationRate}% of tracked vendors are booked or confirmed.</p>
      </section>

      <section class="panel span-4">
        <div class="panel-header">
          <div>
            <p class="panel-label">RSVP progress</p>
            <h2>${metrics.rsvpRate}% responded</h2>
          </div>
        </div>
        <div class="progress"><span style="--value:${metrics.rsvpRate}%"></span></div>
        <p class="muted">${metrics.invitedPax} invited pax, ${metrics.attendingPax} attending pax confirmed.</p>
      </section>

      <section class="panel span-4">
        <div class="panel-header">
          <div>
            <p class="panel-label">Activity log</p>
            <h2>Recent changes</h2>
          </div>
        </div>
        <ul class="activity-list">
          ${recentActivity.map((item) => `<li><span>${escapeHtml(item.actionDescription)}</span><small>${formatRelative(item.createdAt)}</small></li>`).join("")}
        </ul>
      </section>
    </div>
  `;

  $$("[data-jump-view]").forEach((button) => {
    button.addEventListener("click", () => {
      currentView = button.dataset.jumpView;
      renderCurrentView();
    });
  });
  bindCaptureForm("#dashboardCaptureForm", "#dashboardCaptureText", "Dashboard");
  $$("[data-checkin-template]").forEach((button) => {
    button.addEventListener("click", () => {
      $("#dashboardCaptureText").value = button.dataset.checkinTemplate;
      $("#dashboardCaptureText").focus();
    });
  });
}

function renderAssistant() {
  const workspace = activeWorkspace();
  const missingInfo = getMissingInfoItems(workspace);
  const inbox = workspace.inbox.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const pending = countPendingInbox(workspace);

  $("#viewRoot").innerHTML = `
    <div class="dashboard-grid">
      <section class="panel span-7 assistant-capture-panel">
        <div class="panel-header">
          <div>
            <p class="panel-label">Quick capture</p>
            <h2>Drop messy wedding updates here</h2>
          </div>
          <span class="status-pill">${pending} pending</span>
        </div>
        <form id="assistantCaptureForm" class="capture-form">
          <textarea
            id="assistantCaptureText"
            rows="6"
            placeholder="Example: Paid makeup DP 5jt. Seroja Decor quote 78jt. Mom added 20 guests. Catering final pax due H-14."
          ></textarea>
          <div class="inline-actions">
            <button class="primary-btn" type="submit">Analyze Update</button>
            <button class="secondary-btn" id="loadCaptureExample" type="button">Use Example</button>
          </div>
        </form>
      </section>

      <section class="panel span-5">
        <div class="panel-header">
          <div>
            <p class="panel-label">Check-in assistant</p>
            <h2>Keep the dashboard alive</h2>
          </div>
        </div>
        <p class="muted">Instead of asking couples to maintain perfect data, Digitalis asks about common wedding changes and turns answers into structured updates.</p>
        <div class="checkin-grid">
          ${renderCheckinButton("New quote", "Kirana Photo sent quote 52jt, DP 30%, contract sent but not signed.")}
          ${renderCheckinButton("Payment made", "Paid catering DP 44.8jt today, pelunasan H-14.")}
          ${renderCheckinButton("Family change", "Groom family added 12 guests and 2 VIP tables.")}
          ${renderCheckinButton("Need reminder", "Need remind decoration vendor about final stage design next week.")}
        </div>
      </section>

      <section class="panel span-12">
        <div class="panel-header">
          <div>
            <p class="panel-label">Missing info that matters</p>
            <h2>Digitalis explains why each blank matters</h2>
          </div>
        </div>
        <div class="missing-grid">
          ${missingInfo.map((item) => missingInfoCard(item)).join("") || `<div class="empty-state">No urgent data gaps found right now.</div>`}
        </div>
      </section>

      <section class="panel span-12">
        <div class="panel-header">
          <div>
            <p class="panel-label">Assistant inbox</p>
            <h2>Suggested updates from messy notes</h2>
          </div>
        </div>
        <div class="inbox-list">
          ${inbox.map((item) => inboxItemCard(item)).join("") || `<div class="empty-state">No captures yet. Paste a WhatsApp note, payment update, or vendor quote above.</div>`}
        </div>
      </section>
    </div>
  `;

  bindCaptureForm("#assistantCaptureForm", "#assistantCaptureText", "Assistant Inbox");
  $("#loadCaptureExample").addEventListener("click", () => {
    $("#assistantCaptureText").value = "Seroja Decor sent quote 78jt, DP 20jt due next week. Mom added 20 bride family guests. Need confirm final stage design H-30.";
    $("#assistantCaptureText").focus();
  });
  $$("[data-checkin-template]").forEach((button) => {
    button.addEventListener("click", () => {
      $("#assistantCaptureText").value = button.dataset.checkinTemplate;
      $("#assistantCaptureText").focus();
    });
  });
  $$("[data-apply-suggestion]").forEach((button) => {
    button.addEventListener("click", () => applySuggestion(button.dataset.inboxId, button.dataset.suggestionId));
  });
  $$("[data-snooze-inbox]").forEach((button) => {
    button.addEventListener("click", () => snoozeInboxItem(button.dataset.snoozeInbox));
  });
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

function inboxItemCard(item) {
  const pendingSuggestions = item.suggestions.filter((suggestion) => suggestion.status !== "Applied");
  return `
    <article class="inbox-item ${item.status === "Applied" ? "is-applied" : ""}">
      <div class="inbox-source">
        <span class="status-pill">${escapeHtml(item.source)}</span>
        <small>${formatRelative(item.createdAt)}</small>
      </div>
      <p>${escapeHtml(item.rawText)}</p>
      <div class="suggestion-list">
        ${item.suggestions
          .map(
            (suggestion) => `
              <div class="suggestion-card">
                <div>
                  <span class="tag-pill">${escapeHtml(suggestion.type.replace("_", " "))}</span>
                  <h3>${escapeHtml(suggestion.title)}</h3>
                  <p>${escapeHtml(suggestion.summary)}</p>
                  <small>Confidence: ${escapeHtml(suggestion.confidence)}</small>
                </div>
                ${
                  suggestion.status === "Applied"
                    ? `<span class="status-pill">Applied</span>`
                    : `<button class="mini-btn" data-inbox-id="${item.id}" data-suggestion-id="${suggestion.id}" data-apply-suggestion type="button">Apply</button>`
                }
              </div>
            `,
          )
          .join("")}
      </div>
      <div class="inline-actions">
        <button class="mini-btn" data-snooze-inbox="${item.id}" type="button">${pendingSuggestions.length ? "Snooze" : "Archive"}</button>
      </div>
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
    currentView = "assistant";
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

function healthFactor(label, value) {
  const safeValue = clamp(Math.round(value), 0, 100);
  return `
    <div class="category-bar">
      <span>${escapeHtml(label)}</span>
      <div class="progress"><span style="--value:${safeValue}%"></span></div>
      <strong>${safeValue}%</strong>
    </div>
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

function renderBoard() {
  const workspace = activeWorkspace();
  const vendorOptions = unique(workspace.cards.map((card) => card.vendorName).filter(Boolean));
  const ownerOptions = unique(workspace.cards.map((card) => card.assignedTo).filter(Boolean));

  $("#viewRoot").innerHTML = `
    <section class="toolbar">
      <label class="field">
        <span>Search card</span>
        <input id="boardSearch" placeholder="Search title, vendor, tag..." value="${escapeAttr(boardFilters.search)}" />
      </label>
      <label class="field">
        <span>Category</span>
        <select id="boardCategory">${optionList(["All", ...CATEGORIES], boardFilters.category)}</select>
      </label>
      <label class="field">
        <span>Owner</span>
        <select id="boardOwner">${optionList(["All", ...ownerOptions, ...OWNERS], boardFilters.owner)}</select>
      </label>
      <label class="field">
        <span>Priority</span>
        <select id="boardPriority">${optionList(["All", ...PRIORITIES], boardFilters.priority)}</select>
      </label>
      <label class="field">
        <span>Vendor</span>
        <select id="boardVendor">${optionList(["All", ...vendorOptions], boardFilters.vendor)}</select>
      </label>
      <div class="toolbar-actions">
        <button class="secondary-btn" id="addColumn" type="button">Add Column</button>
      </div>
      <label class="field">
        <span>Due date</span>
        <select id="boardDue">${optionList(["All", "Overdue", "This Month", "No Due Date"], boardFilters.due)}</select>
      </label>
      <label class="field">
        <span>Sort</span>
        <select id="boardSort">${optionList(["position", "due date", "priority"], boardFilters.sort)}</select>
      </label>
    </section>
    <section class="board-wrap" aria-label="Wedding planning kanban board">
      ${workspace.columns
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((column) => renderColumn(column, getFilteredCards(workspace, column.id)))
        .join("")}
    </section>
  `;

  $("#boardSearch").addEventListener("input", (event) => {
    boardFilters.search = event.target.value;
    renderBoard();
  });
  $("#boardCategory").addEventListener("change", (event) => {
    boardFilters.category = event.target.value;
    renderBoard();
  });
  $("#boardOwner").addEventListener("change", (event) => {
    boardFilters.owner = event.target.value;
    renderBoard();
  });
  $("#boardPriority").addEventListener("change", (event) => {
    boardFilters.priority = event.target.value;
    renderBoard();
  });
  $("#boardVendor").addEventListener("change", (event) => {
    boardFilters.vendor = event.target.value;
    renderBoard();
  });
  $("#boardDue").addEventListener("change", (event) => {
    boardFilters.due = event.target.value;
    renderBoard();
  });
  $("#boardSort").addEventListener("change", (event) => {
    boardFilters.sort = event.target.value;
    renderBoard();
  });
  $("#addColumn").addEventListener("click", () => addColumn());
  bindBoardInteractions();
}

function renderColumn(column, cards) {
  const canDelete = !column.isDefault;
  return `
    <article class="board-column" data-column-id="${column.id}">
      <header class="board-column-header">
        <div>
          <h2>${escapeHtml(column.name)}</h2>
          <span class="column-count">${cards.length} cards</span>
        </div>
        <div class="inline-actions">
          <button class="icon-btn" data-add-card="${column.id}" type="button" title="Add card">+</button>
          <button class="icon-btn" data-rename-column="${column.id}" type="button" title="Rename column">Aa</button>
          ${canDelete ? `<button class="icon-btn" data-delete-column="${column.id}" type="button" title="Delete column">x</button>` : ""}
        </div>
      </header>
      <div class="card-list" data-drop-column="${column.id}">
        ${
          cards.length
            ? cards.map((card) => renderTaskCard(card)).join("")
            : `<div class="empty-state">Drop cards here or add a new wedding task.</div>`
        }
      </div>
    </article>
  `;
}

function renderTaskCard(card) {
  const paidPercent = card.finalCost ? Math.round((numberValue(card.amountPaid) / numberValue(card.finalCost)) * 100) : 0;
  const checklistDone = card.checklist.filter((item) => item.isCompleted).length;
  const isOverdue = card.dueDate && new Date(card.dueDate) < startOfToday() && card.status !== "Done";
  return `
    <article class="task-card" draggable="true" data-card-id="${card.id}">
      <div class="task-title-row">
        <h3>${escapeHtml(card.title)}</h3>
        <span class="priority-pill ${card.priority.toLowerCase()}">${escapeHtml(card.priority)}</span>
      </div>
      <div class="task-meta">
        <span class="status-pill">${escapeHtml(card.category)}</span>
        <span class="status-pill">${escapeHtml(card.assignedTo || "Both")}</span>
        ${isOverdue ? `<span class="priority-pill urgent">Overdue</span>` : ""}
      </div>
      <div class="task-budget">
        <div class="progress"><span style="--value:${Math.min(100, paidPercent)}%"></span></div>
        <small class="table-note">${formatCurrency(card.finalCost || card.quotationAmount || card.estimatedBudget)} budget - ${formatDate(card.dueDate)}</small>
      </div>
      <footer class="card-footer">
        <span>${checklistDone}/${card.checklist.length} subtasks</span>
        <span>${escapeHtml(card.vendorName || "No vendor")}</span>
      </footer>
    </article>
  `;
}

function bindBoardInteractions() {
  $$(".task-card").forEach((cardElement) => {
    cardElement.addEventListener("click", () => openCardModal(cardElement.dataset.cardId));
    cardElement.addEventListener("dragstart", (event) => {
      cardElement.classList.add("is-dragging");
      event.dataTransfer.setData("text/plain", cardElement.dataset.cardId);
    });
    cardElement.addEventListener("dragend", () => cardElement.classList.remove("is-dragging"));
  });
  $$("[data-drop-column]").forEach((dropZone) => {
    dropZone.addEventListener("dragover", (event) => event.preventDefault());
    dropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      const cardId = event.dataTransfer.getData("text/plain");
      moveCardToColumn(cardId, dropZone.dataset.dropColumn);
    });
  });
  $$("[data-add-card]").forEach((button) => button.addEventListener("click", () => openCardModal(null, button.dataset.addCard)));
  $$("[data-rename-column]").forEach((button) => button.addEventListener("click", () => renameColumn(button.dataset.renameColumn)));
  $$("[data-delete-column]").forEach((button) => button.addEventListener("click", () => deleteColumn(button.dataset.deleteColumn)));
}

function getFilteredCards(workspace, columnId) {
  const today = startOfToday();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const priorityRank = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

  return workspace.cards
    .filter((card) => card.columnId === columnId)
    .filter((card) => {
      const haystack = [card.title, card.description, card.vendorName, card.category, card.assignedTo, card.tags.join(" ")]
        .join(" ")
        .toLowerCase();
      const dueDate = card.dueDate ? new Date(card.dueDate) : null;
      return (
        (!boardFilters.search || haystack.includes(boardFilters.search.toLowerCase())) &&
        (boardFilters.category === "All" || card.category === boardFilters.category) &&
        (boardFilters.owner === "All" || card.assignedTo === boardFilters.owner) &&
        (boardFilters.priority === "All" || card.priority === boardFilters.priority) &&
        (boardFilters.vendor === "All" || card.vendorName === boardFilters.vendor) &&
        (boardFilters.due === "All" ||
          (boardFilters.due === "Overdue" && dueDate && dueDate < today && card.status !== "Done") ||
          (boardFilters.due === "This Month" && dueDate && dueDate >= monthStart && dueDate <= monthEnd) ||
          (boardFilters.due === "No Due Date" && !dueDate))
      );
    })
    .sort((a, b) => {
      if (boardFilters.sort === "due date") return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
      if (boardFilters.sort === "priority") return priorityRank[a.priority] - priorityRank[b.priority];
      return a.position - b.position;
    });
}

function addColumn() {
  const workspace = activeWorkspace();
  const name = window.prompt("Column name");
  if (!name) return;
  workspace.columns.push({
    id: randomId(),
    name: name.trim(),
    position: workspace.columns.length,
    isDefault: false,
    createdAt: new Date().toISOString(),
  });
  addGlobalActivity(`Column "${name.trim()}" added.`);
  saveStore();
  renderBoard();
}

function renameColumn(columnId) {
  const workspace = activeWorkspace();
  const column = workspace.columns.find((item) => item.id === columnId);
  if (!column) return;
  const name = window.prompt("Rename column", column.name);
  if (!name) return;
  const oldName = column.name;
  column.name = name.trim();
  workspace.cards.filter((card) => card.columnId === column.id).forEach((card) => {
    card.status = column.name;
  });
  addGlobalActivity(`Column "${oldName}" renamed to "${column.name}".`);
  saveStore();
  renderBoard();
}

function deleteColumn(columnId) {
  const workspace = activeWorkspace();
  const column = workspace.columns.find((item) => item.id === columnId);
  if (!column || column.isDefault) return;
  if (!window.confirm(`Delete "${column.name}"? Cards move to To Do.`)) return;
  const fallback = workspace.columns.find((item) => item.name === "To Do");
  workspace.cards.filter((card) => card.columnId === column.id).forEach((card) => {
    card.columnId = fallback.id;
    card.status = fallback.name;
  });
  workspace.columns = workspace.columns.filter((item) => item.id !== columnId);
  addGlobalActivity(`Column "${column.name}" deleted.`);
  saveStore();
  renderBoard();
}

function moveCardToColumn(cardId, columnId) {
  const workspace = activeWorkspace();
  const card = workspace.cards.find((item) => item.id === cardId);
  const column = workspace.columns.find((item) => item.id === columnId);
  if (!card || !column || card.columnId === columnId) return;
  const oldStatus = card.status;
  card.columnId = columnId;
  card.status = column.name;
  if (column.name === "Done" && !card.completedDate) card.completedDate = isoDate(new Date());
  if (column.name !== "Done") card.completedDate = "";
  card.position = workspace.cards.filter((item) => item.columnId === columnId).length;
  card.updatedAt = new Date().toISOString();
  addCardActivity(card, `Card moved from ${oldStatus} to ${column.name}.`);
  addGlobalActivity(`${card.title} moved to ${column.name}.`, card.id);
  saveStore();
  renderBoard();
}

function openCardModal(cardId, initialColumnId) {
  const workspace = activeWorkspace();
  const existing = workspace.cards.find((card) => card.id === cardId);
  const column = workspace.columns.find((item) => item.id === (existing?.columnId || initialColumnId)) || workspace.columns[1];
  const card =
    existing ||
    createBlankCard({
      columnId: column.id,
      status: column.name,
      position: workspace.cards.filter((item) => item.columnId === column.id).length,
    });

  const modalLayer = $("#modalLayer");
  modalLayer.innerHTML = `
    <form class="modal" id="cardForm" data-card-id="${existing ? existing.id : ""}">
      <header class="modal-header">
        <div>
          <p class="panel-label">${existing ? "Edit planning card" : "New planning card"}</p>
          <h2>${escapeHtml(card.title || "Untitled card")}</h2>
        </div>
        <button class="icon-btn" type="button" data-close-modal title="Close">x</button>
      </header>
      <div class="modal-body">
        <div class="modal-grid">
          <section class="modal-section full">
            <h3 class="section-title">Basic information</h3>
            <label class="field full">
              <span>Card title</span>
              <input name="title" value="${escapeAttr(card.title)}" required />
            </label>
            <label class="field full">
              <span>Description</span>
              <textarea name="description" rows="4">${escapeHtml(card.description)}</textarea>
            </label>
            <div class="modal-grid">
              ${selectField("category", "Category", CATEGORIES, card.category)}
              ${selectField("priority", "Priority", PRIORITIES, card.priority)}
              ${selectField("status", "Status", workspace.columns.map((item) => item.name), card.status)}
              <label class="field">
                <span>Tags</span>
                <input name="tags" value="${escapeAttr(card.tags.join(", "))}" placeholder="Urgent, Paid, Need Family Approval" />
              </label>
            </div>
          </section>

          <section class="modal-section">
            <h3 class="section-title">Timeline</h3>
            <div class="modal-grid">
              ${inputField("startDate", "Start date", "date", card.startDate)}
              ${inputField("dueDate", "Due date", "date", card.dueDate)}
              ${inputField("reminderDate", "Reminder date", "date", card.reminderDate)}
              ${selectField("reminderFrequency", "Reminder frequency", REMINDER_FREQUENCIES, card.reminderFrequency)}
              ${inputField("completedDate", "Completed date", "date", card.completedDate)}
              <label class="field">
                <span>Wedding date relation</span>
                <input name="weddingDateRelation" value="${escapeAttr(card.weddingDateRelation)}" />
              </label>
            </div>
          </section>

          <section class="modal-section">
            <h3 class="section-title">Ownership</h3>
            <div class="modal-grid">
              ${selectField("assignedTo", "Assigned to", OWNERS, card.assignedTo)}
              <label class="field">
                <span>Collaborators</span>
                <input name="collaborators" value="${escapeAttr(card.collaborators.join(", "))}" />
              </label>
              ${selectField("decisionMaker", "Decision maker", OWNERS, card.decisionMaker)}
            </div>
          </section>

          <section class="modal-section">
            <h3 class="section-title">Budget and payment</h3>
            <div class="modal-grid">
              ${inputField("estimatedBudget", "Estimated budget", "number", card.estimatedBudget)}
              ${inputField("quotationAmount", "Quotation amount", "number", card.quotationAmount)}
              ${inputField("finalCost", "Final agreed cost", "number", card.finalCost)}
              ${inputField("amountPaid", "Amount paid", "number", card.amountPaid)}
              ${selectField("paymentStatus", "Payment status", PAYMENT_STATUSES, card.paymentStatus)}
              ${inputField("paymentDueDate", "Payment due date", "date", card.paymentDueDate)}
              ${selectField("costCategory", "Cost category", COST_CATEGORIES, card.costCategory)}
            </div>
          </section>

          <section class="modal-section">
            <h3 class="section-title">Vendor</h3>
            <div class="modal-grid">
              <label class="field">
                <span>Vendor name</span>
                <input name="vendorName" value="${escapeAttr(card.vendorName)}" />
              </label>
              ${selectField("vendorCategory", "Vendor category", CATEGORIES, card.vendorCategory || card.category)}
              <label class="field">
                <span>Contact person</span>
                <input name="contactPerson" value="${escapeAttr(card.contactPerson)}" />
              </label>
              <label class="field">
                <span>Phone number</span>
                <input name="phone" value="${escapeAttr(card.phone)}" />
              </label>
              <label class="field">
                <span>Email</span>
                <input name="email" type="email" value="${escapeAttr(card.email)}" />
              </label>
              <label class="field">
                <span>Instagram</span>
                <input name="instagram" value="${escapeAttr(card.instagram)}" />
              </label>
              <label class="field">
                <span>Website</span>
                <input name="website" value="${escapeAttr(card.website)}" />
              </label>
              ${selectField("contractStatus", "Contract status", CONTRACT_STATUSES, card.contractStatus)}
              <label class="field full">
                <span>Vendor notes</span>
                <textarea name="vendorNotes" rows="3">${escapeHtml(card.vendorNotes)}</textarea>
              </label>
              <label class="field full">
                <span>Alternative vendors</span>
                <input name="alternativeVendors" value="${escapeAttr(card.alternativeVendors.join(", "))}" />
              </label>
            </div>
          </section>

          <section class="modal-section full">
            <div class="panel-header">
              <h3 class="section-title">Checklist / subtasks</h3>
              <button class="mini-btn" type="button" id="addChecklistItem">Add subtask</button>
            </div>
            <div id="checklistRows" class="recommendation-list">
              ${card.checklist.map((item) => checklistRow(item)).join("")}
            </div>
          </section>

          <section class="modal-section">
            <div class="panel-header">
              <h3 class="section-title">Attachments</h3>
              <label class="mini-btn">
                Add file
                <input id="attachmentInput" type="file" hidden multiple />
              </label>
            </div>
            <div id="attachmentRows" class="recommendation-list">
              ${card.attachments.map((item) => attachmentRow(item)).join("") || `<p class="muted">No files yet. Upload contracts, receipts, quotations, or moodboard images.</p>`}
            </div>
          </section>

          <section class="modal-section">
            <div class="panel-header">
              <h3 class="section-title">Comments and activity</h3>
            </div>
            <label class="field">
              <span>Add comment</span>
              <textarea id="newComment" rows="3" placeholder="@partner Please review this quote"></textarea>
            </label>
            <button class="mini-btn" id="addComment" type="button">Add comment</button>
            <div id="commentRows" class="recommendation-list">
              ${card.comments.map((item) => commentRow(item)).join("")}
              ${card.activity.map((item) => activityRow(item)).join("")}
            </div>
          </section>
        </div>
      </div>
      <footer class="modal-footer">
        <div class="inline-actions">
          ${existing ? `<button class="danger-btn" id="deleteCard" type="button">Delete Card</button>` : ""}
        </div>
        <div class="inline-actions">
          <button class="secondary-btn" type="button" data-close-modal>Cancel</button>
          <button class="primary-btn" type="submit">Save Card</button>
        </div>
      </footer>
    </form>
  `;
  modalLayer.classList.add("is-open");
  modalLayer.setAttribute("aria-hidden", "false");
  bindCardModal(card, existing);
}

function bindCardModal(card, existing) {
  const modalLayer = $("#modalLayer");
  $$("[data-close-modal]", modalLayer).forEach((button) => button.addEventListener("click", closeModal));
  modalLayer.addEventListener("click", closeOnLayerClick);
  $("#cardForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveCardFromModal(card, Boolean(existing));
  });
  $("#addChecklistItem").addEventListener("click", () => {
    $("#checklistRows").insertAdjacentHTML("beforeend", checklistRow({ id: randomId(), title: "", owner: "Both", dueDate: "", isCompleted: false }));
  });
  $("#checklistRows").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-checklist]");
    if (!button) return;
    button.closest(".checklist-item").remove();
  });
  $("#attachmentInput").addEventListener("change", (event) => {
    const rows = $("#attachmentRows");
    if (rows.querySelector(".muted")) rows.innerHTML = "";
    Array.from(event.target.files).forEach((file) => {
      rows.insertAdjacentHTML(
        "beforeend",
        attachmentRow({
          id: randomId(),
          fileName: file.name,
          fileUrl: "",
          fileType: file.type || "file",
          uploadedBy: activeUser()?.name || "You",
          uploadDate: new Date().toISOString(),
        }),
      );
    });
    event.target.value = "";
  });
  $("#attachmentRows").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-attachment]");
    if (!button) return;
    button.closest(".attachment-item").remove();
  });
  $("#addComment").addEventListener("click", () => {
    const text = $("#newComment").value.trim();
    if (!text) return;
    $("#commentRows").insertAdjacentHTML(
      "afterbegin",
      commentRow({ id: randomId(), comment: text, user: activeUser()?.name || "You", createdAt: new Date().toISOString() }),
    );
    $("#newComment").value = "";
  });
  $("#deleteCard")?.addEventListener("click", () => {
    if (!window.confirm("Delete this card?")) return;
    const workspace = activeWorkspace();
    workspace.cards = workspace.cards.filter((item) => item.id !== card.id);
    addGlobalActivity(`${card.title} deleted.`);
    saveStore();
    closeModal();
    renderCurrentView();
  });
}

function saveCardFromModal(baseCard, isExisting) {
  const workspace = activeWorkspace();
  const form = $("#cardForm");
  const formData = new FormData(form);
  const column = workspace.columns.find((item) => item.name === stringValue(formData.get("status"))) || workspace.columns[1];
  const previous = workspace.cards.find((card) => card.id === baseCard.id);
  const updated = {
    ...baseCard,
    title: stringValue(formData.get("title")),
    description: stringValue(formData.get("description")),
    category: stringValue(formData.get("category")),
    priority: stringValue(formData.get("priority")),
    status: column.name,
    columnId: column.id,
    tags: splitList(formData.get("tags")),
    startDate: stringValue(formData.get("startDate")),
    dueDate: stringValue(formData.get("dueDate")),
    reminderDate: stringValue(formData.get("reminderDate")),
    reminderFrequency: stringValue(formData.get("reminderFrequency")),
    completedDate: stringValue(formData.get("completedDate")),
    weddingDateRelation: stringValue(formData.get("weddingDateRelation")),
    assignedTo: stringValue(formData.get("assignedTo")),
    collaborators: splitList(formData.get("collaborators")),
    decisionMaker: stringValue(formData.get("decisionMaker")),
    estimatedBudget: numberValue(formData.get("estimatedBudget")),
    quotationAmount: numberValue(formData.get("quotationAmount")),
    finalCost: numberValue(formData.get("finalCost")),
    amountPaid: numberValue(formData.get("amountPaid")),
    paymentStatus: stringValue(formData.get("paymentStatus")),
    paymentDueDate: stringValue(formData.get("paymentDueDate")),
    costCategory: stringValue(formData.get("costCategory")),
    vendorName: stringValue(formData.get("vendorName")),
    vendorCategory: stringValue(formData.get("vendorCategory")),
    contactPerson: stringValue(formData.get("contactPerson")),
    phone: stringValue(formData.get("phone")),
    email: stringValue(formData.get("email")),
    instagram: stringValue(formData.get("instagram")),
    website: stringValue(formData.get("website")),
    contractStatus: stringValue(formData.get("contractStatus")),
    vendorNotes: stringValue(formData.get("vendorNotes")),
    alternativeVendors: splitList(formData.get("alternativeVendors")),
    checklist: collectChecklistRows(),
    attachments: collectAttachmentRows(),
    comments: collectCommentRows(),
    updatedAt: new Date().toISOString(),
  };

  if (updated.status === "Done" && !updated.completedDate) updated.completedDate = isoDate(new Date());
  if (updated.status !== "Done") updated.completedDate = "";
  if (updated.finalCost && updated.amountPaid >= updated.finalCost) updated.paymentStatus = "Fully Paid";
  else if (updated.amountPaid > 0 && updated.paymentStatus === "Not Started") updated.paymentStatus = "Partially Paid";

  if (isExisting && previous) {
    const index = workspace.cards.findIndex((card) => card.id === previous.id);
    if (previous.status !== updated.status) addCardActivity(updated, `Card moved from ${previous.status} to ${updated.status}.`);
    addCardActivity(updated, "Card details updated.");
    workspace.cards[index] = updated;
    addGlobalActivity(`${updated.title} updated.`, updated.id);
  } else {
    addCardActivity(updated, "Card created manually.");
    workspace.cards.push(updated);
    addGlobalActivity(`${updated.title} created.`, updated.id);
  }
  saveStore();
  closeModal();
  renderCurrentView();
  toast("Planning card saved.");
}

function createBlankCard({ columnId, status, position }) {
  const workspace = activeWorkspace();
  const defaultDue = isoDate(addDays(new Date(), 14));
  return {
    id: randomId(),
    boardId: workspace.board.id,
    columnId,
    title: "",
    description: "",
    category: "Other",
    priority: "Medium",
    status,
    tags: [],
    startDate: isoDate(new Date()),
    dueDate: defaultDue,
    reminderDate: isoDate(addDays(new Date(defaultDue), -3)),
    reminderFrequency: "Once",
    completedDate: "",
    weddingDateRelation: "Custom timeline",
    assignedTo: "Both",
    collaborators: [],
    decisionMaker: "Both",
    estimatedBudget: 0,
    quotationAmount: 0,
    finalCost: 0,
    amountPaid: 0,
    paymentStatus: "Not Started",
    paymentDueDate: "",
    costCategory: "Fixed Cost",
    vendorName: "",
    vendorCategory: "Other",
    contactPerson: "",
    phone: "",
    email: "",
    instagram: "",
    website: "",
    address: "",
    packageName: "",
    finalAgreedPrice: 0,
    contractStatus: "Not Requested",
    vendorNotes: "",
    alternativeVendors: [],
    checklist: [],
    attachments: [],
    comments: [],
    activity: [],
    position,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function checklistRow(item) {
  return `
    <div class="checklist-item" data-checklist-id="${item.id || randomId()}">
      <input type="checkbox" data-field="isCompleted" ${item.isCompleted ? "checked" : ""} />
      <div class="modal-grid">
        <input data-field="title" placeholder="Subtask title" value="${escapeAttr(item.title || "")}" />
        <select data-field="owner">${optionList(OWNERS, item.owner || "Both")}</select>
        <input data-field="dueDate" type="date" value="${escapeAttr(item.dueDate || "")}" />
      </div>
      <button class="icon-btn" data-remove-checklist type="button" title="Remove subtask">x</button>
    </div>
  `;
}

function attachmentRow(item) {
  return `
    <div class="attachment-item" data-attachment-id="${item.id || randomId()}">
      <span class="status-pill">${escapeHtml(item.fileType || "file")}</span>
      <span>
        <strong>${escapeHtml(item.fileName || "Untitled file")}</strong><br />
        <small class="table-note">Uploaded by ${escapeHtml(item.uploadedBy || "You")} - ${formatDate(item.uploadDate || new Date())}</small>
        <input type="hidden" data-field="fileName" value="${escapeAttr(item.fileName || "")}" />
        <input type="hidden" data-field="fileUrl" value="${escapeAttr(item.fileUrl || "")}" />
        <input type="hidden" data-field="fileType" value="${escapeAttr(item.fileType || "file")}" />
        <input type="hidden" data-field="uploadedBy" value="${escapeAttr(item.uploadedBy || "You")}" />
        <input type="hidden" data-field="uploadDate" value="${escapeAttr(item.uploadDate || new Date().toISOString())}" />
      </span>
      <button class="icon-btn" data-remove-attachment type="button" title="Remove attachment">x</button>
    </div>
  `;
}

function commentRow(item) {
  return `
    <div class="comment-item" data-comment-id="${item.id || randomId()}">
      <span>
        <strong>${escapeHtml(item.user || activeUser()?.name || "You")}</strong><br />
        <span>${escapeHtml(item.comment || "")}</span><br />
        <small class="table-note">${formatRelative(item.createdAt || new Date())}</small>
        <input type="hidden" data-field="user" value="${escapeAttr(item.user || activeUser()?.name || "You")}" />
        <input type="hidden" data-field="comment" value="${escapeAttr(item.comment || "")}" />
        <input type="hidden" data-field="createdAt" value="${escapeAttr(item.createdAt || new Date().toISOString())}" />
      </span>
    </div>
  `;
}

function activityRow(item) {
  return `
    <div class="comment-item">
      <span>
        <strong>Activity</strong><br />
        <span>${escapeHtml(item.actionDescription || "")}</span><br />
        <small class="table-note">${formatRelative(item.createdAt || new Date())}</small>
      </span>
    </div>
  `;
}

function collectChecklistRows() {
  return $$("#checklistRows .checklist-item").map((row, index) => ({
    id: row.dataset.checklistId || randomId(),
    title: row.querySelector('[data-field="title"]').value.trim(),
    owner: row.querySelector('[data-field="owner"]').value,
    dueDate: row.querySelector('[data-field="dueDate"]').value,
    isCompleted: row.querySelector('[data-field="isCompleted"]').checked,
    position: index,
  }));
}

function collectAttachmentRows() {
  return $$("#attachmentRows .attachment-item").map((row) => ({
    id: row.dataset.attachmentId || randomId(),
    fileName: row.querySelector('[data-field="fileName"]').value,
    fileUrl: row.querySelector('[data-field="fileUrl"]').value,
    fileType: row.querySelector('[data-field="fileType"]').value,
    uploadedBy: row.querySelector('[data-field="uploadedBy"]').value,
    uploadDate: row.querySelector('[data-field="uploadDate"]').value,
  }));
}

function collectCommentRows() {
  return $$("#commentRows .comment-item[data-comment-id]").map((row) => ({
    id: row.dataset.commentId || randomId(),
    user: row.querySelector('[data-field="user"]').value,
    comment: row.querySelector('[data-field="comment"]').value,
    createdAt: row.querySelector('[data-field="createdAt"]').value,
  }));
}

function renderBudget() {
  const workspace = activeWorkspace();
  const metrics = getMetrics(workspace);
  const categoryTotals = totalsByCategory(workspace);
  const paymentItems = getPaymentItems(workspace).slice(0, 10);

  $("#viewRoot").innerHTML = `
    <div class="budget-layout">
      ${metricCard("Total budget", formatCurrency(workspace.profile.totalBudget), "span-3")}
      ${metricCard("Final committed", formatCurrency(metrics.finalCommitted), "span-3")}
      ${metricCard("Amount paid", formatCurrency(metrics.amountPaid), "span-3")}
      ${metricCard("Remaining payment", formatCurrency(metrics.remainingPayment), "span-3")}

      <section class="panel span-7">
        <div class="panel-header">
          <div>
            <p class="panel-label">Cost by category</p>
            <h2>${metrics.budgetUsage}% of total budget used</h2>
          </div>
          <span class="status-pill">${metrics.isOverBudget ? `${formatCurrency(metrics.overBudgetAmount)} over` : `${formatCurrency(metrics.remainingBudget)} available`}</span>
        </div>
        <div class="category-bars">
          ${categoryTotals
            .map(
              (item) => `
                <div class="category-bar">
                  <span>${escapeHtml(item.category)}</span>
                  <div class="progress"><span style="--value:${Math.min(100, item.percent)}%"></span></div>
                  <strong>${formatCurrency(item.total)}</strong>
                </div>
              `,
            )
            .join("")}
        </div>
      </section>

      <section class="panel span-5">
        <div class="panel-header">
          <div>
            <p class="panel-label">Budget control</p>
            <h2>${metrics.isOverBudget ? "Over budget" : "Within budget"}</h2>
          </div>
        </div>
        <ul class="mini-list">
          <li><span>Estimated task cost</span><strong>${formatCurrency(metrics.estimatedTotal)}</strong></li>
          <li><span>Vendor quoted total</span><strong>${formatCurrency(metrics.vendorQuotedTotal)}</strong></li>
          <li><span>Vendor final total</span><strong>${formatCurrency(metrics.vendorFinalTotal)}</strong></li>
          <li><span>Over budget amount</span><strong>${formatCurrency(metrics.overBudgetAmount)}</strong></li>
        </ul>
      </section>

      <section class="table-wrap span-12">
        <div class="panel-header" style="padding:16px 16px 0">
          <div>
            <p class="panel-label">Payment due calendar</p>
            <h2>Upcoming payments</h2>
          </div>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Status</th>
                <th>Due date</th>
                <th>Final cost</th>
                <th>Paid</th>
                <th>Remaining</th>
              </tr>
            </thead>
            <tbody>
              ${paymentItems
                .map(
                  (item) => `
                    <tr>
                      <td><strong>${escapeHtml(item.title)}</strong><br /><small>${escapeHtml(item.vendor || "No vendor")}</small></td>
                      <td>${escapeHtml(item.category)}</td>
                      <td><span class="status-pill">${escapeHtml(item.status)}</span></td>
                      <td>${formatDate(item.dueDate)}</td>
                      <td>${formatCurrency(item.finalCost)}</td>
                      <td>${formatCurrency(item.amountPaid)}</td>
                      <td>${formatCurrency(item.remaining)}</td>
                    </tr>
                  `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function renderVendors() {
  const workspace = activeWorkspace();
  const filtered = workspace.vendors.filter((vendor) => {
    const haystack = [vendor.name, vendor.category, vendor.contactPerson, vendor.instagram, vendor.packageName].join(" ").toLowerCase();
    return (
      (!vendorFilters.search || haystack.includes(vendorFilters.search.toLowerCase())) &&
      (vendorFilters.category === "All" || vendor.category === vendorFilters.category) &&
      (vendorFilters.status === "All" || vendor.vendorStatus === vendorFilters.status)
    );
  });
  const metrics = getMetrics(workspace);

  $("#viewRoot").innerHTML = `
    <div class="vendor-summary-grid">
      ${metricCard("Tracked vendors", workspace.vendors.length, "span-3")}
      ${metricCard("Booked vendors", metrics.confirmedVendors, "span-3")}
      ${metricCard("Vendor final total", formatCurrency(metrics.vendorFinalTotal), "span-3")}
      ${metricCard("Due soon", metrics.paymentsDueSoon, "span-3")}

      <section class="toolbar span-12">
        <label class="field">
          <span>Search vendor</span>
          <input id="vendorSearch" placeholder="Search vendor, package, contact..." value="${escapeAttr(vendorFilters.search)}" />
        </label>
        <label class="field">
          <span>Category</span>
          <select id="vendorCategory">${optionList(["All", ...CATEGORIES], vendorFilters.category)}</select>
        </label>
        <label class="field">
          <span>Status</span>
          <select id="vendorStatus">${optionList(["All", ...VENDOR_STATUSES], vendorFilters.status)}</select>
        </label>
        <div class="toolbar-actions">
          <button class="secondary-btn" id="addVendor" type="button">Add Vendor</button>
        </div>
      </section>

      <section class="table-wrap span-12">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Category</th>
                <th>Package</th>
                <th>Quoted</th>
                <th>Final</th>
                <th>Payment</th>
                <th>Contract</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((vendor) => vendorRow(vendor)).join("") || emptyTableRow("No vendors match these filters.", 10)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel span-12">
        <div class="panel-header">
          <div>
            <p class="panel-label">Vendor comparison</p>
            <h2>Shortlisted and booked vendors</h2>
          </div>
        </div>
        <div class="comparison-grid">
          ${workspace.vendors
            .filter((vendor) => ["Shortlisted", "Negotiating", "Booked"].includes(vendor.vendorStatus))
            .map((vendor) => comparisonCard(vendor))
            .join("") || `<div class="empty-state">Add shortlisted vendors to compare packages, price, deposit, pros, cons, and notes.</div>`}
        </div>
      </section>
    </div>
  `;

  $("#vendorSearch").addEventListener("input", (event) => {
    vendorFilters.search = event.target.value;
    renderVendors();
  });
  $("#vendorCategory").addEventListener("change", (event) => {
    vendorFilters.category = event.target.value;
    renderVendors();
  });
  $("#vendorStatus").addEventListener("change", (event) => {
    vendorFilters.status = event.target.value;
    renderVendors();
  });
  $("#addVendor").addEventListener("click", () => openVendorModal());
  $$("[data-edit-vendor]").forEach((button) => button.addEventListener("click", () => openVendorModal(button.dataset.editVendor)));
  $$("[data-delete-vendor]").forEach((button) => button.addEventListener("click", () => deleteVendor(button.dataset.deleteVendor)));
}

function vendorRow(vendor) {
  return `
    <tr>
      <td><strong>${escapeHtml(vendor.name)}</strong><br /><small>${escapeHtml(vendor.contactPerson)} - ${escapeHtml(vendor.phone)}</small></td>
      <td>${escapeHtml(vendor.category)}</td>
      <td>${escapeHtml(vendor.packageName)}</td>
      <td>${formatCurrency(vendor.quotedPrice)}</td>
      <td>${formatCurrency(vendor.finalPrice)}</td>
      <td>${formatCurrency(vendor.depositPaid)} paid<br /><small>${formatCurrency(vendor.remainingPayment)} remaining</small></td>
      <td><span class="status-pill">${escapeHtml(vendor.contractStatus)}</span></td>
      <td><span class="status-pill">${escapeHtml(vendor.vendorStatus)}</span></td>
      <td><span class="rating-stars">${"*".repeat(numberValue(vendor.rating)).padEnd(5, "-")}</span></td>
      <td class="table-actions">
        <button class="mini-btn" data-edit-vendor="${vendor.id}" type="button">Edit</button>
        <button class="mini-btn" data-delete-vendor="${vendor.id}" type="button">Delete</button>
      </td>
    </tr>
  `;
}

function comparisonCard(vendor) {
  return `
    <article class="comparison-card">
      <p class="panel-label">${escapeHtml(vendor.category)}</p>
      <h3>${escapeHtml(vendor.name)}</h3>
      <p class="muted">${escapeHtml(vendor.packageName || "No package recorded")}</p>
      <ul class="mini-list">
        <li><span>Price</span><strong>${formatCurrency(vendor.finalPrice || vendor.quotedPrice)}</strong></li>
        <li><span>Deposit</span><strong>${formatCurrency(vendor.depositPaid)}</strong></li>
        <li><span>Contract</span><strong>${escapeHtml(vendor.contractStatus)}</strong></li>
        <li><span>Decision</span><strong>${escapeHtml(vendor.vendorStatus)}</strong></li>
      </ul>
      <p class="muted">${escapeHtml(vendor.notes || "Add pros, cons, and decision notes.")}</p>
    </article>
  `;
}

function openVendorModal(vendorId) {
  const workspace = activeWorkspace();
  const existing = workspace.vendors.find((vendor) => vendor.id === vendorId);
  const vendor =
    existing ||
    {
      id: randomId(),
      weddingProfileId: workspace.profile.id,
      name: "",
      category: "Other",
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
      contractStatus: "Not Requested",
      vendorStatus: "Researching",
      rating: 3,
      notes: "",
      files: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

  $("#modalLayer").innerHTML = `
    <form class="modal" id="vendorForm">
      <header class="modal-header">
        <div>
          <p class="panel-label">${existing ? "Edit vendor" : "New vendor"}</p>
          <h2>${escapeHtml(vendor.name || "Vendor details")}</h2>
        </div>
        <button class="icon-btn" type="button" data-close-modal title="Close">x</button>
      </header>
      <div class="modal-body">
        <div class="modal-grid">
          <section class="modal-section full">
            <h3 class="section-title">Vendor profile</h3>
            <div class="modal-grid">
              ${inputField("name", "Vendor name", "text", vendor.name, true)}
              ${selectField("category", "Category", CATEGORIES, vendor.category)}
              ${inputField("contactPerson", "Contact person", "text", vendor.contactPerson)}
              ${inputField("phone", "Phone", "text", vendor.phone)}
              ${inputField("email", "Email", "email", vendor.email)}
              ${inputField("instagram", "Instagram", "text", vendor.instagram)}
              ${inputField("website", "Website", "text", vendor.website)}
              ${inputField("address", "Address", "text", vendor.address)}
            </div>
          </section>
          <section class="modal-section full">
            <h3 class="section-title">Package and payment</h3>
            <div class="modal-grid">
              ${inputField("packageName", "Package name", "text", vendor.packageName)}
              ${inputField("quotedPrice", "Quoted price", "number", vendor.quotedPrice)}
              ${inputField("finalPrice", "Final price", "number", vendor.finalPrice)}
              ${inputField("depositPaid", "Deposit paid", "number", vendor.depositPaid)}
              ${inputField("paymentDueDate", "Payment due date", "date", vendor.paymentDueDate)}
              ${selectField("contractStatus", "Contract status", CONTRACT_STATUSES, vendor.contractStatus)}
              ${selectField("vendorStatus", "Vendor status", VENDOR_STATUSES, vendor.vendorStatus)}
              ${inputField("rating", "Rating", "number", vendor.rating)}
              <label class="field full">
                <span>Notes</span>
                <textarea name="notes" rows="4">${escapeHtml(vendor.notes)}</textarea>
              </label>
            </div>
          </section>
        </div>
      </div>
      <footer class="modal-footer">
        <span class="muted">${existing ? "Changes update the vendor tracker." : "New vendor appears in table, payment view, and comparison cards."}</span>
        <div class="inline-actions">
          <button class="secondary-btn" type="button" data-close-modal>Cancel</button>
          <button class="primary-btn" type="submit">Save Vendor</button>
        </div>
      </footer>
    </form>
  `;
  $("#modalLayer").classList.add("is-open");
  $("#modalLayer").setAttribute("aria-hidden", "false");
  $$("[data-close-modal]", $("#modalLayer")).forEach((button) => button.addEventListener("click", closeModal));
  $("#modalLayer").addEventListener("click", closeOnLayerClick);
  $("#vendorForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const finalPrice = numberValue(data.get("finalPrice"));
    const depositPaid = numberValue(data.get("depositPaid"));
    const updated = {
      ...vendor,
      name: stringValue(data.get("name")),
      category: stringValue(data.get("category")),
      contactPerson: stringValue(data.get("contactPerson")),
      phone: stringValue(data.get("phone")),
      email: stringValue(data.get("email")),
      instagram: stringValue(data.get("instagram")),
      website: stringValue(data.get("website")),
      address: stringValue(data.get("address")),
      packageName: stringValue(data.get("packageName")),
      quotedPrice: numberValue(data.get("quotedPrice")),
      finalPrice,
      depositPaid,
      remainingPayment: Math.max(0, finalPrice - depositPaid),
      paymentDueDate: stringValue(data.get("paymentDueDate")),
      contractStatus: stringValue(data.get("contractStatus")),
      vendorStatus: stringValue(data.get("vendorStatus")),
      rating: clamp(numberValue(data.get("rating")), 1, 5),
      notes: stringValue(data.get("notes")),
      updatedAt: new Date().toISOString(),
    };
    const index = workspace.vendors.findIndex((item) => item.id === vendor.id);
    if (index >= 0) workspace.vendors[index] = updated;
    else workspace.vendors.push(updated);
    addGlobalActivity(`${updated.name} vendor details saved.`);
    saveStore();
    closeModal();
    renderVendors();
    toast("Vendor saved.");
  });
}

function deleteVendor(vendorId) {
  const workspace = activeWorkspace();
  const vendor = workspace.vendors.find((item) => item.id === vendorId);
  if (!vendor || !window.confirm(`Delete ${vendor.name}?`)) return;
  workspace.vendors = workspace.vendors.filter((item) => item.id !== vendorId);
  addGlobalActivity(`${vendor.name} removed from vendor tracker.`);
  saveStore();
  renderVendors();
}

function renderGuests() {
  const workspace = activeWorkspace();
  const metrics = getMetrics(workspace);
  const filtered = workspace.guests.filter((guest) => {
    const haystack = [guest.name, guest.phone, guest.email, guest.tableNumber, guest.notes].join(" ").toLowerCase();
    return (
      (!guestFilters.search || haystack.includes(guestFilters.search.toLowerCase())) &&
      (guestFilters.side === "All" || guest.side === guestFilters.side) &&
      (guestFilters.group === "All" || guest.guestGroup === guestFilters.group) &&
      (guestFilters.rsvp === "All" || guest.rsvpStatus === guestFilters.rsvp)
    );
  });

  $("#viewRoot").innerHTML = `
    <div class="guest-summary-grid">
      ${metricCard("Guests", workspace.guests.length, "span-3")}
      ${metricCard("Invited pax", metrics.invitedPax, "span-3")}
      ${metricCard("Attending pax", metrics.attendingPax, "span-3")}
      ${metricCard("RSVP responded", `${metrics.rsvpRate}%`, "span-3")}

      <section class="toolbar span-12">
        <label class="field">
          <span>Search guest</span>
          <input id="guestSearch" placeholder="Search guest, table, phone..." value="${escapeAttr(guestFilters.search)}" />
        </label>
        <label class="field">
          <span>Side</span>
          <select id="guestSide">${optionList(["All", ...GUEST_SIDES], guestFilters.side)}</select>
        </label>
        <label class="field">
          <span>Group</span>
          <select id="guestGroup">${optionList(["All", ...GUEST_GROUPS], guestFilters.group)}</select>
        </label>
        <label class="field">
          <span>RSVP</span>
          <select id="guestRsvp">${optionList(["All", ...RSVP_STATUSES], guestFilters.rsvp)}</select>
        </label>
        <div class="toolbar-actions">
          <button class="secondary-btn" id="importGuests" type="button">Import CSV</button>
          <button class="secondary-btn" id="exportGuests" type="button">Export CSV</button>
          <button class="primary-btn" id="addGuest" type="button">Add Guest</button>
        </div>
      </section>

      <section class="table-wrap span-12">
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Guest</th>
                <th>Side</th>
                <th>Group</th>
                <th>Invitation</th>
                <th>RSVP</th>
                <th>Pax</th>
                <th>Meal</th>
                <th>Table</th>
                <th>Gift</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((guest) => guestRow(guest)).join("") || emptyTableRow("No guests match these filters.", 10)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  $("#guestSearch").addEventListener("input", (event) => {
    guestFilters.search = event.target.value;
    renderGuests();
  });
  $("#guestSide").addEventListener("change", (event) => {
    guestFilters.side = event.target.value;
    renderGuests();
  });
  $("#guestGroup").addEventListener("change", (event) => {
    guestFilters.group = event.target.value;
    renderGuests();
  });
  $("#guestRsvp").addEventListener("change", (event) => {
    guestFilters.rsvp = event.target.value;
    renderGuests();
  });
  $("#addGuest").addEventListener("click", () => openGuestModal());
  $("#exportGuests").addEventListener("click", exportGuestsCsv);
  $("#importGuests").addEventListener("click", () => $("#csvImportInput").click());
  $$("[data-edit-guest]").forEach((button) => button.addEventListener("click", () => openGuestModal(button.dataset.editGuest)));
  $$("[data-delete-guest]").forEach((button) => button.addEventListener("click", () => deleteGuest(button.dataset.deleteGuest)));
}

function guestRow(guest) {
  return `
    <tr>
      <td><strong>${escapeHtml(guest.name)}</strong><br /><small>${escapeHtml(guest.phone)} ${escapeHtml(guest.email)}</small></td>
      <td>${escapeHtml(guest.side)}</td>
      <td>${escapeHtml(guest.guestGroup)}</td>
      <td><span class="status-pill">${escapeHtml(guest.invitationStatus)}</span></td>
      <td><span class="status-pill">${escapeHtml(guest.rsvpStatus)}</span></td>
      <td>${guest.paxCount}</td>
      <td>${escapeHtml(guest.mealPreference)}</td>
      <td>${escapeHtml(guest.tableNumber || "-")}</td>
      <td>${guest.giftReceived ? "Yes" : "No"}</td>
      <td class="table-actions">
        <button class="mini-btn" data-edit-guest="${guest.id}" type="button">Edit</button>
        <button class="mini-btn" data-delete-guest="${guest.id}" type="button">Delete</button>
      </td>
    </tr>
  `;
}

function openGuestModal(guestId) {
  const workspace = activeWorkspace();
  const existing = workspace.guests.find((guest) => guest.id === guestId);
  const guest =
    existing ||
    {
      id: randomId(),
      weddingProfileId: workspace.profile.id,
      name: "",
      phone: "",
      email: "",
      side: "Bride",
      guestGroup: "Family",
      invitationStatus: "Not Sent",
      rsvpStatus: "Not Responded",
      paxCount: 1,
      mealPreference: "Regular",
      tableNumber: "",
      giftReceived: false,
      notes: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

  $("#modalLayer").innerHTML = `
    <form class="modal" id="guestForm">
      <header class="modal-header">
        <div>
          <p class="panel-label">${existing ? "Edit guest" : "New guest"}</p>
          <h2>${escapeHtml(guest.name || "Guest details")}</h2>
        </div>
        <button class="icon-btn" type="button" data-close-modal title="Close">x</button>
      </header>
      <div class="modal-body">
        <div class="modal-grid">
          ${inputField("name", "Guest name", "text", guest.name, true)}
          ${inputField("phone", "Phone number", "text", guest.phone)}
          ${inputField("email", "Email", "email", guest.email)}
          ${selectField("side", "Side", GUEST_SIDES, guest.side)}
          ${selectField("guestGroup", "Group", GUEST_GROUPS, guest.guestGroup)}
          ${selectField("invitationStatus", "Invitation status", INVITATION_STATUSES, guest.invitationStatus)}
          ${selectField("rsvpStatus", "RSVP status", RSVP_STATUSES, guest.rsvpStatus)}
          ${inputField("paxCount", "Pax count", "number", guest.paxCount)}
          ${inputField("mealPreference", "Meal preference", "text", guest.mealPreference)}
          ${inputField("tableNumber", "Table number", "text", guest.tableNumber)}
          <label class="field checkbox-field">
            <input name="giftReceived" type="checkbox" ${guest.giftReceived ? "checked" : ""} />
            <span>Gift received</span>
          </label>
          <label class="field full">
            <span>Notes</span>
            <textarea name="notes" rows="4">${escapeHtml(guest.notes)}</textarea>
          </label>
        </div>
      </div>
      <footer class="modal-footer">
        <span class="muted">Guest records feed RSVP, pax, parent view, and seating summaries.</span>
        <div class="inline-actions">
          <button class="secondary-btn" type="button" data-close-modal>Cancel</button>
          <button class="primary-btn" type="submit">Save Guest</button>
        </div>
      </footer>
    </form>
  `;
  $("#modalLayer").classList.add("is-open");
  $("#modalLayer").setAttribute("aria-hidden", "false");
  $$("[data-close-modal]", $("#modalLayer")).forEach((button) => button.addEventListener("click", closeModal));
  $("#modalLayer").addEventListener("click", closeOnLayerClick);
  $("#guestForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const updated = {
      ...guest,
      name: stringValue(data.get("name")),
      phone: stringValue(data.get("phone")),
      email: stringValue(data.get("email")),
      side: stringValue(data.get("side")),
      guestGroup: stringValue(data.get("guestGroup")),
      invitationStatus: stringValue(data.get("invitationStatus")),
      rsvpStatus: stringValue(data.get("rsvpStatus")),
      paxCount: Math.max(0, numberValue(data.get("paxCount"))),
      mealPreference: stringValue(data.get("mealPreference")),
      tableNumber: stringValue(data.get("tableNumber")),
      giftReceived: data.get("giftReceived") === "on",
      notes: stringValue(data.get("notes")),
      updatedAt: new Date().toISOString(),
    };
    const index = workspace.guests.findIndex((item) => item.id === guest.id);
    if (index >= 0) workspace.guests[index] = updated;
    else workspace.guests.push(updated);
    addGlobalActivity(`${updated.name} guest record saved.`);
    saveStore();
    closeModal();
    renderGuests();
    toast("Guest saved.");
  });
}

function deleteGuest(guestId) {
  const workspace = activeWorkspace();
  const guest = workspace.guests.find((item) => item.id === guestId);
  if (!guest || !window.confirm(`Delete ${guest.name}?`)) return;
  workspace.guests = workspace.guests.filter((item) => item.id !== guestId);
  addGlobalActivity(`${guest.name} removed from guest list.`);
  saveStore();
  renderGuests();
}

function exportGuestsCsv() {
  const workspace = activeWorkspace();
  const headers = ["name", "phone", "email", "side", "group", "invitationStatus", "rsvpStatus", "paxCount", "mealPreference", "tableNumber", "giftReceived", "notes"];
  const rows = workspace.guests.map((guest) => [
    guest.name,
    guest.phone,
    guest.email,
    guest.side,
    guest.guestGroup,
    guest.invitationStatus,
    guest.rsvpStatus,
    guest.paxCount,
    guest.mealPreference,
    guest.tableNumber,
    guest.giftReceived ? "Yes" : "No",
    guest.notes,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "digitalis-guests.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function handleGuestCsvImport(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const workspace = activeWorkspace();
    const rows = parseCsv(String(reader.result || ""));
    const [headers, ...dataRows] = rows;
    const imported = dataRows
      .filter((row) => row.some(Boolean))
      .map((row) => {
        const record = Object.fromEntries(headers.map((header, index) => [header.trim(), row[index] || ""]));
        return {
          id: randomId(),
          weddingProfileId: workspace.profile.id,
          name: record.name || record.Guest || record.guest || "Imported guest",
          phone: record.phone || "",
          email: record.email || "",
          side: normalizeOption(record.side, GUEST_SIDES, "Bride"),
          guestGroup: normalizeOption(record.group || record.guestGroup, GUEST_GROUPS, "Other"),
          invitationStatus: normalizeOption(record.invitationStatus, INVITATION_STATUSES, "Not Sent"),
          rsvpStatus: normalizeOption(record.rsvpStatus, RSVP_STATUSES, "Not Responded"),
          paxCount: numberValue(record.paxCount) || 1,
          mealPreference: record.mealPreference || "",
          tableNumber: record.tableNumber || "",
          giftReceived: String(record.giftReceived || "").toLowerCase() === "yes",
          notes: record.notes || "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });
    workspace.guests.push(...imported);
    addGlobalActivity(`${imported.length} guests imported from CSV.`);
    saveStore();
    event.target.value = "";
    renderGuests();
    toast(`${imported.length} guests imported.`);
  };
  reader.readAsText(file);
}

function renderCalendar() {
  const workspace = activeWorkspace();
  const calendarItems = getCalendarItems(workspace);
  const monthStart = new Date(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth(), 1);
  const start = new Date(monthStart);
  start.setDate(start.getDate() - start.getDay());
  const days = Array.from({ length: 42 }, (_, index) => addDays(start, index));
  const stages = getTimelineStages(workspace);

  $("#viewRoot").innerHTML = `
    <div class="calendar-layout">
      <section class="calendar-panel span-8">
        <div class="panel-header">
          <div>
            <p class="panel-label">Monthly calendar</p>
            <h2>${currentCalendarDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
          </div>
          <div class="inline-actions">
            <button class="mini-btn" id="prevMonth" type="button">Previous</button>
            <button class="mini-btn" id="thisMonth" type="button">Today</button>
            <button class="mini-btn" id="nextMonth" type="button">Next</button>
          </div>
        </div>
        <div class="calendar-grid">
          ${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => `<div class="calendar-day-name">${day}</div>`).join("")}
          ${days.map((day) => renderCalendarDay(day, calendarItems, currentCalendarDate.getMonth())).join("")}
        </div>
      </section>

      <section class="panel span-4">
        <div class="panel-header">
          <div>
            <p class="panel-label">Timeline by countdown</p>
            <h2>Wedding stages</h2>
          </div>
        </div>
        <div class="recommendation-list">
          ${stages.map((stage) => timelineStage(stage)).join("")}
        </div>
      </section>

      <section class="table-wrap span-12">
        <div class="panel-header" style="padding:16px 16px 0">
          <div>
            <p class="panel-label">All dated items</p>
            <h2>Tasks, payments, vendor deadlines</h2>
          </div>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Item</th>
                <th>Type</th>
                <th>Owner</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${calendarItems
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(0, 30)
                .map(
                  (item) => `
                    <tr>
                      <td>${formatDate(item.date)}</td>
                      <td><strong>${escapeHtml(item.title)}</strong></td>
                      <td>${escapeHtml(item.type)}</td>
                      <td>${escapeHtml(item.owner || "Both")}</td>
                      <td><span class="status-pill">${escapeHtml(item.status || "")}</span></td>
                    </tr>
                  `,
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
  $("#prevMonth").addEventListener("click", () => {
    currentCalendarDate = addMonths(currentCalendarDate, -1);
    renderCalendar();
  });
  $("#nextMonth").addEventListener("click", () => {
    currentCalendarDate = addMonths(currentCalendarDate, 1);
    renderCalendar();
  });
  $("#thisMonth").addEventListener("click", () => {
    currentCalendarDate = new Date();
    renderCalendar();
  });
}

function renderCalendarDay(day, items, activeMonth) {
  const dayIso = isoDate(day);
  const dayItems = items.filter((item) => item.date === dayIso).slice(0, 3);
  return `
    <div class="calendar-day ${day.getMonth() === activeMonth ? "" : "is-muted"}">
      <div class="calendar-date">${day.getDate()}</div>
      <div class="calendar-items">
        ${dayItems.map((item) => `<span class="calendar-item ${item.type === "Payment" ? "payment" : ""}" title="${escapeAttr(item.title)}">${escapeHtml(item.title)}</span>`).join("")}
      </div>
    </div>
  `;
}

function timelineStage(stage) {
  return `
    <div class="timeline-stage">
      <strong>${escapeHtml(stage.label)}</strong>
      <span>${stage.count} open tasks<br /><small class="table-note">${escapeHtml(stage.focus)}</small></span>
    </div>
  `;
}

function renderParentView() {
  const workspace = activeWorkspace();
  const brideGuests = workspace.guests.filter((guest) => guest.side === "Bride");
  const groomGuests = workspace.guests.filter((guest) => guest.side === "Groom");
  const decisions = workspace.cards.filter((card) => card.status === "Needs Decision" || card.tags.includes("Need Family Approval")).slice(0, 8);
  const weddingDay = workspace.cards.filter((card) => ["Wedding Day Rundown", "Guest List", "Catering"].includes(card.category)).slice(0, 8);

  $("#viewRoot").innerHTML = `
    <div class="parent-layout">
      ${metricCard("Bride side pax", sum(brideGuests, "paxCount"), "span-3")}
      ${metricCard("Groom side pax", sum(groomGuests, "paxCount"), "span-3")}
      ${metricCard("Family decisions", decisions.length, "span-3")}
      ${metricCard("VIP tables", workspace.guests.filter((guest) => String(guest.tableNumber).toUpperCase().includes("VIP")).length, "span-3")}

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Guest list by family side</p>
            <h2>Bride family</h2>
          </div>
        </div>
        <ul class="mini-list">
          ${brideGuests.slice(0, 8).map((guest) => `<li><span>${escapeHtml(guest.name)}</span><strong>${guest.paxCount} pax</strong></li>`).join("") || `<li><span>No bride-side guests yet</span></li>`}
        </ul>
      </section>

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Guest list by family side</p>
            <h2>Groom family</h2>
          </div>
        </div>
        <ul class="mini-list">
          ${groomGuests.slice(0, 8).map((guest) => `<li><span>${escapeHtml(guest.name)}</span><strong>${guest.paxCount} pax</strong></li>`).join("") || `<li><span>No groom-side guests yet</span></li>`}
        </ul>
      </section>

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Important decisions needed</p>
            <h2>Family approval queue</h2>
          </div>
        </div>
        <ul class="timeline-list">
          ${decisions.map((card) => deadlineItem({ title: card.title, type: card.category, owner: card.decisionMaker, date: card.dueDate })).join("") || `<li><span>No pending family decisions</span><small>Nice and calm.</small></li>`}
        </ul>
      </section>

      <section class="panel span-6">
        <div class="panel-header">
          <div>
            <p class="panel-label">Wedding day schedule</p>
            <h2>Key family-facing items</h2>
          </div>
        </div>
        <ul class="timeline-list">
          ${weddingDay.map((card) => deadlineItem({ title: card.title, type: card.status, owner: card.assignedTo, date: card.dueDate })).join("")}
        </ul>
      </section>
    </div>
  `;
}

function renderWhatsApp() {
  const workspace = activeWorkspace();
  const recommendations = getRecommendations(workspace, getMetrics(workspace));
  const payment = getPaymentItems(workspace)[0];
  const rsvpGuests = workspace.guests.filter((guest) => guest.rsvpStatus === "Not Responded").slice(0, 3);
  const vendor = workspace.vendors.find((item) => ["Negotiating", "Shortlisted", "Contacted"].includes(item.vendorStatus)) || workspace.vendors[0];
  const templates = [
    {
      title: "Vendor payment reminder",
      body: payment
        ? `Hi ${payment.vendor || "Vendor"}, kami mau konfirmasi pembayaran untuk ${payment.title}. Sisa pembayaran ${formatCurrency(payment.remaining)} dengan jatuh tempo ${formatDate(payment.dueDate)}. Mohon info invoice dan rekening pembayaran ya. Terima kasih.`
        : "Hi Vendor, kami mau konfirmasi jadwal pembayaran berikutnya. Mohon kirim invoice dan detail rekening pembayaran ya. Terima kasih.",
    },
    {
      title: "RSVP reminder",
      body: `Hi, kami mau reminder RSVP untuk acara pernikahan ${workspace.profile.brideName} dan ${workspace.profile.groomName} pada ${formatDate(workspace.profile.weddingDate)}. Mohon konfirmasi kehadiran dan jumlah pax ya. Terima kasih.`,
    },
    {
      title: "Partner task reminder",
      body: recommendations[0]
        ? `Reminder Digitalis: ${recommendations[0].title}. ${recommendations[0].reason}. Yuk kita bereskan hari ini supaya persiapan tetap on track.`
        : "Reminder Digitalis: yuk cek board hari ini dan selesaikan task yang paling dekat deadline-nya.",
    },
    {
      title: "Vendor follow-up",
      body: vendor
        ? `Hi ${vendor.contactPerson || vendor.name}, kami follow up untuk paket ${vendor.packageName || vendor.category}. Mohon update quotation, availability, dan next step kontraknya ya. Terima kasih.`
        : "Hi Vendor, kami follow up quotation dan availability untuk tanggal wedding kami. Mohon update next step-nya ya. Terima kasih.",
    },
    {
      title: "Family guest list reminder",
      body: `Hi keluarga, boleh bantu final check list tamu? Saat ini masih ada ${rsvpGuests.length} tamu yang belum respon di contoh data. Mohon kirim nama final, nomor WhatsApp, dan jumlah pax supaya undangan bisa dirapikan.`,
    },
  ];

  $("#viewRoot").innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <div>
          <p class="panel-label">Indonesia-ready reminders</p>
          <h2>Copyable WhatsApp templates</h2>
        </div>
      </div>
      <div class="whatsapp-grid">
        ${templates
          .map(
            (template, index) => `
              <article class="message-card">
                <h3>${escapeHtml(template.title)}</h3>
                <textarea id="waTemplate${index}" data-template-index="${index}"></textarea>
                <button class="secondary-btn" data-copy-template="waTemplate${index}" type="button">Copy Message</button>
              </article>
            `,
          )
          .join("")}
      </div>
    </section>
  `;
  templates.forEach((template, index) => {
    $(`#waTemplate${index}`).value = template.body;
  });
  $$("[data-copy-template]").forEach((button) => {
    button.addEventListener("click", async () => {
      const text = $(`#${button.dataset.copyTemplate}`).value;
      await navigator.clipboard.writeText(text);
      toast("WhatsApp message copied.");
    });
  });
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

function countPendingInbox(workspace) {
  return (workspace.inbox || []).reduce(
    (total, item) => total + item.suggestions.filter((suggestion) => suggestion.status !== "Applied").length,
    0,
  );
}

function getMissingInfoItems(workspace) {
  const items = [];
  workspace.vendors.forEach((vendor) => {
    if ((vendor.finalPrice || vendor.quotedPrice) && !vendor.paymentDueDate) {
      items.push({
        type: "Payment",
        title: `${vendor.name} has no payment due date`,
        reason: "A quote without a due date is easy to forget when family and vendors are messaging at the same time.",
        action: "Capture an invoice note or set the next payment deadline.",
      });
    }
    if (!["Contract Signed", "Confirmed", "Cancelled", "Rejected"].includes(vendor.contractStatus)) {
      items.push({
        type: "Contract",
        title: `${vendor.name} contract is ${vendor.contractStatus.toLowerCase()}`,
        reason: "Unclear contract status can hide whether the vendor is truly booked.",
        action: "Update contract status or follow up on WhatsApp.",
      });
    }
  });

  workspace.cards
    .filter((card) => ["Venue", "Catering", "Decoration", "Photography", "Videography", "Makeup & Hair"].includes(card.category))
    .forEach((card) => {
      if (!card.vendorName && card.status !== "Done") {
        items.push({
          type: "Vendor",
          title: `${card.title} has no vendor attached`,
          reason: "Vendor-related tasks become hard to track when the task is not connected to a vendor.",
          action: "Paste a vendor quote or add a vendor name to the card.",
        });
      }
      if ((card.finalCost || card.quotationAmount) && !card.paymentDueDate && card.paymentStatus !== "Fully Paid") {
        items.push({
          type: "Payment",
          title: `${card.title} has cost but no payment deadline`,
          reason: "The budget is visible, but Digitalis cannot remind you without a due date.",
          action: "Capture an invoice, receipt, or payment due note.",
        });
      }
    });

  const noRsvpGuests = workspace.guests.filter((guest) => guest.rsvpStatus === "Not Responded");
  if (noRsvpGuests.length) {
    items.push({
      type: "RSVP",
      title: `${noRsvpGuests.length} guest${noRsvpGuests.length > 1 ? "s" : ""} still need RSVP`,
      reason: "Unconfirmed pax affects catering, seating, invitation reminders, and family expectations.",
      action: "Send the RSVP WhatsApp template or import updated responses.",
    });
  }

  return items.slice(0, 12);
}

function getMetrics(workspace) {
  const today = startOfToday();
  const cards = workspace.cards;
  const totalTasks = cards.length;
  const completedTasks = cards.filter((card) => card.status === "Done").length;
  const overdueTasks = cards.filter((card) => card.dueDate && new Date(card.dueDate) < today && card.status !== "Done").length;
  const estimatedTotal = totalMaxByCategory(cards, (card) => numberValue(card.estimatedBudget));
  const cardCommitted = cards.reduce((total, card) => total + numberValue(card.finalCost), 0);
  const vendorFinalTotal = sum(workspace.vendors, "finalPrice");
  const vendorQuotedTotal = sum(workspace.vendors, "quotedPrice");
  const finalCommitted = Math.max(cardCommitted, vendorFinalTotal);
  const amountPaid = Math.max(sum(cards, "amountPaid"), sum(workspace.vendors, "depositPaid"));
  const remainingPayment = Math.max(0, finalCommitted - amountPaid);
  const remainingBudget = workspace.profile.totalBudget - finalCommitted;
  const budgetUsage = workspace.profile.totalBudget ? Math.round((finalCommitted / workspace.profile.totalBudget) * 100) : 0;
  const overBudgetAmount = Math.max(0, finalCommitted - workspace.profile.totalBudget);
  const totalVendors = workspace.vendors.length;
  const confirmedVendors = workspace.vendors.filter((vendor) => ["Booked", "Confirmed"].includes(vendor.vendorStatus) || ["Contract Signed", "Confirmed"].includes(vendor.contractStatus)).length;
  const vendorConfirmationRate = totalVendors ? Math.round((confirmedVendors / totalVendors) * 100) : 0;
  const invitedPax = sum(workspace.guests, "paxCount");
  const attendingPax = workspace.guests.filter((guest) => guest.rsvpStatus === "Attending").reduce((total, guest) => total + numberValue(guest.paxCount), 0);
  const respondedGuests = workspace.guests.filter((guest) => guest.rsvpStatus !== "Not Responded").length;
  const rsvpRate = workspace.guests.length ? Math.round((respondedGuests / workspace.guests.length) * 100) : 0;
  const paymentsDueSoon = getPaymentItems(workspace).filter((item) => {
    const due = new Date(item.dueDate);
    return due >= today && due <= addDays(today, 30) && item.remaining > 0;
  }).length;
  const daysUntilWedding = Math.max(0, Math.ceil((new Date(workspace.profile.weddingDate) - today) / 86400000));
  const missingDocuments = cards.filter((card) => card.category === "Legal Documents" && card.status !== "Done").length;
  const budgetPenalty = Math.max(0, budgetUsage - 100);
  const healthScore = clamp(
    100 - overdueTasks * 5 - paymentsDueSoon * 4 - (100 - vendorConfirmationRate) * 0.12 - (100 - rsvpRate) * 0.1 - missingDocuments * 3 - budgetPenalty,
    0,
    100,
  );
  const roundedHealth = Math.round(healthScore);
  const healthLabel = roundedHealth >= 90 ? "On Track" : roundedHealth >= 70 ? "Needs Attention" : roundedHealth >= 50 ? "At Risk" : "Critical";
  const healthCopy =
    roundedHealth >= 90
      ? "Your workspace is in strong shape. Keep payments and family decisions moving."
      : roundedHealth >= 70
        ? "You are progressing well, but a few deadlines, payments, or vendor decisions need attention."
        : roundedHealth >= 50
          ? "Several wedding planning areas need follow-up. Focus on overdue tasks and payment visibility."
          : "The plan needs immediate cleanup. Start with urgent tasks, unpaid vendors, and legal documents.";

  return {
    totalTasks,
    completedTasks,
    overdueTasks,
    estimatedTotal,
    finalCommitted,
    amountPaid,
    remainingPayment,
    remainingBudget,
    budgetUsage,
    overBudgetAmount,
    isOverBudget: finalCommitted > workspace.profile.totalBudget,
    vendorQuotedTotal,
    vendorFinalTotal,
    totalVendors,
    confirmedVendors,
    vendorConfirmationRate,
    invitedPax,
    attendingPax,
    rsvpRate,
    paymentsDueSoon,
    daysUntilWedding,
    missingDocuments,
    healthScore: roundedHealth,
    healthLabel,
    healthCopy,
  };
}

function getRecommendations(workspace, metrics) {
  const recommendations = [];
  const overdue = workspace.cards.filter((card) => card.dueDate && new Date(card.dueDate) < startOfToday() && card.status !== "Done");
  const dueSoon = getUpcomingItems(workspace).slice(0, 4);
  const unpaid = getPaymentItems(workspace).filter((item) => item.remaining > 0).slice(0, 3);
  const unconfirmedVendor = workspace.vendors.find((vendor) => !["Booked", "Confirmed"].includes(vendor.vendorStatus));
  const undecided = workspace.cards.find((card) => card.status === "Needs Decision");
  const legal = workspace.cards.find((card) => card.category === "Legal Documents" && card.status !== "Done");
  const rsvpPending = workspace.guests.filter((guest) => guest.rsvpStatus === "Not Responded").length;

  if (overdue.length) recommendations.push({ title: `Clear ${overdue.length} overdue task${overdue.length > 1 ? "s" : ""}.`, reason: overdue[0].title });
  if (unpaid.length) recommendations.push({ title: `${unpaid.length} vendor payment${unpaid.length > 1 ? "s are" : " is"} visible.`, reason: `${unpaid[0].title} has ${formatCurrency(unpaid[0].remaining)} remaining.` });
  if (unconfirmedVendor) recommendations.push({ title: `Follow up ${unconfirmedVendor.name}.`, reason: `${unconfirmedVendor.category} is still ${unconfirmedVendor.vendorStatus.toLowerCase()}.` });
  if (undecided) recommendations.push({ title: "Resolve one family or partner decision.", reason: `${undecided.title} is waiting for ${undecided.decisionMaker || "a decision maker"}.` });
  if (metrics.isOverBudget) recommendations.push({ title: "Review budget overruns.", reason: `You are ${formatCurrency(metrics.overBudgetAmount)} above the planned budget.` });
  if (rsvpPending) recommendations.push({ title: `Send RSVP reminders to ${rsvpPending} guest${rsvpPending > 1 ? "s" : ""}.`, reason: "RSVP progress improves catering and seating accuracy." });
  if (legal) recommendations.push({ title: "Check legal document deadlines.", reason: `${legal.title} is not complete yet.` });
  if (dueSoon.length) recommendations.push({ title: `Prepare for ${dueSoon[0].title}.`, reason: `Due ${formatDate(dueSoon[0].date)}.` });

  return recommendations.slice(0, 5);
}

function getUpcomingItems(workspace) {
  const todayIso = isoDate(startOfToday());
  return workspace.cards
    .filter((card) => card.dueDate && card.dueDate >= todayIso && card.status !== "Done")
    .map((card) => ({
      title: card.title,
      date: card.dueDate,
      type: card.category,
      owner: card.assignedTo,
      status: card.status,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function getPaymentItems(workspace) {
  const fromCards = workspace.cards
    .filter((card) => card.paymentDueDate && (card.finalCost || card.amountPaid || card.paymentStatus !== "Not Started"))
    .map((card) => {
      const finalCost = numberValue(card.finalCost) || numberValue(card.quotationAmount) || numberValue(card.estimatedBudget);
      const amountPaid = numberValue(card.amountPaid);
      return {
        title: card.title,
        category: card.category,
        vendor: card.vendorName,
        status: card.paymentStatus,
        dueDate: card.paymentDueDate || card.dueDate || "",
        finalCost,
        amountPaid,
        remaining: Math.max(0, finalCost - amountPaid),
      };
    });
  const fromVendors = workspace.vendors.map((vendor) => ({
    title: vendor.name,
    category: vendor.category,
    vendor: vendor.contactPerson,
    status: vendor.contractStatus,
    dueDate: vendor.paymentDueDate || "",
    finalCost: numberValue(vendor.finalPrice) || numberValue(vendor.quotedPrice),
    amountPaid: numberValue(vendor.depositPaid),
    remaining: Math.max(0, (numberValue(vendor.finalPrice) || numberValue(vendor.quotedPrice)) - numberValue(vendor.depositPaid)),
  }));
  return [...fromCards, ...fromVendors].filter((item) => item.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

function getCalendarItems(workspace) {
  const taskItems = workspace.cards.flatMap((card) => {
    const rows = [];
    if (card.dueDate) rows.push({ title: card.title, date: card.dueDate, type: "Task", owner: card.assignedTo, status: card.status });
    if (card.paymentDueDate) rows.push({ title: `${card.title} payment`, date: card.paymentDueDate, type: "Payment", owner: card.assignedTo, status: card.paymentStatus });
    if (card.reminderDate) rows.push({ title: `${card.title} reminder`, date: card.reminderDate, type: "Reminder", owner: card.assignedTo, status: card.reminderFrequency });
    return rows;
  });
  const vendorItems = workspace.vendors
    .filter((vendor) => vendor.paymentDueDate)
    .map((vendor) => ({ title: `${vendor.name} payment`, date: vendor.paymentDueDate, type: "Payment", owner: vendor.contactPerson, status: vendor.contractStatus }));
  return [...taskItems, ...vendorItems];
}

function getTimelineStages(workspace) {
  const labels = [
    ["12 months", "Big decisions: venue, budget, rough guest count"],
    ["9 months", "Vendor shortlists and major bookings"],
    ["6 months", "Legal documents, attire, invitations"],
    ["3 months", "Menu, decoration, RSVP launch"],
    ["1 month", "Payments, seating, final confirmations"],
    ["Wedding week", "Rundown, vendor call sheet, emergency kit"],
    ["Wedding day", "Execution and family coordination"],
  ];
  return labels.map(([label, focus]) => ({
    label,
    focus,
    count: workspace.cards.filter((card) => card.weddingDateRelation === label || card.weddingDateRelation.includes(label)).length,
  }));
}

function totalsByCategory(workspace) {
  const totals = new Map();
  workspace.cards.forEach((card) => {
    const value = numberValue(card.finalCost) || numberValue(card.quotationAmount) || numberValue(card.estimatedBudget);
    totals.set(card.category, Math.max(totals.get(card.category) || 0, value));
  });
  workspace.vendors.forEach((vendor) => {
    const value = numberValue(vendor.finalPrice) || numberValue(vendor.quotedPrice);
    totals.set(vendor.category, Math.max(totals.get(vendor.category) || 0, value));
  });
  const totalBudget = workspace.profile.totalBudget || 1;
  return Array.from(totals, ([category, total]) => ({
    category,
    total,
    percent: Math.round((total / totalBudget) * 100),
  }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);
}

function totalMaxByCategory(cards, getValue) {
  const totals = new Map();
  cards.forEach((card) => {
    totals.set(card.category, Math.max(totals.get(card.category) || 0, getValue(card)));
  });
  return Array.from(totals.values()).reduce((total, value) => total + value, 0);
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

function defaultBudgetForCategory(category, totalBudget) {
  const weights = {
    Venue: 0.28,
    Catering: 0.3,
    Decoration: 0.16,
    Photography: 0.08,
    Videography: 0.05,
    Invitation: 0.025,
    "Guest List": 0,
    "Legal Documents": 0.01,
    Attire: 0.07,
    "Wedding Day Rundown": 0.015,
  };
  const estimated = Math.round((totalBudget * (weights[category] || 0.025)) / 5);
  return {
    estimated,
    quotation: estimated ? Math.round(estimated * 1.08) : 0,
    costCategory: ["Guest List", "Legal Documents"].includes(category) ? "Variable Cost" : "Fixed Cost",
  };
}

function defaultTagsForCard(priority, category) {
  const tags = [];
  if (priority === "Urgent") tags.push("Urgent");
  if (["Venue", "Catering", "Decoration"].includes(category)) tags.push("Need Family Approval");
  if (["Photography", "Decoration", "Catering"].includes(category)) tags.push("Need Vendor Reply");
  return tags;
}

function relationLabel(monthsBefore) {
  if (monthsBefore >= 11) return "12 months before wedding";
  if (monthsBefore >= 8) return "9 months before wedding";
  if (monthsBefore >= 5) return "6 months before wedding";
  if (monthsBefore >= 2) return "3 months before wedding";
  if (monthsBefore >= 0.75) return "1 month before wedding";
  if (monthsBefore >= 0.15) return "Wedding week";
  return "Wedding day";
}

function dateBeforeWedding(weddingDate, monthsBefore) {
  const date = new Date(weddingDate);
  if (monthsBefore < 1) return isoDate(addDays(date, -Math.round(monthsBefore * 30)));
  date.setMonth(date.getMonth() - Math.round(monthsBefore));
  return isoDate(date);
}

function detectCategory(lower) {
  const pairs = [
    ["Catering", ["catering", "food", "menu", "tasting", "pax", "buffet", "stall"]],
    ["Venue", ["venue", "ballroom", "gedung", "hotel", "layout"]],
    ["Decoration", ["decor", "decoration", "dekor", "stage", "pelaminan", "flower", "moodboard"]],
    ["Photography", ["photo", "photography", "foto", "album", "shot list"]],
    ["Videography", ["video", "videography", "sde", "cinematic"]],
    ["Makeup & Hair", ["makeup", "mua", "hair", "rias"]],
    ["Invitation", ["invitation", "undangan", "invite"]],
    ["Guest List", ["guest", "tamu", "rsvp", "table", "seating", "pax"]],
    ["Legal Documents", ["legal", "kua", "n1", "n2", "n3", "n4", "document", "dokumen"]],
    ["Attire", ["dress", "suit", "attire", "fitting", "gaun", "jas"]],
    ["Wedding Rings", ["ring", "rings", "cincin"]],
    ["Entertainment", ["band", "mc", "entertainment", "singer"]],
    ["Wedding Day Rundown", ["rundown", "call sheet", "arrival", "loading", "wedding day"]],
  ];
  const match = pairs.find(([, keywords]) => keywords.some((keyword) => lower.includes(keyword)));
  return match ? match[0] : "Other";
}

function detectAmount(lower) {
  const rupiahMatch = lower.match(/(?:rp\s*)?([0-9]+(?:[.,][0-9]+)?)\s*(jt|juta|m|million|rb|ribu)?/i);
  if (!rupiahMatch) return 0;
  const value = Number(rupiahMatch[1].replace(",", "."));
  const unit = rupiahMatch[2] || "";
  if (!Number.isFinite(value)) return 0;
  if (["jt", "juta", "m", "million"].includes(unit)) return Math.round(value * 1000000);
  if (["rb", "ribu"].includes(unit)) return Math.round(value * 1000);
  return Math.round(value);
}

function detectPaymentAmount(lower) {
  const paymentMatch = lower.match(/(?:paid|bayar|transfer|dp|deposit)[^0-9]{0,18}([0-9]+(?:[.,][0-9]+)?)\s*(jt|juta|m|million|rb|ribu|%)?/i);
  if (!paymentMatch || paymentMatch[2] === "%") return 0;
  const value = Number(paymentMatch[1].replace(",", "."));
  const unit = paymentMatch[2] || "";
  if (!Number.isFinite(value)) return 0;
  if (["jt", "juta", "m", "million"].includes(unit)) return Math.round(value * 1000000);
  if (["rb", "ribu"].includes(unit)) return Math.round(value * 1000);
  return Math.round(value);
}

function detectDueDate(lower) {
  const today = startOfToday();
  if (/besok|tomorrow/.test(lower)) return isoDate(addDays(today, 1));
  if (/next week|minggu depan/.test(lower)) return isoDate(addDays(today, 7));
  const hMatch = lower.match(/h\s*-\s*(\d+)/i);
  if (hMatch) {
    const weddingDate = activeWorkspace()?.profile?.weddingDate || isoDate(addMonths(new Date(), 12));
    return isoDate(addDays(new Date(weddingDate), -Number(hMatch[1])));
  }
  const isoMatch = lower.match(/(20\d{2})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) return isoDate(new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])));
  return "";
}

function detectVendorName(text, category) {
  const cleaned = text
    .replace(/\b(sent|quote|quotation|penawaran|paket|harga|paid|bayar|transfer|dp|deposit|due|jatuh tempo)\b.*$/i, "")
    .replace(/\b(hi|halo|hello)\b/gi, "")
    .trim();
  if (cleaned && cleaned.length <= 48 && /[a-z]/i.test(cleaned)) return cleaned;
  const categoryIndex = text.toLowerCase().indexOf(category.toLowerCase());
  if (categoryIndex > 0) return text.slice(0, categoryIndex).trim().slice(0, 48);
  return "";
}

function summarizeCaptureTitle(text, category) {
  const firstSentence = text.split(/[.!?\n]/)[0].trim();
  if (firstSentence.length > 8 && firstSentence.length <= 72) return firstSentence;
  return `Review ${category.toLowerCase()} update`;
}

function sameLoose(a, b) {
  if (!a || !b) return false;
  return slugify(a) === slugify(b) || slugify(a).includes(slugify(b)) || slugify(b).includes(slugify(a));
}

function randomId() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

function numberValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function stringValue(value) {
  return String(value ?? "").trim();
}

function splitList(value) {
  return stringValue(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function sum(items, key) {
  return items.reduce((total, item) => total + numberValue(item[key]), 0);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function unique(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date, months) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isoDate(date) {
  const next = new Date(date);
  next.setHours(12, 0, 0, 0);
  return next.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

function formatRelative(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Math.round((Date.now() - date.getTime()) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${diff} days ago`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(numberValue(value));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/(^\.|\.$)/g, "");
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function normalizeOption(value, options, fallback) {
  return options.includes(value) ? value : fallback;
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
