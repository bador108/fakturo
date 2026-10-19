import paths from './intro-mark.json'

/** Shared by the initial document and the server loading boundary. */
export function LaunchBrand({ tagline, animated = false, idPrefix }: { tagline: string; animated?: boolean; idPrefix: string }) {
  const shine = `${idPrefix}-shine`
  const mask = `${idPrefix}-mask`
  return (
    <div className="pwa-launch-brand" data-animate={animated}>
      <div className="pwa-intro-bloom" aria-hidden="true" />
      <div className="pwa-intro-symbol" aria-hidden="true">
        <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <mask id={mask} x="0" y="0" width="512" height="512" maskUnits="userSpaceOnUse">
              <g fill="white">{paths.map((path, i) => <path key={i} d={path} />)}</g>
            </mask>
            <linearGradient id={shine}>
              <stop stopColor="#86efac" stopOpacity="0" />
              <stop offset=".5" stopColor="#a6ecc0" />
              <stop offset="1" stopColor="#86efac" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="#0c0c0e">
            {paths.map((path, i) => <path key={i} d={path} className={`pwa-intro-piece pwa-intro-piece-${i}`} />)}
          </g>
          <g mask={`url(#${mask})`}><rect className="pwa-intro-glint" fill={`url(#${shine})`} width="150" height="512" /></g>
        </svg>
        <i className="pwa-intro-spark pwa-intro-spark-a" />
        <i className="pwa-intro-spark pwa-intro-spark-b" />
        <i className="pwa-intro-spark pwa-intro-spark-c" />
      </div>
      <p className="pwa-launch-name" role="img" aria-label="Fakturo">
        {Array.from('Fakturo', (letter, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 13}ms` }}>{letter}</span>)}
      </p>
      <p className="pwa-intro-tagline">{tagline}</p>
    </div>
  )
}
