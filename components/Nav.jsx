
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signOut } from 'firebase/auth';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  updateDoc,
} from 'firebase/firestore';

import { auth, db } from '../utils/firebase';
import ThemeSwitcher from './ThemeSwitcher';

export default function Navigation() {
  const [user, loading] = useAuthState(auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);

  const menuRef = useRef(null);
  const notificationsRef = useRef(null);
  const router = useRouter();

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }

      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Listen to the current user's notifications
  useEffect(() => {
    if (loading) return;

    if (!user) {
      setNotifications([]);
      setNotificationsLoading(false);
      return;
    }

    setNotificationsLoading(true);

    const notificationsRef = collection(
      db,
      'notifications',
      user.uid,
      'items'
    );

    const notificationsQuery = query(
      notificationsRef,
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(
      notificationsQuery,
      (snapshot) => {
        setNotifications(
          snapshot.docs.map((document) => ({
            id: document.id,
            ...document.data(),
          }))
        );

        setNotificationsLoading(false);
      },
      (error) => {
        console.error('Notification listener error:', error);
        setNotificationsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, loading]);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setMenuOpen(false);
      setNotificationsOpen(false);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  
const openNotification = async (notification) => {
  try {
    if (!notification.read) {
      const notificationRef = doc(
        db,
        "notifications",
        user.uid,
        "items",
        notification.id
      );

      await updateDoc(notificationRef, {
        read: true,
      });
    }

    setNotificationsOpen(false);

    if (notification.type === "follow") {
      router.push(`/profile/${notification.actorUid}`);
    } else if (
      ["like", "comment"].includes(notification.type) &&
      notification.postId
    ) {
      router.push(`/${notification.postId}`);
    }
  } catch (error) {
    console.error("Unable to open notification:", error);
  }
};


  const getNotificationText = (notification) => {
  if (notification.type === "follow") {
    return "started following you";
  }

  if (notification.type === "like") {
    return "liked your thought";
  }

  if (notification.type === "comment") {
    return "commented on your thought";
  }

  return "interacted with you";
};

  const formatNotificationDate = (timestamp) => {
    if (!timestamp) return 'Just now';

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <header className="sticky top-0 z-50 bg-stone-100/90 dark:bg-[#17191F]/90 backdrop-blur-lg border-b border-gray-200 dark:border-gray-800">
      <nav className="max-w-6xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">

        {/* Branding */}
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/Light.png"
            alt="Thoughts List"
            width={48}
            height={48}
            className="rounded-full"
            priority
          />

          <span className="text-xl md:text-2xl font-black tracking-tight">
            THOUGHTS<span className="text-orange-500">.</span>
          </span>
        </Link>

        {/* Navigation Actions */}
        <div className="flex items-center gap-3 md:gap-5">

          <Link
            href="/"
            className="hidden sm:block text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-orange-500 transition-colors"
          >
            Explore
          </Link>

          <ThemeSwitcher />

          {!loading && !user && (
            <Link
              href="/auth/login"
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm px-5 py-3 rounded-xl transition-colors"
            >
              Join Now
            </Link>
          )}

          {!loading && user && (
            <>
              <Link
                href="/post"
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm px-4 py-3 rounded-xl transition-colors"
              >
                <span className="hidden sm:inline">+ Post Thoughts</span>
                <span className="sm:hidden">+ Post</span>
              </Link>

              {/* Notifications */}
              <div className="relative" ref={notificationsRef}>
                <button
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setMenuOpen(false);
                  }}
                  aria-label={`Notifications, ${unreadCount} unread`}
                  aria-expanded={notificationsOpen}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-6 w-6"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10 21h4"
                    />
                  </svg>

                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-3 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-[#20232B]">

                    <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                      <h2 className="font-bold text-gray-900 dark:text-white">
                        Notifications
                      </h2>

                      <span className="text-xs text-gray-500">
                        {unreadCount} unread
                      </span>
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notificationsLoading ? (
                        <p className="p-6 text-center text-sm text-gray-500">
                          Loading notifications...
                        </p>
                      ) : notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-gray-500">
                          You're all caught up!
                        </p>
                      ) : (
                        notifications.map((notification) => (
                          <button
                            key={notification.id}
                            onClick={() =>
                              openNotification(notification)
                            }
                            className={`flex w-full items-start gap-3 border-b border-gray-100 px-4 py-4 text-left transition hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800 ${
                              !notification.read
                                ? 'bg-orange-50/60 dark:bg-orange-950/10'
                                : ''
                            }`}
                          >
                            <img
                              src={
                                notification.actorAvatar ||
                                '/default-avatar.png'
                              }
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full object-cover"
                            />

                            <span className="min-w-0 flex-1">
                              <span className="block text-sm text-gray-800 dark:text-gray-100">
                                <strong>
                                  {notification.actorName || 'Someone'}
                                </strong>{' '}
                                {getNotificationText(notification)}
                              </span>

                              <span className="mt-1 block text-xs text-gray-500">
                                {formatNotificationDate(
                                  notification.createdAt
                                )}
                              </span>
                            </span>

                            {!notification.read && (
                              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-orange-500" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => {
                    setMenuOpen(!menuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Open profile menu"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  className="rounded-full ring-2 ring-transparent hover:ring-orange-500 transition-all focus:outline-none focus:ring-orange-500"
                >
                  <img
                    src={user.photoURL || '/default-avatar.png'}
                    alt={user.displayName || 'Your profile'}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-3 w-56 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-[#20232B]">

                    <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                      <p className="font-bold text-gray-900 dark:text-white truncate">
                        {user.displayName || 'Your Account'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user.email}
                      </p>
                    </div>

                    <div className="p-2">
                      <Link
                        href={`/profile/${user.uid}`}
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                      >
                        My Profile
                      </Link>

                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                      >
                        Dashboard
                      </Link>

                      <Link
                        href="/profile/edit"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                      >
                        Edit Profile
                      </Link>
                    </div>

                    <div className="border-t border-gray-200 p-2 dark:border-gray-700">
                      <button
                        onClick={handleSignOut}
                        className="w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}



