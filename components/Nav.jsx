


import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";
import { signOut } from "firebase/auth";

import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "../utils/firebase";
import ThemeSwitcher from "./ThemeSwitcher";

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
      if (event.key === "Escape") {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Close menus after navigation
  useEffect(() => {
    setMenuOpen(false);
    setNotificationsOpen(false);
  }, [router.asPath]);

  // Listen to current user's notifications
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
      "notifications",
      user.uid,
      "items"
    );

    const notificationsQuery = query(
      notificationsRef,
      orderBy("createdAt", "desc"),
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
        console.error("Notification listener error:", error);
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
      console.error("Sign out error:", error);
    }
  };

  // Open notification and mark as read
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
    if (!timestamp) return "Just now";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "Just now";

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--background)]/90 shadow-sm backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:gap-3 sm:px-6 lg:px-8">

        {/* Branding */}
        <Link
          href="/"
          className="group flex min-w-0 shrink items-center gap-2 sm:gap-2.5"
          aria-label="Thoughts List home"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] shadow-sm transition-transform duration-200 group-hover:-rotate-6 sm:h-11 sm:w-11">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              className="h-6 w-6 text-white sm:h-7 sm:w-7"
              aria-hidden="true"
            >
              <path
                d="M20 6C12.3 6 6 11.5 6 18.3c0 5.2 3.7 9.6 9 11.4l-1 6.3 8.1-5.5c7.5-.8 12.9-5.8 12.9-12.2C35 11.5 28.3 6 20 6Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <span className="truncate text-base font-black tracking-[-0.06em] text-[var(--foreground)] sm:text-xl">
            THOUGHTS<span className="text-[var(--accent)]">.</span>
          </span>
        </Link>

        {/* Navigation actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3 md:gap-5">

          <Link
            href="/"
            className={`hidden rounded-lg px-3 py-2 text-sm font-bold transition hover:bg-[var(--surface)] hover:text-[var(--accent)] sm:block ${
              router.pathname === "/"
                ? "text-[var(--accent)]"
                : "text-[var(--muted)]"
            }`}
          >
            Explore
          </Link>

          <ThemeSwitcher />

          {!loading && !user && (
            <Link
              href="/auth/login"
              className="flex min-h-10 items-center justify-center rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[var(--accent-hover)] sm:px-5 sm:py-3 sm:text-sm"
            >
              Join Now
            </Link>
          )}

          {!loading && user && (
            <>
              {/* Create post */}
              <Link
                href="/post"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-[var(--accent-hover)] sm:gap-2 sm:px-4 sm:py-3 sm:text-sm"
              >
                <span className="text-lg leading-none">+</span>
                <span className="hidden sm:inline">Post Thoughts</span>
                <span className="sm:hidden">Post</span>
              </Link>

              {/* Notifications */}
              <div className="relative" ref={notificationsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setMenuOpen(false);
                  }}
                  aria-label={`Notifications, ${unreadCount} unread`}
                  aria-expanded={notificationsOpen}
                  aria-haspopup="true"
                  className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    notificationsOpen
                      ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                      : "border-transparent text-[var(--muted)] hover:border-[var(--border)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                    aria-hidden="true"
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
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[var(--background)] bg-[var(--accent)] px-1 text-[10px] font-black text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-16px))] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">

                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-4 sm:px-5">
                      <div className="min-w-0">
                        <h2 className="text-sm font-black text-[var(--foreground)]">
                          Notifications
                        </h2>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          Your latest activity
                        </p>
                      </div>

                      <span className="shrink-0 rounded-full bg-[var(--accent)]/10 px-3 py-1 text-[10px] font-black text-[var(--accent)]">
                        {unreadCount} unread
                      </span>
                    </div>

                    <div className="max-h-[min(65vh,400px)] overflow-y-auto overscroll-contain">
                      {notificationsLoading ? (
                        <p className="p-8 text-center text-sm text-[var(--muted)]">
                          Loading notifications...
                        </p>
                      ) : notifications.length === 0 ? (
                        <div className="px-5 py-10 text-center">
                          <div className="mb-3 text-3xl">✳</div>
                          <p className="text-sm font-bold text-[var(--foreground)]">
                            You&apos;re all caught up!
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            New activity will show up here.
                          </p>
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <button
                            type="button"
                            key={notification.id}
                            onClick={() => openNotification(notification)}
                            className={`flex min-h-16 w-full items-start gap-3 border-b border-[var(--border)] px-3 py-4 text-left transition hover:bg-[var(--background)] sm:px-4 ${
                              !notification.read
                                ? "bg-[var(--accent)]/[0.06]"
                                : ""
                            }`}
                          >
                            <img
                              src={
                                notification.actorAvatar ||
                                "/default-avatar.png"
                              }
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full border border-[var(--border)] object-cover"
                            />

                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-sm leading-relaxed text-[var(--foreground)]">
                                <strong className="font-extrabold">
                                  {notification.actorName || "Someone"}
                                </strong>{" "}
                                {getNotificationText(notification)}
                              </span>

                              <span className="mt-1.5 block text-xs text-[var(--muted)]">
                                {formatNotificationDate(
                                  notification.createdAt
                                )}
                              </span>
                            </span>

                            {!notification.read && (
                              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(!menuOpen);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Open profile menu"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  className={`rounded-full p-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    menuOpen
                      ? "ring-2 ring-[var(--accent)]"
                      : "ring-2 ring-transparent hover:ring-[var(--accent)]"
                  }`}
                >
                  <img
                    src={user.photoURL || "/default-avatar.png"}
                    alt={user.displayName || "Your profile"}
                    className="h-9 w-9 rounded-full border border-[var(--border)] object-cover sm:h-10 sm:w-10"
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 z-50 mt-3 w-[min(240px,calc(100vw-16px))] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">

                    <div className="border-b border-[var(--border)] px-4 py-4">
                      <p className="truncate text-sm font-black text-[var(--foreground)]">
                        {user.displayName || "Your Account"}
                      </p>
                      <p className="mt-1 truncate text-xs text-[var(--muted)]">
                        {user.email}
                      </p>
                    </div>

                    <div className="p-2">
                      <Link
                        href={`/profile/${user.uid}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[var(--foreground)] transition hover:bg-[var(--background)] hover:text-[var(--accent)]"
                      >
                        <span>◉</span>
                        My Profile
                      </Link>

                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[var(--foreground)] transition hover:bg-[var(--background)] hover:text-[var(--accent)]"
                      >
                        <span>▦</span>
                        Dashboard
                      </Link>

                      <Link
                        href="/profile/edit"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-[var(--foreground)] transition hover:bg-[var(--background)] hover:text-[var(--accent)]"
                      >
                        <span>⚙</span>
                        Edit Profile
                      </Link>
                    </div>

                    <div className="border-t border-[var(--border)] p-2">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="min-h-11 w-full rounded-xl px-3 py-3 text-left text-sm font-bold text-red-500 transition hover:bg-red-500/10"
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
