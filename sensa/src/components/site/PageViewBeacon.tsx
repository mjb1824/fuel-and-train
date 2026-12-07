"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * First-party, cookie-less page-view counter for public pages. Sends only the
 * path (never query strings, referrers or identifiers); the server drops any
 * path not on its public allowlist. Honours Do Not Track / Global Privacy Control.
 */
export function PageViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    const body = JSON.stringify({ path: pathname });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics/pv", new Blob([body], { type: "application/json" }));
  }, [pathname]);
  return null;
}
