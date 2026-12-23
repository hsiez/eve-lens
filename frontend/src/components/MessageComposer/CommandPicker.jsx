import React, { useState } from "react";
import { flushSync } from "react-dom";
import { Combobox } from "@base-ui/react/combobox";
import { OverlayPortal } from "../overlayTheme";
import { Button } from "../Button/Button";
import { Notice } from "../Notice/Notice";
import { AddIcon, AttachFileIcon, CommandIcon } from "../icons";

import { entityIcons } from "./entities";
const icons = {
  ...entityIcons,
  file: AttachFileIcon,
  command: CommandIcon,
};

const titles = {
  file: "Add",
  tool: "Tools",
  skill: "Skills",
  connection: "Connections",
  command: "Management",
};
const labels = {
  new: "Open a new chat",
  traces: "View session traces",
  compact: "Summarize session context",
  clear: "Clear session context",
  cancel: "Stop the current turn",
  login: "Connect a model provider",
  info: "Inspect agent capabilities",
  help: "Using commands",
};

function focusSearch(node) {
  if (!node) return;
  node.focus();
  node.setSelectionRange(node.value.length, node.value.length);
}

export function CommandPicker({
  children,
  anchor,
  commands,
  trigger,
  input,
  disabled,
  turnActive,
  onCancel,
  onAttach,
  onRequest,
  onLiteral,
}) {
  const [query, setQuery] = useState("");
  const [prefix, setPrefix] = useState(null);
  const open = prefix !== null;
  const [inventory, setInventory] = useState();
  const [detail, setDetail] = useState(null);
  const browseSkills = prefix === "$" && inventory === undefined;
  const localOnly = prefix === "/" && detail?.name !== "info";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const actions = {
    ...commands,
    cancel: turnActive && onCancel,
    compact: !turnActive && commands.compact,
    clear: !turnActive && commands.clear,
  };
  const shortcuts = Object.entries(labels)
    .filter(([name]) => actions[name] || name === "info" || name === "help")
    .map(([name, description]) => ({ kind: "command", name, description }));
  const capabilities = inventory || [];
  const skills = capabilities.filter((item) => item.kind === "skill");
  const connections = capabilities.filter((item) => item.kind === "connection");
  const groups = [
    {
      kind: "skill",
      items: browseSkills ? [{ kind: "browse", name: "Show skills" }] : skills,
    },
    {
      kind: "file",
      items: onAttach
        ? [{ kind: "file", name: "Files", description: "Choose from device" }]
        : [],
    },
    {
      kind: "tool",
      items: capabilities.filter((item) => item.kind === "tool"),
    },
    {
      kind: "connection",
      items: connections,
    },
    { kind: "command", items: shortcuts },
  ];
  function emptyMessage() {
    if (prefix === "@")
      return connections.length
        ? "No matching connectors"
        : "No connectors available";
    if (prefix !== "$") return "No matching commands";
    return skills.length ? "No matching skills" : "No skills available";
  }
  function closePicker(text = "", focus = true) {
    pending?.abort();
    if (inventory === null) setInventory(undefined);
    if (focus) flushSync(() => setPrefix(null));
    else setPrefix(null);
    if (text || focus) onLiteral(text, focus);
  }
  function changeOpen(next, details, shortcut = "") {
    if (
      busy ||
      details?.reason === "item-press" ||
      (next && details?.reason === "input-change")
    )
      return;
    if (!next) {
      const literal = prefix && !detail && query !== prefix ? query : "";
      closePicker(literal, details?.reason === "escape-key");
      return;
    }
    setPrefix(shortcut);
    setQuery(shortcut);
    setDetail(null);
    setError("");
    if (shortcut === "$") {
      if (inventory === false) setInventory(undefined);
    } else if (shortcut !== "/") loadInventory();
  }
  function loadInventory() {
    pending?.abort();
    setInventory(null);
    const controller = new AbortController();
    setPending(controller);
    commands
      .load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setInventory(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setInventory(false);
      });
  }
  async function execute(name) {
    if (!actions[name]) return;
    setBusy(true);
    setError("");
    try {
      await actions[name]();
      setPrefix(null);
    } catch {
      setError("Command failed. Check the session and try again.");
    } finally {
      setBusy(false);
    }
  }
  function choose(item) {
    if (!item || busy) return;
    setError("");
    if (item.kind === "browse") return loadInventory();
    if (item.kind === "command" && ["new", "traces"].includes(item.name))
      return execute(item.name);
    if (item.kind === "file") {
      closePicker("", false);
      onAttach();
    } else if (item.kind !== "command") {
      flushSync(() => setPrefix(null));
      onRequest(item);
    } else {
      if (item.name === "info" && prefix === "/") loadInventory();
      setDetail(item);
    }
  }
  return (
    <Combobox.Root
      open={open}
      onOpenChange={changeOpen}
      modal={false}
      autoHighlight
      items={groups.filter(({ kind, items }) => {
        if (!items.length) return false;
        if (prefix === "@") return kind === "connection";
        if (prefix === "$") return kind === "skill";
        if (prefix === "/") return kind === "command";
        return kind !== "skill";
      })}
      value={null}
      inputValue={query}
      onInputValueChange={(value, details) => {
        if (details.reason === "input-change") {
          if (prefix && value === "") {
            closePicker();
            return;
          }
          if (prefix === "$" && /^\$\d/.test(value)) {
            closePicker(value);
            return;
          }
          if (browseSkills && value !== "$") loadInventory();
          setQuery(value);
          setDetail(null);
          setError("");
        }
      }}
      onValueChange={choose}
      itemToStringLabel={(item) => item.name}
      filter={(item, query) =>
        (item.kind === "command" &&
          item.name === "login" &&
          /^\/?login\s/i.test(query)) ||
        [item.name, titles[item.kind], item.description]
          .join(" ")
          .toLowerCase()
          .includes(
            query
              .trim()
              .replace(/^[/@$]/, "")
              .toLowerCase(),
          )
      }
    >
      {children(
        open,
        <Combobox.Input
          hidden={!open}
          ref={open ? focusSearch : null}
          className="eve-lens-input eve-lens-command-query"
          aria-label="Search commands"
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") event.preventDefault();
          }}
        />,
        <Combobox.Trigger
          tabIndex={0}
          ref={trigger}
          aria-label="Chat options"
          className="eve-lens-button eve-lens-icon-button"
          data-variant="ghost"
          disabled={disabled}
        >
          <AddIcon />
        </Combobox.Trigger>,
        (shortcut) => changeOpen(true, undefined, shortcut),
      )}
      <OverlayPortal portal={Combobox.Portal}>
        <Combobox.Positioner
          anchor={anchor}
          className="eve-lens-positioner"
          side="top"
          align="start"
          sideOffset={8}
          collisionAvoidance={{
            side: "none",
            align: "shift",
            fallbackAxisSide: "none",
          }}
        >
          <Combobox.Popup
            className="eve-lens-popup eve-lens-command-popup"
            finalFocus={input}
          >
            <Combobox.List
              aria-label="Commands"
              className="eve-lens-command-list"
            >
              {({ kind, items }) => {
                const Icon = icons[kind];
                return (
                  <Combobox.Group key={kind} items={items}>
                    <Combobox.GroupLabel className="eve-lens-menu-label">
                      {titles[kind]}
                    </Combobox.GroupLabel>
                    <Combobox.Collection>
                      {(item) => (
                        <Combobox.Item
                          className="eve-lens-menu-item"
                          data-kind={item.kind}
                          key={item.name}
                          value={item}
                          aria-description={
                            item.kind === "connection"
                              ? item.protocol + " · Sign-in status unknown"
                              : item.requiresApproval
                                ? "Approval required"
                                : undefined
                          }
                        >
                          <Icon aria-hidden="true" />
                          {item.name}
                        </Combobox.Item>
                      )}
                    </Combobox.Collection>
                  </Combobox.Group>
                );
              }}
            </Combobox.List>
            <Combobox.Empty className="eve-lens-help">
              {(localOnly || inventory) && emptyMessage()}
            </Combobox.Empty>

            {detail && (
              <>
                {detail.name === "info" ? (
                  inventory && (
                    <p className="eve-lens-help" role="status">
                      {groups
                        .filter(({ kind }) =>
                          ["skill", "tool", "connection"].includes(kind),
                        )
                        .map(
                          ({ items, kind }) =>
                            items.length +
                            " " +
                            (items.length === 1
                              ? kind
                              : titles[kind].toLowerCase()),
                        )
                        .join(" · ")}
                    </p>
                  )
                ) : detail.name === "login" ? (
                  <Notice>{commands.login(query)}</Notice>
                ) : detail.name === "help" ? (
                  <p className="eve-lens-help" role="status">
                    Use / for commands, $ for skills, @ for connectors or + for
                    more options.
                  </p>
                ) : (
                  <Button
                    pending={busy}
                    disabled={!actions[detail.name]}
                    onClick={() => execute(detail.name)}
                  >
                    {labels[detail.name]}
                  </Button>
                )}
              </>
            )}
            {!localOnly && inventory === null && (
              <span role="status">Loading agent capabilities…</span>
            )}
            {!localOnly && inventory === false && (
              <Notice
                variant="inline"
                action={<Button onClick={loadInventory}>Retry</Button>}
              >
                Agent capabilities unavailable.
              </Notice>
            )}
            {error && (
              <Notice variant="inline" urgent>
                {error}
              </Notice>
            )}
          </Combobox.Popup>
        </Combobox.Positioner>
      </OverlayPortal>
    </Combobox.Root>
  );
}
