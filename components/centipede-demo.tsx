import React, { useState } from "react";
import { CentipedeCursor } from "./ui/centipede-cursor";

/**
 * Full-screen TubesCursor-inspired demo for the Straight Elastic Centipede Cursor.
 * Click anywhere to toggle between Dark (chalk-white bone) and Light (sumi-ink black).
 */
export function CentipedeDemo() {
  const [mode, setMode] = useState<"dark" | "light">("dark");
  const isLight = mode === "light";

  return (
    <div
      onClick={() => setMode((m) => (m === "dark" ? "light" : "dark"))}
      className={`relative flex min-h-screen w-full cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center transition-colors duration-300 ${
        isLight
          ? "bg-white text-[#111014] selection:bg-[#111014] selection:text-white"
          : "bg-black text-[#f5f2ed] selection:bg-[#b8001f] selection:text-white"
      }`}
    >
      <div className="pointer-events-none z-10 flex max-w-xl flex-col items-center gap-3">
        <h1 className="m-0 select-none text-5xl font-bold uppercase tracking-wider sm:text-7xl">
          Centipede
        </h1>
        <h2 className="m-0 select-none text-3xl font-medium uppercase tracking-[0.2em] text-[#b8001f] sm:text-5xl">
          Cursor
        </h2>
        <p
          className={`m-0 mt-2 max-w-md select-none text-sm leading-relaxed ${
            isLight ? "text-neutral-600" : "text-neutral-400"
          }`}
        >
          Click anywhere to switch Light / Dark ink mode. The dead-straight
          centipede IS the cursor — stretching elastically behind your path with
          a shrinking tail and flowing ink trail.
        </p>
      </div>

      <CentipedeCursor
        centipedeSrc="/assets/centipede-straight-dark.png"
        centipedeLightSrc="/assets/centipede-straight-light.png"
        flowerSrc="/assets/centipede-flower-hd.png"
        segmentCount={44}
        segmentLength={3.9}
        spriteWidth={50}
        headFollowRate={30}
        tailFollowMinRatio={0.22}
        tailShrinkRest={0.28}
        tailShrinkStretch={0.62}
        trailMaxPoints={46}
        mode={mode}
      />
    </div>
  );
}

export default CentipedeDemo;
