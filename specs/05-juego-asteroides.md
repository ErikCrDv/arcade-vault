# SPEC 05 — Primer juego real: Asteroides

> **Estado:** IMPLEMENTADO
> **Depende de:** SPEC 01, SPEC 04
> **Fecha:** 2026-12-15
> **Objetivo:** Portar a TypeScript el juego de `references/started-games/02-asteroids/` como una nueva entrada "ASTEROIDES" del catálogo, jugable de verdad en `/juegos/asteroides/jugar` dentro del marco CRT y con el HUD y el modal de fin de partida de la plataforma.

---

## Por qué existe esta spec

Hasta ahora `GamePlayer` solo simula una partida (la puntuación sube sola). Asteroids ya está hecho como canvas puro en `game.js` (510 líneas, sin dependencias). Esta spec lo adapta a la plataforma sin reescribir su lógica: lo convierte en un módulo con ciclo de vida (`mount` / `destroy`) que React controla, y deja que la plataforma dibuje el HUD y gestione pausa y fin de partida.

---

## Alcance

**Incluye:**

- Nueva entrada `asteroides` en `GAMES` (`lib/data.ts`): categoría `SHOOTER`, color `cyan`, cover `cover-asteroides`. Es la novena entrada; `rocas` no se toca.
- Port a TypeScript de `game.js` en `lib/games/asteroids/engine.ts`, conservando clases (`Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle`), constantes, físicas, colisiones, división de asteroides, power-ups, niveles y vidas con invencibilidad.
- API del motor: `createAsteroids(canvas, callbacks)` devuelve `{ start, pause, resume, restart, destroy }`. El motor no toca el DOM fuera del canvas ni los listeners de `window` tras `destroy()`.
- Componente cliente `components/games/asteroids-canvas.tsx` que monta el motor en un `<canvas width=800 height=600>` escalado por CSS al ancho del `crt-screen`, manteniendo 4:3.
- `GamePlayer` usa el motor real cuando `game.id === "asteroides"`; los otros 8 juegos siguen con la demo simulada.
- HUD de la plataforma alimentado por el motor: puntuación, vidas, nivel. Botones PAUSA/REANUDAR y FIN funcionan sobre el motor. Overlay "EN PAUSA" existente.
- Fin de partida: cuando las vidas llegan a 0 (o se pulsa FIN) se abre el modal "FIN DEL JUEGO" existente con la puntuación real y `saveScore` (localStorage). "JUGAR DE NUEVO" reinicia el motor.
- Estilos: `.cover-asteroides` y el estilo del canvas dentro de `.crt-screen` en `app/globals.css`.
- Controles: `←` `→` rotar, `↑` propulsar, `Espacio` disparar. Se hace `preventDefault` de esas teclas mientras el juego está montado, **excepto** cuando el foco está en un `input` (las iniciales del modal).

**Fuera de alcance (para specs futuras):**

- Guardar puntuaciones en Supabase, auth real y Salón de la Fama real. Se sigue usando `saveScore` de `lib/session.ts` (localStorage `av_scores`).
- Controles táctiles / botones en pantalla para móvil.
- Recolorear el juego a la paleta neón de la plataforma: se mantiene el dibujo vectorial del original.
- Sonido (el original no tiene).
- Convertir los otros 8 juegos a motores reales.
- Tests automatizados.
- Tecla de pausa (P/Esc); la pausa es solo con el botón del HUD.

---

## Modelo de datos

No hay persistencia nueva. Se introducen estos tipos:

```ts
// lib/games/asteroids/engine.ts
export type AsteroidsState = "playing" | "dead" | "gameover";

export type AsteroidsCallbacks = {
  onStats: (s: { score: number; lives: number; level: number }) => void; // solo cuando cambian
  onGameOver: (finalScore: number) => void;                               // una vez por partida
};

export type AsteroidsEngine = {
  start(): void;    // arranca el loop (rAF)
  pause(): void;
  resume(): void;
  restart(): void;  // initGame() + vuelve a notificar stats
  end(): void;      // fin forzado (botón FIN): emite onGameOver con la puntuación actual
  destroy(): void;  // cancela rAF y quita listeners de teclado
};

export function createAsteroids(
  canvas: HTMLCanvasElement,
  cb: AsteroidsCallbacks,
): AsteroidsEngine;
```

Entrada nueva en `GAMES` (valores de `best` y `plays` simulados, como el resto del catálogo):

```ts
{
  id: "asteroides",
  title: "ASTEROIDES",
  short: "Sobrevive al campo de asteroides y rómpelos en pedazos.",
  long: "…", // 2–3 frases: nave, rotar/propulsar/disparar, asteroides que se parten, power-ups
  cat: "SHOOTER",
  cover: "cover-asteroides",
  color: "cyan",
  best: 0,       // el "mejor" real llegará con la spec de puntuaciones
  plays: "0",
}
```

Puntos por tamaño (sin cambios respecto al original): grande 20, mediano 50, pequeño 100. Canvas fijo 800×600; `dt` limitado a 50 ms.

---

## Plan de implementación

Antes de escribir código, leer en `node_modules/next/dist/docs/01-app/` lo relativo a Client Components y `useEffect`/refs, y usar `/frontend-design` para el aspecto del cover y el canvas dentro del CRT.

1. **Catálogo.** Agregar la entrada `asteroides` a `GAMES` y `.cover-asteroides` en `app/globals.css` (misma estructura que `.cover-rocas`, distinto motivo/color). Actualizar los comentarios "Los 8 ids" de las dos páginas `[id]`. Verificación: `/juegos` lista 9 juegos y `/juegos/asteroides` muestra el detalle; `npm run build` pasa.
2. **Motor.** Crear `lib/games/asteroids/engine.ts` portando `game.js`: estado en el closure de `createAsteroids` (nada de globals de módulo), `keys`/`justPressed` y listeners propios registrados en `start()` y retirados en `destroy()`, HUD y overlay GAME OVER del canvas eliminados, reinicio con Espacio eliminado, `onStats` y `onGameOver` emitidos desde las mismas rutas que cambian `score`/`lives`/`level`/`state`. Verificación: `npm run lint` y `npx tsc --noEmit` pasan.
3. **Canvas.** Crear `components/games/asteroids-canvas.tsx` (`"use client"`): `useEffect` crea el motor, llama `start()` y en el cleanup `destroy()` (compatible con el doble montaje de StrictMode). Recibe `paused`, callbacks y una ref con `restart`/`end`. Estilo: `width: 100%`, `aspect-ratio: 4/3`, centrado en `.crt-screen`.
4. **GamePlayer.** En `components/game-player.tsx`, si `game.id === "asteroides"`: no arrancar el `setInterval` simulado, renderizar `<AsteroidsCanvas>` en lugar de `.game-arena`, poblar `score/lives/level` desde `onStats`, abrir el modal con `onGameOver`, conectar PAUSA/REANUDAR, FIN y "JUGAR DE NUEVO" al motor. Para los demás juegos el comportamiento no cambia. Verificación: los 8 juegos antiguos siguen con su demo.
5. **Teclado.** El `keydown` del motor ignora eventos cuyo `target` sea `input`/`textarea` y hace `preventDefault` en flechas y Espacio solo mientras el juego está activo (no pausado, sin modal). Verificación: escribir iniciales con espacios/flechas en el modal funciona y la página no hace scroll al jugar.
6. **Verificación final.** `npm run lint`, `npm run build` y prueba manual en navegador (ver criterios).

---

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/juegos` muestra 9 tarjetas; "ASTEROIDES" aparece con su cover y en el filtro `SHOOTER`; el contador "JUEGOS" del home muestra 9.
- [ ] En `/juegos/asteroides/jugar` el canvas se ve dentro del marco CRT, con proporción 4:3, sin deformarse al cambiar el ancho de la ventana.
- [ ] `←` `→` rotan la nave, `↑` propulsa y `Espacio` dispara; la página no hace scroll con esas teclas.
- [ ] Un asteroide grande destruido suma 20, uno mediano 50 y uno pequeño 100, y el HUD de la plataforma lo refleja; los grandes se parten en medianos y estos en pequeños.
- [ ] Chocar con un asteroide resta una vida en el HUD, la nave reaparece con invencibilidad parpadeante y al quedar sin vidas se abre el modal "FIN DEL JUEGO" con la puntuación real.
- [ ] Limpiar todos los asteroides sube el nivel en el HUD y genera una nueva oleada.
- [ ] PAUSA congela el juego (asteroides, balas y temporizadores) y muestra "EN PAUSA"; REANUDAR continúa donde estaba.
- [ ] FIN abre el modal con la puntuación actual. "GUARDAR PUNTUACIÓN" agrega una entrada con `game: "asteroides"` a `av_scores`. En el campo de iniciales se pueden escribir espacios y mover el cursor con flechas sin afectar al juego.
- [ ] "JUGAR DE NUEVO" empieza una partida desde cero (puntos 0, 3 vidas, nivel 1) sin duplicar el loop ni los listeners.
- [ ] Al salir de la página (SALIR o navegación) el motor se destruye: no quedan listeners de teclado ni `requestAnimationFrame` activos (comprobable volviendo a entrar y viendo que la velocidad del juego es normal).
- [ ] Los otros 8 juegos siguen mostrando la demo simulada sin cambios.

---

## Decisiones

- **Sí:** port a TypeScript con `mount/destroy` en lugar de iframe o JS copiado. Permite que la plataforma controle pausa, HUD y guardado, y evita fugas de listeners al navegar entre páginas.
- **Sí:** entrada nueva `asteroides` en vez de reutilizar `rocas`. Decisión del usuario; `rocas` queda como entrada del catálogo sin motor, descrita con OVNIs que este juego no tiene.
- **Sí:** HUD y modal de fin de la plataforma. El canvas solo dibuja el mundo; así Asteroides se comporta como el resto de juegos y el futuro guardado en Supabase solo toca `GamePlayer`.
- **Sí:** conservar los power-ups del original aunque su README no los mencione. Están en `game.js` y forman parte del juego.
- **Sí:** estado del motor en un closure, no en globals de módulo, para soportar el doble montaje de React StrictMode y varios reinicios.
- **No:** Supabase, táctil, recolorear a neón y sonido. Cada uno es una spec propia; mezclarlos con el port dificultaría verificar que el juego se porta fiel.
- **No:** abstraer una interfaz genérica de motor para todos los juegos todavía. Con un solo juego real sería especulativo; se generaliza cuando se porte el segundo (Tetris o Arkanoid ya están en `references/started-games/`).

---

## Riesgos identificados

- **Doble montaje en desarrollo (StrictMode):** si `destroy()` no limpia bien rAF y listeners, el juego va al doble de velocidad. Cubierto por el criterio de destrucción y el closure del motor.
- **Conflicto de teclado con el modal:** el `preventDefault` de Espacio rompería el campo de iniciales. Se mitiga ignorando eventos con `target` en inputs y desactivando el control mientras el modal está abierto.
- **Pausa y `dt`:** al reanudar, el primer frame puede traer un `dt` enorme. El motor reinicia `lastTime` en `resume()` además del tope de 50 ms.
- **Cover y datos simulados:** `best: 0` y `plays: "0"` pueden verse raros junto al resto del catálogo; se reemplazan con datos reales en la spec de puntuaciones.
