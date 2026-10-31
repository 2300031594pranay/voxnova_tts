import { createFileRoute } from "@tanstack/react-router";
import { Mic2 } from "lucide-react";
import { VoicePanel } from "@/components/tespa/VoicePanel";

export const Route = createFileRoute("/voices")({
  head: () => ({
    meta: [
      { title: "My Voices — VOXNOVA" },
      { name: "description", content: "Upload or record your own voice and use it for speech generation in VOXNOVA." },
      { property: "og:title", content: "My Voices — VOXNOVA" },
      { property: "og:description", content: "Personal voice management with consent-first recording and upload." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Voices,
});

function Voices() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <header className="py-10">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
          <Mic2 className="h-3.5 w-3.5" /> Voice Studio
        </span>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">My <span className="text-gradient">Voices</span></h1>
        <p className="mt-2 max-w-lg text-muted-foreground">
          Choose the default studio voice, or add your own by uploading or recording a sample. Your voice is only used with your explicit consent.
        </p>
      </header>
      <VoicePanel />
    </div>
  );
}
