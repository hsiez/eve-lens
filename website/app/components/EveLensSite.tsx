"use client";

import { Button } from "@base-ui/react/button";
import { useMediaQuery } from "@base-ui/react/unstable-use-media-query";
import { Suspense, useRef, useState, type ReactNode } from "react";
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
  const clip = useRef<HTMLVideoElement>(null);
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
            <Button
              className="eve-lens-demo-loop"
              aria-label="Play or pause Lens demo"
              aria-describedby="eve-lens-demo-description"
              onClick={() => {
                const video = clip.current;
                if (!video) return;
                if (video.paused) void video.play().catch(() => {});
                else video.pause();
              }}
            >
              <video
                ref={clip}
                key={reduced ? "paused" : "autoplay"}
                aria-hidden="true"
                src="/lens-demo.mp4"
                poster="/lens-demo.jpg"
                width={864}
                height={1080}
                autoPlay={!reduced}
                preload={reduced ? "none" : "metadata"}
                muted
                playsInline
                disablePictureInPicture
                disableRemotePlayback
                loop
              />
            </Button>
            <p id="eve-lens-demo-description" className="eve-lens-visually-hidden">
              In this sample chat, a user attaches deploy.json, browses commands,
              and selects the verify-deploy skill and Vercel connection. They
              open the trace from the reply and inspect read_logs in the timeline.
              The JSON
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
