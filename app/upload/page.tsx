"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { uploadArtwork, type UploadState } from "./actions";

const initialState: UploadState = {};

export default function UploadPage() {
  const [state, formAction, pending] = useActionState(uploadArtwork, initialState);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview(null);
      setFileName("");
      return;
    }
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <main className="min-h-screen bg-[var(--paper)]">
      {/* 深色/砖红题头，沿用首页投递区视觉 */}
      <section className="bg-[var(--brick-deep)] px-6 py-16 text-[#fff5eb] md:py-24">
        <div className="mx-auto max-w-[860px]">
          <Link href="/" className="label inline-block text-[rgba(255,245,235,0.7)] transition hover:text-[#fff5eb]">
            ← 返回首页
          </Link>
          <p className="label mt-16 text-[rgba(255,245,235,0.7)]">NEW ARTWORK · 投递作品集</p>
          <h1 className="serif mt-8 text-[clamp(3rem,9vw,5.5rem)] leading-[1.15]">
            你做的东西，<br />
            我们想看看。
          </h1>
          <p className="mt-8 max-w-[40rem] leading-[2] text-[rgba(255,245,235,0.85)]">
            开放绘画、影像、声音、织物、书籍、物件及尚未有名字的创作。上传一件作品，让更多人看见你的创作。
          </p>
        </div>
      </section>

      {/* 表单 */}
      <section className="px-6 py-16 md:py-24">
        <div className="mx-auto max-w-[860px]">
          <form action={formAction} className="space-y-10">
            <label className="block">
              <span className="label mb-3 block">作品标题 / TITLE</span>
              <input
                type="text"
                name="title"
                required
                maxLength={120}
                placeholder="给作品起个名字"
                className="field"
              />
            </label>

            <div>
              <span className="label mb-3 block">作品图片 / IMAGE</span>
              <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[var(--line)] bg-[rgba(255,255,255,0.4)] px-6 py-12 text-center transition hover:border-[var(--brick)]">
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt="图片预览"
                    className="mb-6 max-h-80 w-full object-contain"
                  />
                ) : (
                  <span className="serif mb-4 text-4xl text-[var(--brick)]">＋</span>
                )}
                <span className="text-sm">{fileName || "点击选择图片"}</span>
                <span className="mt-2 text-xs text-[var(--ink-soft)]">
                  支持 JPG / PNG / WebP，建议 5MB 以内
                </span>
                <input
                  type="file"
                  name="image"
                  accept="image/*"
                  required
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {state.error && (
              <p className="border border-[var(--brick)] bg-[rgba(184,64,44,0.06)] px-4 py-3 text-sm text-[var(--brick)]">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="btn-paper-dark w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{pending ? "正在发布…" : "发布作品"}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
