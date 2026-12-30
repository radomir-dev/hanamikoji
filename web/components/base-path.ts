const BASE = import.meta.env.BASE_URL.replace(/\/+$/u, "");

export const basePath = BASE;

export const withBase = (path: string): string => `${BASE}${path}`;

export const stripBase = (pathname: string): string => {
  const withoutBase = BASE !== "" && pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  return withoutBase.replace(/\/+$/u, "") || "/";
};
