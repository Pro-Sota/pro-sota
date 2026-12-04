
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");

export function getStorageImageUrl(
  path: string | null | undefined,
  bucket = "portfolio",
): string {
  if (!path?.trim() || !SUPABASE_URL) return "";

  const value = path.trim();

  // Preserve existing URLs.
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const cleanPath = value.replace(/^\/+/, "");

  if (!cleanPath || cleanPath.includes("..")) {
    return "";
  }

  const encodedPath = cleanPath
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  return `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodedPath}`;
}
