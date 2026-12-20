import React from "react";
import "./TaglineSection.css";

const SummaryPanel = ({ stats, currency, sku }) => {
  const { lowStock, topItem, count } = stats;

  return (
    <section className="card summary-card">
      <h2>At a glance</h2>

      {count === 0 ? (
        <p className="summary-empty">Add products to see insights here.</p>
      ) : (
        <div className="summary-body">
          <div className="summary-block">
            <span className="summary-label">Most valuable item</span>
            {topItem ? (
              <div className="summary-highlight">
                <span className="summary-highlight-name">{topItem.name}</span>
                <span className="summary-highlight-value">{currency(topItem.price)}</span>
              </div>
            ) : (
              <span className="summary-muted">—</span>
            )}
          </div>

          <div className="summary-block">
            <span className="summary-label">
              Running low {lowStock.length > 0 && <em>({lowStock.length})</em>}
            </span>
            {lowStock.length === 0 ? (
              <span className="summary-muted">Everything's well stocked.</span>
            ) : (
              <ul className="summary-list">
                {lowStock.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <span className="summary-list-sku">{sku(p.id)}</span>
                    <span className="summary-list-name">{p.name}</span>
                    <span className="summary-list-qty">{p.quantity} left</span>
                  </li>
                ))}
                {lowStock.length > 5 && (
                  <li className="summary-list-more">+{lowStock.length - 5} more</li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default SummaryPanel;