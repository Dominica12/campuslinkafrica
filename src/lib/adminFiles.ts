import { supabase } from '@/integrations/supabase/client';

/**
 * Downloads a private storage file as a blob (admin-authorized via RLS) and
 * opens it in a new tab. Using a blob URL avoids Chrome blocking direct
 * signed storage URLs.
 */
export async function openStorageFile(bucket: string, path: string) {
  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) throw new Error(error?.message ?? 'File could not be opened');
  const objectUrl = URL.createObjectURL(data);
  const win = window.open(objectUrl, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = path.split('/').pop() ?? 'file';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export async function downloadStorageFile(bucket: string, path: string) {
  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) throw new Error(error?.message ?? 'File could not be downloaded');
  const objectUrl = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = path.split('/').pop() ?? 'file';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}

/** Returns file size in bytes and mime type for a stored object, when available. */
export async function getStorageFileInfo(bucket: string, path: string) {
  const idx = path.lastIndexOf('/');
  const dir = idx >= 0 ? path.slice(0, idx) : '';
  const name = idx >= 0 ? path.slice(idx + 1) : path;
  const { data } = await supabase.storage.from(bucket).list(dir, { search: name, limit: 100 });
  const found = data?.find((f) => f.name === name);
  const meta = found?.metadata as { size?: number; mimetype?: string } | undefined;
  return { name, size: meta?.size ?? null, mimeType: meta?.mimetype ?? null };
}

export function formatBytes(bytes: number | null) {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
