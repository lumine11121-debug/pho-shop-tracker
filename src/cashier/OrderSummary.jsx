// src/cashier/OrderSummary.jsx
import { useState } from "react";
import { saveOrder } from "../firebase/orderService";
import { addToQueue } from "../db/queueService";
import { formatCurrency, formatOrderNumber } from "../utils/formatters";

export default function OrderSummary({ orderItems, selectedPayment, orderNumber, isOffline, onReturn, onConfirm, onQueueChange }) {
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const orderData = {
    orderNumber,
    items: orderItems.map(item => ({
      itemId: item.itemId,
      name: item.name,
      quantity: item.quantity,
      priceAtOrder: item.price,
      subtotal: item.price * item.quantity
    })),
    total: subtotal,
    paymentMethod: selectedPayment
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      if (!isOffline) {
        await saveOrder(orderData);
        setToast(`Order ${formatOrderNumber(orderNumber)} saved`);
      } else {
        await addToQueue(orderData);
        if (onQueueChange) onQueueChange(); // Refresh queue length in parent
        setToast(`Order ${formatOrderNumber(orderNumber)} saved locally (will sync when online)`);
      }
      setTimeout(() => {
        setToast(null);
        onConfirm();
      }, 1500);
    } catch (err) {
      console.error("Save failed:", err);
      setToast("Save failed. Try again.");
      setTimeout(() => setToast(null), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="summary-container">
      <div className="summary-card">
        <h2>Order Summary</h2>
        <div>Order {formatOrderNumber(orderNumber)}</div>
        {orderItems.map(item => (
          <div key={item.itemId} className="summary-item">
            <span>{item.name} x{item.quantity}</span>
            <span>{formatCurrency(item.price * item.quantity)}</span>
          </div>
        ))}
        <div className="summary-total">Total: {formatCurrency(subtotal)}</div>
        <div>Payment: {selectedPayment.toUpperCase()}</div>
        <div className="summary-buttons">
          <button className="btn-secondary" onClick={onReturn} disabled={saving}>Return</button>
          <button className="btn-primary" onClick={handleConfirm} disabled={saving}>
            {saving ? "Saving..." : "Confirm"}
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}