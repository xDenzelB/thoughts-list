
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  addDoc,
  getDoc,
} from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";

import { auth, db } from "../utils/firebase";

export default function Message({
  id,
  children,
  avatar,
  username,
  description,
  timestamp,
  user,
}) {
  const [currentUser] = useAuthState(auth);

  const [likeCount, setLikeCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likesLoaded, setLikesLoaded] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [likeError, setLikeError] = useState("");

  // Format post date
  const formatDate = () => {
    if (!timestamp) return "Just now";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // Listen for likes on this thought
  useEffect(() => {
    if (!id) return;

    const likesRef = collection(db, "likes");
    const likesQuery = query(
      likesRef,
      where("postId", "==", id)
    );

    const unsubscribe = onSnapshot(
      likesQuery,
      (snapshot) => {
        setLikeCount(snapshot.size);

        setIsLiked(
          !!currentUser &&
          snapshot.docs.some(
            (document) =>
              document.data().userId === currentUser.uid
          )
        );

        setLikesLoaded(true);
        setLikeError("");
      },
      (error) => {
        console.error("Error loading likes:", error);
        setLikeError("Unable to load likes.");
        setLikesLoaded(true);
      }
    );

    return () => unsubscribe();
  }, [id, currentUser]);

  // Like or unlike a thought
  const handleLike = async () => {
    if (!currentUser || !id || likeLoading) return;

    setLikeLoading(true);
    setLikeError("");

    const likeId = `${id}_${currentUser.uid}`;
    const likeRef = doc(db, "likes", likeId);

    try {
      if (isLiked) {
        await deleteDoc(likeRef);
      } else {
        await setDoc(likeRef, {
          postId: id,
          userId: currentUser.uid,
          createdAt: serverTimestamp(),
        });

        // Don't notify someone when they like their own post
        if (user && user !== currentUser.uid) {
          try {
            const actorSnap = await getDoc(
              doc(db, "users", currentUser.uid)
            );

            const actorProfile = actorSnap.exists()
              ? actorSnap.data()
              : {};

            await addDoc(
              collection(db, "notifications", user, "items"),
              {
                type: "like",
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
                postId: id,
                createdAt: serverTimestamp(),
                read: false,
              }
            );
          } catch (notificationError) {
            console.error(
              "Like notification failed:",
              notificationError
            );
          }
        }
      }
    } catch (error) {
      console.error("Like action error:", error);
      setLikeError("Unable to update like. Please try again.");
    } finally {
      setLikeLoading(false);
    }
  };

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">

      {/* Accent detail */}
      <div className="h-1 w-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-hover)] to-transparent opacity-80" />

      <div className="p-5 sm:p-7">

        {/* Post header */}
        <div className="flex items-center justify-between gap-3">

          <div className="flex min-w-0 items-center gap-3">
            {user ? (
              <Link
                href={`/profile/${user}`}
                className="shrink-0 rounded-full outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <img
                  src={avatar || "/Light.png"}
                  alt={`${username || "User"}'s profile`}
                  className="h-12 w-12 rounded-full border-2 border-[var(--border)] object-cover transition group-hover:border-[var(--accent)]"
                />
              </Link>
            ) : (
              <img
                src={avatar || "/Light.png"}
                alt="User profile"
                className="h-12 w-12 rounded-full border-2 border-[var(--border)] object-cover"
              />
            )}

            <div className="min-w-0">
              {user ? (
                <Link
                  href={`/profile/${user}`}
                  className="block truncate text-sm font-extrabold text-[var(--foreground)] transition hover:text-[var(--accent)]"
                >
                  {username || "Anonymous"}
                </Link>
              ) : (
                <h2 className="truncate text-sm font-extrabold text-[var(--foreground)]">
                  {username || "Anonymous"}
                </h2>
              )}

              <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                {formatDate()}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[var(--border)] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-[var(--muted)]">
            Thought
          </span>
        </div>

        {/* Thought content */}
        <div className="py-7 sm:py-8">
          <p className="whitespace-pre-wrap break-words text-base font-medium leading-8 tracking-[0.01em] text-[var(--foreground)] sm:text-lg sm:leading-9">
            {description}
          </p>
        </div>

        {/* Interaction bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={handleLike}
              disabled={!currentUser || likeLoading || !likesLoaded}
              aria-label={isLiked ? "Unlike thought" : "Like thought"}
              aria-pressed={isLiked}
              title={
                !currentUser
                  ? "Sign in to like this thought"
                  : isLiked
                  ? "Unlike"
                  : "Like"
              }
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all duration-200 ${
                isLiked
                  ? "bg-red-50 text-red-500 dark:bg-red-950/40"
                  : "bg-[var(--background)] text-[var(--muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span className={`text-xl leading-none transition-transform ${isLiked ? "scale-110" : "group-hover:scale-110"}`}>
                {isLiked ? "♥" : "♡"}
              </span>

              <span>
                {likesLoaded ? likeCount : "..."}
              </span>

              <span className="hidden sm:inline">
                {likeCount === 1 ? "Like" : "Likes"}
              </span>
            </button>

            {likeError && (
              <p className="text-xs text-red-500">
                {likeError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {children}
          </div>
        </div>
      </div>
    </article>
  );
}

