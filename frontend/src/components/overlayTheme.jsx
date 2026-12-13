import React, { createContext, useContext } from "react";

export const OverlayTheme = createContext("");

export function OverlayPortal({ portal: Portal, children }) {
  const theme = useContext(OverlayTheme);
  return (
    <Portal
      className="even-overlay-portal"
      data-even-theme={theme || undefined}
    >
      {children}
    </Portal>
  );
}
