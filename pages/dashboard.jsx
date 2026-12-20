

import { auth, db } from "../utils/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import {
  collection,
  deleteDoc,
  getDocs,
  query,
  where,
  doc,
} from "firebase/firestore";

import Message from "../components/message";
import { BsTrash2Fill } from "react-icons/bs";
import { AiFillEdit } from "react-icons/ai";
import Link from "next/link";
import { toast } from "react-toastify";

export default function Dashboard() {
  const route = useRouter();

  const [user, loading] = useAuthState(auth);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve the current user's thoughts with a one-time read.
  // The dashboard does not need a permanent listener for this list.
  useEffect(() => {
    if (loading) return;

    if (!user) {
      route.push("/auth/login");
      return;
    }

    let cancelled = false;
    setPostsLoading(true);
    setError("");

    const collectionRef = collection(db, "posts");
    const postsQuery = query(
      collectionRef,
      where("user", "==", user.uid)
    );

    const loadPosts = async () => {
      try {
        const snapshot = await getDocs(postsQuery);
        if (cancelled) return;

        const userPosts = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        }));

        userPosts.sort((a, b) => {
          const dateA = a.timestamp?.toMillis
            ? a.timestamp.toMillis()
            : 0;
          const dateB = b.timestamp?.toMillis
            ? b.timestamp.toMillis()
            : 0;
          return dateB - dateA;
        });

        setPosts(userPosts);
        setPostsLoading(false);
        setError("");
      } catch (err) {
        console.error("Error retrieving thoughts:", err);
        if (!cancelled) {
          setError("Unable to load your thoughts.");
          setPostsLoading(false);
        }
      }
    };

    loadPosts();

    return () => {
      cancelled = true;
    };
  }, [user, loading, route]);

  // Delete a thought
  const deletePost = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this thought?"
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "posts", id));
      setPosts((currentPosts) =>
        currentPosts.filter((post) => post.id !== id)
      );

      toast.success("Thought deleted successfully!", {
        position: toast.POSITION.TOP_CENTER,
        autoClose: 1500,
      });
    } catch (error) {
      console.error("Error deleting post:", error);

      toast.error("Unable to delete post. Please try again.", {
        position: toast.POSITION.TOP_CENTER,
        autoClose: 2000,
      });
    }
  };

  // Sign out
  const handleSignOut = async () => {
    try {
      await auth.signOut();
      route.push("/");
    } catch (error) {
      console.error("Sign out error:", error);
      toast.error("Unable to sign out. Please try again.");
    }
  };

  if (loading || !user) {
    return (
      <main className="min-h-screen px-4 py-20 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
        <p className="mt-4 text-sm font-medium text-[var(--muted)]">
          Loading your dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-12">

        {/* Welcome header */}
        <section className="relative mb-7 min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:mb-9 sm:rounded-[2rem] sm:p-9">

          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-[var(--accent)] opacity-[0.09] blur-3xl" />

          <div className="relative z-10 flex min-w-0 flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center">

            <img
              src={user.photoURL || "/Light.png"}
              alt={user.displayName || "Your profile"}
              className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[var(--accent)] object-cover shadow-sm sm:h-20 sm:w-20 lg:h-24 lg:w-24"
            />

            <div className="min-w-0 flex-1">
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
                Your personal space
              </p>

              <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Welcome back, {user.displayName || "Friend"}
                <span className="text-[var(--accent)]">.</span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                Your ideas, your conversations, your community.
                Here&apos;s a look at everything you&apos;ve shared.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 min-[400px]:flex-row sm:w-auto sm:flex-wrap sm:gap-3">
              <Link
                href="/profile/edit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-bold transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Edit Profile
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--muted)] transition hover:border-red-400 hover:text-red-500"
              >
                Sign Out
              </button>
            </div>
          </div>
        </section>

        {/* Dashboard introduction */}
        <section className="mb-5 sm:mb-6">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
            Your activity
          </p>

          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            Dashboard<span className="text-[var(--accent)]">.</span>
          </h2>
        </section>

        {/* Statistics */}
        <section className="mb-8 grid min-w-0 gap-3 sm:mb-10 sm:grid-cols-2 sm:gap-4">

          {/* Thought count */}
          <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-xl text-[var(--accent)] sm:right-5 sm:top-5 sm:h-11 sm:w-11">
              ✳
            </div>

            <p className="pr-12 text-sm font-bold text-[var(--muted)]">
              Total thoughts shared
            </p>

            <h3 className="mt-4 text-4xl font-black tabular-nums">
              {posts.length}
            </h3>

            <p className="mt-2 text-xs text-[var(--muted)]">
              Your contributions to the community
            </p>
          </div>

          {/* Account */}
          <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-xl text-[var(--accent)] sm:right-5 sm:top-5 sm:h-11 sm:w-11">
              ◉
            </div>

            <p className="pr-12 text-sm font-bold text-[var(--muted)]">
              Account
            </p>

            <h3 className="mt-4 break-all text-base font-black sm:text-xl">
              {user.email}
            </h3>

            <p className="mt-2 text-xs text-[var(--muted)]">
              Your Thoughts List account
            </p>
          </div>
        </section>

        {/* Thought history */}
        <section className="min-w-0">

          <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">

            <div className="min-w-0">
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
                Your contributions
              </p>

              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                Your Thoughts<span className="text-[var(--accent)]">.</span>
              </h2>

              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                Manage everything you&apos;ve shared with the community.
              </p>
            </div>

            <Link
              href="/post"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-black text-white shadow-sm transition hover:bg-[var(--accent-hover)] min-[400px]:w-fit"
            >
              <span className="text-lg">+</span>
              Share a Thought
            </Link>
          </div>

          {/* Loading state */}
          {postsLoading && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center sm:p-10">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
              <p className="mt-4 text-sm font-medium text-[var(--muted)]">
                Loading your thoughts...
              </p>
            </div>
          )}

          {/* Error state */}
          {!postsLoading && error && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-center dark:border-red-900 dark:bg-red-950 sm:p-6">
              <p className="font-semibold text-red-600 dark:text-red-300">
                {error}
              </p>
            </div>
          )}

          {/* Empty state */}
          {!postsLoading && !error && posts.length === 0 && (
            <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-12 text-center sm:px-6 sm:py-16">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-3xl text-[var(--accent)]">
                ✳
              </div>

              <h3 className="text-xl font-black sm:text-2xl">
                Your story starts here.
              </h3>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                You haven&apos;t shared a thought yet. Put your first idea
                out there and start a conversation.
              </p>

              <Link
                href="/post"
                className="mt-7 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white transition hover:bg-[var(--accent-hover)]"
              >
                Share your first thought
              </Link>
            </div>
          )}

          {/* Thought cards */}
          {!postsLoading && !error && posts.length > 0 && (
            <div className="space-y-4 sm:space-y-5">
              {posts.map((post) => (
                <Message {...post} key={post.id}>

                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">

                    <Link
                      href={{
                        pathname: "/post",
                        query: post,
                      }}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)]/10 px-4 py-2.5 text-sm font-bold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white sm:flex-none"
                    >
                      <AiFillEdit />
                      Edit
                    </Link>

                    <button
                      type="button"
                      onClick={() => deletePost(post.id)}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-500 hover:text-white sm:flex-none"
                    >
                      <BsTrash2Fill />
                      Delete
                    </button>

                  </div>

                </Message>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center sm:mt-16">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--muted)] sm:text-xs">
            Thoughts List <span className="text-[var(--accent)]">·</span>{" "}
            Your space. Your voice.
          </p>
        </footer>

      </div>
    </main>
  );
}