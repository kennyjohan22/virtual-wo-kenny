import { useRef } from "react";

function MetricCard({ label, value, span }) {
  return (
    <article className={`metric-card ${span}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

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

function HealthFactor({ label, value, context }) {
  const safeValue = context.clamp(Math.round(value), 0, 100);

  return (
    <div className="category-bar">
      <span>{label}</span>
      <div className="progress">
        <span style={{ "--value": `${safeValue}%` }}></span>
      </div>
      <strong>{safeValue}%</strong>
    </div>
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

function DeadlineItem({ item, context }) {
  return (
    <li>
      <span>
        <strong>{item.title}</strong>
        <br />
        <small>
          {item.type} - {item.owner || "Both"}
        </small>
      </span>
      <small>{context.formatDate(item.date)}</small>
    </li>
  );
}

function DashboardPage({ context }) {
  const textareaRef = useRef(null);
  const workspace = context.activeWorkspace();
  const metrics = context.getMetrics(workspace);
  const recommendations = context.getRecommendations(workspace, metrics);
  const upcomingTasks = context.getUpcomingItems(workspace).slice(0, 6);
  const recentActivity = workspace.activityLogs.slice(-6).reverse();
  const pendingInboxCount = context.countPendingInbox(workspace);
  const missingInfo = context.getMissingInfoItems(workspace).slice(0, 4);

  function jumpToView(view) {
    context.setCurrentView(view);
    context.renderCurrentView();
  }

  function submitCapture(event) {
    event.preventDefault();
    const value = textareaRef.current?.value.trim() || "";
    if (!value) return context.toast("Paste a messy wedding update first.");

    const item = context.createInboxItem(value, "Dashboard");
    workspace.inbox.unshift(item);
    context.addGlobalActivity(
      `Assistant captured ${item.suggestions.length} suggested update${item.suggestions.length > 1 ? "s" : ""}.`,
    );
    context.saveStore();
    context.toast("Digitalis turned that note into suggested updates.");
    context.setCurrentView("assistant");
    context.renderCurrentView();
  }

  return (
    <div className="dashboard-grid">
      <MetricCard label="Days until wedding" value={metrics.daysUntilWedding} span="span-3" />
      <MetricCard label="Tasks completed" value={`${metrics.completedTasks}/${metrics.totalTasks}`} span="span-3" />
      <MetricCard label="Budget used" value={`${metrics.budgetUsage}%`} span="span-3" />
      <MetricCard label="Guests attending" value={metrics.attendingPax} span="span-3" />

      <section className="panel span-7 assistant-capture-panel">
        <div className="panel-header">
          <div>
            <p className="panel-label">Wedding admin assistant</p>
            <h2>Capture first, organize later</h2>
          </div>
          <span className="status-pill">{pendingInboxCount} pending suggestions</span>
        </div>
        <form id="dashboardCaptureForm" className="capture-form" onSubmit={submitCapture}>
          <textarea
            id="dashboardCaptureText"
            rows="4"
            placeholder="Paste messy updates: vendor quote, payment note, guest change, deadline, WhatsApp snippet..."
            ref={textareaRef}
          ></textarea>
          <div className="inline-actions">
            <button className="primary-btn" type="submit">
              Turn Into Suggestions
            </button>
            <button className="secondary-btn" type="button" onClick={() => jumpToView("assistant")}>
              Open Inbox
            </button>
          </div>
        </form>
      </section>

      <section className="panel span-5">
        <div className="panel-header">
          <div>
            <p className="panel-label">60-second check-in</p>
            <h2>What changed recently?</h2>
          </div>
        </div>
        <div className="checkin-grid">
          <CheckinButton textareaRef={textareaRef} label="Vendor sent a quote" template="Seroja Decor quote 78jt, DP 20jt, contract not signed yet." />
          <CheckinButton textareaRef={textareaRef} label="We paid someone" template="Paid venue DP 25jt today, remaining payment due next month." />
          <CheckinButton textareaRef={textareaRef} label="Guest count changed" template="Mom added 20 bride family guests, need RSVP and table allocation." />
          <CheckinButton textareaRef={textareaRef} label="Deadline moved" template="Catering final pax deadline moved to H-14, need reminder." />
        </div>
      </section>

      <section className="panel span-7">
        <div className="panel-header">
          <div>
            <p className="panel-label">Wedding health score</p>
            <h2>{metrics.healthLabel}</h2>
          </div>
          <span className="status-pill">{metrics.overdueTasks} overdue</span>
        </div>
        <div className="health-layout">
          <div className="score-ring" style={{ "--score": metrics.healthScore }}>
            <strong>{metrics.healthScore}</strong>
          </div>
          <div>
            <p className="muted">{metrics.healthCopy}</p>
            <div className="category-bars">
              <HealthFactor context={context} label="Tasks on track" value={100 - Math.min(100, metrics.overdueTasks * 12)} />
              <HealthFactor context={context} label="Payments current" value={100 - Math.min(100, metrics.paymentsDueSoon * 15)} />
              <HealthFactor context={context} label="Vendors confirmed" value={metrics.vendorConfirmationRate} />
              <HealthFactor context={context} label="RSVP progress" value={metrics.rsvpRate} />
              <HealthFactor context={context} label="Budget control" value={Math.max(0, 100 - Math.max(0, metrics.budgetUsage - 100))} />
            </div>
          </div>
        </div>
      </section>

      <section className="panel span-5">
        <div className="panel-header">
          <div>
            <p className="panel-label">What should I do next?</p>
            <h2>Planner recommendations</h2>
          </div>
        </div>
        <ul className="recommendation-list">
          {recommendations.map((item) => (
            <li key={`${item.title}-${item.reason}`}>
              <span>{item.title}</span>
              <small>{item.reason}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel span-12">
        <div className="panel-header">
          <div>
            <p className="panel-label">Missing info that matters</p>
            <h2>Small gaps that can become planning problems</h2>
          </div>
          <button className="mini-btn" type="button" onClick={() => jumpToView("assistant")}>
            Review all
          </button>
        </div>
        <div className="missing-grid">
          {missingInfo.length ? (
            missingInfo.map((item) => <MissingInfoCard item={item} key={`${item.type}-${item.title}`} />)
          ) : (
            <div className="empty-state">No urgent data gaps found right now.</div>
          )}
        </div>
      </section>

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Budget snapshot</p>
            <h2>{context.formatCurrency(metrics.finalCommitted)} committed</h2>
          </div>
          <span className="status-pill">{context.formatCurrency(metrics.remainingBudget)} left</span>
        </div>
        <div className="progress" aria-label="Budget progress">
          <span style={{ "--value": `${Math.min(100, metrics.budgetUsage)}%` }}></span>
        </div>
        <ul className="mini-list" style={{ marginTop: "14px" }}>
          <li>
            <span>Total budget</span>
            <strong>{context.formatCurrency(workspace.profile.totalBudget)}</strong>
          </li>
          <li>
            <span>Amount paid</span>
            <strong>{context.formatCurrency(metrics.amountPaid)}</strong>
          </li>
          <li>
            <span>Remaining payment</span>
            <strong>{context.formatCurrency(metrics.remainingPayment)}</strong>
          </li>
        </ul>
      </section>

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Upcoming deadlines</p>
            <h2>Next due items</h2>
          </div>
          <button className="mini-btn" type="button" onClick={() => jumpToView("calendar")}>
            Open calendar
          </button>
        </div>
        <ul className="timeline-list">
          {upcomingTasks.length ? (
            upcomingTasks.map((item) => <DeadlineItem context={context} item={item} key={`${item.title}-${item.date}`} />)
          ) : (
            <li>
              <span>No upcoming items</span>
              <small>You are clear for now.</small>
            </li>
          )}
        </ul>
      </section>

      <section className="panel span-4">
        <div className="panel-header">
          <div>
            <p className="panel-label">Vendor status</p>
            <h2>
              {metrics.confirmedVendors}/{metrics.totalVendors} confirmed
            </h2>
          </div>
        </div>
        <div className="progress">
          <span style={{ "--value": `${metrics.vendorConfirmationRate}%` }}></span>
        </div>
        <p className="muted">{metrics.vendorConfirmationRate}% of tracked vendors are booked or confirmed.</p>
      </section>

      <section className="panel span-4">
        <div className="panel-header">
          <div>
            <p className="panel-label">RSVP progress</p>
            <h2>{metrics.rsvpRate}% responded</h2>
          </div>
        </div>
        <div className="progress">
          <span style={{ "--value": `${metrics.rsvpRate}%` }}></span>
        </div>
        <p className="muted">
          {metrics.invitedPax} invited pax, {metrics.attendingPax} attending pax confirmed.
        </p>
      </section>

      <section className="panel span-4">
        <div className="panel-header">
          <div>
            <p className="panel-label">Activity log</p>
            <h2>Recent changes</h2>
          </div>
        </div>
        <ul className="activity-list">
          {recentActivity.map((item) => (
            <li key={item.id}>
              <span>{item.actionDescription}</span>
              <small>{context.formatRelative(item.createdAt)}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export { DashboardPage };
