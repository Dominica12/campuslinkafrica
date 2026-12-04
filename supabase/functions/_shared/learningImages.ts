/** Finds private question-image paths in stored rich text and reference snapshots. */
export function collectImagePaths(value: unknown, paths = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    for (const match of value.matchAll(/data-path=["']([^"']+)["']/g)) paths.add(match[1]);
    return paths;
  }
  if (Array.isArray(value)) {
    value.forEach(item => collectImagePaths(item, paths));
    return paths;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (key === 'image_path' && typeof item === 'string' && item) paths.add(item);
      else collectImagePaths(item, paths);
    }
  }
  return paths;
}
