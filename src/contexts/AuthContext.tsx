import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "../firebase";
import type {
  ContentLength,
  ContentType,
  DraftRecord,
  WritingTone,
} from "../types/content";

export const INITIAL_BILLION_CREDITS = 1_000_000_000;
export const CREDITS_PER_GENERATION = 20;

export type CreditPlan = "billion";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  plan: CreditPlan;
  creditsRemaining: number;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  authError: string | null;
  cloudDrafts: DraftRecord[];
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  consumeCredits: () => Promise<boolean>;
  saveCloudDraft: (draft: Omit<DraftRecord, "createdAt">) => Promise<void>;
  deleteCloudDraft: (draftId: string) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudDrafts, setCloudDrafts] = useState<DraftRecord[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setCloudDrafts([]);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Subscribe to user profile, provision 1,000,000,000 credits on signup, and migrate legacy plans once
  useEffect(() => {
    if (!authReady || !user?.uid) return;

    const uid = user.uid;
    const profilePath = `users/${uid}`;
    const profileRef = doc(db, "users", uid);
    setProfileLoading(true);

    const unsubscribe = onSnapshot(
      profileRef,
      async (snapshot) => {
        if (!snapshot.exists()) {
          const email = (user.email || "creator@example.com").slice(0, 254);
          const displayName = (
            user.displayName ||
            email.split("@")[0] ||
            "Creator"
          ).slice(0, 120);
          const photoURL = (user.photoURL || "").slice(0, 1000);

          try {
            await setDoc(profileRef, {
              uid,
              email,
              displayName,
              ...(photoURL ? { photoURL } : {}),
              plan: "billion",
              creditsRemaining: INITIAL_BILLION_CREDITS,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            setProfileLoading(false);
            handleFirestoreError(err, OperationType.CREATE, profilePath);
          }
          return;
        }

        const data = snapshot.data();

        // Migrate any legacy monthly plan doc once to 1,000,000,000 credits
        if (data.plan !== "billion") {
          try {
            await updateDoc(profileRef, {
              plan: "billion",
              creditsRemaining: INITIAL_BILLION_CREDITS,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            setProfileLoading(false);
            handleFirestoreError(err, OperationType.UPDATE, profilePath);
          }
          return;
        }

        setProfile({
          uid: String(data.uid || uid),
          email: String(data.email || user.email || ""),
          displayName: String(data.displayName || "Creator"),
          photoURL: typeof data.photoURL === "string" ? data.photoURL : undefined,
          plan: "billion",
          creditsRemaining: Number(data.creditsRemaining ?? 0),
        });
        setProfileLoading(false);
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreError(err, OperationType.GET, profilePath);
      }
    );

    return unsubscribe;
  }, [authReady, user]);

  // Subscribe to cloud drafts for authenticated user (bounded to 30)
  useEffect(() => {
    if (!authReady || !user?.uid) return;

    const uid = user.uid;
    const draftsPath = `users/${uid}/drafts`;
    const q = query(
      collection(db, "users", uid, "drafts"),
      orderBy("createdAt", "desc"),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: DraftRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const createdTs =
            d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
          return {
            id: String(d.id || docSnap.id),
            type: d.type as ContentType,
            category: typeof d.category === "string" ? d.category : "General",
            tone: d.tone as WritingTone,
            length: d.length as ContentLength,
            audience: String(d.audience || "General Readers"),
            prompt: String(d.prompt || ""),
            content: String(d.content || ""),
            createdAt: createdTs,
          };
        });
        setCloudDrafts(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, draftsPath);
      }
    );

    return unsubscribe;
  }, [authReady, user]);

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code === "auth/popup-closed-by-user") {
        setAuthError("Sign-in window was closed before completing login.");
      } else if (code === "auth/popup-blocked") {
        setAuthError(
          "Popup was blocked by your browser. Please allow popups and try again."
        );
      } else {
        setAuthError("Could not complete Google sign-in. Please try again.");
      }
      return false;
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  };

  const consumeCredits = async (): Promise<boolean> => {
    if (!user?.uid || !profile) return false;
    if (profile.creditsRemaining < CREDITS_PER_GENERATION) return false;

    const nextCredits = profile.creditsRemaining - CREDITS_PER_GENERATION;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, "users", user.uid), {
        creditsRemaining: nextCredits,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const saveCloudDraft = async (draft: Omit<DraftRecord, "createdAt">) => {
    if (!user?.uid) return;
    const safeId =
      draft.id.replace(/[^a-zA-Z0-9_\-]/g, "").slice(0, 128) || `${Date.now()}`;
    const path = `users/${user.uid}/drafts/${safeId}`;
    try {
      await setDoc(doc(db, "users", user.uid, "drafts", safeId), {
        id: safeId,
        ownerId: user.uid,
        type: draft.type.slice(0, 80),
        category: (draft.category || "General").slice(0, 80),
        tone: draft.tone.slice(0, 40),
        length: draft.length,
        audience: draft.audience.slice(0, 120),
        prompt: draft.prompt.slice(0, 4000),
        content: draft.content.slice(0, 30000),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const deleteCloudDraft = async (draftId: string) => {
    if (!user?.uid) return;
    const safeId = draftId.replace(/[^a-zA-Z0-9_\-]/g, "").slice(0, 128);
    if (!safeId) return;
    const path = `users/${user.uid}/drafts/${safeId}`;
    try {
      await deleteDoc(doc(db, "users", user.uid, "drafts", safeId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        profileLoading,
        authError,
        cloudDrafts,
        signInWithGoogle,
        signOut,
        consumeCredits,
        saveCloudDraft,
        deleteCloudDraft,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
