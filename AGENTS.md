<!-- BEGIN:ultracite-agent-rules -->

# Ultracite

This project lints and formats its code with Ultracite, which runs Oxlint + Oxfmt. The linter enforces the rules, so they aren't listed here. Run it and fix what it reports.

## Commands

- `npx ultracite fix` formats the code and applies the fixes the linter can make itself.
- `npx ultracite check` reports what's left and changes nothing.
- `npx ultracite doctor` checks the setup when a command won't run.

`fix` and `check` take file paths, such as `npx ultracite fix src/app.ts`. Use these commands instead of calling the linter or formatter directly, so the project's config applies.

## After you edit code

1. Run `fix` on the files you changed. Don't format by hand or with another tool.
2. Change the code to resolve whatever it still reports.
3. Run `check` on those files before you call the work done.

Leave problems in code you didn't touch, and say that you saw them.

## Fixing what it reports

- Fix the code, not the report. Write it the way the rule asks. Rewording a comment, renaming something or splitting a string until the rule stops matching isn't a fix.
- Don't add a disable comment, change the lint config, or use `any` or a type assertion to get past a rule, unless you're asked to.
- When a rule reports a bug, such as a promise nobody awaits, fix the behavior instead of hiding it.
- If a fix would change what the code does and that may not be wanted, stop and ask. Adding a hook dependency changes when an effect runs, making a lazy `import()` static changes when a module loads, and hoisting a regex with the `g` flag shares its position between calls.
- If the usual fix doesn't fit, leave the code and say why: a TODO that's still true, a long function that reads clearly from top to bottom, an order the code depends on.
- Make a clickable `<div>` a `<button>` or a link. Don't give the `<div>` a `role` and a key handler.
- Break an import cycle by moving the shared code into a module both sides import.

Configuration, presets and upgrades are covered by the `ultracite` skill, if you have it, and by https://www.ultracite.ai/llms.txt.

<!-- END:ultracite-agent-rules -->

# Frontend (web/)

- TypeScript only (`strict`); import local code through the `@/*` alias (`web/*`). Never use `any`, `@ts-ignore` or `@ts-expect-error`; narrow types or validate at the JSON boundary instead of casting.
- After every change run `npm run typecheck`, `npm run lint` (Oxlint with `--deny-warnings`, type-aware) and `npx ultracite fix web vite.config.ts`; `npm run build` must pass.
- Keep files <=200 lines and functions <=30 lines; arrow functions, kebab-case file names, handlers named `handleXxx`.
- Standard controls (button, input, select, label, dialog) come from shadcn/ui in `@/components/ui/*`, built on Base UI (`@base-ui/react`). Add new ones with `npx shadcn@latest add <name>`; `web/components/ui` is generated and excluded from lint and format.
- Base UI: use the `render` prop instead of `asChild`, and `[data-open]` / `[data-closed]` instead of `[data-state="open"]`.
- Tailwind v4 runs with preflight. Style with utilities and shared components; the only stylesheets are `web/tailwind.css` (theme tokens, light/dark palette) and `web/tiles.css` (action tile artwork). Do not add new `.css` files.
