import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";
import Link from "next/link";

import {
  addDoc,
  doc,
  collection,
  query,
  where,
  getDocs,
  setDoc,
  getDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../../utils/firebase";
import Message from "../../components/message";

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

  // Load profile, posts, and follow counts with one-time reads.
  // These details do not need permanent real-time listeners on a public profile.
  useEffect(() => {
    if (!router.isReady || typeof uid !== "string") return;

    let cancelled = false;

    setProfileLoaded(false);
    setPostsLoaded(false);
    setProfile(null);
    setPosts([]);
    setFollowers(0);
    setFollowing(0);
    setError("");

    const loadProfileData = async () => {
      const profileRef = doc(db, "users", uid);
      const postsQuery = query(
        collection(db, "posts"),
        where("user", "==", uid)
      );
      const followersQuery = query(
        collection(db, "follows"),
        where("followingUid", "==", uid)
      );
      const followingQuery = query(
        collection(db, "follows"),
        where("followerUid", "==", uid)
      );

      try {
        const [
          profileSnapshot,
          postsSnapshot,
          followersSnapshot,
          followingSnapshot,
        ] = await Promise.all([
          getDoc(profileRef),
          getDocs(postsQuery),
          getDocs(followersQuery),
          getDocs(followingQuery),
        ]);

        if (cancelled) return;

        const userPosts = postsSnapshot.docs.map((document) => ({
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

        setProfile(
          profileSnapshot.exists() ? profileSnapshot.data() : null
        );
        setPosts(userPosts);
        setFollowers(followersSnapshot.size);
        setFollowing(followingSnapshot.size);
        setProfileLoaded(true);
        setPostsLoaded(true);
      } catch (err) {
        console.error("Profile data load error:", err);
        if (!cancelled) {
          setError("Unable to load this profile.");
          setProfileLoaded(true);
          setPostsLoaded(true);
        }
      }
    };

    loadProfileData();

    return () => {
      cancelled = true;
    };
  }, [router.isReady, uid]);

  // Check follow status once when the viewed profile or signed-in user changes.
  useEffect(() => {
    if (!router.isReady || !user || !uid || isOwner) {
      setIsFollowing(false);
      setFollowLoaded(true);
      return;
    }

    let cancelled = false;
    setFollowLoaded(false);
    setFollowError("");

    const followRef = doc(db, "follows", `${user.uid}_${uid}`);

    const loadFollowStatus = async () => {
      try {
        const snapshot = await getDoc(followRef);
        if (!cancelled) {
          setIsFollowing(snapshot.exists());
          setFollowLoaded(true);
        }
      } catch (err) {
        console.error("Follow status error:", err);
        if (!cancelled) {
          setFollowError("Unable to check follow status.");
          setFollowLoaded(true);
        }
      }
    };

    loadFollowStatus();

    return () => {
      cancelled = true;
    };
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
        setIsFollowing(false);
        setFollowers((count) => Math.max(0, count - 1));
      } else {
        await setDoc(followRef, {
          followerUid: user.uid,
          followingUid: uid,
          createdAt: serverTimestamp(),
        });
        setIsFollowing(true);
        setFollowers((count) => count + 1);

        // Get the follower's public profile information
        try {
          const actorSnap = await getDoc(
            doc(db, "users", user.uid)
          );

          const actorProfile = actorSnap.exists()
            ? actorSnap.data()
            : {};

          // Send notification to the person being followed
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
          console.error(
            "Follow notification failed:",
            notificationError
          );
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

  // Loading state
  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-10 sm:py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-72 rounded-3xl bg-[var(--surface)] sm:h-64" />
          <div className="h-8 w-48 rounded-lg bg-[var(--surface)]" />
          <div className="h-40 rounded-2xl bg-[var(--surface)]" />
        </div>
      </main>
    );
  }

  // Error state
  if (error) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-12 text-center sm:py-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
          <h1 className="text-2xl font-black">
            Something went wrong.
          </h1>

          <p className="mt-3 text-sm text-[var(--muted)]">
            {error}
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white transition hover:bg-[var(--accent-hover)]"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  // Profile not found
  if (!displayProfile) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-12 sm:py-16">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-12 text-center sm:px-6 sm:py-16">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-3xl text-[var(--accent)]">
            <span>◉</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            Profile not found.
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--muted)]">
            This user doesn&apos;t have a profile or public thoughts yet.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white transition hover:bg-[var(--accent-hover)]"
          >
            Explore Thoughts List
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-12">

        {/* Profile introduction */}
        <section className="relative mb-8 min-w-0 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm sm:mb-10 sm:rounded-[2rem]">

          {/* Coral accent */}
          <div className="h-2 w-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-hover)] to-transparent" />

          <div className="relative min-w-0 p-5 sm:p-9 lg:p-10">

            {/* Background decoration */}
            <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[var(--accent)] opacity-[0.07] blur-3xl" />

            <div className="relative z-10 flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">

              {/* Avatar */}
              <div className="shrink-0">
                <div className="inline-flex rounded-2xl bg-[var(--accent)] p-1 shadow-lg shadow-orange-900/10 sm:rounded-[1.6rem]">
                  <img
                    src={displayProfile.avatar || "/Light.png"}
                    alt={`${displayProfile.username || "User"}'s profile`}
                    className="h-20 w-20 rounded-xl border-2 border-[var(--surface)] object-cover sm:h-32 sm:w-32 sm:rounded-[1.35rem]"
                  />
                </div>
              </div>

              {/* Profile information */}
              <div className="min-w-0 flex-1">

                <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
                  Community member
                </p>

                <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                  {displayProfile.username || "Anonymous"}
                  <span className="text-[var(--accent)]">.</span>
                </h1>

                <p className="mt-2 text-xs font-medium text-[var(--muted)]">
                  {formatJoinDate(displayProfile.createdAt)}
                </p>

                <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words text-sm leading-7 text-[var(--muted)] sm:mt-5 sm:text-base">
                  {displayProfile.bio || "This user hasn't added a bio yet."}
                </p>

                {/* Profile actions */}
                <div className="mt-5 flex flex-col items-stretch gap-3 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center sm:mt-6">

                  {isOwner ? (
                    <Link
                      href="/profile/edit"
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
                    >
                      <span>✎</span>
                      Edit Profile
                    </Link>
                  ) : user ? (
                    <button
                      type="button"
                      onClick={handleFollow}
                      disabled={!followLoaded || followLoading}
                      className={`min-h-11 rounded-xl px-6 py-3 text-sm font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isFollowing
                          ? "border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-red-400 hover:text-red-500"
                          : "bg-[var(--accent)] text-white shadow-sm hover:bg-[var(--accent-hover)]"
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
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      Sign in to Follow
                    </Link>
                  )}

                  {isOwner && (
                    <span className="rounded-xl border border-[var(--border)] px-4 py-3 text-center text-xs font-bold text-[var(--muted)]">
                      Your profile
                    </span>
                  )}
                </div>

                {followError && (
                  <p className="mt-3 text-xs text-red-500">
                    {followError}
                  </p>
                )}
              </div>
            </div>

            {/* Profile statistics */}
            <div className="relative z-10 mt-7 grid grid-cols-3 divide-x divide-[var(--border)] border-t border-[var(--border)] pt-5 sm:mt-9 sm:pt-6">

              <div className="px-1 text-center sm:text-left">
                <p className="text-2xl font-black tabular-nums sm:text-3xl">
                  {posts.length}
                </p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--muted)] sm:text-xs sm:tracking-[0.15em]">
                  Thoughts
                </p>
              </div>

              <div className="px-1 text-center sm:pl-6 sm:text-left">
                <p className="text-2xl font-black tabular-nums sm:text-3xl">
                  {followers}
                </p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--muted)] sm:text-xs sm:tracking-[0.15em]">
                  Followers
                </p>
              </div>

              <div className="px-1 text-center sm:pl-6 sm:text-left">
                <p className="text-2xl font-black tabular-nums sm:text-3xl">
                  {following}
                </p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--muted)] sm:text-xs sm:tracking-[0.15em]">
                  Following
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* User's thoughts */}
        <section className="min-w-0">

          <div className="mb-6 flex flex-col gap-2 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent)] sm:text-xs">
                What they&apos;re thinking
              </p>

              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                Thoughts<span className="text-[var(--accent)]">.</span>
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
                Ideas and conversations shared with the community.
              </p>
            </div>

            <span className="text-sm font-bold text-[var(--muted)]">
              <span className="text-xl font-black text-[var(--foreground)]">
                {posts.length}
              </span>{" "}
              shared
            </span>
          </div>

          {posts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-12 text-center sm:px-6 sm:py-16">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)]/10 text-2xl text-[var(--accent)]">
                ✳
              </div>

              <h3 className="text-xl font-black">
                Nothing here just yet.
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
                {isOwner
                  ? "Your first thought is waiting to be shared."
                  : "This user hasn't shared any thoughts yet."}
              </p>

              {isOwner && (
                <Link
                  href="/post"
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Share your first thought
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-5">
              {posts.map((post) => (
                <Message key={post.id} {...post}>
                  <Link
                    href={`/${post.id}`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--background)] px-4 py-2.5 text-sm font-bold text-[var(--foreground)] transition hover:bg-[var(--accent)] hover:text-white"
                  >
                    View comments
                    <span>↗</span>
                  </Link>
                </Message>
              ))}
            </div>
          )}
        </section>

        {/* Footer spacing */}
        <div className="h-10 sm:h-12" />
      </div>
    </main>
  );
}
