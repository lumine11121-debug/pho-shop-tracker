// src/db/queueService.js
import { openDB } from "./indexedDB";
import { saveOrder } from "../firebase/orderService";

export async function addToQueue(orderData) {
  const db = await openDB();
  if (!db.objectStoreNames.contains("writeQueue")) {
    console.error("writeQueue store not found");
    return;
  }
  const tx = db.transaction("writeQueue", "readwrite");
  const store = tx.objectStore("writeQueue");
  const queueItem = {
    orderId: `local_${Date.now()}_${Math.random()}`,
    orderData,
    queuedAt: new Date().toISOString(),
    retryCount: 0
  };
  await store.add(queueItem);
  await new Promise((resolve) => { tx.oncomplete = resolve; });
  console.log("Order added to queue:", queueItem.orderId);
}

export async function getQueue() {
  const db = await openDB();
  if (!db.objectStoreNames.contains("writeQueue")) {
    return [];
  }
  const tx = db.transaction("writeQueue", "readonly");
  const store = tx.objectStore("writeQueue");
  const items = await new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const safeItems = Array.isArray(items) ? items : [];
  return safeItems.sort((a, b) => new Date(a.queuedAt) - new Date(b.queuedAt));
}

export async function removeFromQueue(orderId) {
  const db = await openDB();
  if (!db.objectStoreNames.contains("writeQueue")) return;
  const tx = db.transaction("writeQueue", "readwrite");
  const store = tx.objectStore("writeQueue");
  await store.delete(orderId);
  await new Promise((resolve) => { tx.oncomplete = resolve; });
}

export async function flushQueue(onProgress) {
  const queue = await getQueue();
  if (queue.length === 0) return { success: 0, failed: 0 };
  let success = 0, failed = 0;
  for (const item of queue) {
    try {
      const saved = await saveOrder(item.orderData);
      const db = await openDB();
      const ordersTx = db.transaction("orders", "readwrite");
      const ordersStore = ordersTx.objectStore("orders");
      await ordersStore.put(saved);
      await new Promise((resolve) => { ordersTx.oncomplete = resolve; });
      const delTx = db.transaction("writeQueue", "readwrite");
      const delStore = delTx.objectStore("writeQueue");
      await delStore.delete(item.orderId);
      await new Promise((resolve) => { delTx.oncomplete = resolve; });
      db.close();
      success++;
      if (onProgress) onProgress(success, queue.length);
    } catch (err) {
      console.error("Failed to flush queue item:", err);
      failed++;
    }
  }
  return { success, failed };
}