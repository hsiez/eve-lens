import { useLayoutEffect, useState, useRef } from "react";
import {
  traceColumns,
  normalizeColumnWidths,
  columnLimits,
  rootFontSize,
} from "./columns";

export function useColumnWidths({
  tableRef,
  columnWidths,
  defaultColumnWidths,
  onColumnWidthsChange,
}) {
  const [internal, setInternal] = useState(defaultColumnWidths);
  const latest = useRef(defaultColumnWidths);
  const [rootSize, setRootSize] = useState(rootFontSize);
  const widths = normalizeColumnWidths(columnWidths ?? internal, rootSize);
  useLayoutEffect(() => {
    const header = tableRef.current.querySelector("thead th[data-column-id]");
    function measure() {
      setRootSize(rootFontSize());
    }
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    if (header) observer?.observe(header);
    return () => observer?.disconnect();
  }, [tableRef]);

  function resize(column, width) {
    const previous = columnWidths ?? latest.current;
    const next = normalizeColumnWidths(
      { ...previous, [column.id]: width },
      rootSize,
    );
    if (next[column.id] === previous?.[column.id]) return;
    if (columnWidths === undefined) {
      latest.current = next;
      setInternal(next);
    }
    onColumnWidthsChange?.(next);
  }

  const columns = traceColumns.map((column) => {
    const { min, max } = columnLimits(column, rootSize);
    return {
      ...column,
      min,
      max,
      width:
        widths[column.id] ?? (column.preferredRem ?? column.minRem) * rootSize,
      cssWidth:
        column.preferredRem === undefined
          ? undefined
          : widths[column.id] === undefined
            ? `${column.preferredRem}rem`
            : `${widths[column.id]}px`,
    };
  });
  const minimumTableWidth = [
    ...columns.slice(0, -1).map((column) => column.cssWidth),
    `${traceColumns.at(-1).minRem}rem`,
  ].join(" + ");
  return {
    columns,
    resize,
    tableWidth: `max(100%, calc(${minimumTableWidth}))`,
  };
}
