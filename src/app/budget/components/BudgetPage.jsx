function MetricCard({ label, value, span }) {
  return (
    <article className={`metric-card ${span}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function BudgetPage({ context }) {
  const workspace = context.activeWorkspace();
  const metrics = context.getMetrics(workspace);
  const categoryTotals = context.totalsByCategory(workspace);
  const paymentItems = context.getPaymentItems(workspace).slice(0, 10);

  return (
    <div className="budget-layout">
      <MetricCard label="Total budget" value={context.formatCurrency(workspace.profile.totalBudget)} span="span-3" />
      <MetricCard label="Final committed" value={context.formatCurrency(metrics.finalCommitted)} span="span-3" />
      <MetricCard label="Amount paid" value={context.formatCurrency(metrics.amountPaid)} span="span-3" />
      <MetricCard label="Remaining payment" value={context.formatCurrency(metrics.remainingPayment)} span="span-3" />

      <section className="panel span-7">
        <div className="panel-header">
          <div>
            <p className="panel-label">Cost by category</p>
            <h2>{metrics.budgetUsage}% of total budget used</h2>
          </div>
          <span className="status-pill">
            {metrics.isOverBudget
              ? `${context.formatCurrency(metrics.overBudgetAmount)} over`
              : `${context.formatCurrency(metrics.remainingBudget)} available`}
          </span>
        </div>
        <div className="category-bars">
          {categoryTotals.map((item) => (
            <div className="category-bar" key={item.category}>
              <span>{item.category}</span>
              <div className="progress">
                <span style={{ "--value": `${Math.min(100, item.percent)}%` }}></span>
              </div>
              <strong>{context.formatCurrency(item.total)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="panel span-5">
        <div className="panel-header">
          <div>
            <p className="panel-label">Budget control</p>
            <h2>{metrics.isOverBudget ? "Over budget" : "Within budget"}</h2>
          </div>
        </div>
        <ul className="mini-list">
          <li>
            <span>Estimated task cost</span>
            <strong>{context.formatCurrency(metrics.estimatedTotal)}</strong>
          </li>
          <li>
            <span>Vendor quoted total</span>
            <strong>{context.formatCurrency(metrics.vendorQuotedTotal)}</strong>
          </li>
          <li>
            <span>Vendor final total</span>
            <strong>{context.formatCurrency(metrics.vendorFinalTotal)}</strong>
          </li>
          <li>
            <span>Over budget amount</span>
            <strong>{context.formatCurrency(metrics.overBudgetAmount)}</strong>
          </li>
        </ul>
      </section>

      <section className="table-wrap span-12">
        <div className="panel-header" style={{ padding: "16px 16px 0" }}>
          <div>
            <p className="panel-label">Payment due calendar</p>
            <h2>Upcoming payments</h2>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Status</th>
                <th>Due date</th>
                <th>Final cost</th>
                <th>Paid</th>
                <th>Remaining</th>
              </tr>
            </thead>
            <tbody>
              {paymentItems.map((item) => (
                <tr key={`${item.title}-${item.dueDate}`}>
                  <td>
                    <strong>{item.title}</strong>
                    <br />
                    <small>{item.vendor || "No vendor"}</small>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <span className="status-pill">{item.status}</span>
                  </td>
                  <td>{context.formatDate(item.dueDate)}</td>
                  <td>{context.formatCurrency(item.finalCost)}</td>
                  <td>{context.formatCurrency(item.amountPaid)}</td>
                  <td>{context.formatCurrency(item.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export { BudgetPage };
