
export default function Message({
  children,
  avatar,
  username,
  description,
  timestamp,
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

      <div className="flex items-center gap-3">
        <img
          src={avatar || "/Light.png"}
          alt={`${username || "User"}'s profile`}
          className="h-11 w-11 rounded-full border border-gray-200 object-cover dark:border-gray-700"
        />

        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-gray-900 dark:text-white">
            {username || "Anonymous"}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {formatDate()}
          </p>
        </div>
      </div>

      <div className="py-5">
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-gray-700 dark:text-gray-200">
          {description}
        </p>
      </div>

      {children && (
        <div className="border-t border-gray-100 pt-4 dark:border-gray-700">
          {children}
        </div>
      )}
    </article>
  );
}

