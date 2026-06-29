import { useEffect, useMemo, useState } from "react";

const SECTION_TABS = ["Options", "Tasks", "Notes", "Files"];
const NON_VENDOR_SECTIONS = new Set(["budget", "guest-list", "legal-documents", "wedding-timeline"]);

function SectionsPage({ context }) {
  const workspace = context.activeWorkspace();
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [activeTab, setActiveTab] = useState("Options");
  const [draft, setDraft] = useState(null);
  const [choiceTarget, setChoiceTarget] = useState(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [version, setVersion] = useState(0);

  const sections = workspace.sections || [];
  const selectedSection = sections.find((section) => section.id === selectedSectionId) || null;

  useEffect(() => {
    setNotesDraft(selectedSection?.notes || "");
  }, [selectedSection?.id, selectedSection?.notes, version]);

  const sectionCards = useMemo(
    () => sections.map((section) => ({ section, stats: getSectionStats(workspace, section) })),
    [sections, workspace, version],
  );

  if (!selectedSection) {
    return (
      <div className="sections-layout">
        <section className="sections-intro panel span-12">
          <div>
            <p className="panel-label">Decision-first planning</p>
            <h2>Plan one wedding section at a time.</h2>
            <p className="muted">
              Compare choices inside focused workspaces first. When you choose something, Digitalis turns the decision into the next tasks on your master board.
            </p>
          </div>
          <button className="secondary-btn" type="button" onClick={() => jumpToBoard(context)}>
            Open Master Board
          </button>
        </section>

        <section className="sections-card-grid span-12">
          {sectionCards.map(({ section, stats }) => (
            <SectionDashboardCard
              key={section.id}
              context={context}
              section={section}
              stats={stats}
              onOpen={() => {
                setSelectedSectionId(section.id);
                setActiveTab("Options");
              }}
            />
          ))}
        </section>
      </div>
    );
  }

  const options = getSectionOptions(workspace, selectedSection);
  const tasks = getSectionTasks(workspace, selectedSection);
  const stats = getSectionStats(workspace, selectedSection);
  const chosenOption = options.find((option) => option.status === "Chosen");

  function openOption(option = null) {
    setDraft(createDraftOption(context, workspace, selectedSection, option));
  }

  function saveOption(event) {
    event.preventDefault();
    const next = prepareOptionForSave(context, draft);
    const index = workspace.sectionOptions.findIndex((option) => option.id === next.id);
    if (index >= 0) workspace.sectionOptions[index] = next;
    else workspace.sectionOptions.push(next);

    context.addGlobalActivity(`${next.name || selectedSection.name} saved in ${selectedSection.name}.`);
    context.saveStore();
    setDraft(null);
    setVersion((value) => value + 1);
    context.toast("Section option saved.");
  }

  function saveSectionNotes() {
    selectedSection.notes = notesDraft.trim();
    selectedSection.updatedAt = new Date().toISOString();
    context.addGlobalActivity(`${selectedSection.name} notes updated.`);
    context.saveStore();
    setVersion((value) => value + 1);
    context.toast(`${selectedSection.name} notes saved.`);
  }

  function confirmChosen(rejectCompetingOptions) {
    if (!choiceTarget) return;
    const option = workspace.sectionOptions.find((item) => item.id === choiceTarget.id);
    if (!option) return;

    option.status = "Chosen";
    option.updatedAt = new Date().toISOString();
    if (rejectCompetingOptions) {
      workspace.sectionOptions.forEach((item) => {
        if (item.sectionId === selectedSection.id && item.id !== option.id && item.status !== "Chosen") {
          item.status = "Rejected";
          item.updatedAt = new Date().toISOString();
        }
      });
    }

    const generatedTasks = buildGeneratedTasks(context, workspace, selectedSection, option);
    workspace.cards.push(...generatedTasks);
    syncChosenOptionToVendor(context, workspace, selectedSection, option);
    context.addGlobalActivity(
      `${option.name} chosen for ${selectedSection.name}; ${generatedTasks.length} next-step task${generatedTasks.length === 1 ? "" : "s"} added.`,
    );
    context.saveStore();
    setChoiceTarget(null);
    setVersion((value) => value + 1);
    context.toast(`${selectedSection.name} chosen. Next steps have been added to your Kanban board.`);
  }

  return (
    <div className="sections-layout">
      <section className="section-workspace-header panel span-12">
        <button className="mini-btn" type="button" onClick={() => setSelectedSectionId("")}>
          All Sections
        </button>
        <div className="section-workspace-title">
          <span className="section-icon">{selectedSection.icon}</span>
          <div>
            <p className="panel-label">{selectedSection.category}</p>
            <h2>{selectedSection.name}</h2>
            <p className="muted">{selectedSection.description}</p>
          </div>
        </div>
        <div className="section-workspace-actions">
          <span className="status-pill">{stats.progress}% complete</span>
          <button className="primary-btn" type="button" onClick={() => openOption()}>
            Add Option
          </button>
        </div>
        <div className="section-progress full">
          <div className="progress">
            <span style={{ "--value": `${stats.progress}%` }}></span>
          </div>
          <small className="table-note">
            {options.length} option{options.length === 1 ? "" : "s"} compared - {stats.openTasksCount} open task
            {stats.openTasksCount === 1 ? "" : "s"}
          </small>
        </div>
      </section>

      {chosenOption ? (
        <section className="chosen-banner span-12">
          <span className="status-pill">Chosen</span>
          <strong>{chosenOption.name}</strong>
          <span>{chosenOption.decisionReason || "Decision saved. The master board can now carry the follow-up work."}</span>
        </section>
      ) : null}

      <section className="section-tabs span-12" role="tablist" aria-label={`${selectedSection.name} workspace tabs`}>
        {SECTION_TABS.map((tab) => (
          <button className={activeTab === tab ? "is-active" : ""} key={tab} type="button" onClick={() => setActiveTab(tab)}>
            {tab}
          </button>
        ))}
      </section>

      {activeTab === "Options" ? (
        <OptionsTab
          context={context}
          section={selectedSection}
          options={options}
          onOpen={openOption}
          onChoose={(option) => setChoiceTarget(option)}
        />
      ) : null}

      {activeTab === "Tasks" ? <TasksTab context={context} tasks={tasks} /> : null}

      {activeTab === "Notes" ? (
        <section className="panel span-12">
          <div className="panel-header">
            <div>
              <p className="panel-label">Section notes</p>
              <h2>{selectedSection.name} decision context</h2>
            </div>
            <button className="primary-btn" type="button" onClick={saveSectionNotes}>
              Save Notes
            </button>
          </div>
          <label className="field full">
            <span>Notes</span>
            <textarea
              rows="8"
              value={notesDraft}
              onChange={(event) => setNotesDraft(event.target.value)}
              placeholder={`Record family preferences, questions to ask, constraints, or decision notes for ${selectedSection.name.toLowerCase()}.`}
            ></textarea>
          </label>
        </section>
      ) : null}

      {activeTab === "Files" ? <FilesTab section={selectedSection} options={options} /> : null}

      {draft ? (
        <OptionModal
          context={context}
          draft={draft}
          setDraft={setDraft}
          onClose={() => setDraft(null)}
          onSave={saveOption}
        />
      ) : null}

      {choiceTarget ? (
        <ChosenModal
          section={selectedSection}
          option={choiceTarget}
          onCancel={() => setChoiceTarget(null)}
          onRejectOthers={() => confirmChosen(true)}
          onKeepAlternatives={() => confirmChosen(false)}
        />
      ) : null}
    </div>
  );
}

function SectionDashboardCard({ context, section, stats, onOpen }) {
  return (
    <article className="section-card">
      <div className="section-card-top">
        <span className="section-icon">{section.icon}</span>
        <span className={`section-status ${stats.hasChosen ? "is-chosen" : ""}`}>
          {stats.hasChosen ? "Chosen" : stats.optionsCount ? "Comparing" : "Not started"}
        </span>
      </div>
      <h3>{section.name}</h3>
      <p>{section.description}</p>
      <div className="section-card-metrics">
        <span>
          <strong>{stats.optionsCount}</strong>
          options
        </span>
        <span>
          <strong>{stats.openTasksCount}</strong>
          open tasks
        </span>
        <span>
          <strong>{stats.progress}%</strong>
          complete
        </span>
      </div>
      <div className="progress">
        <span style={{ "--value": `${stats.progress}%` }}></span>
      </div>
      <button className="secondary-btn" type="button" onClick={onOpen}>
        Open Section
      </button>
    </article>
  );
}

function OptionsTab({ context, section, options, onOpen, onChoose }) {
  if (!options.length) {
    return (
      <section className="panel span-12">
        <div className="section-empty">
          <h3>{section.emptyState || `No ${section.name.toLowerCase()} options yet.`}</h3>
          <p className="muted">Start with a few choices to compare. Digitalis will create the task list after you choose.</p>
          <button className="primary-btn" type="button" onClick={() => onOpen()}>
            Add Option
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="section-options-grid span-12">
      {options.map((option) => (
        <OptionCard context={context} key={option.id} option={option} onOpen={() => onOpen(option)} onChoose={() => onChoose(option)} />
      ))}
    </section>
  );
}

function OptionCard({ context, option, onOpen, onChoose }) {
  const price = option.finalPrice || option.estimatedPrice;
  return (
    <article className={`option-card ${option.status === "Chosen" ? "is-chosen" : ""}`}>
      <div className="option-card-header">
        <div>
          <h3>{option.name || "Untitled option"}</h3>
          <p className="muted">{option.contactPerson || "No contact person yet"}</p>
        </div>
        <span className="status-pill">{option.status}</span>
      </div>
      <div className="option-facts">
        <span>
          <strong>{context.formatCurrency(price)}</strong>
          price estimate
        </span>
        <span>
          <strong>{option.phone || "-"}</strong>
          WhatsApp / phone
        </span>
        <span>
          <strong>{context.formatDate(option.meetingDate)}</strong>
          meeting
        </span>
      </div>
      <p>{option.notes || "Add notes about package fit, family feedback, or open questions."}</p>
      <div className="pros-cons-grid">
        <div>
          <span className="panel-label">Pros</span>
          <p>{option.pros?.slice(0, 2).join(", ") || "Not listed yet"}</p>
        </div>
        <div>
          <span className="panel-label">Cons</span>
          <p>{option.cons?.slice(0, 2).join(", ") || "Not listed yet"}</p>
        </div>
      </div>
      <div className="option-card-actions">
        <button className="mini-btn" type="button" onClick={onOpen}>
          View Details
        </button>
        <button className="primary-btn" type="button" disabled={option.status === "Chosen"} onClick={onChoose}>
          Mark as Chosen
        </button>
      </div>
    </article>
  );
}

function TasksTab({ context, tasks }) {
  if (!tasks.length) {
    return (
      <section className="panel span-12">
        <div className="section-empty">
          <h3>No tasks yet. Choose a vendor or add a planning task to get started.</h3>
          <p className="muted">Section tasks appear here after a choice creates next steps for the master Kanban board.</p>
          <button className="secondary-btn" type="button" onClick={() => jumpToBoard(context)}>
            Open Kanban Board
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel span-12">
      <div className="panel-header">
        <div>
          <p className="panel-label">Linked master board tasks</p>
          <h2>{tasks.length} task{tasks.length === 1 ? "" : "s"} in this section</h2>
        </div>
        <button className="secondary-btn" type="button" onClick={() => jumpToBoard(context)}>
          Open Kanban Board
        </button>
      </div>
      <div className="section-task-list">
        {tasks.map((task) => (
          <article className="section-task-row" key={task.id}>
            <span className={`priority-pill ${task.priority.toLowerCase()}`}>{task.priority}</span>
            <div>
              <strong>{task.title}</strong>
              <p className="muted">{task.description || task.vendorName || "No notes yet"}</p>
            </div>
            <span className="status-pill">{task.status}</span>
            <small>{context.formatDate(task.dueDate)}</small>
            <small>{context.formatCurrency(task.budgetImpact || task.finalCost || 0)}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function FilesTab({ section, options }) {
  const files = options.flatMap((option) =>
    (option.attachments || []).map((attachment) => ({
      ...attachment,
      optionName: option.name,
    })),
  );

  return (
    <section className="panel span-12">
      <div className="panel-header">
        <div>
          <p className="panel-label">Files placeholder</p>
          <h2>{section.name} contracts, quotes, and receipts</h2>
        </div>
        <span className="status-pill">{files.length} files</span>
      </div>
      {files.length ? (
        <div className="section-file-list">
          {files.map((file) => (
            <div className="attachment-item" key={`${file.optionName}-${file.fileName || file.id}`}>
              <span className="status-pill">{file.fileType || "file"}</span>
              <span>
                <strong>{file.fileName || "Untitled file"}</strong>
                <br />
                <small className="table-note">{file.optionName}</small>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="section-empty">
          <h3>No files attached yet.</h3>
          <p className="muted">Contracts, quotations, receipts, moodboards, and document scans will live here when file upload is connected.</p>
        </div>
      )}
    </section>
  );
}

function OptionModal({ context, draft, setDraft, onClose, onSave }) {
  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="modal-layer is-open" aria-hidden="false">
      <form className="modal option-detail-modal" onSubmit={onSave}>
        <header className="modal-header">
          <div>
            <p className="panel-label">{draft.isNew ? "New option" : "Edit option"}</p>
            <h2>{draft.name || "Option details"}</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} title="Close">
            x
          </button>
        </header>
        <div className="modal-body">
          <div className="modal-grid">
            <section className="modal-section full">
              <h3 className="section-title">Basic information</h3>
              <div className="modal-grid">
                <Field label="Option/vendor name" value={draft.name} onChange={(value) => update("name", value)} required />
                <Field label="Category/section" value={draft.sectionName} onChange={() => {}} readOnly />
                <Field label="Contact person" value={draft.contactPerson} onChange={(value) => update("contactPerson", value)} />
                <Field label="Phone / WhatsApp" value={draft.phone} onChange={(value) => update("phone", value)} />
                <Field label="Email" type="email" value={draft.email} onChange={(value) => update("email", value)} />
                <Field label="Website" value={draft.website} onChange={(value) => update("website", value)} />
                <Field label="Instagram" value={draft.instagram} onChange={(value) => update("instagram", value)} />
                <Field label="Address" value={draft.address} onChange={(value) => update("address", value)} />
              </div>
            </section>

            <section className="modal-section">
              <h3 className="section-title">Budget and dates</h3>
              <div className="modal-grid">
                <Field label="Estimated price" type="number" value={draft.estimatedPrice} onChange={(value) => update("estimatedPrice", value)} />
                <Field label="Final price" type="number" value={draft.finalPrice} onChange={(value) => update("finalPrice", value)} />
                <Field label="Capacity" value={draft.capacity} onChange={(value) => update("capacity", value)} />
                <Field label="Availability date" type="date" value={draft.availabilityDate} onChange={(value) => update("availabilityDate", value)} />
                <Field label="Meeting date" type="date" value={draft.meetingDate} onChange={(value) => update("meetingDate", value)} />
                <Field label="Payment deadline" type="date" value={draft.paymentDeadline} onChange={(value) => update("paymentDeadline", value)} />
                <Field label="Deposit amount" type="number" value={draft.depositAmount} onChange={(value) => update("depositAmount", value)} />
                <label className="field">
                  <span>Status</span>
                  <select value={draft.status} onChange={(event) => update("status", event.target.value)}>
                    {context.SECTION_OPTION_STATUSES.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            <section className="modal-section">
              <h3 className="section-title">Decision support</h3>
              <div className="modal-grid">
                <Field label="Internal rating from 1 to 5" type="number" min="1" max="5" value={draft.rating} onChange={(value) => update("rating", value)} />
                <label className="field full">
                  <span>Decision reason</span>
                  <textarea rows="3" value={draft.decisionReason} onChange={(event) => update("decisionReason", event.target.value)}></textarea>
                </label>
                <label className="field full">
                  <span>Notes</span>
                  <textarea rows="4" value={draft.notes} onChange={(event) => update("notes", event.target.value)}></textarea>
                </label>
              </div>
            </section>

            <section className="modal-section full">
              <h3 className="section-title">Compare</h3>
              <div className="modal-grid">
                <label className="field">
                  <span>Pros</span>
                  <textarea rows="5" value={draft.prosText} onChange={(event) => update("prosText", event.target.value)} placeholder="One pro per line"></textarea>
                </label>
                <label className="field">
                  <span>Cons</span>
                  <textarea rows="5" value={draft.consText} onChange={(event) => update("consText", event.target.value)} placeholder="One con per line"></textarea>
                </label>
              </div>
            </section>

            <section className="modal-section full">
              <h3 className="section-title">Attachments placeholder</h3>
              <div className="attachment-placeholder">
                <strong>Files are ready for the next iteration.</strong>
                <span>Use this space for contracts, quotations, receipts, moodboards, package PDFs, and scans once upload storage is connected.</span>
              </div>
            </section>
          </div>
        </div>
        <footer className="modal-footer">
          <span className="muted">{draft.isNew ? "This option will be added to the section comparison." : "Changes stay linked to section tasks."}</span>
          <div className="inline-actions">
            <button className="secondary-btn" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="primary-btn" type="submit">
              Save Option
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}

function ChosenModal({ section, option, onCancel, onRejectOthers, onKeepAlternatives }) {
  return (
    <div className="modal-layer is-open" aria-hidden="false">
      <section className="modal choice-modal">
        <header className="modal-header">
          <div>
            <p className="panel-label">Confirm decision</p>
            <h2>Mark {option.name} as chosen?</h2>
          </div>
          <button className="icon-btn" type="button" onClick={onCancel} title="Close">
            x
          </button>
        </header>
        <div className="modal-body">
          <p className="muted">
            Digitalis will add recommended next steps for {section.name} to the master Kanban board and link them back to this option.
          </p>
          <div className="choice-actions">
            <button className="primary-btn" type="button" onClick={onRejectOthers}>
              Choose and Reject Others
            </button>
            <button className="secondary-btn" type="button" onClick={onKeepAlternatives}>
              Choose and Keep Alternatives
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false, readOnly = false, min, max }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={value || ""}
        min={min}
        max={max}
        required={required}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function getSectionOptions(workspace, section) {
  return (workspace.sectionOptions || [])
    .filter((option) => option.sectionId === section.id)
    .sort((a, b) => statusRank(a.status) - statusRank(b.status) || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

function getSectionTasks(workspace, section) {
  return (workspace.cards || [])
    .filter((card) => card.sourceSection === section.id || (!card.sourceSection && card.category === section.category))
    .sort((a, b) => (a.status === "Done") - (b.status === "Done") || (a.dueDate || "").localeCompare(b.dueDate || ""));
}

function getSectionStats(workspace, section) {
  const options = getSectionOptions(workspace, section);
  const tasks = getSectionTasks(workspace, section);
  const openTasks = tasks.filter((task) => task.status !== "Done");
  const doneTasks = tasks.filter((task) => task.status === "Done");
  const hasChosen = options.some((option) => option.status === "Chosen");
  const meetingCount = options.filter((option) => option.meetingDate).length;
  const comparisonProgress = Math.min(45, options.length * 12 + meetingCount * 6);
  const decisionProgress = hasChosen ? 35 : 0;
  const taskProgress = tasks.length ? Math.round((doneTasks.length / tasks.length) * 20) : 0;
  return {
    optionsCount: options.length,
    openTasksCount: openTasks.length,
    hasChosen,
    progress: Math.min(100, comparisonProgress + decisionProgress + taskProgress),
  };
}

function createDraftOption(context, workspace, section, option) {
  const base = option || {
    id: context.randomId(),
    sectionId: section.id,
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    website: "",
    instagram: "",
    address: workspace.profile.weddingCity || "",
    estimatedPrice: 0,
    finalPrice: 0,
    capacity: "",
    availabilityDate: "",
    meetingDate: "",
    paymentDeadline: "",
    depositAmount: 0,
    status: "To Research",
    notes: "",
    pros: [],
    cons: [],
    rating: 3,
    decisionReason: "",
    attachments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    ...base,
    sectionName: section.name,
    prosText: (base.pros || []).join("\n"),
    consText: (base.cons || []).join("\n"),
    isNew: !option,
  };
}

function prepareOptionForSave(context, draft) {
  const saved = {
    id: draft.id,
    sectionId: draft.sectionId,
    name: draft.name.trim(),
    contactPerson: draft.contactPerson.trim(),
    phone: draft.phone.trim(),
    email: draft.email.trim(),
    website: draft.website.trim(),
    instagram: draft.instagram.trim(),
    address: draft.address.trim(),
    estimatedPrice: context.numberValue(draft.estimatedPrice),
    finalPrice: context.numberValue(draft.finalPrice),
    capacity: String(draft.capacity || "").trim(),
    availabilityDate: draft.availabilityDate || "",
    meetingDate: draft.meetingDate || "",
    paymentDeadline: draft.paymentDeadline || "",
    depositAmount: context.numberValue(draft.depositAmount),
    status: draft.status || "To Research",
    notes: draft.notes.trim(),
    pros: textToList(draft.prosText),
    cons: textToList(draft.consText),
    rating: context.clamp(context.numberValue(draft.rating) || 3, 1, 5),
    decisionReason: draft.decisionReason.trim(),
    attachments: draft.attachments || [],
    createdAt: draft.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return saved;
}

function buildGeneratedTasks(context, workspace, section, option) {
  const templates = context.SECTION_TASK_TEMPLATES[section.id] || context.SECTION_TASK_TEMPLATES.default;
  const column = workspace.columns.find((item) => item.name === "To Do") || workspace.columns[0];
  const existingTitles = new Set(
    workspace.cards
      .filter((card) => card.sourceSection === section.id && card.sourceOptionId === option.id)
      .map((card) => card.title),
  );
  const currentColumnCount = workspace.cards.filter((card) => card.columnId === column.id).length;

  return templates
    .filter((title) => !existingTitles.has(title))
    .map((title, index) => {
      const dueDate = dueDateForGeneratedTask(context, title, option, index);
      const priority = priorityForGeneratedTask(title);
      const budgetImpact = budgetImpactForGeneratedTask(context, title, option);
      const finalCost = /budget|deposit|invoice|payment|pay|price/i.test(title) ? option.finalPrice || option.estimatedPrice : 0;
      return {
        id: context.randomId(),
        boardId: workspace.board.id,
        columnId: column.id,
        title,
        description: `Auto-generated after ${option.name} was chosen for ${section.name}.`,
        category: section.category,
        priority,
        status: column.name,
        kanbanColumn: column.name,
        sourceSection: section.id,
        sourceSectionName: section.name,
        sourceOptionId: option.id,
        sourceOptionName: option.name,
        sourceTemplate: section.id,
        isAutoGenerated: true,
        budgetImpact,
        tags: ["Auto-generated", section.name],
        startDate: context.isoDate(new Date()),
        dueDate,
        reminderDate: context.isoDate(context.addDays(new Date(dueDate), -2)),
        reminderFrequency: priority === "Urgent" ? "Weekly" : "Once",
        completedDate: "",
        weddingDateRelation: "After section decision",
        assignedTo: /invoice|deposit|budget|payment|pay/i.test(title) ? "Both" : "Wedding organizer",
        collaborators: ["Both"],
        decisionMaker: "Both",
        estimatedBudget: budgetImpact || 0,
        quotationAmount: option.estimatedPrice || 0,
        finalCost,
        amountPaid: 0,
        paymentStatus: budgetImpact ? "Not Started" : "Not Started",
        paymentDueDate: /deposit|payment|pay|invoice/i.test(title) ? option.paymentDeadline || dueDate : "",
        costCategory: section.category === "Guest List" ? "Variable Cost" : "Fixed Cost",
        vendorName: option.name,
        vendorCategory: section.category,
        contactPerson: option.contactPerson,
        phone: option.phone,
        email: option.email,
        instagram: option.instagram,
        website: option.website,
        address: option.address,
        packageName: "",
        finalAgreedPrice: option.finalPrice || 0,
        contractStatus: /contract/i.test(title) ? "Contract Sent" : "Not Requested",
        vendorNotes: option.notes,
        alternativeVendors: [],
        checklist: [
          {
            id: context.randomId(),
            title: `Confirm ${title.toLowerCase()} with ${option.contactPerson || option.name}`,
            owner: "Both",
            dueDate,
            isCompleted: false,
            position: 0,
          },
        ],
        attachments: [],
        comments: [],
        activity: [
          {
            id: context.randomId(),
            actionDescription: `Created from ${section.name} chosen option.`,
            createdAt: new Date().toISOString(),
          },
        ],
        position: currentColumnCount + index,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
}

function syncChosenOptionToVendor(context, workspace, section, option) {
  if (NON_VENDOR_SECTIONS.has(section.id) || !option.name) return;
  const existing = workspace.vendors.find(
    (vendor) => vendor.category === section.category && vendor.name.toLowerCase() === option.name.toLowerCase(),
  );
  const finalPrice = option.finalPrice || 0;
  const quotedPrice = option.estimatedPrice || 0;
  const depositPaid = option.depositAmount || 0;
  const vendor = {
    ...(existing || {
      id: context.randomId(),
      weddingProfileId: workspace.profile.id,
      files: [],
      createdAt: new Date().toISOString(),
    }),
    name: option.name,
    category: section.category,
    contactPerson: option.contactPerson,
    phone: option.phone,
    email: option.email,
    instagram: option.instagram,
    website: option.website,
    address: option.address,
    packageName: option.capacity ? `Capacity ${option.capacity}` : "",
    quotedPrice,
    finalPrice,
    depositPaid,
    remainingPayment: Math.max(0, (finalPrice || quotedPrice) - depositPaid),
    paymentDueDate: option.paymentDeadline,
    contractStatus: "Confirmed",
    vendorStatus: "Booked",
    rating: option.rating || 3,
    notes: [option.notes, option.decisionReason].filter(Boolean).join("\n\n"),
    updatedAt: new Date().toISOString(),
  };

  if (existing) workspace.vendors[workspace.vendors.indexOf(existing)] = vendor;
  else workspace.vendors.push(vendor);
}

function dueDateForGeneratedTask(context, title, option, index) {
  if (/payment deadline|deposit|invoice|pay/i.test(title) && option.paymentDeadline) return option.paymentDeadline;
  if (/meeting|tasting|trial|fitting|pre-wedding|submission/i.test(title) && option.meetingDate) return option.meetingDate;
  return context.isoDate(context.addDays(new Date(), 4 + index * 3));
}

function priorityForGeneratedTask(title) {
  if (/deposit|payment deadline|invoice|contract|submission|final/i.test(title)) return "High";
  if (/pay|budget|capacity|guest list|rsvp/i.test(title)) return "High";
  return "Medium";
}

function budgetImpactForGeneratedTask(context, title, option) {
  if (/deposit|pay/i.test(title)) return context.numberValue(option.depositAmount) || context.numberValue(option.finalPrice) || context.numberValue(option.estimatedPrice);
  if (/budget|invoice|price/i.test(title)) return context.numberValue(option.finalPrice) || context.numberValue(option.estimatedPrice);
  return 0;
}

function textToList(value) {
  return String(value || "")
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function statusRank(status) {
  const ranks = {
    Chosen: 0,
    Negotiating: 1,
    "Waiting for Quote": 2,
    "Meeting Scheduled": 3,
    Contacted: 4,
    "To Research": 5,
    Rejected: 6,
  };
  return ranks[status] ?? 9;
}

function jumpToBoard(context) {
  context.setCurrentView("board");
  context.renderCurrentView();
}

export { SectionsPage };
