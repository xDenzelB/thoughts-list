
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

  // Listen for the post and its comments
  useEffect(() => {
    if (!router.isReady || !postId) return;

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
      <div className="py-20 text-center text-gray-500 dark:text-gray-400">
        Loading thought...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Thought not found.
        </h2>

        <button
          onClick={() => router.push("/")}
          className="mt-4 rounded-xl bg-[#EA6347] px-5 py-2 text-white"
        >
          Back to Feed
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-12">

      {/* Original Thought */}
      <div className="mb-10">
        <div className="mb-5">
          <button
            onClick={() => router.push("/")}
            className="text-sm font-semibold text-[#EA6347] hover:underline"
          >
            ← Back to Feed
          </button>
        </div>

        <Message {...post} />
      </div>

      {/* Comment Form */}
      <section className="mb-10 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-[#353844] dark:bg-[#22252E]">

        <h2 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
          Join the conversation
        </h2>

        <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">
          Share your thoughts with the community.
        </p>

        <form onSubmit={handleSubmitMessage}>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={280}
            rows={3}
            placeholder="Write a comment..."
            className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-900 outline-none transition focus:border-[#EA6347] focus:ring-2 focus:ring-[#EA6347]/20 dark:border-gray-700 dark:bg-[#17191F] dark:text-white"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {message.length}/280
            </span>

            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="rounded-xl bg-[#EA6347] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D94E33] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </form>
      </section>

      {/* Comments */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Comments
          </h2>

          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-600 dark:bg-orange-950 dark:text-orange-300">
            {allMessage.length}
          </span>
        </div>

        {allMessage.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-[#22252E]">
            <h3 className="font-semibold text-gray-900 dark:text-white">
              No comments yet.
            </h3>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Be the first to join the conversation!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {allMessage.map((comment, index) => (
              <article
                key={index}
                className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#353844] dark:bg-[#22252E]"
              >
                <div className="mb-3 flex items-center gap-3">
                  <img
                    src={comment.avatar || "/Light.png"}
                    alt={`${comment.userName || "User"}'s profile`}
                    className="h-10 w-10 rounded-full object-cover"
                  />

                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      {comment.userName || "Anonymous"}
                    </h3>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {comment.time?.toDate
                        ? comment.time.toDate().toLocaleString()
                        : "Recently"}
                    </p>
                  </div>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700 dark:text-gray-200">
                  {comment.message}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


