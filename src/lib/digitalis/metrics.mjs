import { addDays, clamp, formatCurrency, formatDate, isoDate, numberValue, startOfToday, sum } from "./workspace.mjs";

export function countPendingInbox(workspace) {
  return (workspace.inbox || []).reduce(
    (total, item) => total + item.suggestions.filter((suggestion) => suggestion.status !== "Applied").length,
    0,
  );
}

export function getMissingInfoItems(workspace) {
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

export function getMetrics(workspace) {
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

export function getRecommendations(workspace, metrics) {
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

export function getUpcomingItems(workspace) {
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

export function getPaymentItems(workspace) {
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

export function getCalendarItems(workspace) {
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

export function getTimelineStages(workspace) {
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

export function totalsByCategory(workspace) {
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

export function totalMaxByCategory(cards, getValue) {
  const totals = new Map();
  cards.forEach((card) => {
    totals.set(card.category, Math.max(totals.get(card.category) || 0, getValue(card)));
  });
  return Array.from(totals.values()).reduce((total, value) => total + value, 0);
}

