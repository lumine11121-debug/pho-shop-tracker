import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { SHOP_ID } from "../constants";

export async function addCategory(name) {
  return await addDoc(collection(db, "categories"), { name, shopId: SHOP_ID });
}

export async function renameCategory(categoryId, newName) {
  const ref = doc(db, "categories", categoryId);
  await updateDoc(ref, { name: newName });
}

export async function deleteCategory(categoryId) {
  const ref = doc(db, "categories", categoryId);
  await deleteDoc(ref);
}

export async function getCategories() {
  const q = query(collection(db, "categories"), where("shopId", "==", SHOP_ID));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ categoryId: doc.id, ...doc.data() }));
}