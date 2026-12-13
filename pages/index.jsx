
import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { collection, orderBy, onSnapshot, query } from 'firebase/firestore';

import Message from '../components/message';
import { db } from '../utils/firebase';

export default function Home() {
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  // Subscribe to real-time Firestore updates
  useEffect(() => {
    const collectionRef = collection(db, 'posts');
    const q = query(collectionRef, orderBy('timestamp', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setAllPosts(
          snapshot.docs.map((document) => ({
            ...document.data(),
            id: document.id,
          }))
        );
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

  // Search and sort posts
  const filteredPosts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    const results = allPosts.filter((post) => {
      const description = (post.description || '').toLowerCase();
      const username = (post.username || '').toLowerCase();

      return (
        description.includes(searchTerm) ||
        username.includes(searchTerm)
      );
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
  }, [allPosts, search, sortOrder]);

  return (
    <>
      <Head>
        <title>Thoughts List | Share What's on Your Mind</title>
        <meta
          name="description"
          content="A place to share your thoughts, connect with people, and explore new perspectives."
        />
      </Head>

      <main className="min-h-screen bg-stone-100 dark:bg-[#17191F] text-gray-900 dark:text-white">
        <div className="max-w-6xl mx-auto px-4 py-10 md:px-8">

          {/* Welcome Header */}
          <header className="mb-10">
            <p className="text-sm font-bold tracking-[0.2em] uppercase text-orange-600 dark:text-orange-400 mb-3">
              Your space. Your voice.
            </p>

            <h1 className="text-4xl md:text-6xl font-black tracking-tight">
              Thoughts<span className="text-orange-500">.</span>
            </h1>

            <p className="mt-3 text-gray-600 dark:text-gray-400 text-base md:text-lg">
              A place to share what's on your mind.
            </p>
          </header>

          {/* Create Thought */}
          <section className="mb-10 bg-white dark:bg-[#22252E] rounded-2xl p-5 md:p-7 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">
                  Got something on your mind?
                </h2>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Share a thought with the community.
                </p>
              </div>

              <Link
                href="/post"
                className="inline-flex items-center justify-center bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl transition-colors"
              >
                + Share a thought
              </Link>
            </div>
          </section>

          {/* Feed Header */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black">
                  Community Feed
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Discover what people are thinking.
                </p>
              </div>

              <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                {filteredPosts.length} of {allPosts.length} Thoughts
              </span>
            </div>

            {/* Search and Filtering */}
            <div className="mb-6 flex flex-col sm:flex-row gap-3">

              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  🔍
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search thoughts or usernames..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-gray-700 dark:bg-[#22252E] dark:text-white"
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 outline-none focus:border-orange-500 dark:border-gray-700 dark:bg-[#22252E] dark:text-white"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>

            </div>

            {/* Loading */}
            {loading && (
              <div className="bg-white dark:bg-[#22252E] rounded-2xl p-8 text-center">
                <p className="text-gray-500 dark:text-gray-400">
                  Loading thoughts...
                </p>
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 rounded-xl p-5">
                {error}
              </div>
            )}

            {/* Empty Feed */}
            {!loading && !error && allPosts.length === 0 && (
              <div className="bg-white dark:bg-[#22252E] rounded-2xl p-10 text-center border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-bold mb-2">
                  It's quiet in here.
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-5">
                  Be the first to share a thought with the community.
                </p>
                <Link
                  href="/post"
                  className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl"
                >
                  Create your first thought
                </Link>
              </div>
            )}

            {/* No Search Results */}
            {!loading && !error && allPosts.length > 0 && filteredPosts.length === 0 && (
              <div className="bg-white dark:bg-[#22252E] rounded-2xl p-10 text-center border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-bold mb-2">
                  No thoughts found.
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-5">
                  Try another search term.
                </p>
                <button
                  onClick={() => setSearch('')}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl"
                >
                  Clear Search
                </button>
              </div>
            )}

            {/* Posts */}
            {!loading && !error && filteredPosts.length > 0 && (
              <div className="space-y-6">
                {filteredPosts.map((post) => (
                  <Message key={post.id} {...post}>
                    <Link
                      href={{
                        pathname: `/${post.id}`,
                        query: { ...post },
                      }}
                      className="inline-flex items-center justify-center bg-orange-600 hover:bg-orange-700 text-white font-semibold px-4 py-2 rounded-xl transition-colors"
                    >
                      {post.comments?.length || 0} Comments
                    </Link>
                  </Message>
                ))}
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-16 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Thoughts List © {new Date().getFullYear()} · Your space. Your voice.
            </p>
          </footer>

        </div>
      </main>
    </>
  );
}


