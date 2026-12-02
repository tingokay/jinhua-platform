import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "金花 · 独立艺术平台",
  description: "给未被定义的创作一个现场。金花收集游移在边缘、日常与想象之间的作品。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
