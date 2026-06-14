// src/owner/MiddleTab.jsx
import { useState } from "react";
import { useOrders } from "../hooks/useOrders";
import { formatCurrency } from "../utils/formatters";
import { sortItemsByRevenue, sortItemsByQuantity } from "../utils/chartHelpers";

export default function MiddleTab({ period }) {
  const isLiveToday = period === "day";
  const { totalRevenue, orderCount, paymentSplit, itemsPerformance, salesByHour, loading, error } = useOrders(period, isLiveToday);
  const [sortMode, setSortMode] = useState("revenue");

  if (loading) return <div className="text-center mt-2">Loading...</div>;
  if (error) return <div className="text-center mt-2" style={{ color: "var(--red)" }}>Error: {error}</div>;

  const sortedItems = sortMode === "revenue" ? sortItemsByRevenue(itemsPerformance) : sortItemsByQuantity(itemsPerformance);

  const maxHourValue = Math.max(...salesByHour, 1);
  const chartBars = salesByHour.map((value, hour) => ({
    hour,
    height: (value / maxHourValue) * 100
  }));

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-title">Total Revenue</div>
        <div className="stat-value">{formatCurrency(totalRevenue)}</div>
      </div>
      <div className="stat-card">
        <div className="stat-title">Number of Orders</div>
        <div className="stat-value">{orderCount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-title">Cash vs Digital Split</div>
        <div className="split-row"><span>Cash</span><span>{formatCurrency(paymentSplit.cash || 0)}</span></div>
        <div className="split-row"><span>GCash</span><span>{formatCurrency(paymentSplit.gcash || 0)}</span></div>
        <div className="split-row"><span>PayMaya</span><span>{formatCurrency(paymentSplit.paymaya || 0)}</span></div>
      </div>
      <div className="stat-card">
        <div className="stat-title">All Items Performance</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button className={`btn-secondary ${sortMode === "revenue" ? "active" : ""}`} style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => setSortMode("revenue")}>By Revenue</button>
          <button className={`btn-secondary ${sortMode === "quantity" ? "active" : ""}`} style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => setSortMode("quantity")}>By Quantity</button>
        </div>
        {sortedItems.slice(0, 10).map(item => (
          <div key={item.itemId} className="item-performance-row">
            <span>{item.name}</span>
            <span>{formatCurrency(item.revenue)} ({item.quantity})</span>
          </div>
        ))}
      </div>
      <div className="stat-card">
        <div className="stat-title">Sales by Hour</div>
        <div className="chart-container">
          <div className="chart-bars">
            {chartBars.map(({ hour, height }) => (
              <div key={hour} className="bar" style={{ height: `${height}%` }}></div>
            ))}
          </div>
          <div className="chart-labels">
            {[0, 6, 12, 18, 23].map(h => <span key={h}>{h}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}