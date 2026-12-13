

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  doc,
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

import { auth, db } from "../../utils/firebase";
import Message from "../../components/message";
import Link from "next/link";

export default function Profile() {
  const router = useRouter();
  const { uid } = router.query;

  const [user] = useAuthState(auth);
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!router.isReady || typeof uid !== "string") return;

    setProfileLoaded(false);
    setPostsLoaded(false);
    setProfile(null);
    setPosts([]);
    setError("");

    const profileRef = doc(db, "users", uid);

    const unsubscribeProfile = onSnapshot(
      profileRef,
      (snapshot) => {
        setProfile(snapshot.exists() ? snapshot.data() : null);
        setProfileLoaded(true);
      },
      (err) => {
        console.error("Profile listener error:", err);
        setError("Unable to load this profile.");
        setProfileLoaded(true);
      }
    );

    const postsRef = collection(db, "posts");
    const postsQuery = query(postsRef, where("user", "==", uid));

    const unsubscribePosts = onSnapshot(
      postsQuery,
      (snapshot) => {
        const userPosts = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        }));

        userPosts.sort((a, b) => {
          const timeA = a.timestamp?.toMillis
            ? a.timestamp.toMillis()
            : 0;

          const timeB = b.timestamp?.toMillis
            ? b.timestamp.toMillis()
            : 0;

          return timeB - timeA;
        });

        setPosts(userPosts);
        setPostsLoaded(true);
      },
      (err) => {
        console.error("Posts listener error:", err);
        setError("Unable to load this user's posts.");
        setPostsLoaded(true);
      }
    );

    return () => {
      unsubscribeProfile();
      unsubscribePosts();
    };
  }, [router.isReady, uid]);

  const loading = !profileLoaded || !postsLoaded;

  const displayProfile =
    profile ||
    (posts.length > 0
      ? {
          username: posts[0].username,
          avatar: posts[0].avatar,
          bio: "",
          createdAt: null,
        }
      : null);

  const formatJoinDate = (timestamp) => {
    if (!timestamp) return "Member";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "Member";

    return `Joined ${date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    })}`;
  };

  if (!router.isReady || loading) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        {error}
      </div>
    );
  }

  if (!displayProfile) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="text-2xl font-bold">Profile not found</h1>
        <p className="mt-2 text-gray-500">
          This user doesn't have a profile or public posts yet.
        </p>
        <Link href="/" className="mt-4 inline-block text-[#EA6347]">
          Back to home
        </Link>
      </div>
    );
  }

  const isOwner = user && user.uid === uid;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      {/* Profile Header */}
      <section className="mb-8 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <img
            src={displayProfile.avatar || "/Light.png"}
            alt={displayProfile.username || "User"}
            className="h-24 w-24 rounded-full border border-gray-200 object-cover dark:border-gray-700"
          />

          <div className="flex-1">
            <h1 className="text-3xl font-bold">
              {displayProfile.username || "Anonymous"}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {formatJoinDate(displayProfile.createdAt)}
            </p>

            <p className="mt-4 whitespace-pre-wrap text-gray-700 dark:text-gray-300">
              {displayProfile.bio || "No bio yet."}
            </p>
          </div>

          {isOwner && (
            <Link
              href="/profile/edit"
              className="rounded-xl bg-[#EA6347] px-5 py-3 text-center font-semibold text-white transition hover:opacity-90"
            >
              Edit Profile
            </Link>
          )}
        </div>

        <div className="mt-6 border-t border-gray-200 pt-5 dark:border-gray-800">
          <p className="font-semibold">
            {posts.length} {posts.length === 1 ? "thought" : "thoughts"}
          </p>
        </div>
      </section>

      {/* User's Posts */}
      <section>
        <h2 className="mb-5 text-xl font-bold">Thoughts</h2>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 p-6 text-center dark:border-gray-800">
            <p className="text-gray-500">
              This user hasn't shared any thoughts yet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Message key={post.id} {...post}>
                <Link
                  href={`/${post.id}`}
                  className="mt-3 inline-block text-sm font-medium text-[#EA6347] hover:underline"
                >
                  View comments
                </Link>
              </Message>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
