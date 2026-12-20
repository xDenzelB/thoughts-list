

import { auth, db } from "../utils/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import {
  addDoc,
  collection,
  serverTimestamp,
  updateDoc,
  doc,
  getDoc,
} from "firebase/firestore";

import { toast } from "react-toastify";
import Link from "next/link";

export default function Post() {
  const [post, setPost] = useState({ description: "" });
  const [user, loading] = useAuthState(auth);
  const [submitting, setSubmitting] = useState(false);
  const [postLoading, setPostLoading] = useState(false);

  const route = useRouter();

  const isEditing = Boolean(post.id);
  const characterCount = post.description.length;
  const remainingCharacters = 280 - characterCount;

  // Check authentication and load an existing thought
  useEffect(() => {
    if (loading || !route.isReady) return;

    if (!user) {
      route.push("/auth/login");
      return;
    }

    const postId = route.query.id;

    if (typeof postId !== "string") return;

    let cancelled = false;

    const loadPost = async () => {
      setPostLoading(true);

      try {
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);

        if (cancelled) return;

        if (!postSnap.exists() || postSnap.data().user !== user.uid) {
          toast.error("Thought not found or access denied.");
          route.push("/dashboard");
          return;
        }

        setPost({
          id: postSnap.id,
          description: postSnap.data().description || "",
        });
      } catch (error) {
        console.error("Error loading thought:", error);
        toast.error("Unable to load this thought.");
      } finally {
        if (!cancelled) setPostLoading(false);
      }
    };

    loadPost();

    return () => {
      cancelled = true;
    };
  }, [user, loading, route.isReady, route.query.id]);

  // Publish or update a thought
  const handleSubmit = async (e) => {
    e.preventDefault();

    const description = post.description.trim();

    if (!description) {
      toast.error("Your thought cannot be empty.");
      return;
    }

    if (description.length > 280) {
      toast.error("Your thought is too long.");
      return;
    }

    if (!user || submitting) return;

    setSubmitting(true);

    try {
      if (isEditing) {
        const postRef = doc(db, "posts", post.id);
        const postSnap = await getDoc(postRef);

        if (!postSnap.exists() || postSnap.data().user !== user.uid) {
          toast.error("You cannot edit this thought.");
          return;
        }

        await updateDoc(postRef, {
          description,
          timestamp: serverTimestamp(),
        });

        toast.success("Thought updated successfully!");
      } else {
        await addDoc(collection(db, "posts"), {
          description,
          timestamp: serverTimestamp(),
          user: user.uid,
          avatar: user.photoURL || "",
          username: user.displayName || "Anonymous",
        });

        toast.success("Your thought has been shared!");
      }

      route.push(isEditing ? "/dashboard" : "/");
    } catch (error) {
      console.error("Error saving thought:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <main className="min-h-screen px-4 py-20 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
        <p className="mt-4 text-sm font-medium text-[var(--muted)]">
          Loading your writing space...
        </p>
      </main>
    );
  }

  if (postLoading) {
    return (
      <main className="min-h-screen px-4 py-20 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
        <p className="mt-4 text-sm font-medium text-[var(--muted)]">
          Loading your thought...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-[var(--background)] px-3 py-6 text-[var(--foreground)] sm:px-6 sm:py-12 lg:py-16">
      <div className="mx-auto w-full max-w-3xl min-w-0">

        {/* Page heading */}
        <header className="mb-7 sm:mb-9">
          <Link
            href={isEditing ? "/dashboard" : "/"}
            className="mb-6 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[var(--muted)] transition hover:text-[var(--accent)] sm:mb-8"
          >
            <span aria-hidden="true">←</span>
            {isEditing ? "Back to dashboard" : "Back to feed"}
          </Link>

          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs sm:tracking-[0.22em]">
            Thoughts List / Your voice
          </p>

          <h1 className="break-words text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {isEditing ? "Refine your thought" : "What's on your mind"}
            <span className="text-[var(--accent)]">?</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:mt-4 sm:text-base">
            {isEditing
              ? "Sometimes the best ideas deserve another look. Make your changes below."
              : "An idea, a question, a perspective. Whatever it is, this is your space to share it."}
          </p>
        </header>

        {/* Writing card */}
        <form
          onSubmit={handleSubmit}
          className="min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm sm:rounded-[2rem]"
        >
          {/* Card top bar */}
          <div className="flex min-w-0 items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-base font-black text-white sm:h-10 sm:w-10 sm:text-lg">
                T.
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-black">
                  {user.displayName || "Anonymous"}
                </p>
                <p className="text-[11px] text-[var(--muted)] sm:text-xs">
                  {isEditing ? "Editing a thought" : "Creating a thought"}
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full bg-[var(--accent)]/10 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider text-[var(--accent)] sm:px-3 sm:text-[10px]">
              {isEditing ? "Edit mode" : "New thought"}
            </span>
          </div>

          {/* Writing area */}
          <div className="min-w-0 p-4 sm:p-8">
            <label
              htmlFor="thought"
              className="mb-3 block text-[10px] font-black uppercase tracking-[0.15em] text-[var(--muted)] sm:mb-4 sm:text-xs"
            >
              Your thought
            </label>

            <textarea
              id="thought"
              autoFocus
              value={post.description}
              onChange={(e) =>
                setPost({ ...post, description: e.target.value })
              }
              maxLength={280}
              placeholder="Start writing what's on your mind..."
              rows={7}
              className="min-h-48 w-full resize-y rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 text-base leading-7 text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:min-h-56 sm:p-6 sm:text-xl sm:leading-8"
            />

            {/* Character count */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--muted)] sm:text-xs">
                Keep it real. Keep it yours.
              </p>

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[var(--border)] sm:w-20">
                  <div
                    className={`h-full rounded-full transition-all ${
                      characterCount >= 260
                        ? "bg-red-500"
                        : "bg-[var(--accent)]"
                    }`}
                    style={{
                      width: `${(characterCount / 280) * 100}%`,
                    }}
                  />
                </div>

                <p
                  className={`text-xs font-black tabular-nums ${
                    characterCount >= 260
                      ? "text-red-500"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {remainingCharacters} left
                </p>
              </div>
            </div>
          </div>

          {/* Submit area */}
          <div className="flex flex-col gap-3 border-t border-[var(--border)] bg-[var(--background)]/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
            <p className="text-center text-[11px] text-[var(--muted)] sm:text-left sm:text-xs">
              Maximum 280 characters
            </p>

            <button
              type="submit"
              disabled={submitting || !post.description.trim() || postLoading}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Update Thought"
                  : "Share Thought"}

              {!submitting && (
                <span aria-hidden="true">
                  →
                </span>
              )}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-[10px] font-medium tracking-wider text-[var(--muted)] sm:text-xs">
          THINK. SHARE. CONNECT.
        </p>
      </div>
    </main>
  );
}
