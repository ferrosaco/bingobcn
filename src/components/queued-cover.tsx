"use client";

import { useEffect, useRef, useState } from "react";

import { acquireCoverSlot } from "@/lib/cover-queue";

function coverSrc(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/cover?url=${encodeURIComponent(url)}`;
}

export function QueuedCover({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  const [allowed, setAllowed] = useState(false);
  const releaseRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setAllowed(false);
    if (!src) return;
    let cancelled = false;
    void acquireCoverSlot().then((done) => {
      if (cancelled) {
        done();
        return;
      }
      releaseRef.current = done;
      setAllowed(true);
    });
    return () => {
      cancelled = true;
      releaseRef.current?.();
      releaseRef.current = null;
    };
  }, [src]);

  function finish() {
    releaseRef.current?.();
    releaseRef.current = null;
  }

  if (!src || !allowed) {
    return <span className={className ? `${className} cover-skeleton` : "cover-skeleton"} aria-hidden="true" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={coverSrc(src)}
      alt={alt}
      onLoad={finish}
      onError={finish}
    />
  );
}
