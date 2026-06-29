function MetricCard({ label, value, span }) {
  return (
    <article className={`metric-card ${span}`}>
      <span>{label}</span>
      <strong>{value}</strong>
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

function GuestList({ guests, emptyLabel }) {
  if (!guests.length) {
    return (
      <li>
        <span>{emptyLabel}</span>
      </li>
    );
  }

  return guests.map((guest) => (
    <li key={guest.id}>
      <span>{guest.name}</span>
      <strong>{guest.paxCount} pax</strong>
    </li>
  ));
}

function ParentPage({ context }) {
  const workspace = context.activeWorkspace();
  const brideGuests = workspace.guests.filter((guest) => guest.side === "Bride");
  const groomGuests = workspace.guests.filter((guest) => guest.side === "Groom");
  const decisions = workspace.cards
    .filter((card) => card.status === "Needs Decision" || card.tags.includes("Need Family Approval"))
    .slice(0, 8);
  const weddingDay = workspace.cards
    .filter((card) => ["Wedding Day Rundown", "Guest List", "Catering"].includes(card.category))
    .slice(0, 8);

  return (
    <div className="parent-layout">
      <MetricCard label="Bride side pax" value={context.sum(brideGuests, "paxCount")} span="span-3" />
      <MetricCard label="Groom side pax" value={context.sum(groomGuests, "paxCount")} span="span-3" />
      <MetricCard label="Family decisions" value={decisions.length} span="span-3" />
      <MetricCard
        label="VIP tables"
        value={workspace.guests.filter((guest) => String(guest.tableNumber).toUpperCase().includes("VIP")).length}
        span="span-3"
      />

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Guest list by family side</p>
            <h2>Bride family</h2>
          </div>
        </div>
        <ul className="mini-list">
          <GuestList guests={brideGuests.slice(0, 8)} emptyLabel="No bride-side guests yet" />
        </ul>
      </section>

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Guest list by family side</p>
            <h2>Groom family</h2>
          </div>
        </div>
        <ul className="mini-list">
          <GuestList guests={groomGuests.slice(0, 8)} emptyLabel="No groom-side guests yet" />
        </ul>
      </section>

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Important decisions needed</p>
            <h2>Family approval queue</h2>
          </div>
        </div>
        <ul className="timeline-list">
          {decisions.length ? (
            decisions.map((card) => (
              <DeadlineItem
                context={context}
                item={{ title: card.title, type: card.category, owner: card.decisionMaker, date: card.dueDate }}
                key={card.id}
              />
            ))
          ) : (
            <li>
              <span>No pending family decisions</span>
              <small>Nice and calm.</small>
            </li>
          )}
        </ul>
      </section>

      <section className="panel span-6">
        <div className="panel-header">
          <div>
            <p className="panel-label">Wedding day schedule</p>
            <h2>Key family-facing items</h2>
          </div>
        </div>
        <ul className="timeline-list">
          {weddingDay.map((card) => (
            <DeadlineItem
              context={context}
              item={{ title: card.title, type: card.status, owner: card.assignedTo, date: card.dueDate }}
              key={card.id}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

export { ParentPage };
