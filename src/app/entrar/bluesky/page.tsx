"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { useI18n } from "@/i18n/language";

function BlueskyReturn() {
  const { t } = useI18n();
  const params = useSearchParams();
  const failed = params.get("error") === "1";
  return (
    <main className="bluesky-return">
      <h1>{failed ? t("account.blueskyReturnError") : t("account.blueskyReturn")}</h1>
    </main>
  );
}

export default function BlueskyReturnPage() {
  return (
    <Suspense>
      <BlueskyReturn />
    </Suspense>
  );
}
