type ClaimLike = {
  app_metadata?: unknown;
} | null;

export function isAdminClaim(claims: ClaimLike) {
  if (!claims || typeof claims.app_metadata !== "object" || claims.app_metadata === null) {
    return false;
  }

  return (claims.app_metadata as { role?: unknown }).role === "admin";
}

export function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
