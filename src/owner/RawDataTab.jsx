// src/owner/RawDataTab.jsx
import { useState, useEffect } from "react";
import { openDB } from "../db/indexedDB";
import { formatCurrency, formatTime, formatOrderNumber } from "../utils/formatters";

export default function RawDataTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [displayMode, setDisplayMode] = useState("collapsed");
  const [timePeriod, setTimePeriod] = useState("alltime");
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    async function loadOrders() {
      setLoading(true);
      try {
        const db = await openDB();
        // Check if orders store exists
        if (!db.objectStoreNames.contains("orders")) {
          setOrders([]);
          setLoading(false);
          return;
        }
        const tx = db.transaction("orders", "readonly");
        const store = tx.objectStore("orders");
        const allOrdersRaw = await store.getAll();
        // Ensure it's an array
        let allOrders = Array.isArray(allOrdersRaw) ? allOrdersRaw : [];
        // Sort by timestamp descending
        allOrders.sort((a, b) => {
          const t1 = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : (a.timestamp || 0);
          const t2 = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : (b.timestamp || 0);
          return t2 - t1;
        });
        // Filter by time period if needed
        if (timePeriod !== "alltime") {
          const now = new Date();
          let startDate;
          if (timePeriod === "day") {
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          } else if (timePeriod === "week") {
            const day = now.getDay();
            const diff = day === 0 ? -6 : 1 - day;
            startDate = new Date(now);
            startDate.setDate(now.getDate() + diff);
            startDate.setHours(0,0,0,0);
          } else if (timePeriod === "month") {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          } else if (timePeriod === "year") {
            startDate = new Date(now.getFullYear(), 0, 1);
          }
          if (startDate) {
            allOrders = allOrders.filter(order => {
              const orderDate = order.timestamp?.toDate ? order.timestamp.toDate() : new Date(order.timestamp);
              return orderDate >= startDate;
            });
          }
        }
        setOrders(allOrders);
      } catch (err) {
        console.error("Failed to load orders:", err);
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, [timePeriod]);

  if (loading) return <div className="text-center mt-2">Loading orders...</div>;
  if (orders.length === 0) return <div className="text-center mt-2">No orders yet.</div>;

  return (
    <div>
      <div className="period-filter">
        {["alltime", "day", "week", "month", "year"].map(p => (
          <button key={p} className={`period-chip ${timePeriod === p ? "active" : ""}`} onClick={() => setTimePeriod(p)}>{p.toUpperCase()}</button>
        ))}
      </div>
      <div style={{ marginBottom: 12 }}>
        <button className="btn-secondary" onClick={() => setDisplayMode(displayMode === "collapsed" ? "full" : "collapsed")}>
          {displayMode === "collapsed" ? "Show Full Detail" : "Show Collapsed"}
        </button>
      </div>
      {orders.map(order => (
        <div key={order.orderId} className="raw-data-row">
          <div className="raw-data-collapsed" onClick={() => setExpandedId(expandedId === order.orderId ? null : order.orderId)}>
            <span><strong>{formatOrderNumber(order.orderNumber)}</strong> {formatTime(order.timestamp)}</span>
            <span>{formatCurrency(order.total)}</span>
            <span>{order.paymentMethod?.toUpperCase()}</span>
          </div>
          {(displayMode === "full" || expandedId === order.orderId) && (
            <div className="raw-data-expanded">
              {order.items?.map(item => (
                <div key={item.itemId}>{item.name} x{item.quantity} = {formatCurrency(item.priceAtOrder * item.quantity)}</div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
