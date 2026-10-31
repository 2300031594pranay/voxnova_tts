import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/tespa/SiteHeader";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About VOXNOVA — Next-Generation Intelligent Speech System" },
      { name: "description", content: "VOXNOVA (Voice Experience and Language Intelligence Assistant) brings expressive, emotion-aware multilingual speech to English, Telugu and Hindi." },
      { property: "og:title", content: "About VOXNOVA" },
      { property: "og:description", content: "The story and pipeline behind VOXNOVA's expressive multilingual text-to-speech." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

const steps = ["Detect input language", "Translate meaningfully", "Detect emotion", "Shape expressive prosody", "Apply your chosen voice", "Generate speech"];

function About() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-4xl font-bold">About <span className="text-gradient">VOXNOVA</span></h1>
        <p className="mt-4 text-lg text-muted-foreground">
          VOXNOVA — Voice Experience and Language Intelligence Assistant. A Next-Generation Intelligent Speech System for enhanced digital accessibility.
        </p>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2">
          {steps.map((s, i) => (
            <li key={s} className="glass-card flex items-center gap-3 p-4">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-primary font-display text-sm font-bold text-primary-foreground">{i + 1}</span>
              <span className="font-medium">{s}</span>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
