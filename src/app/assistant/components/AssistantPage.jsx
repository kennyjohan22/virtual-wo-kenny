import { useRef } from "react";

function CheckinButton({ label, template, textareaRef }) {
  function useTemplate() {
    if (!textareaRef.current) return;
    textareaRef.current.value = template;
    textareaRef.current.focus();
  }

  return (
    <button className="checkin-button" type="button" onClick={useTemplate}>
      {label}
    </button>
  );
}

function MissingInfoCard({ item }) {
  return (
    <article className="missing-card">
      <span className="status-pill">{item.type}</span>
      <h3>{item.title}</h3>
      <p>{item.reason}</p>
      <small>{item.action}</small>
    </article>
  );
}

function SuggestionCard({ item, suggestion, context }) {
  return (
    <div className="suggestion-card">
      <div>
        <span className="tag-pill">{suggestion.type.replace("_", " ")}</span>
        <h3>{suggestion.title}</h3>
        <p>{suggestion.summary}</p>
        <small>Confidence: {suggestion.confidence}</small>
      </div>
      {suggestion.status === "Applied" ? (
        <span className="status-pill">Applied</span>
      ) : (
        <button className="mini-btn" type="button" onClick={() => context.applySuggestion(item.id, suggestion.id)}>
          Apply
        </button>
      )}
    </div>
  );
}

function InboxItemCard({ item, context }) {
  const pendingSuggestions = item.suggestions.filter((suggestion) => suggestion.status !== "Applied");

  return (
    <article className={`inbox-item ${item.status === "Applied" ? "is-applied" : ""}`}>
      <div className="inbox-source">
        <span className="status-pill">{item.source}</span>
        <small>{context.formatRelative(item.createdAt)}</small>
      </div>
      <p>{item.rawText}</p>
      <div className="suggestion-list">
        {item.suggestions.map((suggestion) => (
          <SuggestionCard context={context} item={item} suggestion={suggestion} key={suggestion.id} />
        ))}
      </div>
      <div className="inline-actions">
        <button className="mini-btn" type="button" onClick={() => context.snoozeInboxItem(item.id)}>
          {pendingSuggestions.length ? "Snooze" : "Archive"}
        </button>
      </div>
    </article>
  );
}

function AssistantPage({ context }) {
  const textareaRef = useRef(null);
  const workspace = context.activeWorkspace();
  const missingInfo = context.getMissingInfoItems(workspace);
  const inbox = workspace.inbox.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const pending = context.countPendingInbox(workspace);

  function submitCapture(event) {
    event.preventDefault();
    const value = textareaRef.current?.value.trim() || "";
    if (!value) return context.toast("Paste a messy wedding update first.");

    const item = context.createInboxItem(value, "Assistant Inbox");
    workspace.inbox.unshift(item);
    context.addGlobalActivity(
      `Assistant captured ${item.suggestions.length} suggested update${item.suggestions.length > 1 ? "s" : ""}.`,
    );
    context.saveStore();
    context.toast("Digitalis turned that note into suggested updates.");
    context.setCurrentView("assistant");
    context.renderCurrentView();
  }

  function loadExample() {
    if (!textareaRef.current) return;
    textareaRef.current.value =
      "Seroja Decor sent quote 78jt, DP 20jt due next week. Mom added 20 bride family guests. Need confirm final stage design H-30.";
    textareaRef.current.focus();
  }

  return (
    <div className="dashboard-grid">
      <section className="panel span-7 assistant-capture-panel">
        <div className="panel-header">
          <div>
            <p className="panel-label">Quick capture</p>
            <h2>Drop messy wedding updates here</h2>
          </div>
          <span className="status-pill">{pending} pending</span>
        </div>
        <form id="assistantCaptureForm" className="capture-form" onSubmit={submitCapture}>
          <textarea
            id="assistantCaptureText"
            rows="6"
            placeholder="Example: Paid makeup DP 5jt. Seroja Decor quote 78jt. Mom added 20 guests. Catering final pax due H-14."
            ref={textareaRef}
          ></textarea>
          <div className="inline-actions">
            <button className="primary-btn" type="submit">
              Analyze Update
            </button>
            <button className="secondary-btn" id="loadCaptureExample" type="button" onClick={loadExample}>
              Use Example
            </button>
          </div>
        </form>
      </section>

      <section className="panel span-5">
        <div className="panel-header">
          <div>
            <p className="panel-label">Check-in assistant</p>
            <h2>Keep the dashboard alive</h2>
          </div>
        </div>
        <p className="muted">
          Instead of asking couples to maintain perfect data, Digitalis asks about common wedding changes and turns answers into
          structured updates.
        </p>
        <div className="checkin-grid">
          <CheckinButton textareaRef={textareaRef} label="New quote" template="Kirana Photo sent quote 52jt, DP 30%, contract sent but not signed." />
          <CheckinButton textareaRef={textareaRef} label="Payment made" template="Paid catering DP 44.8jt today, pelunasan H-14." />
          <CheckinButton textareaRef={textareaRef} label="Family change" template="Groom family added 12 guests and 2 VIP tables." />
          <CheckinButton textareaRef={textareaRef} label="Need reminder" template="Need remind decoration vendor about final stage design next week." />
        </div>
      </section>

      <section className="panel span-12">
        <div className="panel-header">
          <div>
            <p className="panel-label">Missing info that matters</p>
            <h2>Digitalis explains why each blank matters</h2>
          </div>
        </div>
        <div className="missing-grid">
          {missingInfo.length ? (
            missingInfo.map((item) => <MissingInfoCard item={item} key={`${item.type}-${item.title}`} />)
          ) : (
            <div className="empty-state">No urgent data gaps found right now.</div>
          )}
        </div>
      </section>

      <section className="panel span-12">
        <div className="panel-header">
          <div>
            <p className="panel-label">Assistant inbox</p>
            <h2>Suggested updates from messy notes</h2>
          </div>
        </div>
        <div className="inbox-list">
          {inbox.length ? (
            inbox.map((item) => <InboxItemCard context={context} item={item} key={item.id} />)
          ) : (
            <div className="empty-state">No captures yet. Paste a WhatsApp note, payment update, or vendor quote above.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export { AssistantPage };
