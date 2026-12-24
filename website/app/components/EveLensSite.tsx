"use client";

import { useMediaQuery } from "@base-ui/react/unstable-use-media-query";
import { Suspense, useState, type ReactNode } from "react";
import { OverlayTheme } from "../../../frontend/src/components/overlayTheme";
import { DemoExperience } from "./DemoExperience";

export function EveLensSite({
  intro,
  children,
}: {
  intro: ReactNode;
  children: ReactNode;
}) {
  const mobile = useMediaQuery("(width < 52rem)", {});
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)", {
    defaultMatches: true,
  });
  const [theme, setTheme] = useState("dark");

  return (
    <div className="eve-lens-site">
      {intro}
      <section
        className="eve-lens-demo-section"
        aria-labelledby="eve-lens-demo-heading"
        data-eve-lens-theme={theme}
      >
        <h2 id="eve-lens-demo-heading" className="eve-lens-visually-hidden">
          {mobile ? "Lens video demo" : "Interactive demo with sample data"}
        </h2>
        {mobile ? (
          <>
            <video
              key={reduced ? "paused" : "autoplay"}
              aria-labelledby="eve-lens-demo-heading"
              aria-describedby="eve-lens-demo-description"
              src="/lens-demo.mp4"
              poster="/lens-demo.jpg"
              width={864}
              height={1080}
              autoPlay={!reduced}
              preload={reduced ? "none" : "metadata"}
              muted
              playsInline
              loop
              controls
            />
            <p id="eve-lens-demo-description" className="eve-lens-visually-hidden">
              In this silent sample, a user asks an agent to verify a deployment.
              They open the trace from the reply and select read_logs. The JSON
              shows the API service is ready and its health check returned 200 OK.
            </p>
          </>
        ) : (
          <OverlayTheme value={theme}>
            <Suspense fallback={null}>
              <DemoExperience theme={theme} onThemeChange={setTheme} />
            </Suspense>
          </OverlayTheme>
        )}
      </section>
      {children}
    </div>
  );
}
