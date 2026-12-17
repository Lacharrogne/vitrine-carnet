/**
 * Cadre « navigateur » élégant autour d'une capture d'écran d'un carnet.
 */
export default function BrowserFrame({
  src,
  alt,
  url,
  srcSet,
  sizes,
  className = '',
}: {
  src: string
  alt: string
  url?: string
  /** Variantes de taille, pour que le mobile ne télécharge pas l'image pleine résolution. */
  srcSet?: string
  sizes?: string
  className?: string
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl bg-card shadow-lift ring-1 ring-bark ${className}`}
    >
      <div className="flex items-center gap-2 border-b border-bark bg-linen px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-terracotta/60" />
        <span className="h-2.5 w-2.5 rounded-full bg-honey/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-sage/60" />

        {url && (
          <span className="ml-3 hidden truncate rounded-full bg-white/70 px-3 py-0.5 text-xs font-semibold text-hazel ring-1 ring-bark sm:inline">
            {url}
          </span>
        )}
      </div>

      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading="lazy"
        className="block h-auto w-full"
      />
    </div>
  )
}
