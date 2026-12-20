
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
import Link from "next/link";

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
    <main className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col lg:flex-row">

        {/* Branding panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#17191F] px-5 py-7 text-white sm:px-10 sm:py-10 lg:min-h-screen lg:flex-1 lg:px-14 lg:py-14">

          <div className="pointer-events-none absolute -right-32 top-20 h-72 w-72 rounded-full bg-[#EA6347] opacity-20 blur-[100px] sm:h-96 sm:w-96" />

          <div className="pointer-events-none absolute -bottom-40 -left-20 h-72 w-72 rounded-full bg-[#EA6347] opacity-10 blur-[100px] sm:h-96 sm:w-96" />

          <Link
            href="/"
            className="relative z-10 inline-flex w-fit items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA6347] text-white sm:h-11 sm:w-11">
              <svg
                viewBox="0 0 40 40"
                fill="none"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <path
                  d="M20 6C12.3 6 6 11.5 6 18.3c0 5.2 3.7 9.6 9 11.4l-1 6.3 8.1-5.5c7.5-.8 12.9-5.8 12.9-12.2C35 11.5 28.3 6 20 6Z"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <span className="text-lg font-black tracking-[-0.06em] sm:text-xl">
              THOUGHTS<span className="text-[#EA6347]">.</span>
            </span>
          </Link>

          <div className="relative z-10 my-9 max-w-xl sm:my-12 lg:my-0">
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.22em] text-[#F07857] sm:mb-5 sm:text-xs sm:tracking-[0.25em]">
              Your voice. Your community.
            </p>

            <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              THINK.
              <br />
              SHARE.
              <br />
              <span className="text-[#EA6347]">CONNECT.</span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-gray-400 sm:mt-7 sm:text-lg sm:leading-8">
              A place for ideas, perspectives, and conversations.
              Join a community where your thoughts have a place.
            </p>

            <div className="mt-7 flex flex-wrap gap-2 sm:mt-10 sm:gap-3">
              {[
                "Express yourself",
                "Find your people",
                "Start conversations",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-[10px] font-bold text-gray-300 sm:px-4 sm:text-xs"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500 sm:text-xs">
            THINK. SHARE. CONNECT.
          </p>
        </section>

        {/* Authentication panel */}
        <section className="flex min-w-0 flex-1 items-center justify-center px-4 py-10 sm:px-10 sm:py-14 lg:px-14">

          <div className="w-full max-w-md">

            <div className="mb-7 sm:mb-9">
              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
                {isSignUp ? "Join the community" : "Welcome back"}
              </p>

              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                {isSignUp ? "Create your account." : "Good to see you."}
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                {isSignUp
                  ? "Create an account and start sharing what's on your mind."
                  : "Sign in to pick up where your conversations left off."}
              </p>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4 sm:space-y-5">

              {isSignUp && (
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-sm font-bold"
                  >
                    Username
                  </label>

                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose a username"
                    maxLength={40}
                    autoComplete="username"
                    required
                    disabled={loading}
                    className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-base outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:text-sm"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-bold"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={loading}
                  className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-base outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-bold"
                >
                  Password
                </label>

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    isSignUp ? "new-password" : "current-password"
                  }
                  required
                  disabled={loading}
                  className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-base outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:text-sm"
                />

                {isSignUp && (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Password must contain at least 6 characters.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : isSignUp
                    ? "Create Account"
                    : "Sign In"}

                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3 sm:my-7 sm:gap-4">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[var(--muted)] sm:text-[10px] sm:tracking-[0.2em]">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            {/* Google sign in */}
            <button
              type="button"
              onClick={googleLogin}
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-sm font-bold transition hover:border-[var(--accent)] hover:bg-[var(--background)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FcGoogle size={22} />
              Continue with Google
            </button>

            {/* Toggle sign in / sign up */}
            <div className="mt-7 text-center text-sm sm:mt-8">
              <span className="text-[var(--muted)]">
                {isSignUp
                  ? "Already have an account? "
                  : "Don't have an account? "}
              </span>

              <button
                type="button"
                disabled={loading}
                onClick={() => setIsSignUp(!isSignUp)}
                className="min-h-10 font-black text-[var(--accent)] transition hover:underline"
              >
                {isSignUp ? "Sign In" : "Create Account"}
              </button>
            </div>

            <p className="mt-8 text-center text-[11px] leading-relaxed text-[var(--muted)] sm:mt-10 sm:text-xs">
              By joining Thoughts List, you&apos;re joining a community
              built around sharing ideas and connecting with others.
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}
