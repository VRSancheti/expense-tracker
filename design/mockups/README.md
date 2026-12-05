# Expense Tracker design mockups

A clickable mockup of every page in `../pages.md`. It uses dummy data and has no backend.

```bash
npm ci
npm run dev     # http://localhost:5173
npm run build   # static files in dist/ (set BASE_PATH=/expense-tracker/ for GitHub Pages)
```

- `src/routes/` uses the same file-based route names as the real app. `index.tsx` (the screen list) and `database.tsx` are mockup-only.
- `src/mockup/` is mockup-only: dummy data, the loading/empty/error state switcher, and the branch/commit footer.
- `src/components/ui/` holds shadcn/ui components added with the shadcn CLI.
- The Database screen renders `../database.md` directly (imported with `?raw`).
