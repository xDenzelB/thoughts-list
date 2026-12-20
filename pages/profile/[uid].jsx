
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";

import {
  addDoc,
  doc,
  collection,
  query,
  where,
  onSnapshot,
  setDoc,
  getDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../../utils/firebase";
import Message from "../../components/message";
import Link from "next/link";

export default function Profile() {
  const router = useRouter();
  const { uid } = router.query;

  const [user, authLoading] = useAuthState(auth);

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);

  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);

  const [profileLoaded, setProfileLoaded] = useState(false);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [followLoaded, setFollowLoaded] = useState(false);

  const [error, setError] = useState("");
  const [followError, setFollowError] = useState("");
  const [followLoading, setFollowLoading] = useState(false);

  const isOwner = user && user.uid === uid;

  // Load profile, posts, and follow counts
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

    // Listen for user's posts
    const postsQuery = query(
      collection(db, "posts"),
      where("user", "==", uid)
    );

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

    // Listen for followers
    const followersQuery = query(
      collection(db, "follows"),
      where("followingUid", "==", uid)
    );

    const unsubscribeFollowers = onSnapshot(
      followersQuery,
      (snapshot) => {
        setFollowers(snapshot.size);
      },
      (err) => console.error("Followers listener error:", err)
    );

    // Listen for people this user follows
    const followingQuery = query(
      collection(db, "follows"),
      where("followerUid", "==", uid)
    );

    const unsubscribeFollowing = onSnapshot(
      followingQuery,
      (snapshot) => {
        setFollowing(snapshot.size);
      },
      (err) => console.error("Following listener error:", err)
    );

    return () => {
      unsubscribeProfile();
      unsubscribePosts();
      unsubscribeFollowers();
      unsubscribeFollowing();
    };
  }, [router.isReady, uid]);

  // Check whether current user follows this profile
  useEffect(() => {
    if (!router.isReady || !user || !uid || isOwner) {
      setIsFollowing(false);
      setFollowLoaded(true);
      return;
    }

    setFollowLoaded(false);

    const followId = `${user.uid}_${uid}`;
    const followRef = doc(db, "follows", followId);

    const unsubscribe = onSnapshot(
      followRef,
      (snapshot) => {
        setIsFollowing(snapshot.exists());
        setFollowLoaded(true);
      },
      (err) => {
        console.error("Follow status error:", err);
        setFollowError("Unable to check follow status.");
        setFollowLoaded(true);
      }
    );

    return () => unsubscribe();
  }, [router.isReady, user, uid, isOwner]);

  // Follow or unfollow
  const handleFollow = async () => {
  if (!user || !uid || isOwner || followLoading) return;

  setFollowLoading(true);
  setFollowError("");

  const followId = `${user.uid}_${uid}`;
  const followRef = doc(db, "follows", followId);

  try {
    if (isFollowing) {
      await deleteDoc(followRef);
    } else {
      // Create the follow relationship
      await setDoc(followRef, {
        followerUid: user.uid,
        followingUid: uid,
        createdAt: serverTimestamp(),
      });

      // Get the follower's public profile information
      try {
        const actorSnap = await getDoc(doc(db, "users", user.uid));
        const actorProfile = actorSnap.exists()
          ? actorSnap.data()
          : {};

        // Send a notification to the person being followed
        

        await addDoc(
          collection(db, "notifications", uid, "items"),
          {
            type: "follow",
            actorUid: user.uid,
            actorName:
              actorProfile.username ||
              user.displayName ||
              user.email ||
              "Someone",
            actorAvatar:
              actorProfile.avatar ||
              user.photoURL ||
              "",
            postId: "",
            createdAt: serverTimestamp(),
            read: false,
          }
        );
      } catch (notificationError) {
        console.error("Follow notification failed:", notificationError);
      }
    }
  } catch (error) {
    console.error("Follow action failed:", error);
    setFollowError("Something went wrong. Please try again.");
  } finally {
    setFollowLoading(false);
  }
};




  const loading =
    !router.isReady ||
    !profileLoaded ||
    !postsLoaded ||
    authLoading;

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

  if (loading) {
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

          {isOwner ? (
            <Link
              href="/profile/edit"
              className="rounded-xl bg-[#EA6347] px-5 py-3 text-center font-semibold text-white transition hover:opacity-90"
            >
              Edit Profile
            </Link>
          ) : user ? (
            <button
              onClick={handleFollow}
              disabled={!followLoaded || followLoading}
              className={`rounded-xl px-6 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isFollowing
                  ? "border border-gray-300 text-gray-700 hover:border-red-400 hover:text-red-500 dark:border-gray-700 dark:text-gray-200"
                  : "bg-[#EA6347] text-white hover:opacity-90"
              }`}
            >
              {followLoading
                ? "Please wait..."
                : !followLoaded
                ? "Loading..."
                : isFollowing
                ? "Following"
                : "Follow"}
            </button>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-xl bg-[#EA6347] px-6 py-3 text-center font-semibold text-white"
            >
              Sign in to Follow
            </Link>
          )}
        </div>

        {followError && (
          <p className="mt-3 text-sm text-red-500">
            {followError}
          </p>
        )}

        {/* Profile Statistics */}
        <div className="mt-6 flex gap-8 border-t border-gray-200 pt-5 dark:border-gray-800">

          <div>
            <p className="text-xl font-bold tabular-nums">
              {posts.length}
            </p>
            <p className="text-sm text-gray-500">Thoughts</p>
          </div>

          <div>
            <p className="text-xl font-bold tabular-nums">
              {followers}
            </p>
            <p className="text-sm text-gray-500">Followers</p>
          </div>

          <div>
            <p className="text-xl font-bold tabular-nums">
              {following}
            </p>
            <p className="text-sm text-gray-500">Following</p>
          </div>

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

