"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useLocale } from "next-intl";
import { TURNSTILE_FIELD } from "@/domain/donor/schemas";

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/**
 * Cloudflare Turnstile, rendered explicitly so it can be reset after every
 * submission (a token is single-use). The widget writes its token into a hidden
 * input named TURNSTILE_FIELD inside the form.
 */
export function TurnstileWidget({ siteKey, resetSignal }: { siteKey: string; resetSignal: unknown }) {
  const locale = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!scriptReady || !container || !window.turnstile) return;
    const widgetId = window.turnstile.render(container, {
      sitekey: siteKey,
      language: locale,
      theme: "light",
      size: "flexible",
      "response-field-name": TURNSTILE_FIELD,
    });
    widgetIdRef.current = widgetId;
    return () => {
      window.turnstile?.remove(widgetId);
      widgetIdRef.current = null;
    };
  }, [scriptReady, siteKey, locale]);

  useEffect(() => {
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
  }, [resetSignal]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div ref={containerRef} data-testid="turnstile" className="min-h-[65px] w-full" />
    </>
  );
}
