// src/utils/chartHelpers.js
export function filterByPeriod(orders, period, referenceDate = new Date()) {
  const now = referenceDate;
  let startDate;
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
  } else {
    return orders;
  }
  return orders.filter(order => order.timestamp?.toDate() >= startDate);
}

export function groupByHour(orders) {
  const hourly = Array(24).fill(0);
  for (const order of orders) {
    const hour = order.timestamp?.toDate().getHours();
    if (hour !== undefined) hourly[hour] += order.total || 0;
  }
  return hourly;
}

export function sortItemsByRevenue(items) {
  return [...items].sort((a,b) => b.revenue - a.revenue);
}

export function sortItemsByQuantity(items) {
  return [...items].sort((a,b) => b.quantity - a.quantity);
}

export function deriveAllSections(orders) {
  let totalRevenue = 0;
  const paymentSplit = { cash: 0, gcash: 0, paymaya: 0 };
  const itemMap = new Map();
  const hourlyRevenue = Array(24).fill(0);
  for (const order of orders) {
    totalRevenue += order.total || 0;
    const method = order.paymentMethod;
    if (paymentSplit[method] !== undefined) paymentSplit[method] += order.total || 0;
    if (order.items) {
      for (const item of order.items) {
        if (!itemMap.has(item.itemId)) {
          itemMap.set(item.itemId, { name: item.name, revenue: 0, quantity: 0 });
        }
        const entry = itemMap.get(item.itemId);
        entry.revenue += item.subtotal || (item.priceAtOrder * item.quantity);
        entry.quantity += item.quantity;
      }
    }
    const hour = order.timestamp?.toDate().getHours();
    if (hour !== undefined) hourlyRevenue[hour] += order.total || 0;
  }
  const itemsPerformance = Array.from(itemMap.entries()).map(([id, val]) => ({
    itemId: id, name: val.name, revenue: val.revenue, quantity: val.quantity
  }));
  return { totalRevenue, orderCount: orders.length, paymentSplit, itemsPerformance, salesByHour: hourlyRevenue };
}