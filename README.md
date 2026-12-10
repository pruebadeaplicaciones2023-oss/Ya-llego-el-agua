# ¿Ya llegó el agua? / Is the water back?

**Manta, Ecuador · Supabase Builder Day**

La red vecinal que te dice lo que **la gente de tu sector está reportando**, no lo que promete un horario. Cambia a inglés desde cualquier pantalla. No pide cuenta, dirección ni ubicación GPS.

**Try it safely:** choose **Demo area**, open it on another device and report that the water is back. The other screen refreshes its report count within about five seconds. Test reports stay out of real neighborhoods.

## Run or review

- Serve the repo with `python3 -m http.server 8000`. The app has no build step or third-party frontend dependencies.
- GitHub Pages: deploy the `main` branch from `/ (root)`.
- `index.html`, `style.css`, `app.js`: bilingual mobile UI, current neighborhood state, proportion chart and activity timeline.
- `supabase/migrations/`: database schema. The frontend uses the Supabase Data API with a **publishable** key; there is no secret key in the repository.
- Public endpoints accept a fixed list of sectors. Anonymous clients cannot read the underlying table or retrieve browser identifiers. The database replaces a browser's own report per sector and limits rapid repeats. Browser IDs can be reset, so counts are **community signals, never official confirmation**.
- The timeline covers the last two hours. Demo reports are isolated. No reports is not the same as no water.

## Pitch

“Un horario dice cuándo debería volver el agua. Tu vecino te dice si ya volvió. Con ¿Ya llegó el agua?, un reporte de tu sector te ahorra abrir la llave una y otra vez.”

Demo: open the test zone in two different browsers, send a report in one, then show the new count on the other. Toggle EN to show the experience for visitors.


[Demo pública / Live demo](https://ya-llego-el-agua-manta.fernadoarevalo.chatgpt.site)
