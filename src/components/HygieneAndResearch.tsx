import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Binary,
  FileSpreadsheet,
  KeyRound,
  RefreshCw,
  ShieldOff,
  Smartphone,
  TrendingUp,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface ResearchCard {
  id: string;
  tag: string;
  title: string;
  metric: string;
  metricLabel: string;
  body: string;
  span: string;
  icon: typeof Binary;
}

const RESEARCH_CARDS: ResearchCard[] = [
  {
    id: 'leetspeak',
    tag: 'COMMON TRICK',
    title: "Swapping Letters for Symbols Doesn't Fool Hackers",
    metric: 'INSTANT',
    metricLabel: 'Computers undo swaps automatically',
    body: 'Writing P@ssw0rd instead of password feels clever, but guessing programs automatically swap @ back to a, 3 to e, 0 to o, and $ to s. Real safety comes from length and randomness, not predictable swaps.',
    span: 'lg:col-span-7',
    icon: Binary,
  },
  {
    id: 'exponential-length',
    tag: 'LENGTH MATTERS',
    title: 'Why 14+ Characters Makes a Huge Difference',
    metric: '14+ CHARS',
    metricLabel: 'Exponentially harder to guess',
    body: 'Every extra character multiplies how many guesses a hacker has to try. Jumping from 8 characters to 14 turns a password cracked in seconds into one that could take lifetimes.',
    span: 'lg:col-span-5',
    icon: TrendingUp,
  },
  {
    id: 'passphrase-vs-complex',
    tag: 'SMARTER HABIT',
    title: 'Long Word Chains Beat Short Tricky Passwords',
    metric: '4–5 WORDS',
    metricLabel: 'Easy to remember, hard to crack',
    body: 'Four random words joined with dashes—like river-lamp-cloud-stone—are far easier for you to remember AND much harder for computers to crack than a short messy password like Tr0ub4dor&3.',
    span: 'lg:col-span-6',
    icon: KeyRound,
  },
  {
    id: 'credential-reuse',
    tag: 'BIGGEST MISTAKE',
    title: 'Never Reuse the Same Password',
    metric: '1 LEAK',
    metricLabel: 'Can unlock every account',
    body: 'If one website suffers a data breach, automated bots immediately try that exact email and password on your banking, email, and social accounts. Give every important account its own password.',
    span: 'lg:col-span-6',
    icon: RefreshCw,
  },
  {
    id: 'storage-notes',
    tag: 'PHONE SAFETY',
    title: "Don't Keep Passwords in Phone Notes",
    metric: 'UNSAFE',
    metricLabel: 'Stored as plain readable text',
    body: 'Regular note apps do not lock your passwords properly and often sync them unprotected across backups and shared devices. Use a dedicated password manager app instead.',
    span: 'lg:col-span-4',
    icon: Smartphone,
  },
  {
    id: 'storage-sheets',
    tag: 'SHARING RISK',
    title: 'Avoid Saving Passwords in Spreadsheets',
    metric: 'EXPOSED',
    metricLabel: 'Old edits & links leak data',
    body: 'Online spreadsheets save edit history and can easily be shared by mistake. Even after you delete a password from a cell, old versions can still reveal it.',
    span: 'lg:col-span-4',
    icon: FileSpreadsheet,
  },
  {
    id: 'storage-kdf',
    tag: 'BEHIND THE SCENES',
    title: 'How Websites Store Your Password Matters',
    metric: '100M×',
    metricLabel: 'Slower to crack on modern sites',
    body: 'Older systems check guesses billions of times per second. Modern security intentionally slows hackers down by making every guess take extra time and computer memory.',
    span: 'lg:col-span-4',
    icon: ShieldOff,
  },
];

export function HygieneAndResearch() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.research-bento-card');
      gsap.fromTo(
        cards,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Simple Password Tips and Mistakes to Avoid"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <span className="font-sans text-xs font-semibold uppercase tracking-wide text-neutral-400">
            How to Stay Safe
          </span>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Simple Password Tips &amp; Mistakes to Avoid
          </h2>
        </div>
        <span className="font-sans text-xs font-medium text-neutral-400">
          7 Quick Tips
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {RESEARCH_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              className={`research-bento-card glass-panel-subtle flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-white/25 ${card.span}`}
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-semibold uppercase tracking-wide text-neutral-400">
                    {card.tag}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-neutral-200">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </div>

                <h3 className="text-lg font-semibold leading-snug text-white">{card.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-400">
                  {card.body}
                </p>
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-3 border-t border-white/[0.07] pt-3.5">
                <span className="shrink-0 whitespace-nowrap font-mono text-sm font-semibold text-white">
                  {card.metric}
                </span>
                <span className="text-right font-sans text-xs text-neutral-400">
                  {card.metricLabel}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
