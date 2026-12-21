// Only same-site paths are allowed as a redirect target, so a crafted link cannot send someone to another site.
export const safeNext = (value: string | null | undefined, fallback = "/") =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : fallback;
