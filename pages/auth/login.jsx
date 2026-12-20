import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import {
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "next/router";
import { toast } from "react-toastify";

import { auth, db } from "../../utils/firebase";

export default function Login() {
  const router = useRouter();

  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const saveUserProfile = async (user, preferredUsername = "") => {
    const userRef = doc(db, "users", user.uid);
    const profileSnapshot = await getDoc(userRef);

    const existingProfile = profileSnapshot.exists()
      ? profileSnapshot.data()
      : {};

    const profileUpdates = {
      username:
        existingProfile.username ||
        preferredUsername ||
        user.displayName ||
        user.email?.split("@")[0] ||
        "Anonymous",
      avatar: existingProfile.avatar || user.photoURL || "",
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
  };

  const googleLogin = async () => {
    try {
      setLoading(true);

      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);

      await saveUserProfile(result.user);

      router.push("/");
    } catch (error) {
      console.error("Google login error:", error);
      toast.error("Unable to sign in with Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (event) => {
    event.preventDefault();

    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    if (isSignUp && !username.trim()) {
      toast.error("Please enter a username.");
      return;
    }

    if (isSignUp && password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      if (isSignUp) {
        const result = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await updateProfile(result.user, {
          displayName: username.trim(),
        });

        await saveUserProfile(result.user, username.trim());

        toast.success("Your account has been created!");
      } else {
        const result = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await saveUserProfile(result.user);

        toast.success("Welcome back!");
      }

      router.push("/");
    } catch (error) {
      console.error("Email authentication error:", error);

      const errorMessages = {
        "auth/email-already-in-use": "That email is already registered.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Please choose a stronger password.",
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/user-not-found": "No account found with that email.",
        "auth/wrong-password": "Incorrect password.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
      };

      toast.error(
        errorMessages[error.code] ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-900">

        <div className="mb-8 text-center">
          <h1 className="mb-3 text-3xl font-bold">
            Welcome to Thoughts List
          </h1>

          <p className="text-gray-500">
            Share your thoughts. Connect with others.
          </p>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">

          {isSignUp && (
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Username
              </label>

              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                maxLength={40}
                required
                className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none transition focus:border-orange-500 dark:border-gray-700"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none transition focus:border-orange-500 dark:border-gray-700"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none transition focus:border-orange-500 dark:border-gray-700"
            />

            {isSignUp && (
              <p className="mt-2 text-xs text-gray-500">
                Password must contain at least 6 characters.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#EA6347] px-5 py-3 font-semibold text-white transition hover:bg-[#d95238] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : isSignUp
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          <span className="text-xs text-gray-400">OR</span>
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        <button
          onClick={googleLogin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 px-5 py-3 font-semibold transition hover:bg-gray-100 disabled:opacity-60 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          <FcGoogle size={22} />
          Continue with Google
        </button>

        <div className="mt-6 text-center text-sm">
          <span className="text-gray-500">
            {isSignUp
              ? "Already have an account? "
              : "Don't have an account? "}
          </span>

          <button
            type="button"
            disabled={loading}
            onClick={() => setIsSignUp(!isSignUp)}
            className="font-semibold text-[#EA6347] hover:underline"
          >
            {isSignUp ? "Sign In" : "Create Account"}
          </button>
        </div>

      </div>
    </main>
  );
}
