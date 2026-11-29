"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

export default function HomePage() {
  const [artworks, setArtworks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient(
          "https://nawlqwhgiebrctrdgei.supabase.co",
          "sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh" // 这就是你备忘录里的真实 Key
        );

        const { data, error } = await supabase.from("artworks").select("*");

        if (error) {
          setErrorMsg(error.message);
        } else {
          setArtworks(data || []);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "网络连接失败");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <main className="min-h-screen bg-stone-50 p-6 text-stone-900">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-semibold mb-8">金花独立艺术平台</h1>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-stone-500">正在加载数据...</p>
          </div>
        ) : errorMsg ? (
          <div className="text-center py-20 bg-red-50 rounded-2xl border border-red-200">
            <p className="text-red-700 font-medium">加载失败</p>
            <p className="text-red-500 mt-2 text-sm">{errorMsg}</p>
          </div>
        ) : artworks.length === 0 ? (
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