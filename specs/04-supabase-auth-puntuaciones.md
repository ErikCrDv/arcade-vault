# SPEC 04 — Supabase: conexión

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-10
> **Objetivo:** Dejar la app conectada al proyecto Supabase con `@supabase/ssr`, sin cambiar ningún comportamiento visible ni crear nada en la base de datos.

---

## Alcance

**Incluye:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, documentadas en `README.md` y `.env.template`.
- `lib/supabase/client.ts` (navegador, `createBrowserClient`).
- `lib/supabase/server.ts` (servidor con cookies, `createServerClient`).
- Excluir `references/**` de ESLint en `eslint.config.mjs`.

**Fuera de alcance (para specs futuras):**

- Tablas, vistas, RLS y migraciones.
- Tipos generados de la base de datos.
- Autenticación, `proxy.ts` y el hook `useUser`.
- Puntuaciones y Salón de la Fama.

---

## Plan de implementación

Antes de escribir código, leer la guía de cookies en `node_modules/next/dist/docs/01-app/` y consultar `search_docs` del MCP de Supabase sobre `@supabase/ssr` para Next.js.

1. **Dependencias.** `npm install @supabase/supabase-js @supabase/ssr`.
2. **Entorno.** Obtener la URL con `get_project_url` y la key con `get_publishable_keys`. Ponerlas en `.env.local` y agregar los nombres (sin valores) a `.env.template` y `README.md`.
3. **Clientes.** Crear `lib/supabase/client.ts` y `lib/supabase/server.ts`.
4. **Verificación de la conexión.** Pedir `GET <URL>/auth/v1/settings` con la cabecera `apikey` y comprobar que responde 200. No se deja código de prueba en el repo.

---

## Criterios de aceptación

- [x] `npm run lint` y `npm run build` terminan sin errores.
- [x] `GET <URL>/auth/v1/settings` con la publishable key responde 200.
- [x] `.env.template` y `README.md` documentan las dos variables.
- [x] La `service_role` / secret key no aparece en el repositorio.
- [x] La app se ve y se comporta igual que antes.

---

## Decisiones

- **Sí:** separar la conexión del resto. Auth, tablas y puntuaciones quedan para una spec futura.
- **Sí:** `@supabase/ssr` desde el inicio, para no reescribir los clientes al agregar auth.
- **Sí:** excluir `references/**` del lint. Son plantillas de referencia, no código de la app, y sus errores impedían que `npm run lint` pasara.
- **No:** `proxy.ts` todavía. Solo sirve para refrescar sesiones y aún no hay auth.
