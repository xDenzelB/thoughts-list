
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { HiOutlineSun } from 'react-icons/hi';
import { MdOutlineDarkMode } from 'react-icons/md';

export default function ThemeSwitcher() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Change color theme"
        className="w-10 h-10 rounded-xl bg-gray-200 dark:bg-gray-700"
      />
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="flex items-center justify-center w-10 h-10 rounded-xl bg-gray-200 dark:bg-gray-700 hover:ring-2 ring-orange-400 transition-all"
    >
      {isDark ? (
        <HiOutlineSun className="text-xl" />
      ) : (
        <MdOutlineDarkMode className="text-xl" />
      )}
    </button>
  );
}
