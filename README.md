# GradeVue Purple — Vercel Repo (Fixed)

**Fixes for "deployment blocked":**
- ESM across the project (`"type":"module"`)
- Node 20 runtime pinned in `vercel.json`
- SPA fallback rewrites
- Clean serverless handlers with `export default`

## Deploy
1) Push this folder to a new GitHub repo.
2) Import into Vercel.
3) Set ENV (optional):
   - `AUTH_USERS` — `{"student":"password123"}`
   - `TOKEN_SECRET` — any random string
4) Deploy. Visit the site → Sign in → Pull Live Gradebook.

## Notes
- Frontend at `/`
- APIs at `/api/login` and `/api/scrape`
