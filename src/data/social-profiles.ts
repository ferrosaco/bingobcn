export type SocialNetwork = "x" | "instagram" | "tiktok";

export type SocialProfile = {
  network: SocialNetwork;
  handle: string;
};

export type VerifiedProfile = {
  editorial?: string;
};

/** Cuentas con una red social enlazada a mano. Solo puede haber una red por usuario. */
export const SOCIAL_PROFILES: Record<string, SocialProfile> = {
  jerdieh: { network: "x", handle: "jerdieh" },
  ilvehoin: { network: "instagram", handle: "ilvehoin" },
};

/** Cuentas con insignia de verificación. La editorial afiliada es opcional. */
export const VERIFIED_PROFILES: Record<string, VerifiedProfile> = {
  ilvehoin: {},
};

export function socialProfileFor(username: string): SocialProfile | null {
  return SOCIAL_PROFILES[username.trim().toLocaleLowerCase("es")] ?? null;
}

export function verifiedProfileFor(username: string): VerifiedProfile | null {
  return VERIFIED_PROFILES[username.trim().toLocaleLowerCase("es")] ?? null;
}

export function socialProfileUrl(profile: SocialProfile): string {
  const handle = profile.handle.replace(/^@/, "");
  if (profile.network === "instagram") return `https://www.instagram.com/${handle}`;
  if (profile.network === "tiktok") return `https://www.tiktok.com/@${handle}`;
  return `https://x.com/${handle}`;
}
