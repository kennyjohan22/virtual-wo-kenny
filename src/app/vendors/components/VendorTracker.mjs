import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";

// TODO: Convert this legacy string-rendered vendor tracker to a JSX VendorsPage.
// Keep the vendor modal workflow behavior unchanged when making that pass.

function renderVendors() {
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
  const vendor = workspace.vendors.find((item) => item.id === vendorId);
  if (!vendor || !window.confirm(`Delete ${vendor.name}?`)) return;
  workspace.vendors = workspace.vendors.filter((item) => item.id !== vendorId);
  addGlobalActivity(`${vendor.name} removed from vendor tracker.`);
  saveStore();
  renderVendors();
}

export { renderVendors };
