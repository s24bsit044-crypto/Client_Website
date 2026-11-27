# Easy Shop (Next.js + Supabase + Tailwind)

1. Supabase: create a project, run `supabase/schema.sql` in the SQL Editor.
2. Supabase -> Authentication -> Users -> Add user (your admin email + password).
   Then Authentication -> Sign In / Providers -> turn OFF "Allow new users to sign up".
3. Copy `.env.local.example` to `.env.local` and fill in the two keys.
4. `npm install && npm run dev`  -> http://localhost:3000 (admin: /admin)
5. Production: `npm run build && npm start` (or use the Dockerfile).
