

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
      // Save the like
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
    <article className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-[#353844] dark:bg-[#22252E] sm:p-6">

      {/* User information */}
      {user ? (
        <Link
          href={`/profile/${user}`}
          className="inline-flex items-center gap-3 rounded-lg outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[#EA6347]"
        >
          <img
            src={avatar || "/Light.png"}
            alt={`${username || "User"}'s profile`}
            className="h-11 w-11 rounded-full border border-gray-200 object-cover dark:border-gray-700"
          />

          <div className="min-w-0 text-left">
            <h2 className="truncate text-sm font-bold text-gray-900 dark:text-white">
              {username || "Anonymous"}
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate()}
            </p>
          </div>
        </Link>
      ) : (
        <div className="flex items-center gap-3">
          <img
            src={avatar || "/Light.png"}
            alt="User profile"
            className="h-11 w-11 rounded-full border border-gray-200 object-cover dark:border-gray-700"
          />

          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              {username || "Anonymous"}
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate()}
            </p>
          </div>
        </div>
      )}

      {/* Thought content */}
      <div className="py-5">
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-gray-700 dark:text-gray-200">
          {description}
        </p>
      </div>

      {/* Like controls */}
      <div className="flex items-center gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">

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
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
            isLiked
              ? "bg-red-50 text-red-500 dark:bg-red-950/40"
              : "text-gray-500 hover:bg-gray-100 hover:text-red-500 dark:text-gray-400 dark:hover:bg-gray-700"
          } disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <span className="text-xl leading-none">
            {isLiked ? "♥" : "♡"}
          </span>

          <span>
            {likesLoaded ? likeCount : "..."}
          </span>
        </button>

        <span className="text-xs text-gray-400">
          {likeCount === 1 ? "Like" : "Likes"}
        </span>
      </div>

      {likeError && (
        <p className="mt-2 text-xs text-red-500">
          {likeError}
        </p>
      )}

      {/* Existing comments and actions */}
      {children && (
        <div className="mt-3 border-t border-gray-100 pt-4 dark:border-gray-700">
          {children}
        </div>
      )}

    </article>
  );
}
