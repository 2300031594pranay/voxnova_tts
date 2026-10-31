import { createFileRoute, Link } from "@tanstack/react-router";
import { History, Volume2 } from "lucide-react";
import { EmptyState } from "@/components/voxnova/EmptyState";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Speech History — VOXNOVA" },
      { name: "description", content: "Replay, download and manage your past VOXNOVA speech generations." },
      { property: "og:title", content: "Speech History — VOXNOVA" },
      { property: "og:description", content: "Your past speech generations, ready to replay and download." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
      <header className="py-10">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
          <History className="h-3.5 w-3.5" /> Library
        </span>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Speech <span className="text-gradient">History</span></h1>
        <p className="mt-2 max-w-lg text-muted-foreground">
          Every generation with its text, translation, language, emotion and voice — ready to replay or download.
        </p>
      </header>
      <EmptyState
        icon={<Volume2 className="h-5 w-5" />}
        title="No speech history yet"
        description="History storage isn't connected yet. Once it is, everything you generate in the Studio will be saved here automatically — nothing is invented or placeholder."
        action={
          <Link to="/studio" className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow hover:brightness-110">
            Generate speech now
          </Link>
        }
      />
    </div>
  );
}
