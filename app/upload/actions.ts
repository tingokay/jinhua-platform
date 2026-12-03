"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../src/utils/supabase/server";

export type UploadState = { error?: string };

function safeExtension(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]{1,5}$/.test(ext) ? ext : "bin";
}

export async function uploadArtwork(
  _previous: UploadState,
  formData: FormData,
): Promise<UploadState> {
  const title = String(formData.get("title") ?? "").trim();
  const file = formData.get("image");

  if (!title) {
    return { error: "请填写作品标题" };
  }
  if (!file || typeof file === "string" || file.size === 0) {
    return { error: "请选择一张图片" };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return { error: "服务暂时不可用，请稍后再试" };
  }

  let userId: string;
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return { error: "登录状态已失效，请先重新登录" };
    }
    userId = user.id;
  } catch {
    return { error: "无法验证登录状态，请稍后再试" };
  }

  const filePath = `${userId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${safeExtension(file.name)}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from("artworks")
      .upload(filePath, file, {
        contentType: file.type || undefined,
        upsert: false,
      });

    if (uploadError) {
      return { error: `图片上传失败：${uploadError.message}` };
    }
  } catch {
    return { error: "图片上传失败，请稍后再试" };
  }

  const { data: publicUrl } = supabase.storage
    .from("artworks")
    .getPublicUrl(filePath);

  try {
    const { error: insertError } = await supabase.from("artworks").insert({
      title,
      image_url: publicUrl.publicUrl,
      user_id: userId,
    });

    if (insertError) {
      await supabase.storage.from("artworks").remove([filePath]);
      return { error: `作品保存失败：${insertError.message}` };
    }
  } catch {
    await supabase.storage.from("artworks").remove([filePath]);
    return { error: "作品保存失败，请稍后再试" };
  }

  revalidatePath("/");
  redirect("/");
}
