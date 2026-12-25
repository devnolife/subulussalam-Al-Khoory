export const DEFAULT_MOSQUE_LOGO = "/masjid/logo.png";

/** Logo masjid; memakai logo unggahan di Pengaturan bila ada. */
export function MosqueLogo({ src, className }: { src?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- Logo juga dapat berasal dari unggahan pengurus.
  return <img src={src || DEFAULT_MOSQUE_LOGO} alt="" className={className} />;
}
