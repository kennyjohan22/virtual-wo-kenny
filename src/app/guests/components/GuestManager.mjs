import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";

// TODO: Convert this legacy string-rendered guest manager to a JSX GuestsPage.
// Preserve CSV import/export and guest modal behavior during that conversion.

function renderGuests() {
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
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
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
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
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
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
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
  const workspace = activeWorkspace();
  const guest = workspace.guests.find((item) => item.id === guestId);
  if (!guest || !window.confirm(`Delete ${guest.name}?`)) return;
  workspace.guests = workspace.guests.filter((item) => item.id !== guestId);
  addGlobalActivity(`${guest.name} removed from guest list.`);
  saveStore();
  renderGuests();
}

function exportGuestsCsv() {
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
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
  const {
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
    VENDOR_STATUSES,
    addCardActivity,
    addDays,
    addGlobalActivity,
    addMonths,
    activeUser,
    activeWorkspace,
    boardFilters,
    clamp,
    closeModal,
    closeOnLayerClick,
    countPendingInbox,
    createInboxItem,
    csvEscape,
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
    normalizeOption,
    numberValue,
    optionList,
    parseCsv,
    randomId,
    renderCurrentView,
    saveStore,
    selectField,
    setCurrentCalendarDate,
    setCurrentView,
    splitList,
    startOfToday,
    stringValue,
    sum,
    toast,
    totalsByCategory,
    unique,
    vendorFilters,
    applySuggestion,
    bindCaptureForm,
    deadlineItem,
    metricCard,
    missingInfoCard,
    renderCheckinButton,
    snoozeInboxItem
  } = getDigitalisContext();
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

export { renderGuests, handleGuestCsvImport };
