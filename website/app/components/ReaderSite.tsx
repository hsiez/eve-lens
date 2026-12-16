"use client";

import { Suspense, useState, type ReactNode } from "react";
import { OverlayTheme } from "../../../frontend/src/components/overlayTheme";
import { DemoExperience } from "./DemoExperience";

export function ReaderSite({
  intro,
  children,
}: {
  intro: ReactNode;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState("dark");

  return (
    <div className="reader-site">
      {intro}
      <section
        className="reader-demo-section"
        aria-labelledby="reader-demo-heading"
        data-even-theme={theme}
      >
        <h2 id="reader-demo-heading" className="even-visually-hidden">
          Interactive demo with sample data
        </h2>
        <OverlayTheme value={theme}>
          <Suspense fallback={null}>
            <DemoExperience theme={theme} onThemeChange={setTheme} />
          </Suspense>
        </OverlayTheme>
      </section>
      {children}
    </div>
  );
}
