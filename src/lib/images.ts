// Product photos live in Supabase storage, which next.config.ts allows for the
// Next.js image optimizer (resized per screen and served as WebP/AVIF). Any
// other remote host would make <Image> throw, so those stay unoptimized.
const OPTIMIZABLE_REMOTE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//;

export function canOptimize(src: string) {
  return (src.startsWith("/") && !src.startsWith("//")) || OPTIMIZABLE_REMOTE.test(src);
}
