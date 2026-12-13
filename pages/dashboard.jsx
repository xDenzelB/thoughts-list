
import { auth, db } from '../utils/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import {
  collection,
  deleteDoc,
  onSnapshot,
  query,
  where,
  doc,
} from 'firebase/firestore';

import Message from '../components/message';
import { BsTrash2Fill } from 'react-icons/bs';
import { AiFillEdit } from 'react-icons/ai';
import Link from 'next/link';
import { toast } from 'react-toastify';

export default function Dashboard() {
  const route = useRouter();

  const [user, loading] = useAuthState(auth);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [error, setError] = useState('');

  // Retrieve the current user's thoughts
  useEffect(() => {
    if (loading) return;

    if (!user) {
      route.push('/auth/login');
      return;
    }

    const collectionRef = collection(db, 'posts');
    const q = query(
      collectionRef,
      where('user', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPosts(
          snapshot.docs.map((document) => ({
            ...document.data(),
            id: document.id,
          }))
        );

        setPostsLoading(false);
        setError('');
      },
      (err) => {
        console.error('Error retrieving thoughts:', err);
        setError('Unable to load your thoughts.');
        setPostsLoading(false);
      }
    );

    // Clean up the Firestore listener
    return () => unsubscribe();

  }, [user, loading, route]);

  // Delete a thought
  const deletePost = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this thought?'
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, 'posts', id));

      toast.success('Thought deleted successfully!', {
        position: toast.POSITION.TOP_CENTER,
        autoClose: 1500,
      });

    } catch (error) {
      console.error('Error deleting post:', error);

      toast.error('Unable to delete post. Please try again.', {
        position: toast.POSITION.TOP_CENTER,
        autoClose: 2000,
      });
    }
  };

  // Sign out
  const handleSignOut = async () => {
    try {
      await auth.signOut();
      route.push('/');
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error('Unable to sign out. Please try again.');
    }
  };

  if (loading || !user) {
    return (
      <div className="py-20 text-center text-gray-500 dark:text-gray-400">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl py-10">

      {/* Profile Header */}
      <section className="mb-10 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-[#353844] dark:bg-[#22252E] sm:p-8">

        <div className="flex flex-col items-center gap-5 sm:flex-row">

          <img
            src={user.photoURL || '/Light.png'}
            alt="Profile"
            className="h-20 w-20 rounded-full border-2 border-orange-500 object-cover"
          />

          <div className="flex-1 text-center sm:text-left">
            <p className="mb-1 text-sm font-medium uppercase tracking-wider text-orange-500">
              Your personal space
            </p>

            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Welcome back, {user.displayName || 'Friend'}!
            </h1>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage your thoughts and see what you've shared.
            </p>
          </div>

          <button
            onClick={handleSignOut}
            className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Sign Out
          </button>

        </div>
      </section>

      {/* Dashboard Statistics */}
      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">

        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-[#353844] dark:bg-[#22252E]">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Total thoughts shared
          </p>

          <h2 className="mt-2 text-3xl font-bold text-orange-500">
            {posts.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-[#353844] dark:bg-[#22252E]">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Account
          </p>

          <h2 className="mt-2 truncate text-lg font-bold text-gray-900 dark:text-white">
            {user.email}
          </h2>
        </div>

      </section>

      {/* Thought History */}
      <section>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Your Thought History
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              All the thoughts you've shared with the community.
            </p>
          </div>

          <Link href="/post">
            <button className="rounded-xl bg-[#EA6347] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D94E33]">
              + Share a Thought
            </button>
          </Link>
        </div>

        {/* Loading State */}
        {postsLoading && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-[#353844] dark:bg-[#22252E]">
            <p className="text-gray-500 dark:text-gray-400">
              Loading your thoughts...
            </p>
          </div>
        )}

        {/* Error State */}
        {!postsLoading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950">
            <p className="text-red-600 dark:text-red-300">
              {error}
            </p>
          </div>
        )}

        {/* Empty State */}
        {!postsLoading && !error && posts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-[#22252E]">

            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Nothing here just yet.
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500 dark:text-gray-400">
              Your thoughts will appear here once you share your first one.
            </p>

            <Link href="/post">
              <button className="mt-6 rounded-xl bg-[#EA6347] px-6 py-3 text-sm font-semibold text-white hover:bg-[#D94E33]">
                Share Your First Thought
              </button>
            </Link>

          </div>
        )}

        {/* Thought Cards */}
        {!postsLoading && !error && posts.length > 0 && (
          <div className="space-y-5">
            {posts.map((post) => (
              <Message {...post} key={post.id}>

                <div className="flex flex-wrap items-center gap-3">

                  <button
                    onClick={() => deletePost(post.id)}
                    className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900"
                  >
                    <BsTrash2Fill />
                    Delete
                  </button>

                  <Link href={{
                    pathname: '/post',
                    query: post,
                  }}>
                    <button className="flex items-center gap-2 rounded-lg bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-100 dark:bg-orange-950 dark:text-orange-300 dark:hover:bg-orange-900">
                      <AiFillEdit />
                      Edit
                    </button>
                  </Link>

                </div>

              </Message>
            ))}
          </div>
        )}

      </section>
    </div>
  );
}
