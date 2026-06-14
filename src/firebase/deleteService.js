import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "./firebaseConfig";
import { SHOP_ID } from "../constants";

export async function deleteCollection(collectionName) {
  const q = collection(db, collectionName);
  const snapshot = await getDocs(q);
  for (const docSnap of snapshot.docs) {
    await deleteDoc(doc(db, collectionName, docSnap.id));
  }
}