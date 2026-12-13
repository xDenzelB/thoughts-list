
import Link from "next/link";

export default function Message({
  children,
  avatar,
  username,
  description,
  timestamp,
  user,
}) {
  const formatDate = () => {
    if (!timestamp) return "Just now";

    const date = timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <article className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-[#353844] dark:bg-[#22252E] sm:p-6">

      {/* User information */}
      {user ? (
        <Link
          href={`/profile/${user}`}
          className="inline-flex items-center gap-3 rounded-lg outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[#EA6347]"
        >
          <img
            src={avatar || "/Light.png"}
            alt={`${username || "User"}'s profile`}
            className="h-11 w-11 rounded-full border border-gray-200 object-cover dark:border-gray-700"
          />

          <div className="min-w-0 text-left">
            <h2 className="truncate text-sm font-bold text-gray-900 dark:text-white">
              {username || "Anonymous"}
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate()}
            </p>
          </div>
        </Link>
      ) : (
        <div className="flex items-center gap-3">
          <img
            src={avatar || "/Light.png"}
            alt="User profile"
            className="h-11 w-11 rounded-full border border-gray-200 object-cover dark:border-gray-700"
          />

          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              {username || "Anonymous"}
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate()}
            </p>
          </div>
        </div>
      )}

      {/* Thought content */}
      <div className="py-5">
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-gray-700 dark:text-gray-200">
          {description}
        </p>
      </div>

      {/* Existing actions and comments */}
      {children && (
        <div className="border-t border-gray-100 pt-4 dark:border-gray-700">
          {children}
        </div>
      )}

    </article>
  );
}

