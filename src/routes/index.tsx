import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Accessibility, ArrowRight, AudioLines, FileText, History, Mic2, Sparkles, UserRound, Volume2 } from "lucide-react";
import { SignalCanvas } from "@/components/voxnova/SignalCanvas";
import { Reveal } from "@/components/voxnova/MotionSystem";
import { Button } from "@/components/ui/button";
import { LiquidGlass } from "@/components/ui/liquid-glass";
import { EmptyState } from "@/components/voxnova/EmptyState";
import { getVoiceChoice, type VoiceChoice } from "@/lib/theme";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VOXNOVA — Next-Generation Intelligent Speech System" },
      { name: "description", content: "VOXNOVA, the Voice Experience and Language Intelligence Assistant, transforms text into expressive multilingual speech in English, Telugu and Hindi." },
      { property: "og:title", content: "VOXNOVA — Give Your Words a Voice" },
      { property: "og:description", content: "AI-powered expressive multilingual text-to-speech for enhanced digital accessibility." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const LANGUAGES = [
  { name: "English", native: "English", sample: "Give your words a voice." },
  { name: "Telugu", native: "తెలుగు", sample: "మీ మాటలకు స్వరం ఇవ్వండి." },
  { name: "Hindi", native: "हिन्दी", sample: "अपने शब्दों को आवाज़ दें।" },
];

const QUICK_NAV = [
  { to: "/voices", icon: Mic2, title: "My Voices", desc: "Upload or record your own voice." },
  { to: "/documents", icon: FileText, title: "Documents", desc: "Read long documents aloud, paragraph by paragraph." },
  { to: "/accessibility", icon: Accessibility, title: "Accessibility", desc: "Text size, contrast and motion settings." },
] as const;

function Dashboard() {
  const [voice, setVoice] = useState<VoiceChoice>({ mode: "default" });
  useEffect(() => setVoice(getVoiceChoice()), []);

  return (
    <div className="dashboard-liquid w-full min-w-0 px-4 pb-16 sm:px-6">
      <section className="dashboard-hero relative">
        <LiquidGlass radius={0} scale={12} aberration={1} bevelDepth={12} frost={0.4} tint={0.02}
          aria-hidden className="dashboard-liquid-hero pointer-events-none absolute inset-0" />
        <div className="dashboard-hero-copy relative z-10 min-w-0">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5 shrink-0" /> Next-Generation Intelligent Speech System
          </span>
          <p className="mt-5 font-display text-lg font-bold text-primary">VOXNOVA</p>
          <h1 className="dashboard-headline mt-3 font-bold leading-tight">
            <Reveal delay={0.1}>Your Words.</Reveal>
            <Reveal delay={0.22}>Your Voice.</Reveal>
            <Reveal delay={0.34}><span className="animated-gradient-text text-gradient">Your Expression.</span></Reveal>
          </h1>
          <p className="mt-4 max-w-lg text-lg text-muted-foreground">
            VOXNOVA — Voice Experience and Language Intelligence Assistant. Expressive multilingual speech with intelligent translation and personalized voices.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="dashboard-glass-cta h-auto bg-gradient-primary px-5 py-3 shadow-glow"><Link
              to="/studio"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:brightness-110"
            >
              <Volume2 className="h-4 w-4" /> Open Speech Studio
            </Link></Button>
            <Button asChild variant="outline" className="dashboard-glass-cta h-auto px-5 py-3"><Link to="/about">
              How it works <ArrowRight className="h-4 w-4" />
            </Link></Button>
          </div>
        </div>
        <div className="dashboard-hero-wave relative z-10 min-w-0" aria-hidden="true">
          <SignalCanvas className="hero-signal pointer-events-none h-full w-full" />
          <LiquidGlass radius={18} scale={20} aberration={2} bevelDepth={12} frost={0.5} tint={0.1}
            className="dashboard-floating-glass dashboard-floating-glass-one pointer-events-none absolute" >
            <AudioLines className="h-6 w-6 text-cyan" />
          </LiquidGlass>
          <LiquidGlass radius={16} scale={18} aberration={2} bevelDepth={10} frost={0.5} tint={0.1}
            className="dashboard-floating-glass dashboard-floating-glass-two pointer-events-none absolute" >
            <Mic2 className="h-5 w-5 text-primary" />
          </LiquidGlass>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Dashboard overview">
        <LiquidGlass radius={20} scale={22} aberration={2} bevelDepth={16} frost={0.8} tint={0.12} className="dashboard-liquid-card p-5 lg:col-span-2">
          <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <h2 className="flex min-w-0 items-center gap-2 text-base font-semibold">
              <History className="h-4 w-4 shrink-0 text-primary" /> Recent generations
            </h2>
            <Link to="/history" className="shrink-0 text-xs font-semibold text-primary hover:underline">View all</Link>
          </div>
          <EmptyState
            className="dashboard-empty border-0 px-0 py-6"
            icon={<AudioLines className="h-5 w-5" />}
            title="No generations yet"
            description="Speech you create in the Studio will appear here once history storage is connected."
            action={
              <Link to="/studio" className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow hover:brightness-110">
                Create your first speech
              </Link>
            }
          />
        </LiquidGlass>

        <LiquidGlass radius={20} scale={22} aberration={2} bevelDepth={16} frost={0.8} tint={0.12} className="dashboard-liquid-card p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <UserRound className="h-4 w-4 text-primary" /> Favorite voice
          </h2>
          <p className="mt-3 font-display text-lg font-semibold">
            {voice.mode === "personal" && voice.name ? voice.name : "Default studio voice"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {voice.mode === "personal" ? "Your personal voice is active." : "Natural studio voice is active."}
          </p>
          <Link to="/voices" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            Manage voices <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </LiquidGlass>

        {LANGUAGES.map((l) => (
          <div key={l.name} className="glass-card p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold">{l.name}</h2>
              <span className="text-sm text-muted-foreground">{l.native}</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">“{l.sample}”</p>
          </div>
        ))}
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-3" aria-label="Quick navigation">
        {QUICK_NAV.map((n) => (
          <Link key={n.to} to={n.to} className="glass-card group p-5 transition hover:shadow-glow">
            <n.icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 flex items-center gap-1.5 text-base font-semibold">
              {n.title}
              <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{n.desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
