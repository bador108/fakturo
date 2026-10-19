import Image from 'next/image'

/** Shared by the initial document and the server loading boundary. */
export function LaunchBrand({ label }: { label: string }) {
  return (
    <div className="pwa-launch-brand">
      <div className="pwa-launch-mark" aria-hidden="true">
        <Image src="/icons/icon-192.png" alt="" width={88} height={88} unoptimized priority />
      </div>
      <p className="pwa-launch-name">Fakturo</p>
      <div className="pwa-launch-progress" aria-hidden="true"><span /><span /><span /></div>
      <p className="pwa-launch-label">{label}</p>
    </div>
  )
}
