"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import {
  createAsteroids,
  type AsteroidsCallbacks,
  type AsteroidsEngine,
} from "@/lib/games/asteroids/engine";

export type AsteroidsHandle = Pick<AsteroidsEngine, "restart" | "end">;

type Props = AsteroidsCallbacks & {
  paused: boolean;
  handle?: Ref<AsteroidsHandle>;
};

/**
 * Monta el motor de Asteroides en un canvas de 800×600 que se escala por CSS
 * (4:3) al tamaño de `.crt-screen`. El motor se crea al montar y se destruye al
 * desmontar, por lo que es seguro con el doble montaje de StrictMode.
 */
export function AsteroidsCanvas({ paused, handle, onStats, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AsteroidsEngine | null>(null);
  // Los callbacks cambian en cada render del padre; el motor llama siempre a los últimos.
  const cbRef = useRef({ onStats, onGameOver });

  useEffect(() => {
    cbRef.current = { onStats, onGameOver };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createAsteroids(canvas, {
      onStats: (s) => cbRef.current.onStats(s),
      onGameOver: (score) => cbRef.current.onGameOver(score),
    });
    engineRef.current = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (paused) engine.pause();
    else engine.resume();
  }, [paused]);

  useImperativeHandle(
    handle,
    () => ({
      restart: () => engineRef.current?.restart(),
      end: () => engineRef.current?.end(),
    }),
    [],
  );

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={800}
      height={600}
      aria-label="Asteroides: campo de juego"
    />
  );
}
