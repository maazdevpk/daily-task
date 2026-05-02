import { doc, updateDoc, getDoc, setDoc, increment } from 'firebase/firestore';
import { db, auth } from './firebase';

export async function updateXP(amount: number) {
  if (!auth.currentUser) return;
  const profileRef = doc(db, "users", auth.currentUser.uid);
  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        points: amount > 0 ? amount : 0,
        displayName: auth.currentUser.displayName || "User",
        email: auth.currentUser.email,
        uid: auth.currentUser.uid,
        photoURL: auth.currentUser.photoURL,
        createdAt: new Date().toISOString(),
        language: "en"
      });
    } else {
      await updateDoc(profileRef, {
        points: increment(amount),
        displayName: auth.currentUser.displayName || snap.data().displayName,
        photoURL: auth.currentUser.photoURL || snap.data().photoURL
      });
    }
  } catch (error) {
    console.error("Failed to update XP:", error);
  }
}
