import { publisherColor, publisherLogo, publisherLogoInk } from "@/data/publishers";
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
        d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7zm5 2.8A4.2 4.2 0 1 1 7.8 12 4.2 4.2 0 0 1 12 7.8zm0 2A2.2 2.2 0 1 0 14.2 12 2.2 2.2 0 0 0 12 9.8zM17.3 6.2a1 1 0 1 1-1 1 1 1 0 0 1 1-1z"
      />
    </svg>
  );
}

export function TikTokMark() {
  return (
    <svg className="credit-logo credit-logo-tiktok username-social" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M14.5 3c.4 2.4 1.8 4.1 4.2 4.4v2.5c-1.5 0-2.8-.5-4-1.3v6.7A5.8 5.8 0 1 1 8.2 9.6v2.6a3.2 3.2 0 1 0 2.3 3.1V3h4z"
      />
    </svg>
  );
}

function SocialMark({ network }: { network: "x" | "instagram" | "tiktok" }) {
  if (network === "instagram") return <InstagramMark />;
  if (network === "tiktok") return <TikTokMark />;
  return <XMark />;
}

export function VerifiedMark({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `username-verified ${className}` : "username-verified"}
      viewBox="0 0 24 24"
      aria-label="Cuenta verificada"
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
      {shortName ? <BlueskyMark /> : null}
      {social ? <SocialMark network={social.network} /> : null}
      {verified ? <VerifiedMark /> : null}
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
