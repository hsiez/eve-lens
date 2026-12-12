import React, { useId, useRef } from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { IconButton } from "../IconButton/IconButton";
import { classes } from "../presentation";
import { CloseIcon, SearchIcon } from "../icons";

export function TraceSearch({
  value = "",
  onValueChange,
  onCommit,
  tokens = [],
  onRemoveToken,
  suggestions = [],
  error,
  label = "Search traces",
  disabled = false,
  defaultOpen = false,
  className,
  style,
  inputProps = {},
}) {
  const id = useId();
  const actions = useRef(null);
  const showTokens =
    !error &&
    !disabled &&
    !!onRemoveToken &&
    tokens.some(({ field }) => field !== "text");
  return (
    <form
      className={classes("even-trace-search even-field", className)}
      style={style}
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        onCommit?.(value);
        actions.current?.close();
      }}
    >
      <Autocomplete.Root
        defaultOpen={defaultOpen}
        actionsRef={actions}
        value={value}
        onValueChange={(next, details) => {
          onValueChange(next, details);
          if (!details.isCanceled && details.reason === "item-press") {
            onCommit?.(next);
          }
        }}
        items={suggestions}
        itemToStringValue={(item) => item.query}
        mode="none"
        openOnInputClick
        disabled={disabled}
      >
        <div
          className="even-trace-search-input"
          data-tokenized={showTokens || undefined}
        >
          <SearchIcon
            className="even-trace-search-icon"
            aria-hidden="true"
            focusable="false"
          />
          <Autocomplete.Input
            {...inputProps}
            id={id}
            className={classes("even-input", inputProps.className)}
            placeholder={inputProps.placeholder ?? "Search traces..."}
            aria-label={label}
            aria-invalid={!!error}
            aria-describedby={
              [error && `${id}-error`, inputProps["aria-describedby"]]
                .filter(Boolean)
                .join(" ") || undefined
            }
            maxLength={2000}
          />
          {showTokens && (
            <div className="even-trace-search-tokens">
              {tokens.map((token) =>
                token.field === "text" ? (
                  <span key={token.start} aria-hidden="true">
                    {token.raw}
                  </span>
                ) : (
                  <span className="even-trace-search-token" key={token.start}>
                    <label htmlFor={id} title={token.raw} aria-hidden="true">
                      {token.raw}
                    </label>
                    <IconButton
                      label={`Remove ${token.raw} filter`}
                      variant="ghost"
                      size="small"
                      onClick={(event) => {
                        if (event.detail === 0)
                          event.currentTarget.form?.elements
                            .namedItem(id)
                            ?.focus();
                        onRemoveToken(token);
                      }}
                    >
                      <CloseIcon focusable="false" />
                    </IconButton>
                  </span>
                ),
              )}
            </div>
          )}
          <Autocomplete.Clear
            className="even-button"
            data-variant="ghost"
            aria-label="Clear search"
            tabIndex={0}
          >
            ×
          </Autocomplete.Clear>
        </div>
        <Autocomplete.Portal className="even-overlay-portal">
          <Autocomplete.Positioner
            className="even-positioner"
            sideOffset={4}
            align="start"
          >
            <Autocomplete.Popup className="even-popup even-trace-search-popup">
              <p className="even-trace-search-heading">
                {value ? "Suggestions" : "Explore your traces"}
              </p>
              <Autocomplete.List aria-label="Search suggestions">
                {(item) => (
                  <Autocomplete.Item
                    key={item.query}
                    value={item}
                    className="even-trace-search-item"
                  >
                    <code>{item.query}</code> <span>{item.description}</span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
              <Autocomplete.Empty className="even-help">
                Keep typing, or press Enter to search.
              </Autocomplete.Empty>
              <p className="even-trace-search-footer">
                Combine filters with spaces · quote phrases
              </p>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <button type="submit" hidden>
        Search
      </button>
      {error && (
        <p className="even-field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
