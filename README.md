# MAR · Panel de pedidos

1. Crea un proyecto en supabase.com.
2. En **Authentication > Providers > Email** desactiva "Confirm email".
3. En **SQL Editor** pega y ejecuta `supabase/schema.sql`.
4. En **Authentication > Users** crea tu usuario (correo + contraseña) y ejecuta el `insert` final del SQL para convertirte en admin.
5. Copia `.env.example` a `.env` y pon tu URL y anon key (Settings > API).
6. `npm install` y `npm run dev`. Para publicar: `npm run build` y sube `dist/` a Vercel o Netlify.
