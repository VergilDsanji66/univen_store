import { createUserWithEmailAndPassword, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updatePassword, signOut } from "firebase/auth";
import { addDoc, collection, serverTimestamp, onSnapshot, query, where, orderBy, doc, updateDoc, deleteDoc, getDoc, setDoc, getDocs } from "firebase/firestore";

import { auth, db } from "../firebase";

/* =========================
   AUTH WRAPPERS (email/pw)
   ========================= */
export const doCreateUserWithEmailAndPassword = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const doSignInWithEmailAndPassword = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const doSigninWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider()); // you said no need now, leaving for later
export const doSignOut = () => signOut(auth);
export const doPasswordReset = (email) => sendPasswordResetEmail(auth, email);
export const doPasswordChange = (password) => updatePassword(auth.currentUser, password);
export const doSendEmailVerification = () => sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/profile` });

/* ======================================
   USER PROFILE: save contact / location
   ====================================== */
/**
 * Upsert a user profile with contact + location fields.
 * Fields: studentNo, email, onCampus, residence, phone, whatsapp
 */
export const upsertUserProfile = async ({ uid, studentNo, studentEmail, onCampus, residence, phone, whatsapp }) => {
  if (!uid) throw new Error("Missing uid for profile");
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);

  const payload = {
    studentNo: studentNo || "",
    email: studentEmail || "",
    onCampus: !!onCampus,
    residence: residence || "",
    phone: phone || "",
    whatsapp: whatsapp || null,
    updatedAt: serverTimestamp(),
  };
  if (!snap.exists()) payload.createdAt = serverTimestamp();
  await setDoc(ref, payload, { merge: true });
};

/* ============================
   PRODUCTS: ADD / SUBSCRIBE / UPDATE / DELETE
   ============================ */
/**
 * Add a product for the current logged-in user.
 * Fields: name, price (number), description, imageUrl, category
 */
// Get user profile document
export const getUserProfile = async (uid) => {
  if (!uid) return null;
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
};


export const addProductForUser = async ({ name, price, description, imageUrl, category }) => {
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
 * Subscribe to current user's products with ordering by createdAt desc.
 * Has a fallback if the required composite index is missing/building.
 * onNext(items), onErr(err)
 */
export const subscribeToMyProducts = (onNext, onErr) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  // Preferred (requires composite index: userId ASC, createdAt DESC)
  const qOrdered = query(collection(db, "products"), where("userId", "==", user.uid), orderBy("createdAt", "desc"));

  let unsub = onSnapshot(
    qOrdered,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onNext(items);
    },
    (err) => {
      // Fallback: drop orderBy, sort client-side
      if (err?.code === "failed-precondition") {
        try { unsub && unsub(); } catch {}
        const qUnordered = query(collection(db, "products"), where("userId", "==", user.uid));
        unsub = onSnapshot(
          qUnordered,
          (snap2) => {
            const items = snap2.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => {
                const ta = a.createdAt?.toMillis?.() ?? 0;
                const tb = b.createdAt?.toMillis?.() ?? 0;
                return tb - ta;
              });
            onNext(items);
          },
          (err2) => onErr?.(err2)
        );
      } else {
        onErr?.(err);
      }
    }
  );

  return () => unsub && unsub();
};

/**
 * Update a product (only if it belongs to current user).
 * Pass a partial 'fields' object with the keys you want to change.
 */
export const updateMyProduct = async (productId, fields) => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not logged in");

  const ref = doc(db, "products", productId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) throw new Error("Product not found");
  if (snapshot.data().userId !== user.uid) throw new Error("Not authorized");

  await updateDoc(ref, { ...fields, updatedAt: serverTimestamp() });
};

/**
 * Delete a product (only if it belongs to current user).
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

/* ============================
   PRODUCTS: FETCH ALL (once)
   ============================ */
/**
 * Fetch all products once.
 * You can ignore userId in your UI; we return the common fields you display.
 */
// Fetch all products and join in seller contact/location from users/{uid}
export const getAllProducts = async () => {
  const snap = await getDocs(collection(db, "products"));
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Collect unique seller uids to fetch their profiles
  const uidSet = new Set(rows.map((r) => r.userId).filter(Boolean));

  // Fetch each profile (users/{uid})
  const profiles = {};
  await Promise.all(
    [...uidSet].map(async (uid) => {
      const pSnap = await getDoc(doc(db, "users", uid));
      profiles[uid] = pSnap.exists() ? pSnap.data() : null;
    })
  );

  // Build final result with seller info
  return rows.map((r) => {
    const profile = r.userId ? profiles[r.userId] : null;
    return {
      id: r.id,
      name: r.name || "",
      price: r.price || 0,
      category: r.category || "",
      imageUrl: r.imageUrl || "",
      description: r.description || "",
      residence: profile?.residence || "",
      phone: profile?.phone || "",
      whatsapp: profile?.whatsapp ?? null, // keep null if not set
    };
  });
};

