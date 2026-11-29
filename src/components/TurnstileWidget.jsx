import { useEffect, useRef } from "react";

const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";
const SITE_KEY = import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY || "";

/**
 * Optional Cloudflare Turnstile widget.
 * Activates automatically when VITE_CLOUDFLARE_TURNSTILE_SITE_KEY is configured in .env / Cloudflare Pages.
 */
function TurnstileWidget({ onVerify, onExpire }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  useEffect(() => {
    if (!SITE_KEY) return;

    const renderWidget = () => {
      if (!window.turnstile || !containerRef.current || widgetIdRef.current !== null) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: "dark",
        callback: (token) => onVerify?.(token),
        "expired-callback": () => {
          onVerify?.("");
          onExpire?.();
        },
        "error-callback": () => {
          onVerify?.("");
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID);
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
      return () => script.removeEventListener("load", renderWidget);
    }

    return () => {
      if (window.turnstile && widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore unmount cleanup error
        }
        widgetIdRef.current = null;
      }
    };
  }, [onVerify, onExpire]);

  if (!SITE_KEY) return null;

  return (
    <div
      className="turnstile-wrap"
      style={{ margin: "12px 0 4px" }}
      aria-label="Cloudflare Turnstile human verification"
    >
      <div ref={containerRef} />
    </div>
  );
}

export const isTurnstileEnabled = Boolean(SITE_KEY);
export default TurnstileWidget;
