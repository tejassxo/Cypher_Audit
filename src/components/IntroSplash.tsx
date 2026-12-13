import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface IntroSplashProps {
  onComplete: () => void;
}

// Carefully traced to hug only the wide-brim hat + antenna tip (leaves shield & eyes untouched)
const HAT_CLIP_PATH =
  'polygon(8% 28.5%, 24% 25.5%, 33.5% 23.5%, 34.5% 2.5%, 36.8% 2.5%, 37.8% 21%, 41% 14%, 50% 10%, 58.5% 13.5%, 61.5% 23%, 76% 26%, 91% 28.5%, 70% 33%, 50% 36.8%, 30% 33%)';

// Complementary mask for everything below the hat brim (shield, eyes, collar, inner eye badge)
const BODY_CLIP_PATH =
  'polygon(0% 28.5%, 30% 33%, 50% 36.8%, 70% 33%, 100% 28.5%, 100% 100%, 0% 100%)';

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);
  const hatLayerRef = useRef<HTMLDivElement | null>(null);
  const bodyLayerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      finish();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: finish,
      });

      gsap.set(emblemRef.current, { opacity: 0, scale: 0.92 });
      gsap.set(hatLayerRef.current, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        opacity: 1,
        force3D: true,
      });
      gsap.set(bodyLayerRef.current, { y: 0, opacity: 1, force3D: true });
      gsap.set(titleRef.current, { y: 12, opacity: 0, force3D: true });

      // 0.00s - 0.45s: Clean scale/fade-in of the unified logo
      tl.to(
        emblemRef.current,
        {
          opacity: 1,
          scale: 1,
          duration: 0.45,
          ease: 'power3.out',
        },
        0
      )
        // 0.45s - 1.30s: Only the hat lifts off, tilts back smoothly, and flies away
        .to(
          hatLayerRef.current,
          {
            y: -145,
            x: 95,
            rotation: 24,
            scale: 0.86,
            opacity: 0,
            duration: 0.85,
            ease: 'power2.in',
          },
          0.45
        )
        // Tiny responsive recoil on the shield underneath as the cap lifts off
        .to(
          bodyLayerRef.current,
          {
            y: -3,
            duration: 0.22,
            ease: 'power2.out',
          },
          0.48
        )
        .to(
          bodyLayerRef.current,
          {
            y: 0,
            duration: 0.36,
            ease: 'power2.inOut',
          },
          0.7
        )
        // 1.00s - 1.48s: Wordmark reveals cleanly underneath
        .to(
          titleRef.current,
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            ease: 'power3.out',
          },
          1.0
        )
        // 1.55s - 2.00s: Entire splash dissolves cleanly into the Get Started page
        .to(
          rootRef.current,
          {
            opacity: 0,
            duration: 0.45,
            ease: 'power2.inOut',
            pointerEvents: 'none',
          },
          1.55
        );
    }, rootRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Opening Cypher Check"
      className="intro-splash-root fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] px-6 select-none"
    >
      {/* Subtle monochrome edge spotlight centered behind the logo */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 46%, rgba(255,255,255,0.035) 0%, rgba(0,0,0,0) 48%)',
        }}
        aria-hidden="true"
      />

      {/* Skip button */}
      <button
        type="button"
        onClick={finish}
        className="btn-liquid-glass absolute right-5 top-5 rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-300"
      >
        Skip
      </button>

      {/* Seamless pure-black logo stage (no visible square border) */}
      <div className="relative flex flex-col items-center">
        <div
          ref={emblemRef}
          className="relative h-44 w-44 sm:h-56 sm:w-56 md:h-64 md:w-64 [@media(max-height:500px)]:h-32 [@media(max-height:500px)]:w-32"
          aria-hidden="true"
        >
          {/* Solid lower shield/mask/eye layer blending seamlessly into pure black */}
          <div
            ref={bodyLayerRef}
            className="absolute inset-0 will-change-transform mix-blend-lighten"
            style={{ clipPath: BODY_CLIP_PATH }}
          >
            <img
              src="/cypher-emblem.png"
              alt=""
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>

          {/* Flying hat / cap layer (pure GPU transform + lighten blend = zero flying black box) */}
          <div
            ref={hatLayerRef}
            className="absolute inset-0 will-change-transform mix-blend-lighten"
            style={{
              clipPath: HAT_CLIP_PATH,
              transformOrigin: '49% 30%',
            }}
          >
            <img
              src="/cypher-emblem-transparent.png"
              alt=""
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>
        </div>

        {/* Wordmark reveal */}
        <div ref={titleRef} className="mt-4 flex flex-col items-center text-center">
          <span className="font-sans text-2xl font-semibold tracking-[0.28em] text-white sm:text-3xl">
            Cypher Check
          </span>
          <span className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-400">
            Private Password Checker
          </span>
        </div>
      </div>
    </div>
  );
}
