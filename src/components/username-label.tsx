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

export function UsernameLabel({
  username,
  link = false,
}: {
  username: string;
  link?: boolean;
}) {
  const shortName = blueskyHandleName(username);
  const href = link ? blueskyProfileUrl(username) : null;
  const content = (
    <>
      @{shortName ?? username}
      {shortName ? <BlueskyMark /> : null}
    </>
  );
  if (!href) return <span className="username-label">{content}</span>;
  return (
    <a className="username-label" href={href} target="_blank" rel="noreferrer">
      {content}
    </a>
  );
}
