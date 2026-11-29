import Link from "next/link";
import { createClient } from "../src/utils/supabase/server";

type Artwork = {
  id: string;
  title: string | null;
  image_url: string | null;
};

export default async function HomePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("artworks").select("*");
  const artworks = (data ?? []) as Artwork[];

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            金花
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/upload"
              className="rounded-full border border-stone-300 px-5 py-2 text-sm font-medium text-stone-900 transition hover:border-stone-900"
            >
              发布作品
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-stone-950 px-5 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
            >
              去登录
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs tracking-[0.3em] text-stone-400">JINHUA ARTISTS</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          独立艺术家的作品现场
        </h1>
        <p className="mt-4 text-stone-600">浏览、发现并支持正在生长的艺术实践。</p>

        <div className="mt-10">
          {error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
              <p className="font-medium text-red-700">作品加载失败</p>
              <p className="mt-2 text-sm text-red-600">{error.message}</p>
              <p className="mt-3 text-xs text-red-500">
                若提示域名无法解析，请检查 Supabase 项目 URL 是否完整（ref 应为 20 位）
              </p>
            </div>
          ) : artworks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-20 text-center">
              <p className="text-lg">还没有作品</p>
              <p className="mt-2 text-stone-500">成为第一位发布作品的艺术家。</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {artworks.map((art) => (
                <div key={art.id} className="overflow-hidden rounded-xl bg-white shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.image_url ?? undefined}
                    alt={art.title ?? "作品"}
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <div className="p-4">
                    <h2 className="text-lg font-medium">{art.title ?? "未命名作品"}</h2>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
