// src/owner/AllTimeSummary.jsx
import { useOrders } from "../hooks/useOrders";
import { formatCurrency } from "../utils/formatters";
import { sortItemsByRevenue, sortItemsByQuantity } from "../utils/chartHelpers";
import { useState } from "react";

export default function AllTimeSummary({ onBack }) {
  const { totalRevenue, orderCount, paymentSplit, itemsPerformance, salesByHour, loading, error } = useOrders("alltime", false);
  const [sortMode, setSortMode] = useState("revenue");

  if (loading) return <div className="text-center mt-2">Loading all-time summary...</div>;
  if (error) return <div className="text-center mt-2" style={{ color: "var(--red)" }}>Error: {error}</div>;

  const items = Array.isArray(itemsPerformance) ? itemsPerformance : [];
  const sortedItems = sortMode === "revenue" ? sortItemsByRevenue(items) : sortItemsByQuantity(items);
  const maxHour = Math.max(...salesByHour, 1);
  const chartBars = salesByHour.map((value, hour) => ({ hour, height: (value / maxHour) * 100 }));

  return (
    <div>
      <button className="btn-secondary" onClick={onBack} style={{ marginBottom: 16 }}>← Back to Dashboard</button>
      <div className="last-synced">Last synced: {new Date().toLocaleString()}</div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-title">Total Revenue (All Time)</div><div className="stat-value">{formatCurrency(totalRevenue)}</div></div>
        <div className="stat-card"><div className="stat-title">Number of Orders</div><div className="stat-value">{orderCount}</div></div>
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
            <div key={item.itemId} className="item-performance-row"><span>{item.name}</span><span>{formatCurrency(item.revenue)} ({item.quantity})</span></div>
          ))}
          {sortedItems.length === 0 && <div className="text-center" style={{ color: "var(--text3)" }}>No items sold.</div>}
        </div>
        <div className="stat-card">
          <div className="stat-title">Sales by Hour</div>
          <div className="chart-container"><div className="chart-bars">{chartBars.map(({ hour, height }) => <div key={hour} className="bar" style={{ height: `${height}%` }}></div>)}</div><div className="chart-labels">{chartBars.filter((_,i)=> i%4===0).map(({hour})=><span key={hour}>{hour}</span>)}</div></div>
        </div>
      </div>
    </div>
  );
}
