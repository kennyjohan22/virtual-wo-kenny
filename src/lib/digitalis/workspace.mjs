import { DEFAULT_COLUMNS, WEDDING_SECTION_DEFINITIONS } from "./constants.mjs";

export function createWorkspace(profile, includeSamples, initialCapture = "") {
  const columns = DEFAULT_COLUMNS.map((name, index) => ({
    id: randomId(),
    name,
    position: index,
    isDefault: true,
    createdAt: new Date().toISOString(),
  }));
  const cards = includeSamples ? createDefaultCards(profile, columns) : [];
  const vendors = includeSamples ? createSampleVendors(profile) : [];
  const guests = includeSamples ? createSampleGuests(profile) : [];
  const sections = createDefaultWeddingSections();
  const sectionOptions = includeSamples ? createSampleSectionOptions(profile, vendors) : [];

  if (includeSamples) {
    applyDemoProgress(cards, vendors, columns);
  }

  const workspace = {
    profile,
    board: { id: randomId(), name: "Wedding Planning Board", createdAt: new Date().toISOString() },
    columns,
    cards,
    sections,
    sectionOptions,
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
    workspace.inbox.push(...createSampleInbox(profile));
  }
  if (initialCapture.trim()) {
    workspace.inbox.push(createInboxItem(initialCapture, "Onboarding", { weddingDate: profile.weddingDate }));
    workspace.activityLogs.push({
      id: randomId(),
      actionType: "Inbox capture",
      actionDescription: "Messy onboarding notes converted into assistant suggestions.",
      createdAt: new Date().toISOString(),
    });
  }
  return workspace;
}

export function createDefaultWeddingSections() {
  return WEDDING_SECTION_DEFINITIONS.map((section, index) => ({
    id: section.id,
    name: section.name,
    description: section.description,
    icon: section.icon,
    category: section.category,
    progress: 0,
    optionsCount: 0,
    openTasksCount: 0,
    notes: "",
    files: [],
    position: index,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

export function normalizeWeddingSections(workspace) {
  const existing = new Map((workspace.sections || []).map((section) => [section.id, section]));
  workspace.sections = WEDDING_SECTION_DEFINITIONS.map((definition, index) => ({
    id: definition.id,
    name: definition.name,
    description: definition.description,
    icon: definition.icon,
    category: definition.category,
    progress: 0,
    optionsCount: 0,
    openTasksCount: 0,
    notes: "",
    files: [],
    position: index,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...(existing.get(definition.id) || {}),
    name: definition.name,
    description: definition.description,
    icon: definition.icon,
    category: definition.category,
    position: index,
  }));

  workspace.sectionOptions = (workspace.sectionOptions || []).map((option) => normalizeSectionOption(option, workspace.profile));
}

export function normalizeSectionOption(option, profile = {}) {
  return {
    id: option.id || randomId(),
    sectionId: option.sectionId || "venue",
    name: option.name || "",
    contactPerson: option.contactPerson || "",
    phone: option.phone || "",
    email: option.email || "",
    website: option.website || "",
    instagram: option.instagram || "",
    address: option.address || profile.weddingCity || "",
    estimatedPrice: numberValue(option.estimatedPrice),
    finalPrice: numberValue(option.finalPrice),
    capacity: option.capacity || "",
    availabilityDate: option.availabilityDate || "",
    meetingDate: option.meetingDate || "",
    paymentDeadline: option.paymentDeadline || "",
    depositAmount: numberValue(option.depositAmount),
    status: option.status || "To Research",
    notes: option.notes || "",
    pros: Array.isArray(option.pros) ? option.pros : splitList(option.pros),
    cons: Array.isArray(option.cons) ? option.cons : splitList(option.cons),
    rating: clamp(numberValue(option.rating) || 3, 1, 5),
    decisionReason: option.decisionReason || "",
    attachments: option.attachments || [],
    createdAt: option.createdAt || new Date().toISOString(),
    updatedAt: option.updatedAt || new Date().toISOString(),
  };
}

export function createSampleSectionOptions(profile, vendors = []) {
  const vendorOptions = vendors.map((vendor) =>
    normalizeSectionOption(
      {
        id: randomId(),
        sectionId: sectionIdForCategory(vendor.category),
        name: vendor.name,
        contactPerson: vendor.contactPerson,
        phone: vendor.phone,
        email: vendor.email,
        website: vendor.website,
        instagram: vendor.instagram,
        address: vendor.address || profile.weddingCity,
        estimatedPrice: vendor.quotedPrice,
        finalPrice: vendor.finalPrice,
        paymentDeadline: vendor.paymentDueDate,
        depositAmount: vendor.depositPaid,
        status: vendor.vendorStatus === "Booked" ? "Chosen" : vendor.vendorStatus === "Rejected" ? "Rejected" : "Negotiating",
        notes: vendor.notes,
        pros: vendor.rating >= 4 ? ["Strong fit", "Good package clarity"] : ["Worth comparing"],
        cons: vendor.finalPrice ? [] : ["Final price not confirmed"],
        rating: vendor.rating,
        decisionReason: vendor.vendorStatus === "Booked" ? "Already booked in the demo workspace." : "",
        attachments: vendor.files || [],
        createdAt: vendor.createdAt,
        updatedAt: vendor.updatedAt,
      },
      profile,
    ),
  );

  return [
    ...vendorOptions,
    normalizeSectionOption(
      {
        sectionId: "venue",
        name: "Ayana Midplaza Ballroom",
        contactPerson: "Nadia",
        phone: "+628118800332",
        email: "weddings@ayana.example",
        website: "https://example.com/ayana",
        instagram: "@ayanajakarta",
        address: profile.weddingCity,
        estimatedPrice: 132000000,
        capacity: "450 pax",
        availabilityDate: isoDate(addMonths(new Date(), 9)),
        meetingDate: isoDate(addDays(new Date(), 12)),
        status: "Meeting Scheduled",
        notes: "Strong location and parking. Compare ballroom minimum spend against final guest count.",
        pros: ["Central location", "Parking is easier"],
        cons: ["Package inclusions need review"],
        rating: 4,
      },
      profile,
    ),
  ];
}

function sectionIdForCategory(category) {
  const match = WEDDING_SECTION_DEFINITIONS.find((section) => section.category === category || section.name === category);
  return match?.id || "venue";
}

export function createDemoUser() {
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

export function createDefaultCards(profile, columns) {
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

export function applyDemoProgress(cards, vendors, columns) {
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

export function createSampleVendors(profile) {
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

export function createSampleGuests(profile) {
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

export function createSampleInbox(profile = {}) {
  return [
    createInboxItem("Dewi Catering sent final quote 128jt, DP 35%, pelunasan H-14. Need food tasting date.", "WhatsApp", { weddingDate: profile.weddingDate }),
    createInboxItem("Mom added 20 bride family guests. Need check RSVP and table allocation.", "Family update", { weddingDate: profile.weddingDate }),
    createInboxItem("Paid venue DP 51.8jt to The Langham. Receipt uploaded in chat, remaining due next month.", "Payment note", { weddingDate: profile.weddingDate }),
  ];
}

export function createInboxItem(rawText, source = "Quick Capture", options = {}) {
  return {
    id: randomId(),
    rawText: rawText.trim(),
    source,
    status: "New",
    suggestions: analyzeCapture(rawText, options).map((suggestion) => ({
      id: randomId(),
      status: "Pending",
      ...suggestion,
    })),
    createdAt: new Date().toISOString(),
  };
}

export function analyzeCapture(rawText, options = {}) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const category = detectCategory(lower);
  const amount = detectAmount(lower);
  const paymentAmount = detectPaymentAmount(lower);
  const dueDate = detectDueDate(lower, options.weddingDate);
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


export function defaultBudgetForCategory(category, totalBudget) {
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

export function defaultTagsForCard(priority, category) {
  const tags = [];
  if (priority === "Urgent") tags.push("Urgent");
  if (["Venue", "Catering", "Decoration"].includes(category)) tags.push("Need Family Approval");
  if (["Photography", "Decoration", "Catering"].includes(category)) tags.push("Need Vendor Reply");
  return tags;
}

export function relationLabel(monthsBefore) {
  if (monthsBefore >= 11) return "12 months before wedding";
  if (monthsBefore >= 8) return "9 months before wedding";
  if (monthsBefore >= 5) return "6 months before wedding";
  if (monthsBefore >= 2) return "3 months before wedding";
  if (monthsBefore >= 0.75) return "1 month before wedding";
  if (monthsBefore >= 0.15) return "Wedding week";
  return "Wedding day";
}

export function dateBeforeWedding(weddingDate, monthsBefore) {
  const date = new Date(weddingDate);
  if (monthsBefore < 1) return isoDate(addDays(date, -Math.round(monthsBefore * 30)));
  date.setMonth(date.getMonth() - Math.round(monthsBefore));
  return isoDate(date);
}

export function detectCategory(lower) {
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

export function detectAmount(lower) {
  const rupiahMatch = lower.match(/(?:rp\s*)?([0-9]+(?:[.,][0-9]+)?)\s*(jt|juta|m|million|rb|ribu)?/i);
  if (!rupiahMatch) return 0;
  const value = Number(rupiahMatch[1].replace(",", "."));
  const unit = rupiahMatch[2] || "";
  if (!Number.isFinite(value)) return 0;
  if (["jt", "juta", "m", "million"].includes(unit)) return Math.round(value * 1000000);
  if (["rb", "ribu"].includes(unit)) return Math.round(value * 1000);
  return Math.round(value);
}

export function detectPaymentAmount(lower) {
  const paymentMatch = lower.match(/(?:paid|bayar|transfer|dp|deposit)[^0-9]{0,18}([0-9]+(?:[.,][0-9]+)?)\s*(jt|juta|m|million|rb|ribu|%)?/i);
  if (!paymentMatch || paymentMatch[2] === "%") return 0;
  const value = Number(paymentMatch[1].replace(",", "."));
  const unit = paymentMatch[2] || "";
  if (!Number.isFinite(value)) return 0;
  if (["jt", "juta", "m", "million"].includes(unit)) return Math.round(value * 1000000);
  if (["rb", "ribu"].includes(unit)) return Math.round(value * 1000);
  return Math.round(value);
}

export function detectDueDate(lower, weddingDate = "") {
  const today = startOfToday();
  if (/besok|tomorrow/.test(lower)) return isoDate(addDays(today, 1));
  if (/next week|minggu depan/.test(lower)) return isoDate(addDays(today, 7));
  const hMatch = lower.match(/h\s*-\s*(\d+)/i);
  if (hMatch) {
    const fallbackWeddingDate = weddingDate || isoDate(addMonths(new Date(), 12));
    return isoDate(addDays(new Date(fallbackWeddingDate), -Number(hMatch[1])));
  }
  const isoMatch = lower.match(/(20\d{2})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) return isoDate(new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])));
  return "";
}

export function detectVendorName(text, category) {
  const cleaned = text
    .replace(/\b(sent|quote|quotation|penawaran|paket|harga|paid|bayar|transfer|dp|deposit|due|jatuh tempo)\b.*$/i, "")
    .replace(/\b(hi|halo|hello)\b/gi, "")
    .trim();
  if (cleaned && cleaned.length <= 48 && /[a-z]/i.test(cleaned)) return cleaned;
  const categoryIndex = text.toLowerCase().indexOf(category.toLowerCase());
  if (categoryIndex > 0) return text.slice(0, categoryIndex).trim().slice(0, 48);
  return "";
}

export function summarizeCaptureTitle(text, category) {
  const firstSentence = text.split(/[.!?\n]/)[0].trim();
  if (firstSentence.length > 8 && firstSentence.length <= 72) return firstSentence;
  return `Review ${category.toLowerCase()} update`;
}

export function sameLoose(a, b) {
  if (!a || !b) return false;
  return slugify(a) === slugify(b) || slugify(a).includes(slugify(b)) || slugify(b).includes(slugify(a));
}

export function randomId() {
  return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export function numberValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function stringValue(value) {
  return String(value ?? "").trim();
}

export function splitList(value) {
  return stringValue(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function sum(items, key) {
  return items.reduce((total, item) => total + numberValue(item[key]), 0);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function unique(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date, months) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export function isoDate(date) {
  const next = new Date(date);
  next.setHours(12, 0, 0, 0);
  return next.toISOString().slice(0, 10);
}

export function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatRelative(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Math.round((Date.now() - date.getTime()) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${diff} days ago`;
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(numberValue(value));
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function escapeAttr(value) {
  return escapeHtml(value);
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/(^\.|\.$)/g, "");
}

export function csvEscape(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function parseCsv(text) {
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

export function normalizeOption(value, options, fallback) {
  return options.includes(value) ? value : fallback;
}
