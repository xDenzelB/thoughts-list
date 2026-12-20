

import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  orderBy,
  onSnapshot,
  query,
  where,
  limit,
  startAfter,
  getDocs,
} from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';

import Message from '../components/message';
import { auth, db } from '../utils/firebase';

const PAGE_SIZE = 20;

export default function Home() {
  const [user, authLoading] = useAuthState(auth);

  const [firstPagePosts, setFirstPagePosts] = useState([]);
  const [olderPosts, setOlderPosts] = useState([]);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const [followingIds, setFollowingIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [followingLoading, setFollowingLoading] = useState(true);

  const [error, setError] = useState('');
  const [followingError, setFollowingError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const hasLoadedMoreRef = useRef(false);

  const [activeFeed, setActiveFeed] = useState('forYou');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  // Subscribe to the first 20 public posts in real time
  useEffect(() => {
    const postsRef = collection(db, 'posts');

    const postsQuery = query(
      postsRef,
      orderBy('timestamp', 'desc'),
      limit(PAGE_SIZE)
    );

    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const posts = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        }));

        setFirstPagePosts(posts);

        // Keep the original pagination cursor once older pages load.
        if (!hasLoadedMoreRef.current) {
          setLastDoc(
            snapshot.docs.length > 0
              ? snapshot.docs[snapshot.docs.length - 1]
              : null
          );

          setHasMore(snapshot.docs.length === PAGE_SIZE);
        }

        setLoading(false);
        setError('');
      },
      (err) => {
        console.error('Error loading posts:', err);
        setError('Unable to load thoughts. Please try again.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Fetch the current user's following list once.
  // A live listener is unnecessary for this portfolio feed.
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    if (!user) {
      setFollowingIds([]);
      setFollowingLoading(false);
      setFollowingError('');
      return;
    }

    setFollowingLoading(true);
    setFollowingError('');

    const loadFollowing = async () => {
      try {
        const followsRef = collection(db, 'follows');

        const followsQuery = query(
          followsRef,
          where('followerUid', '==', user.uid)
        );

        const snapshot = await getDocs(followsQuery);

        if (cancelled) return;

        const followedUsers = snapshot.docs.map(
          (document) => document.data().followingUid
        );

        setFollowingIds(followedUsers);
        setFollowingError('');
      } catch (err) {
        console.error('Error loading following list:', err);

        if (!cancelled) {
          setFollowingError(
            'Unable to load the accounts you follow.'
          );
        }
      } finally {
        if (!cancelled) {
          setFollowingLoading(false);
        }
      }
    };

    loadFollowing();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  // Load the next page of posts when requested
  const loadMorePosts = async () => {
    if (!lastDoc || !hasMore || loadingMore) return;

    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const postsRef = collection(db, 'posts');

      const nextPageQuery = query(
        postsRef,
        orderBy('timestamp', 'desc'),
        startAfter(lastDoc),
        limit(PAGE_SIZE)
      );

      const snapshot = await getDocs(nextPageQuery);

      const newPosts = snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id,
      }));

      setOlderPosts((previousPosts) => {
        const existingIds = new Set(
          previousPosts.map((post) => post.id)
        );

        const uniquePosts = newPosts.filter(
          (post) => !existingIds.has(post.id)
        );

        return [...previousPosts, ...uniquePosts];
      });

      if (snapshot.docs.length > 0) {
        setLastDoc(
          snapshot.docs[snapshot.docs.length - 1]
        );
      }

      setHasMore(snapshot.docs.length === PAGE_SIZE);
      hasLoadedMoreRef.current = true;
    } catch (err) {
      console.error('Error loading more posts:', err);

      setLoadMoreError(
        'Unable to load more thoughts. Please try again.'
      );
    } finally {
      setLoadingMore(false);
    }
  };

  // Combine live posts and previously loaded pages.
  // Live first-page versions take priority if an ID appears twice.
  const allPosts = useMemo(() => {
    const postsMap = new Map();

    [...olderPosts, ...firstPagePosts].forEach((post) => {
      postsMap.set(post.id, post);
    });

    return Array.from(postsMap.values());
  }, [firstPagePosts, olderPosts]);

  // Filter and sort loaded posts
  const filteredPosts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    const followingSet = new Set(followingIds);

    const results = allPosts.filter((post) => {
      const description = (
        post.description || ''
      ).toLowerCase();

      const username = (
        post.username || ''
      ).toLowerCase();

      const matchesSearch =
        description.includes(searchTerm) ||
        username.includes(searchTerm);

      const matchesFeed =
        activeFeed === 'forYou' ||
        followingSet.has(post.user);

      return matchesSearch && matchesFeed;
    });

    return results.sort((a, b) => {
      const dateA = a.timestamp?.toMillis
        ? a.timestamp.toMillis()
        : 0;

      const dateB = b.timestamp?.toMillis
        ? b.timestamp.toMillis()
        : 0;

      return sortOrder === 'newest'
        ? dateB - dateA
        : dateA - dateB;
    });
  }, [
    allPosts,
    search,
    sortOrder,
    activeFeed,
    followingIds,
  ]);

  const feedLoading =
    loading ||
    (activeFeed === 'following' &&
      (authLoading || followingLoading));

  const feedError =
    error ||
    (activeFeed === 'following' ? followingError : '');

  return (
    <>
      <Head>
        <title>Thoughts List | Your Space. Your Voice.</title>
        <meta
          name="description"
          content="Share your thoughts, connect with people, and discover new perspectives."
        />
      </Head>

      <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">

          {/* Hero */}
          <header className="relative mb-10 overflow-hidden rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-5 py-9 shadow-sm sm:px-10 sm:py-14 lg:px-14">

            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[var(--accent)] opacity-[0.12] blur-3xl" />

            <div className="relative z-10 max-w-3xl">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted)] sm:text-xs">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                Your space. Your voice.
              </div>

              <h1 className="text-[clamp(3rem,12vw,5rem)] font-black leading-[0.95] tracking-[-0.06em] sm:text-7xl lg:text-8xl">
                THINK
                <span className="text-[var(--accent)]">.</span>
                <br />
                SHARE
                <span className="text-[var(--accent)]">.</span>
                <br />
                CONNECT
                <span className="text-[var(--accent)]">.</span>
              </h1>

              <p className="mt-6 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-lg">
                A place for ideas, conversations, and perspectives.
                Put your thoughts out there and see where they take you.
              </p>

              <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">

                <Link
                  href="/post"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-900/10 transition hover:-translate-y-0.5 hover:bg-[var(--accent-hover)] min-[420px]:w-auto"
                >
                  Share a thought <span className="ml-2 text-lg">↗</span>
                </Link>

                <a
                  href="#community-feed"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] px-6 py-3.5 text-sm font-bold transition hover:border-[var(--accent)] hover:text-[var(--accent)] min-[420px]:w-auto"
                >
                  Explore the feed
                </a>

              </div>
            </div>

            <div className="pointer-events-none absolute bottom-5 right-8 hidden select-none text-[10rem] font-black leading-none tracking-tighter text-[var(--accent)] opacity-[0.07] lg:block">
              TL
            </div>
          </header>

          {/* Create thought banner */}
          <section className="mb-12">
            <div className="flex flex-col gap-5 rounded-2xl bg-[var(--accent)] p-6 text-white shadow-lg shadow-orange-900/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/75">
                  Make yourself heard
                </p>

                <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                  What&apos;s on your mind?
                </h2>

                <p className="mt-2 text-sm text-white/80">
                  Your next thought could start a great conversation.
                </p>
              </div>

              <Link
                href="/post"
                className="inline-flex w-full shrink-0 items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-black text-[#17191F] transition hover:-translate-y-0.5 hover:bg-stone-100 sm:w-auto"
              >
                Create a post <span className="ml-2">↗</span>
              </Link>

            </div>
          </section>

          {/* Community feed */}
          <section id="community-feed" className="scroll-mt-8">

            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                  The conversation starts here
                </p>

                <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
                  Community Feed<span className="text-[var(--accent)]">.</span>
                </h2>

                <p className="mt-2 text-sm text-[var(--muted)]">
                  Discover what&apos;s happening around the community.
                </p>
              </div>

              <div className="text-sm font-bold text-[var(--muted)]">
                <span className="text-xl font-black text-[var(--foreground)]">
                  {filteredPosts.length}
                </span>{' '}
                thoughts loaded
              </div>

            </div>

            {/* Feed tabs */}
            <div className="mb-6 grid w-full max-w-sm grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5">

              <button
                type="button"
                onClick={() => setActiveFeed('forYou')}
                className={`rounded-lg px-3 py-2.5 text-sm font-bold transition sm:px-5 ${
                  activeFeed === 'forYou'
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                For You
              </button>

              <button
                type="button"
                onClick={() => setActiveFeed('following')}
                className={`rounded-lg px-3 py-2.5 text-sm font-bold transition sm:px-5 ${
                  activeFeed === 'following'
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                Following
              </button>

            </div>

            {/* Search and sorting */}
            <div className="mb-7 flex flex-col gap-3 sm:flex-row">

              <div className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[var(--muted)]">
                  ⌕
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search loaded thoughts or usernames..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3.5 pl-11 pr-4 text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-sm font-bold text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] sm:w-auto"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>

            </div>

            {/* Loading */}
            {feedLoading && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
                <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[var(--border)] border-t-[var(--accent)]" />
                <p className="text-sm font-medium text-[var(--muted)]">
                  Loading thoughts...
                </p>
              </div>
            )}

            {/* Error */}
            {!feedLoading && feedError && (
              <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                {feedError}
              </div>
            )}

            {/* Signed-out following feed */}
            {!feedLoading &&
              !feedError &&
              activeFeed === 'following' &&
              !user && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                  <div className="mb-4 text-4xl">◉</div>

                  <h3 className="text-xl font-black">
                    Your feed is waiting.
                  </h3>

                  <p className="mx-auto mb-6 mt-2 max-w-md text-sm text-[var(--muted)]">
                    Sign in to see thoughts from people you follow.
                  </p>

                  <Link
                    href="/auth/login"
                    className="inline-flex rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Sign in
                  </Link>
                </div>
              )}

            {/* No followed accounts */}
            {!feedLoading &&
              !feedError &&
              user &&
              activeFeed === 'following' &&
              followingIds.length === 0 && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                  <div className="mb-4 text-4xl">◎</div>

                  <h3 className="text-xl font-black">
                    Your circle starts here.
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                    Follow people to see their thoughts in this feed.
                  </p>
                </div>
              )}

            {/* Empty public feed */}
            {!feedLoading &&
              !feedError &&
              activeFeed === 'forYou' &&
              allPosts.length === 0 && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                  <div className="mb-4 text-4xl">✳</div>

                  <h3 className="text-xl font-black">
                    It&apos;s quiet in here.
                  </h3>

                  <p className="mx-auto mb-6 mt-2 max-w-md text-sm text-[var(--muted)]">
                    Be the first to share a thought with the community.
                  </p>

                  <Link
                    href="/post"
                    className="inline-flex rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    Create your first thought
                  </Link>
                </div>
              )}

            {/* No search results */}
            {!feedLoading &&
              !feedError &&
              filteredPosts.length === 0 &&
              (
                activeFeed === 'following'
                  ? followingIds.length > 0
                  : allPosts.length > 0
              ) && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
                  <div className="mb-4 text-4xl">⌕</div>

                  <h3 className="text-xl font-black">
                    {search ? 'No thoughts found.' : 'Nothing new just yet.'}
                  </h3>

                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {search
                      ? 'Try another search term or load more thoughts.'
                      : 'The people you follow have not shared any thoughts in the loaded posts.'}
                  </p>

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}

            {/* Posts */}
            {!feedLoading &&
              !feedError &&
              filteredPosts.length > 0 && (
                <div className="space-y-4 sm:space-y-5">
                  {filteredPosts.map((post) => (
                    <Message key={post.id} {...post}>
                      <Link
                        href={`/${post.id}`}
                        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
                      >
                        {post.comments?.length || 0} Comments
                      </Link>
                    </Message>
                  ))}
                </div>
              )}

            {/* Load more */}
            {!feedLoading &&
              !feedError &&
              hasMore &&
              allPosts.length > 0 && (
                <div className="mt-8 flex flex-col items-center gap-3">

                  {loadMoreError && (
                    <p className="text-sm font-medium text-red-500">
                      {loadMoreError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={loadMorePosts}
                    disabled={loadingMore}
                    className="inline-flex min-w-40 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-sm font-bold text-[var(--foreground)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loadingMore
                      ? 'Loading thoughts...'
                      : 'Load More'}
                  </button>

                </div>
              )}

            {!feedLoading &&
              !feedError &&
              !hasMore &&
              allPosts.length > 0 && (
                <p className="mt-8 text-center text-xs font-medium text-[var(--muted)]">
                  You&apos;ve reached the end of the feed.
                </p>
              )}

          </section>

          {/* Footer */}
          <footer className="mt-16 border-t border-[var(--border)] pt-7 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[var(--muted)]">
              Thoughts List <span className="text-[var(--accent)]">·</span>{' '}
              Your space. Your voice.
            </p>

            <p className="mt-2 text-xs text-[var(--muted)]">
              © {new Date().getFullYear()} Thoughts List
            </p>
          </footer>

        </div>
      </main>
    </>
  );
}