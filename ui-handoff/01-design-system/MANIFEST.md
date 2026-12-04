# 01 — Design System & Theme Manifest

## Included Files (Snapshots in This Folder)

| Snapshot File | Original Source Path | Purpose |
|---|---|---|
| `index.html` | `frontend/index.html` | HTML document shell, Google Fonts (`Inter`, `Noto Sans Sinhala`), root body classes (`bg-slate-50 text-slate-900`) |
| `index.css` | `frontend/src/index.css` | Tailwind directives (`@tailwind base/components/utilities`), base body styling, `.sinhala-font` helper |
| `tailwind.config.js` | `frontend/tailwind.config.js` | Custom `brand` (sky/civic blue `#0284c7`) and `teal` (`#14b8a6`) palettes, `sans` and `sinhala` font families |
| `translations.ts` | `frontend/src/i18n/translations.ts` | English (`en`) & Sinhala (`si`) UI labels (`nav`, `scenarios`, `jurisdiction`) |

## Core Visual Tokens

- **Primary Palette (`brand`)**: `brand-50` (`#f0f9ff`) through `brand-900` (`#082f49`), primary `brand-500` (`#0284c7`), action `brand-600` (`#0369a1`)
- **Secondary Accent (`teal`)**: `teal-50` (`#f0fdfa`) through `teal-900` (`#134e4a`), accent `teal-500` (`#14b8a6`)
- **Neutrals & Semantic**: Tailwind `slate-*` (light surfaces `bg-slate-50`/`bg-white`, dark sidebar `bg-slate-900`), `emerald-*` (verified/success), `amber-*` (warning/high), `rose-*` (danger/critical), `purple-*` (private case)
- **Typography**: `Inter` (weights 300–800) + `Noto Sans Sinhala` (weights 400–700)
- **Icons & Maps**: `lucide-react` (`^0.468.0`) + `leaflet` (`^1.9.4`) with OpenStreetMap tiles
