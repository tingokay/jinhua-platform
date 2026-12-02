import { createClient } from "@supabase/supabase-js";

export default async function HomePage() {
  // 直接使用你真实的 Supabase 地址和 Key
  const supabase = createClient(
    "https://nawlqwhgiebrctrdgei.supabase.co",
    "sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh"
  );

  // 获取数据
  const { data: artworks } = await supabase
    .from("artworks")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div style={{ background: '#f2ece0', color: '#1a1815', fontFamily: '"Noto Serif SC", "Songti SC", serif', minHeight: '100vh' } as React.CSSProperties}>
      
      {/* 导航栏 */}
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '24px 40px', borderBottom: '1px solid rgba(26, 24, 21, 0.1)' }}>
        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>金花</div>
        <div style={{ display: 'flex', gap: '20px' }}>
          <a href="/upload" style={{ color: '#1a1815', textDecoration: 'none' }}>发布作品 ↗</a>
          <a href="/login" style={{ color: '#1a1815', textDecoration: 'none' }}>登录</a>
        </div>
      </header>

      <main style={{ padding: '60px 40px', maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* 顶部大字 */}
        <div style={{ marginBottom: '80px' }}>
          <p style={{ fontSize: '0.8rem', letterSpacing: '0.2em', color: '#3d4e3b', marginBottom: '16px' }}>独立艺术平台 · 在线展览</p>
          <h1 style={{ fontSize: '4rem', lineHeight: '1.2', marginBottom: '24px', fontWeight: 'bold' }}>
            给未被定义的<br />
            <span style={{ color: '#b92519' }}>创作一个现场。</span>
          </h1>
          <p style={{ fontSize: '1.2rem', lineHeight: '1.8', color: '#3d4e3b', maxWidth: '600px' }}>
            金花收集游移在边缘、日常与想象之间的作品。我们相信，好的创作不必先被命名，才值得被看见。
          </p>
        </div>

        {/* 画廊标题 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(26, 24, 21, 0.1)', paddingBottom: '16px', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '1.8rem' }}>当前展览</h2>
          <p style={{ fontSize: '0.9rem', color: '#3d4e3b' }}>SELECTED WORKS · {artworks?.length || 0}</p>
        </div>

        {/* 渲染图片 */}
        {artworks && artworks.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '40px' }}>
            {artworks.map((art) => (
              <div key={art.id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ background: '#e7decf', overflow: 'hidden', aspectRatio: '4/5' }}>
                  <img 
                    src={art.image_url} 
                    alt={art.title} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{art.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: '#3d4e3b' }}>原作 · 油画</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '100px 0', border: '1px dashed rgba(26, 24, 21, 0.2)' }}>
            <h3 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>画廊正在布展</h3>
            <p style={{ color: '#3d4e3b' }}>第一件作品即将抵达。</p>
          </div>
        )}
      </main>
    </div>
  );
}