// src/db/indexedDB.js
const DB_NAME = "PhoShopDB";
const DB_VERSION = 2;  // Incremented to force upgrade

export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains("orders")) {
        const ordersStore = db.createObjectStore("orders", { keyPath: "orderId" });
        ordersStore.createIndex("timestamp", "timestamp");
        ordersStore.createIndex("paymentMethod", "paymentMethod");
        ordersStore.createIndex("shopId", "shopId");
        ordersStore.createIndex("orderNumber", "orderNumber");
      }
      if (!db.objectStoreNames.contains("menuCache")) {
        const menuStore = db.createObjectStore("menuCache", { keyPath: "itemId" });
        menuStore.createIndex("category", "category");
        menuStore.createIndex("outOfStock", "outOfStock");
      }
      if (!db.objectStoreNames.contains("writeQueue")) {
        db.createObjectStore("writeQueue", { keyPath: "orderId" });
      }
      if (!db.objectStoreNames.contains("syncMeta")) {
        db.createObjectStore("syncMeta", { keyPath: "id" });
      }
    };
  });
}