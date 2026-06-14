// src/utils/formatters.js
export function formatCurrency(amount) {
  return `₱${amount.toFixed(2)}`;
}

export function formatTime(timestamp) {
  if (!timestamp || !timestamp.toDate) return "";
  const date = timestamp.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(timestamp) {
  if (!timestamp || !timestamp.toDate) return "";
  const date = timestamp.toDate();
  return date.toLocaleDateString();
}

export function formatOrderNumber(num) {
  return `#${num}`;
}