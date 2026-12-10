export function isNonEmptyImage(file) {
  return file != null && file.size > 0 && file.type.startsWith('image/');
}
