import photoSizes from "../content/photo-sizes.json";

const known: Record<string, { widths: number[]; full: number } | undefined> = photoSizes;

const copy = (src: string, width: number) => `/images/sized/${src.replace(/^\/images\//, "").replace(/\.\w+$/, "")}-${width}.webp`;

/** The full-size photo as a lighter WebP copy, for effects that always need every pixel. */
export function fullPhoto(src: string): string {
  const entry = known[src];
  return entry ? copy(src, entry.full) : src;
}

/** Image attributes that let the browser pick the smallest copy that fits.
 *  `sizes` says how wide the photo is shown, e.g. "100vw". Copies come from scripts/photos.mjs. */
export function photo(src: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  const entry = known[src];
  if (!entry) return { src };
  return { src: fullPhoto(src), sizes, srcSet: [...entry.widths, entry.full].map((w) => `${copy(src, w)} ${w}w`).join(", ") };
}
