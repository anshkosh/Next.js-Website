"use client";

import { useEffect } from "react";
import { cleanReport, faroUrl } from "@/lib/faro";

let started = false;

export function BrowserMonitoring({ allowed }: { allowed: boolean }) {
  useEffect(() => {
    const url = faroUrl();
    // A browser that asks not to be tracked is left out.
    const optedOut = navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    if (!allowed || started || !url || optedOut) return;
    started = true;
    void import("@grafana/faro-web-sdk").then(({ getWebInstrumentations, initializeFaro }) => {
      initializeFaro({
        url: url.href,
        app: { name: "anshkosh-web", environment: "production" },
        // Page speed, errors and page views only: no console text, network list, replay or tracing.
        instrumentations: getWebInstrumentations({ captureConsole: false, enablePerformanceInstrumentation: false }),
        sessionTracking: { enabled: true, persistent: false },
        beforeSend: item => {
          const meta = { ...item.meta };
          delete meta.user;
          return cleanReport({ ...item, meta });
        },
      });
    }).catch(() => { /* Monitoring must never affect the page. */ });
  }, [allowed]);
  return null;
}
