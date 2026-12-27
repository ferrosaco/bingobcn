"use client";

import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";
import { useI18n } from "@/i18n/language";
import { socialProfileFor, socialProfileUrl, verifiedProfileFor } from "@/data/social-profiles";
import { blueskyHandleName, blueskyProfileUrl } from "@/lib/username";

export function BlueskyMark() {
  return (
    <svg className="credit-logo credit-logo-bsky username-bsky" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"
      />
    </svg>
  );
}

export function XMark() {
  return (
    <svg className="credit-logo credit-logo-x username-social" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

export function InstagramMark() {
  return (
    <svg className="credit-logo credit-logo-instagram username-social" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"
      />
    </svg>
  );
}

const TIKTOK_NOTE =
  "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z";

export function TikTokMark() {
  return (
    <svg className="credit-logo credit-logo-tiktok username-social" viewBox="0 0 24 24" aria-hidden="true">
      <g transform="translate(1.15 1.05) scale(0.9)">
        <path fill="#25F4EE" transform="translate(-0.85 0.55)" d={TIKTOK_NOTE} />
        <path fill="#FE2C55" transform="translate(0.85 -0.55)" d={TIKTOK_NOTE} />
        <path fill="#111111" d={TIKTOK_NOTE} />
      </g>
    </svg>
  );
}

function SocialMark({ network }: { network: "x" | "instagram" | "tiktok" }) {
  if (network === "instagram") return <InstagramMark />;
  if (network === "tiktok") return <TikTokMark />;
  return <XMark />;
}

export function VerifiedMark({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <svg
      className={className ? `username-verified ${className}` : "username-verified"}
      viewBox="0 0 24 24"
      aria-label={t("account.verified")}
    >
      <path
        fill="#1d9bf0"
        d="M12 2.4 14.2 4l2.7-.3 1.2 2.4 2.4 1.2-.3 2.7L21.6 12l-1.4 2.2.3 2.7-2.4 1.2-1.2 2.4-2.7-.3L12 21.6 9.8 20l-2.7.3-1.2-2.4-2.4-1.2.3-2.7L2.4 12l1.4-2.2-.3-2.7 2.4-1.2 1.2-2.4 2.7.3L12 2.4z"
      />
      <path
        fill="#ffffff"
        d="M10.9 15.1 15.9 10.1 14.6 8.8 10.9 12.5 9.2 10.8 7.9 12.1z"
      />
    </svg>
  );
}

export function UsernameLabel({
  username,
  link = false,
}: {
  username: string;
  link?: boolean;
}) {
  const shortName = blueskyHandleName(username);
  const social = shortName ? null : socialProfileFor(username);
  const verified = verifiedProfileFor(username);
  const href = link ? blueskyProfileUrl(username) ?? (social ? socialProfileUrl(social) : null) : null;
  const editorialLogo = verified?.editorial ? publisherLogo(verified.editorial) : null;
  const content = (
    <>
      @{shortName ?? username}
      {shortName || social || verified ? (
        <span className="username-marks">
          {shortName ? <BlueskyMark /> : null}
          {social ? <SocialMark network={social.network} /> : null}
          {verified ? <VerifiedMark /> : null}
        </span>
      ) : null}
      {editorialLogo ? (
        <span
          className="username-editorial-chip"
          style={{ background: publisherColor(verified?.editorial ?? "") }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={publisherLogoInk(verified?.editorial ?? "") === "black" ? "username-editorial is-ink" : "username-editorial"}
            src={editorialLogo}
            alt={verified?.editorial ?? ""}
          />
        </span>
      ) : null}
    </>
  );
  if (!href) return <span className="username-label">{content}</span>;
  return (
    <a className="username-label" href={href} target="_blank" rel="noreferrer">
      {content}
    </a>
  );
}
