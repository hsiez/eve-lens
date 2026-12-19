# Code quality gates

Run `npm ci`, `npm --prefix frontend ci`, and `npm --prefix website ci` from the repository root to install the dependencies for the lint gates. The lint workflow uses Node 24, and the tooling requires Node 24.15 or newer within that release line. Lint dependencies are development-only and are not included in Eve Lens's published runtime files.

```sh
npm run lint
npm run lint:audit
npm run test:lint
```

`lint` fails on any error or warning. It runs ESLint, Stylelint, and the effect-review inventory check. `test:all` runs lint before both unit suites. The [Quality GitHub workflow](../../.github/workflows/quality.yml) runs on every push and pull request. Its **Lint** job reports JavaScript/React, design-system, reviewed-effect and linter-regression checks as separate steps. **Tests and build** runs only after lint passes, covering both unit suites, token freshness, frontend formatting and the Storybook build. Both jobs install the root and frontend dependencies with lockfiles on Node 24, have time limits and use read-only repository permissions. New runs cancel superseded runs for the same ref. Browser interaction/contrast checks remain a separate `npm --prefix frontend run test:browser` gate after building Storybook. Merge protection is configured separately in GitHub repository rules; adding this workflow alone does not make its checks required for merging.

## Test creation and review

Start with the behavior that could regress and the observable result that would expose it. Add a case when a feature introduces a contract, a bug exposes a gap, or a high-impact path needs stronger coverage. Use the quickest test environment that can reproduce the failure reliably.

| Coverage | What belongs there |
| --- | --- |
| Unit or component tests | Deterministic inputs and results, accessible interactions, state changes, errors, and component independence. Test behavior through public inputs, outputs, and accessible queries. |
| Contract and integration tests | Boundaries that can break even when both sides pass isolated tests, including HTTP semantics, Eve transport, persistence, and cleanup. |
| Browser checks | Behavior that depends on real rendering or browser interaction, including layout, contrast, focus and portals, scrolling, and representative end-to-end workflows. Wait for the intended state before checking it. |
| Storybook stories | Interactive examples and fixtures. Run automated accessibility checks against the rendered story and the relevant open states. |

For a targeted component axe check, render the component, confirm its intended state through an accessible query, and scan the mounted DOM. Use a real browser for layout and contrast. Run the full Storybook axe audit with `npm --prefix frontend run test:browser` after `npm run build-storybook`. The audit waits for rendered story content and scans the document so it includes portals.

Keep a colocated behavior test for each public frontend component. Add another case when it covers a distinct failure, input boundary, or user interaction. When two layers exercise the same behavior, keep both only if each catches a different failure. A unit test for sorting can coexist with a browser check for the rendered keyboard focus indicator.

In the PR's **Test coverage** section, name the regression that added coverage catches and why existing tests would miss it. The **Test files changed** summary in the Quality workflow points reviewers to the suite and browser check files touched by the PR.

Before removing a test, name the retained check that would catch the same regression. Preserve unique assertions when consolidating cases. If a check passes without exercising its subject, verify which coverage exists elsewhere and describe the gap explicitly.

## Design rules

CSS and JavaScript inline styles share the policy in `lint/design-policy.mjs`. The generated manifest supplies the real decision and option names. The policy rejects literal colors, nonzero authored lengths for layout, explicit motion durations/easings, raw font families, direct foundation options and unknown Eve Lens custom-property references. It checks token fallbacks and literals inside `calc()` as well as standalone values. CSS syntax and duplicate-property checks run alongside the policy.

JavaScript coverage includes JSX style objects, local named/conditional/spread style objects, static DOM style assignments, `style.setProperty`, static `style.cssText`, and Web Animations keyframe/options objects. Numeric React layout styles count as authored pixels. Runtime measurements, data-dependent values and resolved timing objects are allowed. The checker does not evaluate arbitrary functions or imported style factories; those require review. It cannot determine whether a valid decision is semantically appropriate: borrowing a panel radius for a pill still needs human review and the rendered decision-usage checks.

The intentional boundaries are:

| Boundary                                                                                        | Reason                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Token JSON and generated files                                                                  | Options are authored here; generated output is checked for freshness rather than linted as component source.                                                        |
| Foundations previews under `src/tokens`                                                         | The documentation must display and compare the raw options.                                                                                                         |
| `WorkbenchTabs.stories.jsx` sizing comparison                                                   | Existing, documented experimental decision overrides compare candidate tab profiles. Production defaults still come from JSON.                                      |
| Test files, test fixtures and browser-check scripts                                             | Adversarial overrides and captured payloads deliberately contain arbitrary values. Ordinary component stories are checked.                                          |
| Responsive media queries, percentages, viewport units and fractions                             | They express layout relationships rather than selecting a scale value. Nonzero fixed lengths in declarations still require decisions.                               |
| Font size, weight, line height, letter spacing and underline offset                             | Use the typography decisions for interface text and prominent context where they apply. Other sizes, weights, line heights, letter spacing and underline offsets remain provisional. Font families require decisions. |
| Mask ink                                                                                        | Black/white in a CSS mask represent alpha geometry, not a displayed palette color.                                                                                  |
| 1px screen-reader-only geometry and the trace-operation cell's definite-height sizing mechanism | These are browser/accessibility mechanisms, not visual design sizes. Exceptions are restricted to those existing selectors and properties.                          |

Internal CSS properties may derive from decisions and measured geometry. Runtime tab variables are explicitly listed, rather than permitting every unknown `--eve-lens-*` name. Adding a new visual purpose belongs in decision JSON followed by `npm --prefix frontend run tokens:generate`.

## JavaScript and effects

Review the [live effect inventory](../../lint/effects.json) when adding or changing a lifetime. The runtime should consume the generated motion subset. Token generation checks motion and radius aliases. Lint checks local documentation links, generated token freshness and imports from component and page code.

ESLint checks authored backend, frontend, configuration, scripts, stories and tests. The marketing app runs the same design and effect rules on TypeScript through its Next.js lint configuration. It enforces basic JavaScript correctness and unused bindings. React rules enforce hook ordering, dependencies and the prohibition on synchronous state resets inside effects. Lifecycle rules check for leaked timeouts, intervals, event listeners, resize/intersection observers and fetches in React code. Inline ESLint and Stylelint disables cannot bypass the gate.

`react-hooks/refs` rejects known ref reads/writes during rendering. `eve-lens/no-ref-mirroring-effects` rejects effects that only copy ordinary values into refs. `eve-lens/no-deferred-state-effects` detects common React-only state updates deferred through timers, frames, microtasks and empty resolved-Promise callbacks, including local aliases/helpers. The original cleared-1ms-timeout bypass now fails even in an existing reviewed effect. Real debounced requests and observer callbacks remain supported. A timed UI state update needs `timedStateReason` in its site review; a necessary imperative mirror needs `refMirrorReason`. These reasons never override the other rules.

These are bounded source checks, not proofs about arbitrary helpers, custom hooks or async behavior. A genuinely asynchronous request is not treated as a state-only deferral. Inspect state ownership and the reason for timing during review, and do not add an exception merely to keep a derived-state reset.

An effect is for synchronization with an external system. Prefer calculations during render for derived values, event handlers for user actions, and keys for genuinely separate component lifetimes. An effect can be appropriate for an abortable request, a DOM subscription or layout measurement. DOM attachment work can use a callback ref with cleanup; scope-dependent restoration also needs explicit scope/readiness inputs and a guard against resetting ordinary updates. Replacing an effect with a ref does not remove its external-system obligations. A timer is not a substitute for React state modeling. Query debounce and scroll-idle detection have real timing requirements and retain explicit cancellation.

Every effect site is reviewed in `lint/effects.json`, grouped by file, owning function and hook. A new site fails lint until that entry describes its external system and resource lifetime. Aliased React imports and `React.useEffect` forms are included. The inventory check also rejects stale entries after effects are removed. This is an explicit review requirement, not an automatic quota increase: do not add an entry merely to silence lint. `useLayoutEffect` and `useInsertionEffect` receive the same scrutiny as `useEffect`.

Static analysis is not a memory-leak proof. A matching cleanup call may still target the wrong resource. MutationObserver, animation-frame scheduling, animation cancellation, class lifecycles, backend resource ownership and arbitrary async callbacks still need behavior tests and inspection. Timers/listeners/observers retain callbacks and their captured objects until released; React's effect mechanism does not itself disable garbage collection. Review cleanup on dependency changes and unmount, stale responses, interruption and Strict Mode replay.

The browser-session restart test creates a fresh HTTP connection after rebinding the same port. Its previous server has explicitly closed all connections, while Node's shared fetch pool can still retain one of those sockets briefly. A connection owned by the new server lifetime makes the old-cookie rejection assertion deterministic.

## Comment policy and audit

Authored JavaScript/JSX and CSS contain no explanatory code comments. Names and tests express behavior; durable reasons and exceptions live in documentation. The executable CLI shebang remains. Generated banners, dependencies, legal files, documentation code examples and comment-like text inside captured payloads are outside this rule. The former Vitest environment directive is now an explicit Node test project in `frontend/vite.config.js`.

`lint:audit` prints a JSON inventory of comment locations, effects, resource allocations and review signals. It flags suspicious identifiers and empty rejection handlers for inspection. These are leads, not proof of a workaround. Do not rename a questionable implementation or add an empty handler to satisfy a scanner; review the behavior and record the decision here.
