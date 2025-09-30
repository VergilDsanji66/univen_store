// firebaseFunction.js
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updatePassword,
  signOut,
} from "firebase/auth";

import {
  addDoc,
  collection,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";

/* ---- Auth wrappers (as you already had) ---- */
export const doCreateUserWithEmailAndPassword = (email, password) =>
  createUserWithEmailAndPassword(auth, email, password);

export const doSignInWithEmailAndPassword = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const doSigninWithGoogle = () =>
  signInWithPopup(auth, new GoogleAuthProvider());

export const doSignOut = () => signOut(auth);

export const doPasswordReset = (email) => sendPasswordResetEmail(auth, email);
export const doPasswordChange = (password) =>
  updatePassword(auth.currentUser, password);

export const doSendEmailVerification = () =>
  sendEmailVerification(auth.currentUser, {
    url: `${window.location.origin}/profile`,
  });

/* ---- Products: add / subscribe / update / delete ---- */

/**
 * Add a product for the current user.
 */
export const addProductForUser = async ({
  name,
  price,
  description,
  imageUrl,
  category,
}) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  const docRef = await addDoc(collection(db, "products"), {
    userId: user.uid,
    name,
    price,
    description,
    imageUrl,
    category,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
};

/**
 * Subscribe to the current user's products (live updates).
 * Calls `callback(productsArray)` whenever data changes.
 * Returns an unsubscribe function.
 */
export const subscribeToMyProducts = (callback) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  const q = query(
    collection(db, "products"),
    where("userId", "==", user.uid),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(items);
  });
};

/**
 * Update a product by id. (Only allows updating own product.)
 * Partial update—pass only fields you want to change.
 */
export const updateMyProduct = async (productId, fields) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  const ref = doc(db, "products", productId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) throw new Error("Product not found");
  if (snapshot.data().userId !== user.uid) throw new Error("Not authorized");

  await updateDoc(ref, fields);
};

/**
 * Delete a product by id (only own product).
 */
export const deleteMyProduct = async (productId) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  const ref = doc(db, "products", productId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return;
  if (snapshot.data().userId !== user.uid) throw new Error("Not authorized");

  await deleteDoc(ref);
};
