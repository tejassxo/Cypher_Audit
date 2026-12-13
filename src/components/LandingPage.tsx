import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Lock, Radar, ShieldCheck, Sparkles } from 'lucide-react';
import { HygieneAndResearch } from './HygieneAndResearch';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const heroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.landing-reveal',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'power3.out' }
      );
    }, heroRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      {/* Hero Section */}
      <section
        ref={heroRef}
        aria-label="About Cypher Check"
        className="glass-panel relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-14"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08), transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto flex max-w-2xl flex-col items-center">
          <div className="landing-reveal logo-frame mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-white/20 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.32),0_18px_45px_rgba(0,0,0,0.45)] sm:h-28 sm:w-28">
            <img
              src="/cypher-emblem.png"
              alt="Cypher Check Shield Logo"
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>

          <span className="landing-reveal status-pill mb-4">
            <Lock className="h-3 w-3 text-emerald-400" />
            <span className="text-neutral-200">100% Browser-Only · Zero Storage</span>
          </span>

          <h1 className="landing-reveal text-2xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            Find out if your password is safe—without ever sharing it.
          </h1>

          <p className="landing-reveal mt-4 max-w-xl text-base leading-relaxed text-neutral-400 sm:text-lg">
            Cypher Check checks your password right inside your device memory, spots easy-to-guess
            patterns, checks real public data leaks privately, and suggests stronger upgrades in
            seconds.
          </p>

          <div className="landing-reveal mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-7 py-3.5 font-sans text-sm font-semibold text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_10px_30px_rgba(0,0,0,0.5)] transition-all hover:scale-[1.02] hover:border-emerald-400/80 hover:bg-emerald-500/30 active:scale-[0.98] sm:text-base"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="landing-reveal mt-8 grid w-full max-w-xl gap-3 text-left sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-inset/70 px-3.5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>100% Private</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                Your real password never leaves this browser tab.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-inset/70 px-3.5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
                <Radar className="h-4 w-4" />
                <span>Real Leak Check</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                Checks only the first 5 scrambled characters against HIBP.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-inset/70 px-3.5 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4" />
                <span>Instant Upgrades</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                Gives you 3 safer versions to copy and test immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About / Tips Section */}
      <HygieneAndResearch />

      {/* Bottom CTA */}
      <div className="flex justify-center pb-2">
        <button
          type="button"
          onClick={onGetStarted}
          className="btn-liquid-glass rounded-full px-6 py-3 font-mono text-xs uppercase tracking-[0.12em] text-white"
        >
          <span>Open Password Checker</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
