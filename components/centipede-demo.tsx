import React from "react";
import { CentipedeCursor } from "./ui/centipede-cursor";

/**
 * Full-screen dark-fantasy demo for the Interactive Skeletal Centipede Cursor.
 * Pure black (#000000) canvas showcasing the chalk-white skeletal centipede
 * and two independently orbiting deep crimson flowers.
 */
export function CentipedeDemo() {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-black px-6 text-center text-[#f5f2ed] selection:bg-[#b8001f] selection:text-white">
      <div className="pointer-events-none z-10 flex max-w-xl flex-col items-center gap-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#b8001f]">
          Personal Taste &mdash; v1
        </span>
        <h1 className="font-serif text-4xl font-semibold tracking-wider text-white sm:text-5xl">
          Skeletal Centipede
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-neutral-400">
          Move your cursor or drag on touch to stretch the static chalk-white centipede
          across the screen with a gradually shrinking tail. Two deep crimson flowers
          revolve continuously around its spine.
        </p>
      </div>

      <CentipedeCursor
        centipedeSrc="/assets/centipede-body-dark.png"
        flowerSrc="/assets/centipede-flower-hd.png"
        frameCols={6}
        frameRows={5}
        staticFrame={0}
        segmentCount={18}
        segmentLength={7.2}
        maxStretchFactor={2.6}
        tailShrinkRest={0.42}
        tailShrinkStretch={0.36}
        spriteWidth={92}
        mode="dark"
      />
    </div>
  );
}

export default CentipedeDemo;
