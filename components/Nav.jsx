
import Link from 'next/link';
import Image from 'next/image';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../utils/firebase';
import ThemeSwitcher from './ThemeSwitcher';

export default function Navigation() {
  const [user, loading] = useAuthState(auth);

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

              <Link
                href="/dashboard"
                className="rounded-full ring-2 ring-transparent hover:ring-orange-500 transition-all"
                aria-label="Your profile"
              >
                <img
                  src={user.photoURL || '/default-avatar.png'}
                  alt={user.displayName || 'Your profile'}
                  className="w-10 h-10 rounded-full object-cover"
                />
              </Link>
            </>
          )}

        </div>
      </nav>
    </header>
  );
}
