import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase';

/** All documents in a collection owned by the given family members. */
export async function fetchFamilyDocs(name, members) {
  const snapshot = await getDocs(query(collection(db, name), where('userId', 'in', members)));
  return {
    docs: snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
    fromCache: snapshot.metadata.fromCache
  };
}

/**
 * Repairs, or `denied: true` if the Firestore rules do not allow reading them, so that
 * vehicles and bills still load. Other failures throw.
 */
export async function fetchRepairs(members) {
  try {
    return { ...(await fetchFamilyDocs('repairs', members)), denied: false };
  } catch (err) {
    if (err.code !== 'permission-denied') throw err;
    console.warn('Firestore rules do not allow reading repairs:', err);
    return { docs: [], fromCache: false, denied: true };
  }
}
