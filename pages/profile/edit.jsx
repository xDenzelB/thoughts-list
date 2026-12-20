
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../../utils/firebase";
import { toast } from "react-toastify";
import Link from "next/link";

export default function EditProfile() {
  const router = useRouter();
  const [user, loading] = useAuthState(auth);

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/auth/login");
      return;
    }

    const loadProfile = async () => {
      try {
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);

        if (snapshot.exists()) {
          const data = snapshot.data();

          setUsername(data.username || user.displayName || "");
          setBio(data.bio || "");
          setAvatar(data.avatar || user.photoURL || "");
        } else {
          setUsername(user.displayName || "");
          setBio("");
          setAvatar(user.photoURL || "");
        }
      } catch (error) {
        console.error("Profile loading error:", error);
        toast.error("Unable to load your profile.");
      } finally {
        setLoadingProfile(false);
      }
    };

    loadProfile();
  }, [user, loading, router]);

  const handleSave = async (event) => {
    event.preventDefault();

    if (!user) return;

    const cleanUsername = username.trim();
    const cleanBio = bio.trim();
    const cleanAvatar = avatar.trim();

    if (!cleanUsername) {
      toast.error("Please enter a username.");
      return;
    }

    if (cleanUsername.length > 40) {
      toast.error("Username must be 40 characters or less.");
      return;
    }

    if (cleanBio.length > 160) {
      toast.error("Your bio must be 160 characters or less.");
      return;
    }

    if (cleanAvatar) {
      try {
        const parsedUrl = new URL(cleanAvatar);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid image URL");
        }
      } catch {
        toast.error("Please enter a valid image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      const userRef = doc(db, "users", user.uid);
      const snapshot = await getDoc(userRef);

      const updates = {
        username: cleanUsername,
        bio: cleanBio,
        avatar: cleanAvatar,
        updatedAt: serverTimestamp(),
      };

      if (!snapshot.exists()) {
        updates.createdAt = serverTimestamp();
      }

      await setDoc(userRef, updates, { merge: true });

      toast.success("Profile updated!");

      router.push(`/profile/${user.uid}`);
    } catch (error) {
      console.error("Profile update error:", error);
      toast.error("Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || loadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading profile...
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8">
        <div className="mb-8">
          <Link
            href={`/profile/${user.uid}`}
            className="text-sm text-[#EA6347] hover:underline"
          >
            ← Back to profile
          </Link>

          <h1 className="mt-4 text-3xl font-bold">
            Edit Profile
          </h1>

          <p className="mt-2 text-gray-500">
            Make your Thoughts List profile yours.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Profile Picture */}
          <div>
            <label className="mb-3 block font-semibold">
              Profile Picture
            </label>

            <div className="mb-4 flex items-center gap-4">
              <img
                src={avatar || "/Light.png"}
                alt="Profile preview"
                className="h-20 w-20 rounded-full border border-gray-200 object-cover dark:border-gray-700"
                onError={(event) => {
                  event.currentTarget.src = "/Light.png";
                }}
              />

              <p className="text-sm text-gray-500">
                Preview of your profile picture.
              </p>
            </div>

            <input
              type="url"
              value={avatar}
              onChange={(event) => setAvatar(event.target.value)}
              placeholder="https://example.com/image.jpg"
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none focus:border-[#EA6347] dark:border-gray-700"
            />

            <p className="mt-2 text-xs text-gray-500">
              Paste a publicly accessible image URL.
            </p>
          </div>

          {/* Username */}
          <div>
            <label className="mb-2 block font-semibold">
              Display Name
            </label>

            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={40}
              placeholder="Your name"
              className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none focus:border-[#EA6347] dark:border-gray-700"
            />

            <p className="mt-1 text-right text-xs text-gray-500">
              {username.length}/40
            </p>
          </div>

          {/* Bio */}
          <div>
            <label className="mb-2 block font-semibold">
              Bio
            </label>

            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={160}
              rows={4}
              placeholder="Tell people a little about yourself..."
              className="w-full resize-none rounded-xl border border-gray-300 bg-transparent px-4 py-3 outline-none focus:border-[#EA6347] dark:border-gray-700"
            />

            <p className="mt-1 text-right text-xs text-gray-500">
              {bio.length}/160
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#EA6347] px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <Link
              href={`/profile/${user.uid}`}
              className="rounded-xl border border-gray-300 px-6 py-3 text-center font-semibold transition hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
