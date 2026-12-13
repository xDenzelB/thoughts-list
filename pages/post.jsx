
import { auth, db } from '../utils/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import {
  addDoc,
  collection,
  serverTimestamp,
  updateDoc,
  doc,
  getDoc,
} from 'firebase/firestore';

import { toast } from 'react-toastify';

export default function Post() {
  const [post, setPost] = useState({ description: '' });
  const [user, loading] = useAuthState(auth);
  const [submitting, setSubmitting] = useState(false);

  const route = useRouter();

  const isEditing = Boolean(post.id);
  const characterCount = post.description.length;

  // Check authentication and load an existing thought
  useEffect(() => {
    if (loading || !route.isReady) return;

    if (!user) {
      route.push('/auth/login');
      return;
    }

    const postId = route.query.id;

    if (typeof postId !== 'string') return;

    const loadPost = async () => {
      try {
        const postRef = doc(db, 'posts', postId);
        const postSnap = await getDoc(postRef);

        if (!postSnap.exists() || postSnap.data().user !== user.uid) {
          toast.error('Thought not found or access denied.');
          route.push('/dashboard');
          return;
        }

        setPost({
          id: postSnap.id,
          description: postSnap.data().description || '',
        });

      } catch (error) {
        console.error('Error loading thought:', error);
        toast.error('Unable to load this thought.');
      }
    };

    loadPost();
  }, [user, loading, route.isReady, route.query.id]);

  // Publish or update a thought
  const handleSubmit = async (e) => {
    e.preventDefault();

    const description = post.description.trim();

    if (!description) {
      toast.error('Your thought cannot be empty.');
      return;
    }

    if (description.length > 280) {
      toast.error('Your thought is too long.');
      return;
    }

    if (!user || submitting) return;

    setSubmitting(true);

    try {
      if (isEditing) {
        const postRef = doc(db, 'posts', post.id);
        const postSnap = await getDoc(postRef);

        if (!postSnap.exists() || postSnap.data().user !== user.uid) {
          toast.error('You cannot edit this thought.');
          return;
        }

        await updateDoc(postRef, {
          description,
          timestamp: serverTimestamp(),
        });

        toast.success('Thought updated successfully!');

      } else {
        await addDoc(collection(db, 'posts'), {
          description,
          timestamp: serverTimestamp(),
          user: user.uid,
          avatar: user.photoURL || '',
          username: user.displayName || 'Anonymous',
        });

        toast.success('Your thought has been shared!');
      }

      route.push(isEditing ? '/dashboard' : '/');

    } catch (error) {
      console.error('Error saving thought:', error);
      toast.error('Something went wrong. Please try again.');

    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="py-20 text-center text-gray-500 dark:text-gray-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-12 sm:py-20">

      <div className="mb-8 text-center">
        <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#EA6347]">
          Thoughts.
        </p>

        <h1 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">
          {isEditing ? 'Edit your thought.' : "What's on your mind?"}
        </h1>

        <p className="mt-3 text-gray-500 dark:text-gray-400">
          {isEditing
            ? 'Make changes to something you have shared.'
            : 'Share what you are thinking with the community.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-[#353844] dark:bg-[#22252E] sm:p-8"
      >

        {/* User information */}
        <div className="mb-6 flex items-center gap-3">
          <img
            src={user.photoURL || '/Light.png'}
            alt="Your profile"
            className="h-11 w-11 rounded-full object-cover"
          />

          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-white">
              {user.displayName || 'Anonymous'}
            </p>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Sharing a thought
            </p>
          </div>
        </div>

        {/* Thought input */}
        <textarea
          value={post.description}
          onChange={(e) =>
            setPost({ ...post, description: e.target.value })
          }
          maxLength={280}
          placeholder="Start writing what'\s on your mind..."
          rows={7}
          className="w-full resize-none rounded-2xl border border-gray-200 bg-gray-50 p-5 text-base leading-7 text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#EA6347] focus:ring-2 focus:ring-[#EA6347]/20 dark:border-gray-700 dark:bg-[#17191F] dark:text-white dark:placeholder:text-gray-500"
        />

        {/* Character counter */}
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Maximum 280 characters
          </p>

          <p className={`text-sm font-semibold ${
            characterCount >= 260
              ? 'text-red-500'
              : 'text-gray-500 dark:text-gray-400'
          }`}>
            {characterCount}/280
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || !post.description.trim()}
          className="mt-6 w-full rounded-xl bg-[#EA6347] px-6 py-3.5 font-semibold text-white transition hover:bg-[#D94E33] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? 'Saving...'
            : isEditing
              ? 'Update Thought'
              : 'Share Thought'}
        </button>

      </form>
    </div>
  );
}
