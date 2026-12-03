import { createBrowserClient } from "@supabase/ssr";

// 与服务端保持一致：环境变量缺失时用公开的 Supabase 配置兜底。
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://nawlqwhgiebrctrtdgei.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_gm5S3shM9f7vleleIFPEYg_p7pvw9Bh";

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}