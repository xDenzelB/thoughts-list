
import { useEffect } from "react";
import { FcGoogle } from "react-icons/fc";
import {
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";
import { toast } from "react-toastify";

import { auth, db } from "../../utils/firebase";

export default function Login() {
  const router = useRouter();
  const [user, loading] = useAuthState(auth);

  const googleProv = new GoogleAuthProvider();

  const googleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProv);
    } catch (error) {
      console.error("Google login error:", error);
      toast.error("Unable to sign in with Google.");
    }
  };

  useEffect(() => {
    if (!user || loading) return;

    const createProfile = async () => {
      try {
        const userRef = doc(db, "users", user.uid);
        const profileSnapshot = await getDoc(userRef);
        const existingProfile = profileSnapshot.exists()
          ? profileSnapshot.data()
          : {};

        const profileUpdates = {
          username:
            existingProfile.username || user.displayName || "Anonymous",
          avatar:
            existingProfile.avatar || user.photoURL || "",
          updatedAt: serverTimestamp(),
        };

        if (!profileSnapshot.exists()) {
          profileUpdates.bio = "";
          profileUpdates.createdAt = serverTimestamp();
        } else {
          if (existingProfile.bio === undefined) {
            profileUpdates.bio = "";
          }

          if (!existingProfile.createdAt) {
            profileUpdates.createdAt = serverTimestamp();
          }
        }

        await setDoc(userRef, profileUpdates, { merge: true });

        router.push("/");
      } catch (error) {
        console.error("Profile creation error:", error);
        toast.error("Unable to create your profile.");
      }
    };

    createProfile();
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Setting up your profile...
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-lg dark:border-gray-800 dark:bg-gray-900">
        <h1 className="mb-3 text-3xl font-bold">
          Welcome to Thoughts List
        </h1>

        <p className="mb-8 text-gray-500">
          Share your thoughts. Connect with others.
        </p>

        <button
          onClick={googleLogin}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 px-5 py-3 font-semibold transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          <FcGoogle size={22} />
          Continue with Google
        </button>
      </div>
    </main>
  );
}