// src/db/syncService.js
import { openDB } from "./indexedDB";
import { getOrdersSince } from "../firebase/orderService";

export async function getLastSyncTimestamp() {
  const db = await openDB();
  const tx = db.transaction("syncMeta", "readonly");
  const store = tx.objectStore("syncMeta");
  const record = await store.get("sync");
  return record ? record.lastSyncTimestamp : null;
}

export async function updateSyncMeta(timestamp) {
  const db = await openDB();
  const tx = db.transaction("syncMeta", "readwrite");
  const store = tx.objectStore("syncMeta");
  const existing = await store.get("sync");
  const newRecord = {
    id: "sync",
    lastSyncTimestamp: timestamp,
    lastSyncDate: new Date().toISOString(),
    firstSyncComplete: existing ? existing.firstSyncComplete : false
  };
  await store.put(newRecord);
  return new Promise((resolve) => { tx.oncomplete = resolve; });
}

export async function setFirstSyncComplete() {
  const db = await openDB();
  const tx = db.transaction("syncMeta", "readwrite");
  const store = tx.objectStore("syncMeta");
  const existing = await store.get("sync");
  const newRecord = {
    id: "sync",
    lastSyncTimestamp: existing ? existing.lastSyncTimestamp : null,
    lastSyncDate: existing ? existing.lastSyncDate : new Date().toISOString(),
    firstSyncComplete: true
  };
  await store.put(newRecord);
  return new Promise((resolve) => { tx.oncomplete = resolve; });
}

export async function getFirstSyncComplete() {
  const db = await openDB();
  const tx = db.transaction("syncMeta", "readonly");
  const store = tx.objectStore("syncMeta");
  const record = await store.get("sync");
  return record ? record.firstSyncComplete : false;
}

export async function incrementalSync() {
  const lastTimestamp = await getLastSyncTimestamp();
  if (!lastTimestamp) return { count: 0 };
  const newOrders = await getOrdersSince(lastTimestamp);
  if (newOrders.length === 0) return { count: 0 };
  const db = await openDB();
  const tx = db.transaction(["orders", "syncMeta"], "readwrite");
  const ordersStore = tx.objectStore("orders");
  for (const order of newOrders) {
    await ordersStore.put(order);
  }
  const newLastTimestamp = newOrders[newOrders.length - 1].timestamp;
  const syncStore = tx.objectStore("syncMeta");
  const existing = await syncStore.get("sync");
  await syncStore.put({
    id: "sync",
    lastSyncTimestamp: newLastTimestamp,
    lastSyncDate: new Date().toISOString(),
    firstSyncComplete: existing ? existing.firstSyncComplete : false
  });
  await new Promise((resolve) => { tx.oncomplete = resolve; });
  return { count: newOrders.length };
}

export async function firstInstallSync(onProgress) {
  // For v1, assume order volume <500; if larger, implement pagination.
  const { getDocs, collection, query, where, orderBy } = await import("firebase/firestore");
  const { db: firestore } = await import("../firebase/firebaseConfig");
  const { SHOP_ID } = await import("../constants");
  const q = query(
    collection(firestore, "orders"),
    where("shopId", "==", SHOP_ID),
    orderBy("timestamp", "asc")
  );
  const snapshot = await getDocs(q);
  const orders = snapshot.docs.map(doc => ({ orderId: doc.id, ...doc.data() }));
  const db = await openDB();
  const tx = db.transaction(["orders", "syncMeta"], "readwrite");
  const ordersStore = tx.objectStore("orders");
  for (const order of orders) {
    await ordersStore.put(order);
  }
  const lastTimestamp = orders.length > 0 ? orders[orders.length - 1].timestamp : null;
  const syncStore = tx.objectStore("syncMeta");
  await syncStore.put({
    id: "sync",
    lastSyncTimestamp: lastTimestamp,
    firstSyncComplete: true,
    lastSyncDate: new Date().toISOString()
  });
  await new Promise((resolve) => { tx.oncomplete = resolve; });
  if (onProgress) onProgress(orders.length, orders.length);
  return orders.length;
}