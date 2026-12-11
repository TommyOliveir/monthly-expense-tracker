// A section stays highlighted on its nested pages: /properties/abc is still
// "Properties". The "/" boundary keeps /properties-old from matching.
export function isNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
