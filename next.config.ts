import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Server Action 默认只允许 1MB 请求体，作品图片会超限直接抛异常。
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;