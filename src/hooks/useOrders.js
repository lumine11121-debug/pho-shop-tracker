// src/hooks/useOrders.js
import { useState, useEffect } from "react";
import { collection, query, where, orderBy, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { SHOP_ID } from "../constants";
import { openDB } from "../db/indexedDB";

export function useOrders(period, isLive = false) {
  const [data, setData] = useState({
    totalRevenue: 0,
    orderCount: 0,
    paymentSplit: { cash: 0, gcash: 0, paymaya: 0 },
    itemsPerformance: [],
    salesByHour: Array(24).fill(0)
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Live today (only for period="day" and isLive=true, i.e., MiddleTab on "day")
    if (period === "day" && isLive) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const startTimestamp = Timestamp.fromDate(todayStart);
      const q = query(
        collection(db, "orders"),
        where("shopId", "==", SHOP_ID),
        where("timestamp", ">=", startTimestamp),
        orderBy("timestamp", "asc")
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const orders = snapshot.docs.map(doc => ({ orderId: doc.id, ...doc.data() }));
        setData(deriveAllSections(orders));
        setLoading(false);
      }, (err) => {
        setError(err.message);
        setLoading(false);
      });
      return () => unsubscribe();
    }

    // Historical data from IndexedDB (for week, month, year, alltime, and also day when isLive=false)
    let isMounted = true;
    setLoading(true);
    (async () => {
      try {
        const idb = await openDB();
        if (!idb.objectStoreNames.contains("orders")) {
          if (isMounted) setLoading(false);
          return;
        }
        const tx = idb.transaction("orders", "readonly");
        const store = tx.objectStore("orders");
        const allOrdersRaw = await store.getAll();
        const allOrders = Array.isArray(allOrdersRaw) ? allOrdersRaw : [];

        // Apply date filter based on period
        let filteredOrders = allOrders;
        const now = new Date();
        let startDate = null;

        if (period === "day") {
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        } else if (period === "week") {
          const day = now.getDay();
          const diff = day === 0 ? -6 : 1 - day;
          startDate = new Date(now);
          startDate.setDate(now.getDate() + diff);
          startDate.setHours(0,0,0,0);
        } else if (period === "month") {
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        } else if (period === "year") {
          startDate = new Date(now.getFullYear(), 0, 1);
        } else if (period === "alltime") {
          startDate = null; // no filter
        }

        if (startDate) {
          filteredOrders = allOrders.filter(order => {
            const orderDate = order.timestamp?.toDate?.() || new Date(order.timestamp);
            return orderDate >= startDate;
          });
        }

        if (isMounted) setData(deriveAllSections(filteredOrders));
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, [period, isLive]);

  return { ...data, loading, error };
}

function deriveAllSections(orders) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  let totalRevenue = 0;
  const paymentSplit = { cash: 0, gcash: 0, paymaya: 0 };
  const itemMap = new Map();
  const hourlyRevenue = Array(24).fill(0);

  for (const order of safeOrders) {
    totalRevenue += order.total || 0;
    const method = order.paymentMethod;
    if (paymentSplit[method] !== undefined) paymentSplit[method] += order.total || 0;

    if (Array.isArray(order.items)) {
      for (const item of order.items) {
        if (!itemMap.has(item.itemId)) {
          itemMap.set(item.itemId, { name: item.name, revenue: 0, quantity: 0 });
        }
        const entry = itemMap.get(item.itemId);
        entry.revenue += item.subtotal || (item.priceAtOrder * item.quantity);
        entry.quantity += item.quantity;
      }
    }

    const hour = order.timestamp?.toDate?.()?.getHours() ?? new Date(order.timestamp).getHours();
    if (!isNaN(hour) && hour >= 0 && hour < 24) hourlyRevenue[hour] += order.total || 0;
  }

  const itemsPerformance = Array.from(itemMap.entries()).map(([id, val]) => ({
    itemId: id,
    name: val.name,
    revenue: val.revenue,
    quantity: val.quantity
  }));

  return {
    totalRevenue,
    orderCount: safeOrders.length,
    paymentSplit,
    itemsPerformance,
    salesByHour: hourlyRevenue
  };
}