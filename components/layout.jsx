
import Nav from './Nav';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-stone-100 dark:bg-[#17191F] text-gray-900 dark:text-white transition-colors duration-200">
      <Nav />

      <main className="max-w-6xl mx-auto px-4 md:px-8">
        {children}
      </main>
    </div>
  );
}
