
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signOut } from 'firebase/auth';

import { auth } from '../utils/firebase';
import ThemeSwitcher from './ThemeSwitcher';

export default function Navigation() {
  const [user, loading] = useAuthState(auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setMenuOpen(false);
    } catch (error) {
      console.error('Sign out error:', error);
    }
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

              {/* Profile Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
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


