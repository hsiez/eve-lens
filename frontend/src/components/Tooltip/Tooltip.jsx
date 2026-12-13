import React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

import { OverlayPortal } from "../overlayTheme";
import { classes, styledPart } from "../presentation";

const Popup = styledPart(BaseTooltip.Popup, "even-popup even-tooltip-popup");

function Trigger({ className, render, ...props }) {
  return (
    <BaseTooltip.Trigger
      {...props}
      className={render ? className : classes("even-button", className)}
      render={render}
    />
  );
}

function Content({ children, side = "top", align = "center", ...props }) {
  return (
    <OverlayPortal portal={BaseTooltip.Portal}>
      <BaseTooltip.Positioner
        className="even-positioner even-tooltip-positioner"
        side={side}
        align={align}
      >
        <Popup {...props}>{children}</Popup>
        <BaseTooltip.Arrow className="even-tooltip-arrow" />
      </BaseTooltip.Positioner>
    </OverlayPortal>
  );
}
export const Tooltip = Object.assign(
  function TooltipRoot(props) {
    return <BaseTooltip.Root {...props} />;
  },
  {
    Provider: BaseTooltip.Provider,
    Trigger,
    Content,
  },
);
