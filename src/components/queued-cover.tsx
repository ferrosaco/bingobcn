"use client";

import { useEffect, useRef, useState } from "react";

import { acquireCoverSlot } from "@/lib/cover-queue";
import { displayCoverUrl } from "@/lib/cover-url";

export function QueuedCover({
  src,
  alt,
  className,
  size = "medium",
}: {
  src: string | null;
  alt: string;
  className?: string;
  size?: "medium" | "large";
}) {
  const [host, setHost] = useState<HTMLSpanElement | null>(null);
  const [near, setNear] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [failedMedium, setFailedMedium] = useState(false);
  const releaseRef = useRef<(() => void) | null>(null);
  const displaySrc = src ? displayCoverUrl(src, failedMedium ? "large" : size) : null;

  useEffect(() => {
    setNear(false);
    setAllowed(false);
    setFailedMedium(false);
  }, [src]);

  useEffect(() => {
    if (!src || !host) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "280px 0px" },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [src, host]);

  useEffect(() => {
    setAllowed(false);
    if (!displaySrc || !near) return;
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
  }, [displaySrc, near]);

  function finish() {
    releaseRef.current?.();
    releaseRef.current = null;
  }

  if (!displaySrc || !allowed) {
    return (
      <span
        ref={setHost}
        className={className ? `${className} cover-skeleton` : "cover-skeleton"}
        aria-hidden="true"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={displaySrc}
      alt={alt}
      onLoad={finish}
      onError={() => {
        finish();
        if (src && size === "medium" && !failedMedium && displayCoverUrl(src, "medium") !== src) {
          setFailedMedium(true);
          setAllowed(false);
          return;
        }
        setAllowed(false);
      }}
    />
  );
}
