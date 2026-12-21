export const navItems = [
  { href: "/", label: "대시보드" },
  { href: "/questions", label: "문제은행" },
  { href: "/exam", label: "시험 모드" },
  { href: "/practice", label: "연습 모드" },
  { href: "/wrong-answers", label: "오답노트" },
  { href: "/statistics", label: "학습 통계" },
  { href: "/admin/upload", label: "AI 문제 등록", adminOnly: true },
  { href: "/settings", label: "설정" },
] as const;

export function isNavActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
