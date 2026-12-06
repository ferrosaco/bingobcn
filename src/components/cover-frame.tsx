export function CoverFrame({ src, badge }: { src: string; badge?: string }) {
  return (
    <span className="cover-frame">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" />
      {badge ? <span className="cover-badge">{badge}</span> : null}
    </span>
  );
}
