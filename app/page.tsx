export const dynamic = 'force-dynamic';

import { createClient } from "@supabase/supabase-js";

type Artwork = {
  id: string;
  user_id: string;
  title: string;
  image_url: string;
  created_at: string;
};

export default async function HomePage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return (
      <main className="min-h-screen bg-stone-50 px-6 py-16 text-stone-900">
        <div className="mx-auto max-w-6xl">
          <p className="rounded-xl bg-red-50 px-5 py-4 text-red-700">
            缺少 Supabase 环境变量。
          </p>
        </div>
      </main>
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const { data, error } = await supabase
    .from("artworks")
    .select("*")
    .order("created_at", { ascending: false });

  const artworks = (data ?? []) as Artwork[];

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <p className="text-2xl font-semibold tracking-tight">金花</p>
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

        {error ? (
          <p className="mt-12 rounded-xl bg-red-50 px-5 py-4 text-sm text-red-700">
            作品加载失败：{error.message}
          </p>
        ) : artworks.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-stone-300 px-6 py-20 text-center">
            <p className="text-xl font-medium">还没有作品</p>
            <p className="mt-2 text-stone-600">请稍后再回来看看。</p>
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