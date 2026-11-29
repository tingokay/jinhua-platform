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
    <main className="min-h-screen bg-stone-50 px-6 py-16 text-stone-900">
      <div className="mx-auto w-full max-w-xl">
        <Link
          href="/"
          className="mb-12 inline-block text-sm tracking-[0.2em] text-stone-500 hover:text-stone-950"
        >
          ← 返回首页
        </Link>

        <p className="text-xs tracking-[0.3em] text-stone-400">NEW ARTWORK</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">发布作品</h1>
        <p className="mt-3 text-stone-600">上传一件作品，让更多人看见你的创作。</p>

        <form action={formAction} className="mt-10 space-y-6">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">作品标题</span>
            <input
              type="text"
              name="title"
              required
              maxLength={120}
              placeholder="给作品起个名字"
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-stone-900"
            />
          </label>

          <div>
            <span className="mb-2 block text-sm font-medium">作品图片</span>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center transition hover:border-stone-900">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt="图片预览"
                  className="mb-4 max-h-64 w-full rounded-lg object-contain"
                />
              ) : (
                <span className="mb-2 text-3xl text-stone-300">＋</span>
              )}
              <span className="text-sm font-medium text-stone-700">
                {fileName || "点击选择图片"}
              </span>
              <span className="mt-1 text-xs text-stone-400">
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
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-stone-950 px-4 py-3 font-medium text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "正在发布…" : "发布作品"}
          </button>
        </form>
      </div>
    </main>
  );
}
