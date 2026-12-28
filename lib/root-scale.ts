/** Pixels at the normal root size, as rem: they grow with the page. */
export const rem = (px: number) => `${px / 16}rem`;

/** How much larger than 16 px the root font is (wide screens show everything at 110 %, see globals.css). For sizes that cannot be written in rem. */
export function rootScale(): number {
  return typeof window === "undefined" ? 1 : parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
}
