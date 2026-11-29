import { createClient } from "@supabase/supabase-js";

export const revalidate = 0; // 强制每次请求都重新获取数据，不走缓存

export default async function HomePage() {
  const supabase = createClient(
    "https://nawlqwhgiebrctrdgei.supabase.co",
    "sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh"
  );

  const { data: artworks } = await supabase.from("artworks").select("*");

  return (
    <main className="min-h-screen bg-stone-50 p-6 text-stone-900">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-semibold mb-8">金花独立艺术平台</h1>
        
        {(!artworks || artworks.length === 0) ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-stone-300">
            <p className="text-lg">还没有作品</p>
            <p className="text-stone-500 mt-2">成为第一位发布作品的艺术家。</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {artworks.map((art) => (
              <div key={art.id} className="bg-white rounded-xl overflow-hidden shadow-sm">
                <img src={art.image_url} alt={art.title} className="w-full aspect-[4/5] object-cover" />
                <div className="p-4">
                  <h2 className="text-lg font-medium">{art.title}</h2>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}