# Person ReID Annotator

A desktop app (Tauri + React + TypeScript) for cleaning large-scale Person
Re-identification datasets: review images grouped by person, move bad images to
a `trash/` directory, and restore them. Built to stay responsive at **10k–100k+
persons** via lazy directory enumeration and list/grid virtualization.

## Dataset layout

```
dataset_root/
├── images/<person_id>/<file>.jpeg   # source of the person list
└── trash/<person_id>/<file>.jpeg    # deleted images (created on first delete)
```

## Features

- **Sidebar** — virtualized list of persons; unviewed are gray, viewed are dark.
  Right-click → **Delete Person** (moves all of the person's images to trash).
- **Center grid** — virtualized, alpha-sorted images. Click / Shift-click (range)
  / Cmd·Ctrl-click (toggle) / drag-marquee to multi-select.
  - **Delete** button or `Delete`/`Backspace` moves the selection to trash.
    Deleting a person's last image removes the empty `images/<id>/` folder.
  - **Clear Selection** button or `Esc`.
- **Trash bar** — horizontal, single-select, sorted by deletion time.
  Right-click → **Undelete** (moves the image back to `images/<id>/`).
- **Status bar** — dataset path (left); `viewed / unviewed | Total` (right).
- **File menu** — Open Dataset (`Cmd/Ctrl+O`), Close Dataset.

> Viewed-state is tracked in memory and resets when the app restarts.

## Develop

```bash
pnpm install
pnpm tauri dev      # run the desktop app with HMR
```

## Build / test

```bash
pnpm build                                   # type-check + build frontend
cargo test --manifest-path src-tauri/Cargo.toml   # backend unit tests
pnpm tauri build                             # production bundle
```
