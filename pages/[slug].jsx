

import Message from "../components/message";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { auth, db } from "../utils/firebase";
import { toast } from "react-toastify";

import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

export default function Details() {
  const router = useRouter();

  const [post, setPost] = useState(null);
  const [message, setMessage] = useState("");
  const [allMessage, setAllMessage] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const postId =
    typeof router.query.slug === "string"
      ? router.query.slug
      : typeof router.query.id === "string"
        ? router.query.id
        : null;

  const remainingCharacters = 280 - message.length;

  // Listen for the post and its comments
  useEffect(() => {
    if (!router.isReady || !postId) return;

    setLoading(true);

    const docRef = doc(db, "posts", postId);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setPost(null);
          setAllMessage([]);
          setLoading(false);
          return;
        }

        const data = snapshot.data();

        setPost({
          ...data,
          id: snapshot.id,
        });

        setAllMessage(data.comments || []);
        setLoading(false);
      },
      (error) => {
        console.error("Error loading post:", error);
        toast.error("Unable to load this thought.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [router.isReady, postId]);

  // Submit a comment
  const handleSubmitMessage = async (e) => {
    e.preventDefault();

    const currentUser = auth.currentUser;
    const trimmedMessage = message.trim();

    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    if (!trimmedMessage) {
      toast.error("Comment cannot be empty.");
      return;
    }

    if (trimmedMessage.length > 280) {
      toast.error("Comment cannot exceed 280 characters.");
      return;
    }

    if (!postId || submitting) return;

    setSubmitting(true);

    try {
      const docRef = doc(db, "posts", postId);

      // Save the comment
      await updateDoc(docRef, {
        comments: arrayUnion({
          message: trimmedMessage,
          avatar: currentUser.photoURL || "",
          userName: currentUser.displayName || "Anonymous",
          user: currentUser.uid,
          time: Timestamp.now(),
        }),
      });

      setMessage("");
      toast.success("Comment added!");

      // Notify the post author, but not when commenting on your own post
      if (post.user && post.user !== currentUser.uid) {
        try {
          const actorSnap = await getDoc(
            doc(db, "users", currentUser.uid)
          );

          const actorProfile = actorSnap.exists()
            ? actorSnap.data()
            : {};

          await addDoc(
            collection(db, "notifications", post.user, "items"),
            {
              type: "comment",
              actorUid: currentUser.uid,
              actorName:
                actorProfile.username ||
                currentUser.displayName ||
                currentUser.email ||
                "Someone",
              actorAvatar:
                actorProfile.avatar ||
                currentUser.photoURL ||
                "",
              postId: postId,
              createdAt: serverTimestamp(),
              read: false,
            }
          );
        } catch (notificationError) {
          console.error(
            "Comment notification failed:",
            notificationError
          );
        }
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      toast.error("Unable to submit your comment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!router.isReady || loading) {
    return (
      <main className="min-h-screen px-4 py-20 text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
        <p className="mt-4 text-sm font-medium text-[var(--muted)]">
          Loading conversation...
        </p>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12 text-center">
        <div className="mx-auto w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-2xl text-[var(--accent)]">
            ?
          </div>

          <h2 className="text-2xl font-black">
            Thought not found.
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            This thought may have been deleted or is no longer available.
          </p>

          <button
            onClick={() => router.push("/")}
            className="mt-6 min-h-11 w-full rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            Back to Feed
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-[var(--background)] px-3 py-6 text-[var(--foreground)] sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-3xl min-w-0">

        {/* Navigation */}
        <div className="mb-6 sm:mb-8">
          <button
            onClick={() => router.push("/")}
            className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[var(--muted)] transition hover:text-[var(--accent)]"
          >
            <span aria-hidden="true">←</span>
            Back to feed
          </button>
        </div>

        {/* Conversation heading */}
        <header className="mb-6 sm:mb-7">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent)] sm:text-xs sm:tracking-[0.2em]">
            Thoughts List / Community
          </p>

          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            The conversation<span className="text-[var(--accent)]">.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            Every thought has a story. Here&apos;s where the conversation continues.
          </p>
        </header>

        {/* Original thought */}
        <section className="mb-8 sm:mb-10">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
            <p className="text-[10px] font-black uppercase tracking-[0.15em] text-[var(--muted)] sm:text-xs">
              Original thought
            </p>
          </div>

          <div className="min-w-0">
            <Message {...post} />
          </div>
        </section>

        {/* Comment form */}
        <section className="mb-8 min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm sm:mb-10">
          <div className="border-b border-[var(--border)] px-4 py-5 sm:px-7">
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.15em] text-[var(--accent)] sm:text-xs">
              Join in
            </p>

            <h2 className="text-xl font-black tracking-tight sm:text-2xl">
              What&apos;s your take?
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Add something meaningful to the conversation.
            </p>
          </div>

          <form
            onSubmit={handleSubmitMessage}
            className="min-w-0 p-4 sm:p-7"
          >
            <div className="mb-4 flex min-w-0 items-center gap-3">
              <img
                src={auth.currentUser?.photoURL || "/Light.png"}
                alt="Your profile"
                className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border)] object-cover sm:h-11 sm:w-11"
              />

              <div className="min-w-0">
                <p className="truncate text-sm font-black">
                  {auth.currentUser?.displayName || "Join the community"}
                </p>

                <p className="text-xs text-[var(--muted)]">
                  Your voice matters here.
                </p>
              </div>
            </div>

            <label htmlFor="comment" className="sr-only">
              Write a comment
            </label>

            <textarea
              id="comment"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              rows={4}
              placeholder="Write a comment..."
              className="min-h-32 w-full resize-y rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 text-sm leading-7 text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 sm:min-h-36 sm:p-5"
            />

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                className={`text-center text-xs font-bold tabular-nums sm:text-left ${
                  message.length >= 260
                    ? "text-red-500"
                    : "text-[var(--muted)]"
                }`}
              >
                {remainingCharacters} characters remaining
              </p>

              <button
                type="submit"
                disabled={submitting || !message.trim()}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-black text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {submitting ? "Posting..." : "Post Comment"}
                {!submitting && (
                  <span aria-hidden="true">→</span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Comments */}
        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.15em] text-[var(--accent)] sm:text-xs">
                Community voices
              </p>

              <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                Comments<span className="text-[var(--accent)]">.</span>
              </h2>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:px-4">
              <span className="text-base font-black tabular-nums sm:text-lg">
                {allMessage.length}
              </span>

              <span className="ml-2 text-[11px] font-bold text-[var(--muted)] sm:text-xs">
                {allMessage.length === 1 ? "comment" : "comments"}
              </span>
            </div>
          </div>

          {allMessage.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-12 text-center sm:px-6 sm:py-14">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-2xl text-[var(--accent)]">
                ✳
              </div>

              <h3 className="text-lg font-black sm:text-xl">
                Start the conversation.
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                No comments yet. Be the first to share a perspective.
              </p>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {allMessage.map((comment, index) => (
                <article
                  key={index}
                  className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/40 sm:p-6"
                >
                  <div className="mb-4 flex min-w-0 items-center gap-3">
                    <img
                      src={comment.avatar || "/Light.png"}
                      alt={`${comment.userName || "User"}'s profile`}
                      className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border)] object-cover sm:h-11 sm:w-11"
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-black">
                        {comment.userName || "Anonymous"}
                      </h3>

                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)] sm:text-xs">
                        {comment.time?.toDate
                          ? comment.time.toDate().toLocaleString()
                          : "Recently"}
                      </p>
                    </div>

                    <span className="hidden shrink-0 rounded-full bg-[var(--accent)]/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[var(--accent)] sm:inline-flex">
                      Comment
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--foreground)]">
                    {comment.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-[var(--border)] pt-6 text-center sm:mt-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--muted)] sm:text-xs">
            THINK. SHARE. CONNECT.
          </p>
        </footer>
      </div>
    </main>
  );
}