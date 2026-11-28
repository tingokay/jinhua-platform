"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../src/utils/supabase/client";

type Artwork = {
  id: string;
  user_id: string;
  title: string;
  image_url: string;
  created_at: string;
};

export default function HomePage() {
  const router = useRouter();
  const supabase = createClient();3

  const [artworks, setArtworks] = useState<Artwork[]>([]);
   const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadPage() {
      const [{ data: authData }, { data, error }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from("artworks")
          .select("id, user_id, title, image_url, created_at")
          .order("created_at", { ascending: false }),
      ]);

      setIsLoggedIn(Boolean(authData.user));

      if (error) {
        setMessage(`作品加载失败：${error.message}`);
      } else {
        setArtworks((data ?? []) as Artwork[]);
      }

      setLoading(false);
    }

    loadPage();
  }, [supabase]);

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    setIsLoggedIn(false);
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <Link href="/" className="text-2xl font-semibold tracking-tight">
            金花
          </Link>

          <nav className="flex items-center gap-3 text-sm">
            {isLoggedIn ? (
              <>
                <Link
                  href="/upload"
                  className="rounded-full bg-stone-950 px-4 py-2 font-medium text-white transition hover:bg-stone-700"
                >
                  上传作品
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full border border-stone-300 px-4 py-2 transition hover:border-stone-950"
                >
                  退出登录
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-stone-950 px-4 py-2 font-medium text-white transition hover:bg-stone-700"
              >
                去登录
              </Link>
            )}
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <p className="text-sm tracking-[0.22em] text-stone-500">
          JINHUA ARTISTS
        </p>

        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">
          独立艺术家的作品现场
        </h1>

        <p className="mt-5 max-w-2xl text-lg leading-8 text-stone-600">
          浏览、发现并支持正在生长的艺术实践。
        </p>

        {message && (
          <p className="mt-8 rounded-xl bg-red-50 px-5 py-4 text-sm text-red-700">
            {message}
          </p>
        )}

        {loading ? (
          <p className="mt-12 text-stone-500">正在加载作品…</p>
        ) : artworks.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-stone-300 px-6 py-20 text-center">
            <p className="text-xl font-medium">还没有作品</p>
            <p className="mt-2 text-stone-600">
              成为第一位发布作品的艺术家。
            </p>

            {isLoggedIn && (
              <Link
                href="/upload"
                className="mt-6 inline-block rounded-full bg-stone-950 px-5 py-3 text-sm font-medium text-white"
              >
                上传第一件作品
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {artworks.map((artwork) => (
              <article
                key={artwork.id}
                className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200"
              >
                <img
                  src={artwork.image_url}
                  alt={artwork.title}
                  className="aspect-[4/5] w-full object-cover"
                />

                <div className="p-5">
                  <h2 className="text-xl font-semibold">{artwork.title}</h2>

                  <p className="mt-2 text-sm text-stone-500">
                    {new Intl.DateTimeFormat("zh-CN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }).format(new Date(artwork.created_at))}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}