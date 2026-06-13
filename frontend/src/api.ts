export function apiUrl(path: string) {
  const host = window.location.hostname || "localhost";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `http://${host}:3001${normalizedPath}`;
}
