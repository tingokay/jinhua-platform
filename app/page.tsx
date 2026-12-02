/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

type Artwork = { id: string; title: string | null; image_url: string | null };

const choices = [
  {
    no: "01",
    title: "站内安心购买",
    body: "精选原作与限量版将在金花内完成订单。每件作品附材质、尺寸、版数与发货说明。",
  },
  {
    no: "02",
    title: "去艺术家的角落",
    body: "尊重创作者原有的商店与社区。遇见喜欢的作品，也可以直接去往他们的独立站或店铺。",
  },
  {
    no: "03",
    title: "先认识，再收藏",
    body: "订阅展览讯息、阅读工作室来信，或者先把作品留在收藏里，等一个合适的时刻。",
  },
];

export default async function HomePage() {
  const supabase = createClient(
    "https://nawlqwhgiebrctrtdgei.supabase.co",
    "sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh",
  );

  const { data } = await supabase
    .from("artworks")
    .select("id,title,image_url")
    .order("created_at", { ascending: false });

  const artworks = (data ?? []) as Artwork[];
  const featured = artworks[0];
  const heroImage = artworks[1]?.image_url ?? featured?.image_url;

  return (
    <>
      {/* 顶部导航 */}
      <header className="border-b hairline bg-[var(--paper)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-5 md:px-12">
          <Link href="/" className="leading-none">
            <span className="serif block text-2xl tracking-[0.08em]">金花</span>
            <span className="mt-1 block text-[10px] tracking-[0.35em] text-[var(--ink-soft)]">JINHUA</span>
          </Link>

          <nav className="hidden items-center gap-10 text-sm md:flex">
            <a href="#exhibition" className="transition hover:text-[var(--brick)]">展览</a>
            <a href="#works" className="transition hover:text-[var(--brick)]">作品</a>
            <a href="#about" className="transition hover:text-[var(--brick)]">关于</a>
            <Link href="/login" className="transition hover:text-[var(--brick)]">登录</Link>
            <Link href="/upload" className="border-b border-[var(--ink)] pb-1 transition hover:text-[var(--brick)]">
              投递作品 ↗
            </Link>
          </nav>

          <details className="relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none flex-col items-center justify-center gap-[6px] border border-[var(--ink)] [&::-webkit-details-marker]:hidden">
              <span className="block h-px w-5 bg-[var(--ink)]" />
              <span className="block h-px w-5 bg-[var(--ink)]" />
            </summary>
            <div className="absolute right-0 top-12 z-20 w-44 border border-[var(--line)] bg-[var(--paper)] p-5 text-sm shadow-lg">
              <a href="#exhibition" className="block py-2">展览</a>
              <a href="#works" className="block py-2">作品</a>
              <a href="#about" className="block py-2">关于</a>
              <Link href="/login" className="block py-2">登录</Link>
              <Link href="/upload" className="mt-2 block border-t hairline pt-3 text-[var(--brick)]">投递作品 ↗</Link>
            </div>
          </details>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-[var(--charcoal)] text-[var(--paper)]">
          <div className="relative z-10 mx-auto max-w-[1440px] px-6 pb-80 pt-20 md:px-12 md:pb-[32rem] md:pt-28">
            <p className="label label-light">独立艺术平台 · 在线展览</p>
            <h1 className="serif mt-10 text-[clamp(3.2rem,11vw,8rem)] font-normal leading-[1.12] tracking-[-0.02em]">
              给未被定义的<br />
              <span className="text-[var(--brick)]">创作</span>一个现<br />
              场。
            </h1>
            <p className="mt-12 max-w-[42rem] text-[1rem] leading-[2] text-[rgba(243,238,227,0.72)]">
              金花收集游移在边缘、日常与想象之间的作品。我们相信，好的创作不必先被命名，才值得被看见。
            </p>
            <a href="#exhibition" className="btn-paper mt-12">
              进入第一回展览 <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="absolute bottom-0 right-0 h-64 w-[78%] overflow-hidden md:h-[30rem] md:w-1/2">
            {heroImage ? (
              <img src={heroImage} alt="展览作品" className="editorial-image" />
            ) : (
              <div className="h-full w-full bg-[var(--olive)]" />
            )}
          </div>
        </section>

        {/* 第一回线上展 */}
        <section id="exhibition" className="bg-[var(--paper)]">
          <div className="mx-auto max-w-[1440px] px-6 pt-24 md:px-12 md:pt-36">
            <p className="label">第一回线上展</p>
            <h2 className="serif mt-8 text-[clamp(3rem,10vw,7rem)] leading-[1.15]">
              颜料生长<br />
              <span className="text-[var(--brick)]">的地方</span>
            </h2>
            <p className="label mt-10">首回线上展 · 持续展出</p>
          </div>
          <div className="mx-auto mt-14 max-w-[1100px] px-6 md:px-12">
            <figure className="aspect-[4/5] w-full overflow-hidden bg-[var(--paper-deep)] md:aspect-[16/10]">
              {featured?.image_url ? (
                <img src={featured.image_url} alt={featured.title ?? "展览作品"} className="editorial-image" />
              ) : (
                <div className="h-full w-full bg-[var(--paper-deep)]" />
              )}
            </figure>
          </div>
        </section>

        {/* 作品目录 */}
        <section id="works" className="bg-[var(--paper)] pb-24 pt-28 md:pb-40 md:pt-40">
          <div className="mx-auto max-w-[980px] px-6 md:px-12">
            <div className="mb-14 flex items-end justify-between border-b hairline pb-4">
              <h3 className="label">展品目录 · SELECTED WORKS</h3>
              <span className="label">{String(artworks.length).padStart(2, "0")} 件</span>
            </div>

            {artworks.length > 0 ? (
              artworks.map((art, index) => (
                <article key={art.id} className="mb-20 md:mb-28">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                      <h4 className="serif text-xl md:text-2xl">作品 {String(index + 1).padStart(2, "0")}</h4>
                      <p className="mt-2 text-sm text-[var(--ink-soft)]">
                        {art.title || "未命名作品"} · 原作 · 油画
                      </p>
                    </div>
                    <span className="label shrink-0 border-b hairline pb-1">价格咨询</span>
                  </div>
                  <figure className="aspect-[4/5] w-full overflow-hidden bg-[var(--paper-deep)] md:aspect-[4/3]">
                    {art.image_url ? (
                      <img src={art.image_url} alt={art.title ?? "作品"} className="editorial-image" />
                    ) : (
                      <div className="h-full w-full bg-[var(--paper-deep)]" />
                    )}
                  </figure>
                </article>
              ))
            ) : (
              <div className="border border-dashed hairline py-24 text-center">
                <p className="serif text-3xl">画廊正在布展</p>
                <p className="mt-4 text-sm text-[var(--ink-soft)]">第一件作品即将抵达。</p>
              </div>
            )}
          </div>
        </section>

        {/* 我们在找什么 */}
        <section id="about" className="border-t hairline bg-[var(--paper)]">
          <div className="mx-auto max-w-[1440px] px-6 py-28 md:px-12 md:py-44">
            <p className="label">我们在找什么</p>
            <h2 className="serif mt-10 text-[clamp(2.8rem,8.5vw,6.5rem)] leading-[1.2]">
              不必等到被画廊代表。<br />
              现在，就可以开始被收藏。
            </h2>
            <p className="mt-12 max-w-[40rem] text-[1rem] leading-[2] text-[var(--ink-soft)]">
              这里是作品、艺术家与愿意靠近的人之间的一条短路。你可以在站内购买，也可以循着链接去往艺术家已经经营的角落。
            </p>
          </div>
        </section>

        {/* 把选择留给你 */}
        <section className="bg-[var(--paper)] pb-28">
          <div className="mx-auto max-w-[1440px] px-6 md:px-12">
            <p className="label">收藏可以有很多入口</p>
            <h2 className="serif mt-8 text-[clamp(2.8rem,8.5vw,6rem)]">把选择留给你。</h2>
            <div className="mt-16 border-b hairline">
              {choices.map((item) => (
                <div key={item.no} className="grid gap-4 border-t hairline py-10 md:grid-cols-[7rem_1fr] md:py-12">
                  <span className="label">{item.no}</span>
                  <div>
                    <h3 className="serif text-2xl md:text-3xl">{item.title}</h3>
                    <p className="mt-4 max-w-[38rem] leading-[1.9] text-[var(--ink-soft)]">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 创作现场 */}
        <section className="bg-[var(--olive)] text-[var(--paper)]">
          <div className="h-48 w-full overflow-hidden bg-[var(--paper-deep)] md:h-72">
            {featured?.image_url ? (
              <img src={featured.image_url} alt="作品局部" className="editorial-image" />
            ) : (
              <div className="h-full w-full" />
            )}
          </div>
          <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-12 md:py-36">
            <p className="label label-light">正在关注的艺术家</p>
            <h2 className="serif mt-8 text-[clamp(3rem,9vw,6.5rem)] text-[#dd8a70]">创作现场</h2>
            <blockquote className="serif mt-16 max-w-[52rem] text-[clamp(1.4rem,4vw,2.6rem)] leading-[1.6]">
              “绘画不是对一个答案的确认，而是在颜色、触感与时间里不断靠近。”
            </blockquote>
            <p className="mt-10 max-w-[42rem] leading-[2] text-[rgba(243,238,227,0.66)]">
              这组作品以浓厚的堆叠笔触、强烈的色彩运动和花园般的感知展开。作品名称、尺寸、年份与艺术家资料将在确认后补充。
            </p>
            <a href="#works" className="mt-16 inline-flex items-center gap-4 border-b border-[rgba(243,238,227,0.5)] pb-2 text-sm tracking-[0.1em]">
              浏览全部作品 <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        {/* 投递入口 */}
        <section className="bg-[var(--brick-deep)] text-[#fff5eb]">
          <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-12 md:py-36">
            <h2 className="serif text-[clamp(3rem,9vw,7rem)] leading-[1.15]">
              你做的东西，<br />
              我们想看看。
            </h2>
            <p className="mt-12 max-w-[42rem] text-[1.05rem] leading-[2] text-[rgba(255,245,235,0.85)]">
              开放绘画、影像、声音、织物、书籍、物件及尚未有名字的创作。作品售卖方式由你决定。
            </p>
            <Link href="/upload" className="btn-paper mt-14">
              投递作品集 <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="bg-[var(--paper)]">
        <div className="mx-auto max-w-[1440px] px-6 py-16 md:px-12">
          <div className="flex gap-4 border-b hairline pb-12 text-sm leading-[1.9] text-[var(--ink-soft)]">
            <span className="serif text-xl leading-none text-[var(--brick)]">※</span>
            <p>
              这是首版展示网站。展品以首批上传作品呈现；作品名称、艺术家资料、尺寸、年份、价格与购买入口待确认后补充。
            </p>
          </div>
          <div className="flex flex-col gap-10 pt-14 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="serif text-4xl">金花</p>
              <p className="mt-2 text-[10px] tracking-[0.35em] text-[var(--ink-soft)]">JINHUA</p>
              <p className="mt-8 text-sm text-[var(--ink-soft)]">独立艺术的非正式会面地。</p>
            </div>
            <nav className="flex flex-wrap gap-8 text-sm">
              <a href="#exhibition">展览</a>
              <a href="#works">作品</a>
              <Link href="/upload">发布作品</Link>
              <Link href="/login">登录</Link>
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
}
