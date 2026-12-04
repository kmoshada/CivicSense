# 02 — Base UI Primitives Manifest

All reusable atomic components under `frontend/src/components/ui/`.

| Snapshot File | Original Source Path | Exported Components | Dependencies |
|---|---|---|---|
| `Badge.tsx` | `frontend/src/components/ui/Badge.tsx` | `Badge` (`default`, `success`, `warning`, `danger`, `info`, `purple`), `StatusBadge`, `SeverityBadge` | `clsx`, `tailwind-merge` |
| `Button.tsx` | `frontend/src/components/ui/Button.tsx` | `Button` (`variant`: `primary` / `secondary` / `outline` / `ghost` / `danger`; `size`: `sm` / `md` / `lg`; `isLoading`) | `clsx`, `tailwind-merge` |
| `Card.tsx` | `frontend/src/components/ui/Card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | `clsx`, `tailwind-merge` |
| `Dialog.tsx` | `frontend/src/components/ui/Dialog.tsx` | `Dialog` (`isOpen`, `onClose`, `title`, backdrop blur, Escape key & scroll lock) | `lucide-react` (`X`), `tailwind-merge` |
| `Input.tsx` | `frontend/src/components/ui/Input.tsx` | `Input`, `Textarea`, `Select` (ref-forwarded form controls) | `tailwind-merge` |
