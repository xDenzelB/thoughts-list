
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  addDoc,
  getDoc,
} from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";

import { auth, db } from "../utils/firebase";
import Avatar from "./avatar";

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

    if (Number.isNaN(date.getTime())) return "Just now";

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  // Fetch likes once instead of maintaining a listener
  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const loadLikes = async () => {
      setLikesLoaded(false);
      setLikeError("");

      try {
        const likesRef = collection(db, "likes");

        const likesQuery = query(
          likesRef,
          where("postId", "==", id)
        );

        const snapshot = await getDocs(likesQuery);

        if (cancelled) return;

        setLikeCount(snapshot.size);

        setIsLiked(
          !!currentUser &&
          snapshot.docs.some(
            (document) =>
              document.data().userId === currentUser.uid
          )
        );

        setLikesLoaded(true);
      } catch (error) {
        if (cancelled) return;

        console.error("Error loading likes:", error);
        setLikeError("Unable to load likes.");
        setLikesLoaded(true);
      }
    };

    loadLikes();

    return () => {
      cancelled = true;
    };
  }, [id, currentUser]);

  // Like or unlike a thought
  const handleLike = async () => {
    if (!currentUser || !id || likeLoading || !likesLoaded) {
      return;
    }

    setLikeLoading(true);
    setLikeError("");

    const wasLiked = isLiked;
    const previousCount = likeCount;

    const likeId = `${id}_${currentUser.uid}`;
    const likeRef = doc(db, "likes", likeId);

    // Update the interface immediately
    setIsLiked(!wasLiked);
    setLikeCount(
      wasLiked
        ? Math.max(0, previousCount - 1)
        : previousCount + 1
    );

    try {
      if (wasLiked) {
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

      // Restore the previous interface if the action fails
      setIsLiked(wasLiked);
      setLikeCount(previousCount);

      setLikeError(
        "Unable to update like. Please try again."
      );
    } finally {
      setLikeLoading(false);
    }
  };

  return (
    <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm transition-all duration-300 hover:shadow-lg sm:hover:-translate-y-1">

      {/* Accent detail */}
      <div className="h-1 w-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-hover)] to-transparent opacity-80" />

      <div className="min-w-0 p-4 sm:p-6 lg:p-7">

        {/* Post header */}
        <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-3">

          <div className="flex min-w-0 flex-1 items-center gap-3">

            {user ? (
              <Link
                href={`/profile/${user}`}
                aria-label={`View ${username || "user"}'s profile`}
                className="shrink-0 rounded-full outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Avatar
                  src={avatar}
                  alt={`${username || "User"}'s profile`}
                  className="h-10 w-10 rounded-full border-2 border-[var(--border)] object-cover transition group-hover:border-[var(--accent)] sm:h-12 sm:w-12"
                />
              </Link>
            ) : (
              <Avatar
                src={avatar}
                alt="User profile"
                className="h-10 w-10 shrink-0 rounded-full border-2 border-[var(--border)] object-cover sm:h-12 sm:w-12"
              />
            )}

            <div className="min-w-0 flex-1">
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

              <p className="mt-1 truncate text-[11px] font-medium text-[var(--muted)] sm:text-xs">
                {formatDate()}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[var(--border)] px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-[var(--muted)] sm:px-3 sm:py-1.5 sm:text-[10px]">
            Thought
          </span>
        </div>

        {/* Thought content */}
        <div className="min-w-0 py-6 sm:py-8">
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-[15px] font-medium leading-7 tracking-[0.01em] text-[var(--foreground)] sm:text-lg sm:leading-9">
            {description}
          </p>
        </div>

        {/* Interaction bar */}
        <div className="flex min-w-0 flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex min-w-0 flex-wrap items-center gap-3">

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
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
                isLiked
                  ? "bg-red-50 text-red-500 dark:bg-red-950/40"
                  : "bg-[var(--background)] text-[var(--muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span
                className={`text-xl leading-none transition-transform ${
                  isLiked ? "scale-110" : "group-hover:scale-110"
                }`}
              >
                {isLiked ? "♥" : "♡"}
              </span>

              <span className="tabular-nums">
                {likesLoaded ? likeCount : "..."}
              </span>

              <span>
                {likeCount === 1 ? "Like" : "Likes"}
              </span>
            </button>

            {likeError && (
              <p className="text-xs text-red-500">
                {likeError}
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2 [&>*]:max-w-full">
            {children}
          </div>

        </div>
      </div>
    </article>
  );
}
