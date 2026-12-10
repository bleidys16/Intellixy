/**
 * Silueta de carpeta de las materias: pestaña con caída curva, el fondo que asoma arriba y la
 * hoja del frente donde va el contenido. Los colores llegan como clases para que la tarjeta y su
 * esqueleto de carga compartan la misma forma.
 */
export function FolderShape({
  backClass,
  slopeClass,
  frontClass,
  peek,
  children,
}: {
  /** Fondo de la pestaña y de la parte trasera, ej. `bg-folder-blue`. */
  backClass: string;
  /** El mismo tono como color de texto, para el SVG de la curva. */
  slopeClass: string;
  /** Fondo de la hoja del frente. */
  frontClass: string;
  /** Algo que asoma por detrás de la hoja del frente, como los apuntes entrando. */
  peek?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <div aria-hidden className="flex h-4">
        <div className={`w-2/5 rounded-tl-xl ${backClass}`} />
        <svg viewBox="0 0 32 16" fill="currentColor" className={`-ml-px h-4 w-8 ${slopeClass}`}>
          <path d="M0 0H4C16 0 18 16 32 16H0Z" />
        </svg>
      </div>
      <div className={`relative flex flex-1 flex-col rounded-2xl rounded-tl-none pt-2.5 ${backClass}`}>
        {peek}
        <div className={`relative flex min-h-40 flex-1 flex-col rounded-2xl p-5 ${frontClass}`}>{children}</div>
      </div>
    </>
  );
}
