import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";

// TODO: Convert this legacy string-rendered calendar to a JSX CalendarPage.
// Preserve month navigation and payment/task timeline behavior during that pass.

function renderCalendar() {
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
  const currentCalendarDate = getCurrentCalendarDate();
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
    setCurrentCalendarDate(addMonths(getCurrentCalendarDate(), -1));
    renderCalendar();
  });
  $("#nextMonth").addEventListener("click", () => {
    setCurrentCalendarDate(addMonths(getCurrentCalendarDate(), 1));
    renderCalendar();
  });
  $("#thisMonth").addEventListener("click", () => {
    setCurrentCalendarDate(new Date());
    renderCalendar();
  });
}

function renderCalendarDay(day, items, activeMonth) {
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
    <div class="timeline-stage">
      <strong>${escapeHtml(stage.label)}</strong>
      <span>${stage.count} open tasks<br /><small class="table-note">${escapeHtml(stage.focus)}</small></span>
    </div>
  `;
}

export { renderCalendar };
