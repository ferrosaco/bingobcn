export function CoverFrame({
  src,
  badge,
  loading = "lazy",
}: {
  src: string;
  badge?: string;
  loading?: "lazy" | "eager";
}) {
  return (
    <span className="cover-frame">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading={loading} />
      {badge ? <span className="cover-badge">{badge}</span> : null}
    </span>
  );
}
