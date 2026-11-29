"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

type Artwork = {
  id: string;
  user_id: string;
  title: string;
  image_url: string;
  created_at: string;
};

export default function HomePage() {
  const router = useRouter();

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadArtworks() {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseAnonKey) {
        if (isMounted) {
          setMessage("缺少 Supabase 环境变量。");
          setLoading(false);
        }
        return;
      }

      const supabase = createClient(supabaseUrl, supabaseAnonKey);

      try {
        const [
          { data: sessionData },
          { data: artworksData, error: artworksError },
        ] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from("artworks").select("*").order("created_at", {
            ascending: false,
          }),
        ]);

        if (!isMounted) {
          return;
        }

        setIsLoggedIn(Boolean(sessionData.session));

        if (artworksError) {
          setMessage(`作品加载失败：${artworksError.message}`);
          return;
        }

        setArtworks((artworksData ?? []) as Artwork[]);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setMessage(
          error instanceof Error
            ? `作品加载失败：${error.message}`
            : "作品加载失败，请稍后再试。",
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadArtworks();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSignOut() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      setMessage("缺少 Supabase 环境变量。");
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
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