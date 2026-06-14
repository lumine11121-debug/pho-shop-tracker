import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { SHOP_ID } from "../constants";

export async function addMenuItem(item) {
  return await addDoc(collection(db, "menu"), { ...item, shopId: SHOP_ID });
}

export async function updateMenuItem(itemId, updates) {
  const ref = doc(db, "menu", itemId);
  await updateDoc(ref, updates);
}

export async function toggleOutOfStock(itemId, currentStatus) {
  const ref = doc(db, "menu", itemId);
  await updateDoc(ref, { outOfStock: !currentStatus });
}

export async function deleteMenuItem(itemId) {
  const ref = doc(db, "menu", itemId);
  await deleteDoc(ref);
}

export async function getMenuItems() {
  const q = query(collection(db, "menu"), where("shopId", "==", SHOP_ID));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ itemId: doc.id, ...doc.data() }));
}