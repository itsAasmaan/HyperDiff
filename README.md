# HyperDiff

HyperDiff is a cross-platform comparison app designed to
replace fragmented, single-purpose diff tools.

## Current scope

The frontend is currently a comparison shell with separately labelled left and
right text inputs. It is scaffolding only: diff calculation, file operations,
and merge actions are not implemented.

## Development

Install dependencies with pnpm, then start the Vite development server:

```sh
pnpm install
pnpm dev
```

Create a production frontend build with:

```sh
pnpm build
```
