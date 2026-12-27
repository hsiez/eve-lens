"use client";

import { Button } from "@base-ui/react/button";
import { useMediaQuery } from "@base-ui/react/unstable-use-media-query";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { OverlayTheme } from "../../../frontend/src/components/overlayTheme";

const DemoExperience = dynamic(
  () => import("./DemoExperience").then((module) => module.DemoExperience),
  { ssr: false },
);

function safeInsets() {
  const style = getComputedStyle(document.documentElement);
  return {
    top: parseFloat(style.scrollPaddingTop) || 0,
    bottom: parseFloat(style.scrollPaddingBottom) || 0,
  };
}

export function EveLensSite({
  intro,
  children,
}: {
  intro: ReactNode;
  children: ReactNode;
}) {
  const mobile = useMediaQuery(
    "(width < 52rem), (pointer: coarse) and (height < 32rem)",
    {},
  );
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)", {
    defaultMatches: true,
  });
  const clip = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef(false);
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const video = clip.current;
    if (!mobile || !video) return;

    const reset = () => {
      video.pause();
      if (video.currentTime !== 0) video.currentTime = 0;
    };

    const onVisibility: IntersectionObserverCallback = (entries) => {
      const latest = entries.at(-1);
      if (!latest || latest.intersectionRatio < 1) {
        reset();
      } else if (!reduced && !pausedByUser.current) {
        void video.play().catch(() => {});
      }
    };

    let observer: IntersectionObserver | undefined;
    let margin: string | undefined;
    const observe = () => {
      const { top, bottom } = safeInsets();
      const rootMargin = `${-top}px 0px ${-bottom}px 0px`;
      if (rootMargin === margin) return;
      margin = rootMargin;
      observer?.disconnect();
      observer = new IntersectionObserver(onVisibility, { rootMargin, threshold: 1 });
      observer.observe(video);
    };
    observe();
    window.addEventListener("resize", observe);
    return () => {
      window.removeEventListener("resize", observe);
      observer?.disconnect();
      reset();
    };
  }, [mobile, reduced]);

  return (
    <div className="eve-lens-site">
      {intro}
      <section
        data-nosnippet=""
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
                pausedByUser.current = !video.paused;
                if (video.paused) {
                  const bounds = video.getBoundingClientRect();
                  const { top, bottom } = safeInsets();
                  if (bounds.top < top || bounds.bottom > window.innerHeight - bottom) {
                    video.scrollIntoView({ block: "center", behavior: "instant" });
                  }
                  void video.play().catch(() => {});
                } else {
                  video.pause();
                }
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
            <noscript>
              <a href="/lens-demo.mp4">Watch the Lens chat and trace demo (MP4)</a>
            </noscript>
            <DemoExperience theme={theme} onThemeChange={setTheme} />
          </OverlayTheme>
        )}
      </section>
      {children}
    </div>
  );
}
