// src/cashier/CashierScreen.jsx
import { useState } from "react";
import { useMenu } from "../hooks/useMenu";
import { useWriteQueue } from "../hooks/useWriteQueue";
import { useNextOrderNumber } from "../hooks/useNextOrderNumber";
import OrderSummary from "./OrderSummary";
import { PAYMENT_METHODS } from "../constants";
import { formatCurrency } from "../utils/formatters";

export default function CashierScreen() {
  const { menuItems, categories, loading } = useMenu();
  const { queueLength, isOffline, refreshQueueLength } = useWriteQueue();
  const { nextNumber } = useNextOrderNumber();

  const [orderItems, setOrderItems] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState("");
  const [searchText, setSearchText] = useState("");
  const [activeCategory, setActiveCategory] = useState(null);
  const [showSummary, setShowSummary] = useState(false);

  if (loading) return <div className="text-center mt-2">Loading menu...</div>;
  if (!menuItems.length) return <div className="text-center mt-2">No menu items. Ask owner to add items in Shop Management.</div>;

  const filteredItems = menuItems.filter(item => {
    if (item.outOfStock) return false;
    const matchesCategory = !activeCategory || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchText.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const runningTotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const addToOrder = (menuItem) => {
    const existing = orderItems.find(i => i.itemId === menuItem.itemId);
    if (existing) {
      setOrderItems(orderItems.map(i => i.itemId === menuItem.itemId ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setOrderItems([...orderItems, { ...menuItem, quantity: 1 }]);
    }
  };

  const updateQuantity = (itemId, delta) => {
    setOrderItems(orderItems.map(i => {
      if (i.itemId !== itemId) return i;
      const newQty = i.quantity + delta;
      return newQty <= 0 ? null : { ...i, quantity: newQty };
    }).filter(Boolean));
  };

  const removeItem = (itemId) => {
    setOrderItems(orderItems.filter(i => i.itemId !== itemId));
  };

  if (showSummary) {
    return (
      <OrderSummary
        orderItems={orderItems}
        selectedPayment={selectedPayment}
        orderNumber={nextNumber}
        isOffline={isOffline}
        onQueueChange={refreshQueueLength}
        onReturn={() => setShowSummary(false)}
        onConfirm={() => {
          setOrderItems([]);
          setSelectedPayment("");
          setShowSummary(false);
        }}
      />
    );
  }

  return (
    <div className="cashier-layout">
      {isOffline && <div className="offline-banner">⚠️ Working offline — orders will sync when connected</div>}
      {queueLength > 0 && <div className="offline-banner" style={{ background: "rgba(74,158,232,0.2)", borderColor: "var(--sky)", color: "var(--sky)" }}>📦 {queueLength} order(s) waiting to sync</div>}
      
      <div className="menu-panel">
        <div className="menu-header">
          <input type="text" placeholder="Search items..." className="search-input" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        </div>
        <div className="category-filter">
          <button className={`category-chip ${!activeCategory ? "active" : ""}`} onClick={() => setActiveCategory(null)}>All</button>
          {categories.map(cat => (
            <button key={cat} className={`category-chip ${activeCategory === cat ? "active" : ""}`} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}>{cat}</button>
          ))}
        </div>
        <div className="item-grid">
          {filteredItems.map(item => (
            <div key={item.itemId} className="menu-item" onClick={() => addToOrder(item)}>
              <div className="menu-item-name">{item.name}</div>
              <div className="menu-item-price">{formatCurrency(item.price)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="order-panel">
        <h3>Current Order</h3>
        <div className="order-list">
          {orderItems.length === 0 && <div className="text-center" style={{ color: "var(--text3)", padding: 20 }}>Tap items to add</div>}
          {orderItems.map(item => (
            <div key={item.itemId} className="order-item">
              <div><strong>{item.name}</strong> x{item.quantity} = {formatCurrency(item.price * item.quantity)}</div>
              <div className="order-item-controls">
                <button onClick={() => updateQuantity(item.itemId, -1)}>−</button>
                <button onClick={() => updateQuantity(item.itemId, 1)}>+</button>
                <button onClick={() => removeItem(item.itemId)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
        <div className="order-total">Total: {formatCurrency(runningTotal)}</div>
        <div className="payment-selector">
          {PAYMENT_METHODS.map(method => (
            <div key={method} className={`payment-option ${selectedPayment === method ? "selected" : ""}`} onClick={() => setSelectedPayment(method)}>
              {method.toUpperCase()}
            </div>
          ))}
        </div>
        <button className="btn-primary" disabled={orderItems.length === 0 || !selectedPayment} onClick={() => setShowSummary(true)}>
          Confirm Order
        </button>
      </div>
    </div>
  );
}
