import { collection, addDoc, query, where, orderBy, getDocs, Timestamp } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { SHOP_ID } from "../constants";

export async function saveOrder(orderData) {
  const docRef = await addDoc(collection(db, "orders"), {
    ...orderData,
    timestamp: Timestamp.now(),
    shopId: SHOP_ID
  });
  return { ...orderData, orderId: docRef.id };
}

export async function getOrdersSince(timestamp) {
  const q = query(
    collection(db, "orders"),
    where("shopId", "==", SHOP_ID),
    where("timestamp", ">", timestamp),
    orderBy("timestamp", "asc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ orderId: doc.id, ...doc.data() }));
}

export async function getOrdersToday() {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const startTimestamp = Timestamp.fromDate(todayStart);
  const q = query(
    collection(db, "orders"),
    where("shopId", "==", SHOP_ID),
    where("timestamp", ">=", startTimestamp),
    orderBy("timestamp", "asc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ orderId: doc.id, ...doc.data() }));
}