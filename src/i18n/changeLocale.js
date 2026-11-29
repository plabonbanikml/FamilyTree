export function navigateToLocale(nextLocale, pathname) {
  const target = new URL(window.location.href);
  target.pathname = `/${nextLocale}${pathname === "/" ? "" : pathname}`;
  window.location.assign(target.href);
}
