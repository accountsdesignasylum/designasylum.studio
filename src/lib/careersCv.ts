export const MAX_CV_BYTES = 10 * 1024 * 1024;

export const CV_CONTENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

const CV_CONTENT_TYPE_SET = new Set<string>(CV_CONTENT_TYPES);

export function isAllowedCvFile(file: { name: string; type: string; size: number }): boolean {
  if (file.size <= 0 || file.size > MAX_CV_BYTES) return false;
  if (CV_CONTENT_TYPE_SET.has(file.type)) return true;
  return /\.(pdf|doc|docx)$/i.test(file.name);
}

export function careersCvContentType(file: { name: string; type: string }): string | undefined {
  if (CV_CONTENT_TYPE_SET.has(file.type)) return file.type;
  if (/\.pdf$/i.test(file.name)) return "application/pdf";
  if (/\.docx$/i.test(file.name)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (/\.doc$/i.test(file.name)) return "application/msword";
  return undefined;
}

export function careersCvPathname(filename: string): string {
  const base = filename.split(/[/\\]/).pop()?.trim() || "cv.pdf";
  const safe = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-");
  const withExt = /\.(pdf|doc|docx)$/i.test(safe) ? safe : `${safe || "cv"}.pdf`;
  return `careers/${withExt}`;
}

export function isCareersCvPathname(pathname: string): boolean {
  const normalized = pathname.replace(/^\/+/, "");
  return /^careers\/[A-Za-z0-9._-]+\.(pdf|doc|docx)$/i.test(normalized);
}

export function isCareersCvUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    const isBlobHost =
      host === "blob.vercel-storage.com" || host.endsWith(".blob.vercel-storage.com");
    if (!isBlobHost) return false;
    return isCareersCvPathname(decodeURIComponent(parsed.pathname));
  } catch {
    return false;
  }
}
