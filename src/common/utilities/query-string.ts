export function toQuery(params: Record<string, unknown> = {}) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v == null) continue;
    Array.isArray(v) ? v.forEach((x) => usp.append(k, String(x))) : usp.set(k, String(v));
  }
  return usp.toString();
}
