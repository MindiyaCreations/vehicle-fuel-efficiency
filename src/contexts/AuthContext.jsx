import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { auth, googleProvider, db, browserPopupRedirectResolver } from '../firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  arrayUnion, 
  arrayRemove 
} from 'firebase/firestore';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentUserData, setCurrentUserData] = useState(null);
  const [familyData, setFamilyData] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  async function signInWithGoogle() {
    try {
      return await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    } catch (err) {
      // If IndexedDB or transient browser database closing occurs during popup focus loss, retry once
      if (err?.message && (err.message.includes('Database is closing') || err.message.includes('closing/hidden'))) {
        console.warn("Storage temporarily suspended during popup focus change. Retrying sign-in...", err);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      }
      throw err;
    }
  }

  function signInWithGoogleRedirect() {
    return signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
  }

  function logout() {
    setCurrentUserData(null);
    setFamilyData(null);
    setFamilyMembers([]);
    return signOut(auth);
  }

  // Join an existing family by Family ID
  async function joinFamily(targetFamilyId) {
    if (!currentUser) throw new Error("User not authenticated.");
    const trimmedId = targetFamilyId?.trim();
    if (!trimmedId) throw new Error("Please enter a valid Family ID.");

    const activeFamilyId = currentUserData?.familyId || currentUser.uid;
    if (trimmedId === activeFamilyId) {
      throw new Error("You are already a member of this family.");
    }

    const targetFamilyRef = doc(db, 'families', trimmedId);
    const targetFamilySnap = await getDoc(targetFamilyRef);
    if (!targetFamilySnap.exists()) {
      throw new Error("Family not found. Please verify the Family ID.");
    }

    const targetData = targetFamilySnap.data();
    const currentMembers = targetData.members || [];
    if (currentMembers.length >= 10) {
      throw new Error("This family has reached the maximum limit of 10 members.");
    }

    // 1. Remove current user from previous family if in one
    if (activeFamilyId) {
      const prevFamilyRef = doc(db, 'families', activeFamilyId);
      try {
        await updateDoc(prevFamilyRef, {
          members: arrayRemove(currentUser.uid)
        });
      } catch (err) {
        console.warn("Could not remove from previous family:", err);
      }
    }

    // 2. Add current user to target family
    await updateDoc(targetFamilyRef, {
      members: arrayUnion(currentUser.uid)
    });

    // 3. Update user profile
    const userDocRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userDocRef, {
      familyId: trimmedId
    });
  }

  // Leave current family and reset to personal family
  async function leaveFamily() {
    if (!currentUser) throw new Error("User not authenticated.");
    const activeFamilyId = currentUserData?.familyId || currentUser.uid;

    // 1. Remove from current family if joined another
    if (activeFamilyId && activeFamilyId !== currentUser.uid) {
      const currentFamilyRef = doc(db, 'families', activeFamilyId);
      try {
        await updateDoc(currentFamilyRef, {
          members: arrayRemove(currentUser.uid)
        });
      } catch (err) {
        console.warn("Could not remove from current family:", err);
      }
    }

    // 2. Ensure personal family exists with sole member
    const personalFamilyRef = doc(db, 'families', currentUser.uid);
    await setDoc(personalFamilyRef, {
      createdBy: currentUser.uid,
      createdAt: new Date().toISOString(),
      members: [currentUser.uid]
    }, { merge: true });

    await updateDoc(personalFamilyRef, {
      members: [currentUser.uid]
    });

    // 3. Update user profile to point back to personal family
    const userDocRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userDocRef, {
      familyId: currentUser.uid
    });
  }

  useEffect(() => {
    let unsubscribeUserSnapshot = null;
    let unsubscribeFamilySnapshot = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      // Clean up any existing Firestore listeners
      if (unsubscribeUserSnapshot) {
        unsubscribeUserSnapshot();
        unsubscribeUserSnapshot = null;
      }
      if (unsubscribeFamilySnapshot) {
        unsubscribeFamilySnapshot();
        unsubscribeFamilySnapshot = null;
      }

      setCurrentUser(user);

      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);

          let userFamilyId = user.uid;

          if (!userDocSnap.exists()) {
            // Create initial personal family document for user
            const familyRef = doc(db, 'families', user.uid);
            const familySnap = await getDoc(familyRef);
            if (!familySnap.exists()) {
              await setDoc(familyRef, {
                createdBy: user.uid,
                createdAt: new Date().toISOString(),
                members: [user.uid]
              });
            }

            // Create user document
            await setDoc(userDocRef, {
              email: user.email || '',
              displayName: user.displayName || '',
              photoURL: user.photoURL || '',
              familyId: user.uid,
              createdAt: new Date().toISOString()
            });
          } else {
            const userData = userDocSnap.data();
            userFamilyId = userData.familyId || user.uid;

            if (!userData.familyId) {
              await updateDoc(userDocRef, { familyId: user.uid });
            }

            // Ensure the family document exists and user is listed in members
            const familyRef = doc(db, 'families', userFamilyId);
            const familySnap = await getDoc(familyRef);
            if (!familySnap.exists()) {
              await setDoc(familyRef, {
                createdBy: user.uid,
                createdAt: new Date().toISOString(),
                members: [user.uid]
              });
            } else {
              const members = familySnap.data()?.members || [];
              if (!members.includes(user.uid)) {
                await updateDoc(familyRef, {
                  members: arrayUnion(user.uid)
                });
              }
            }
          }

          // Safe fallback for family members array
          setFamilyMembers([user.uid]);

          // Realtime listener for user document
          unsubscribeUserSnapshot = onSnapshot(userDocRef, (uSnap) => {
            if (uSnap.exists()) {
              const uData = uSnap.data();
              setCurrentUserData(uData);

              const currentFamilyId = uData.familyId || user.uid;

              // Setup or update realtime listener for family document
              if (unsubscribeFamilySnapshot) {
                unsubscribeFamilySnapshot();
              }

              const currentFamilyRef = doc(db, 'families', currentFamilyId);
              unsubscribeFamilySnapshot = onSnapshot(currentFamilyRef, (fSnap) => {
                if (fSnap.exists()) {
                  const fData = fSnap.data();
                  setFamilyData({ id: fSnap.id, ...fData });
                  const members = (fData.members && fData.members.length > 0) ? fData.members : [user.uid];
                  setFamilyMembers(members);
                } else {
                  setFamilyData({ id: currentFamilyId, members: [user.uid] });
                  setFamilyMembers([user.uid]);
                }
              }, (err) => {
                console.error("Family snapshot error:", err);
              });
            }
          }, (err) => {
            console.error("User snapshot error:", err);
          });

        } catch (err) {
          console.error("Error setting up user/family data:", err);
          setFamilyMembers([user.uid]);
        }
      } else {
        setCurrentUserData(null);
        setFamilyData(null);
        setFamilyMembers([]);
      }

      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeUserSnapshot) unsubscribeUserSnapshot();
      if (unsubscribeFamilySnapshot) unsubscribeFamilySnapshot();
    };
  }, []);

  const value = {
    currentUser,
    currentUserData,
    familyData,
    familyId: currentUserData?.familyId || currentUser?.uid || null,
    familyMembers: familyMembers.length > 0 ? familyMembers : (currentUser ? [currentUser.uid] : []),
    signInWithGoogle,
    signInWithGoogleRedirect,
    logout,
    joinFamily,
    leaveFamily
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
