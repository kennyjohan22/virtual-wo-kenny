import { getDigitalisContext } from "../../../lib/digitalis/core.mjs";

// TODO: Convert this legacy string-rendered board to a JSX BoardPage in a focused pass.
// The drag/drop board and card modal are still tightly coupled to imperative DOM handlers.

function renderBoard() {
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
    ${
      workspace.cards.length
        ? ""
        : `<section class="panel board-empty-panel">
            <div>
              <p class="panel-label">Master Kanban</p>
              <h2>No tasks yet. Choose a vendor or add a planning task to get started.</h2>
              <p class="muted">Digitalis can generate the next steps automatically after you make decisions inside Wedding Sections.</p>
            </div>
            <div class="inline-actions">
              <button class="primary-btn" id="openSectionsFromBoard" type="button">Open Wedding Sections</button>
              <button class="secondary-btn" id="addFirstBoardCard" type="button">Add Planning Task</button>
            </div>
          </section>`
    }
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
  $("#openSectionsFromBoard")?.addEventListener("click", () => {
    setCurrentView("sections");
    renderCurrentView();
  });
  $("#addFirstBoardCard")?.addEventListener("click", () => openCardModal(null, workspace.columns.find((column) => column.name === "To Do")?.id));
  bindBoardInteractions();
}

function renderColumn(column, cards) {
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
  const paidPercent = card.finalCost ? Math.round((numberValue(card.amountPaid) / numberValue(card.finalCost)) * 100) : 0;
  const checklistDone = card.checklist.filter((item) => item.isCompleted).length;
  const isOverdue = card.dueDate && new Date(card.dueDate) < startOfToday() && card.status !== "Done";
  const sourceSection = workspace.sections?.find((section) => section.id === card.sourceSection);
  const sourceOption = workspace.sectionOptions?.find((option) => option.id === card.sourceOptionId);
  const relatedSection = card.sourceSectionName || sourceSection?.name || card.category;
  const relatedOption = card.sourceOptionName || sourceOption?.name || card.vendorName;
  const budgetValue = card.isAutoGenerated ? card.budgetImpact || 0 : card.finalCost || card.quotationAmount || card.estimatedBudget;
  const budgetLabel = card.isAutoGenerated ? "impact" : "budget";
  return `
    <article class="task-card" draggable="true" data-card-id="${card.id}">
      <div class="task-title-row">
        <h3>${escapeHtml(card.title)}</h3>
        <span class="priority-pill ${card.priority.toLowerCase()}">${escapeHtml(card.priority)}</span>
      </div>
      <div class="task-meta">
        <span class="status-pill">${escapeHtml(relatedSection)}</span>
        <span class="status-pill">${escapeHtml(card.assignedTo || "Both")}</span>
        ${card.isAutoGenerated ? `<span class="status-pill">Auto-generated</span>` : ""}
        ${isOverdue ? `<span class="priority-pill urgent">Overdue</span>` : ""}
      </div>
      <div class="task-budget">
        <div class="progress"><span style="--value:${Math.min(100, paidPercent)}%"></span></div>
        <small class="table-note">${formatCurrency(budgetValue)} ${budgetLabel} - ${formatDate(card.dueDate)}</small>
      </div>
      <footer class="card-footer">
        <span>${checklistDone}/${card.checklist.length} subtasks</span>
        <span>${escapeHtml(relatedOption || "No vendor")}</span>
      </footer>
    </article>
  `;
}

function bindBoardInteractions() {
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
  const today = startOfToday();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const priorityRank = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

  return workspace.cards
    .filter((card) => card.columnId === columnId)
    .filter((card) => {
      const haystack = [
        card.title,
        card.description,
        card.vendorName,
        card.sourceSectionName,
        card.sourceOptionName,
        card.category,
        card.assignedTo,
        card.tags.join(" "),
      ]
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
  const card = workspace.cards.find((item) => item.id === cardId);
  const column = workspace.columns.find((item) => item.id === columnId);
  if (!card || !column || card.columnId === columnId) return;
  const oldStatus = card.status;
  card.columnId = columnId;
  card.status = column.name;
  card.kanbanColumn = column.name;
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
    kanbanColumn: column.name,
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
    kanbanColumn: status,
    sourceSection: "",
    sourceSectionName: "",
    sourceOptionId: "",
    sourceOptionName: "",
    isAutoGenerated: false,
    budgetImpact: 0,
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
  return $$("#commentRows .comment-item[data-comment-id]").map((row) => ({
    id: row.dataset.commentId || randomId(),
    user: row.querySelector('[data-field="user"]').value,
    comment: row.querySelector('[data-field="comment"]').value,
    createdAt: row.querySelector('[data-field="createdAt"]').value,
  }));
}

export { renderBoard, openCardModal, createBlankCard };
