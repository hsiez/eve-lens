# Token sources: options and decisions

Start in [decisions](decisions) to find a token for the purpose you need. Use that decision in component styles.

1. Follow its alias to [options](options) to inspect the underlying value.
2. Check dependent decisions before changing a shared option. Add a decision if the purpose is missing.
3. [Generate and verify the outputs](#build-and-review) from `frontend/`.

## How tokens reach the UI

The two JSON layers use DTCG `$type`, `$value`, `$description` and `{token.path}` references. There is no separate component layer or public/private classification.

```text
tokens/options/*.json + tokens/decisions/*.json + tokens/decisions/themes/{theme}.json
                ↓
      style-dictionary.config.js
                ↓
       scripts/build-tokens.mjs
                ↓
 src/tokens/generated/tokens.css + motion-runtime.json + token-manifest.json
                ↓
      Storybook and shared component styles
```

Style Dictionary loads and merges JSON, resolves aliases (failing on missing/circular references), transforms values, and formats CSS custom properties. The small build script orchestrates light/dark and sRGB/P3 outputs, formats deterministic artifacts and verifies freshness. It does not implement another alias resolver. The generated manifest supplies read-only data for documentation and tests; it is not another authored token source. Storybook is a consumer, not the compiler.

## Options and decisions

[Options](options) hold reusable values. [Decisions](decisions) assign them a purpose. Use decisions in authored presentation. Change an option only after checking every dependent decision. Review the generated values in Storybook rather than copying them into guides.

### Shared patterns

Keep pattern decisions in the existing size, spacing, type and color categories. Share a decision when its consumers should change together. Matching values alone are insufficient.

For command options, chat activity and trace operations, pair `size.icon.inline` with `font.size.ui` and `space.gap.icon-label`. Use the same icon size plus gap when reserving space for that leading icon. Use `text.muted` for the icon and preserve selection and error colors. Command names move from `text.secondary` to `text.primary` on pointer or keyboard highlight. Standalone buttons, disclosure chevrons and trailing actions retain their own sizing.

### Motion

[Motion options](options/motion.json) define durations and cubic Bézier curves. Choose a purpose from [motion decisions](decisions/motion.json). Match entry, exit and movement to the size of the surface. Use reflow for surviving items after removal and reduced timing for nonspatial fades. Skip decorative travel when the user prefers reduced motion. [Interaction delays](decisions/interaction.json) govern waiting and repeat input independently of animation timing.

Use CSS variables for transitions. For browser animations use `readMotionTiming` or `readInteractionDelay` from [motion.js](../src/tokens/motion.js). These resolve caller overrides with defaults from the generated motion subset. Keep the full manifest in catalog tools, Storybook and tests.

### Corner radius

[Radius options](options/dimensions.json) alias the shared dimension scale. Select control, panel or pill from [sizing decisions](decisions/sizing.json). Reserve pill for circular or capsule geometry.

For a nested surface following a parent corner, subtract the border and actual inset from the outer radius and clamp at zero. Include any offset once. Keep the calculation local because the inset can change with layout. The tab strip shares its inner radius across the active outline and hover treatment.

```css
border-radius: max(
  0px,
  calc(
    var(--eve-lens-size-radius-panel) - var(--eve-lens-size-border-control) -
      var(--eve-lens-space-inset-tight)
  )
);
```

## Build and review

Run these steps from `frontend/`.

1. If you changed neutral steps or the page canvas, run `npm run tokens:derive-alpha`.
2. Run `npm run tokens:generate`. For continuous updates, use `npm run tokens:watch` in a separate terminal.
3. Run `npm run tokens:check` and `npm test` to catch stale output.
4. Run `npm run build-storybook` followed by `npm run test:browser` for rendered checks.
5. Commit the JSON sources with the generated CSS, motion runtime and manifest.

`storybook`, `build-storybook` and `test:watch` generate tokens first. Direct edits to generated files fail the freshness check.

### Review generated values

The configuration keeps our established color CSS names stable, names dimension options `--eve-lens-dimension-*`, and names spacing/sizing decisions `--eve-lens-space-*` / `--eve-lens-size-*`. Its custom color serializer is intentional: Style Dictionary's default `color/css` currently emits hex, losing wide-gamut source colors. The serializer uses Color.js to retain sRGB and OKLCH coordinates; the remaining build/reference/formatting machinery is Style Dictionary.

Open **Foundations / Colors** and **Foundations / Dimensions** in Storybook. The browser gate checks real resolved colors and contrast in both themes/gamuts, nested-theme aliases, absence of global leakage, and dimension scaling at 16px/20px root sizes. It also retains all component/overlay checks. The DOM tests cover option-to-decision propagation and broken/circular alias failures.

### Apply a theme in a host

The stylesheet remains opt-in under `[data-eve-lens-theme="light"]` or `[data-eve-lens-theme="dark"]`. Apply the theme at the app's html root when building the app; portalled content must inherit or explicitly receive its theme. The pipeline only emits values. `src/components/components.css` consumes decisions to style controls and layouts. Storybook applies the active theme to HTML, including portalled content.

Import `src/tokens/generated/tokens.css` once per host. It exposes CSS custom properties and rebinds aliases at nested theme boundaries. The generated `src/tokens/generated/token-manifest.json` records resolved values, aliases, descriptions, and CSS names. `src/tokens/colors.js`, `dimensions.js`, and `motionCatalog.js` read the catalog. The application reads only `motion-runtime.json` and CSS overrides for browser animations.

## Active color provenance and contracts

The accepted V2 palette was imported from the user-supplied `palette-bundle 2/palette.json` (bundle version 1.1.0) and adopted on 2026-11-16. Its SHA-256 is `b9ddb3e62cc061a6ed43d1d8640cc113e6129991579967456c922ae0ce65a9f6`. The source version, import/adoption dates, digest, and hue anchors are recorded in every color option file’s `com.eve-lens.provenance` extension. These are custom values inspired by Geist’s role structure rather than copied from Geist. The token JSON is the editable source of truth; the supplied CSS and preview are not runtime dependencies. The temporary V1/V2 comparison, duplicate snapshots, and preview build path were removed after adoption.

Steps 1–3 are subtle component backgrounds; 4–5 are decorative borders. Step 6 is the palette’s meaningful border/focus role; step 9 is readable text and step 10 strong text. Larger status regions and notices use their family’s 1/9/6 background/text/border decisions. Compact labels use `status.<tone>.compact-surface` (step 3) with the same step-9 text, following Geist’s guidance to use steps 2 or 3 for small elements such as badges. Unknown trace outcomes use the neutral `surface.active` (step 3) with secondary text. This separates surface emphasis by context without changing palette options. See https://vercel.com/geist/colors#colors-1-3-component-backgrounds. Strong fills 7/8 require their explicit `options.onFill` foregrounds; all chromatic V2 fills use black labels. Do not assume white labels or place text steps 9/10 on strong fills.

`decision.color.fill.border.<family>` selects the family’s existing step 9 to provide a visible edge for strong filled surfaces. `action.border` aliases the neutral boundary and persists through primary-button hover. Components consume these decisions rather than selecting palette options in CSS. This resolves component edges without darkening the accepted fills.

## Gray-alpha derivation and usage

`options.color.gray-alpha.1` through `.10` correspond to the existing opaque neutral steps. Use opaque neutral for ordinary text, icons, fills, dividers and borders. Use gray-alpha only when the background should show through, such as shadows or overlays. Components still consume a purpose-specific decision rather than a palette option. Do not replace opaque decisions globally.

The [OKLCH skill](https://github.com/jakubkrehel/oklch-skill) informs zero-chroma representation, alpha slash syntax, gamut checks and composited contrast review. Lens keeps its existing ten role-based steps and independently authored light/dark neutrals. This adds translucency without redistributing the accepted palette.

Light ink is `oklch(0 0 0)`; dark ink is `oklch(1 0 0)`. For each step and gamut, convert the neutral target and `background.1` canvas into encoded sRGB, then solve source-over: `alpha = (target - canvas) / (ink - canvas)`. Alpha is rounded to six decimals. Do not interpolate OKLCH lightness to solve alpha: CSS compositing is a separate operation from choosing a perceptually uniform color space.

Each step reproduces its neutral target over the main canvas; over a different surface it intentionally blends to a different result. The split Storybook swatches demonstrate page versus blue-3 underlays. Dark white-alpha lightens overlays and is unsuitable for black cast shadows or modal dimming; `overlay.backdrop` retains its separate black 64% scrim. Floating panels use `shadow.floating`, which takes the gray-alpha 4 opacity and uses black ink in both themes.

`npm run tokens:derive-alpha` explicitly updates the four derived JSON sources. `tokens:check` rejects stale derivations as well as stale CSS/manifest output. After neutral/canvas edits, rederive and regenerate, then commit sources and outputs together. Derivation metadata records the source, canvas, ink and method; the opaque palette’s original bundle provenance is untouched.

Tests cover chroma, bounded/increasing alpha, and mathematical reconstruction of every neutral in both gamuts/themes. Chromium also checks resolved alpha and paints each blend to verify it matches the neutral within one 8-bit channel level. Alpha colors have no standalone contrast guarantee: evaluate WCAG contrast and, when useful, APCA against the actual composite/background when assigning a new semantic use. These decorative swatches contain no foreground text, and opaque text/control decisions retain their existing WCAG checks.

## Floating surface shadows

`decision.shadow.floating` supplies a shared soft cast shadow for floating menus, selects, popovers, tooltips and dialog panels. It resolves through `options.shadow.soft` to zero horizontal offset, 4px-equivalent vertical offset, 16px-equivalent blur and zero spread, with `options.shadow.ink`. Light mode aliases gray-alpha 4 directly. Dark mode uses the same step's opacity with black ink so the shadow darkens the canvas. Dimensions follow root text sizing. Style Dictionary’s built-in `shadow/css/shorthand` transform compiles the DTCG shadow object and preserves its option references; no custom shadow compiler is needed.

The shared `.eve-lens-popup` presentation consumes `--eve-lens-shadow-floating`; caller classes, inline styles and decision overrides remain available. Stacking and dismissal behavior still belong to Base UI and the portal structure. A higher z-index does not automatically add a shadow, and ordinary panels, rows and page regions do not acquire one.

`decision.shadow.floating-subtle` uses the same geometry with 8% black ink for callouts that float over illustrations.

The gray-alpha scale continues to express background blending, including white-alpha lightening in dark mode. Cast shadows use black in both themes, while `overlay.backdrop` retains its separate black 64% dimming role. The tooltip uses the translucent `border.floating` edge (gray-alpha 2) over an opaque fill for both the bubble and its tail. Its bubble casts the shared shadow. Menus, selects, popovers, and dialogs use the opaque `border.default` edge. The decorative shadow has no contrast target.
