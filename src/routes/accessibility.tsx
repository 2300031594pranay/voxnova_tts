import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility — VOXNOVA" },
      { name: "description", content: "How VOXNOVA supports keyboard users, screen readers and multilingual listeners." },
      { property: "og:title", content: "Accessibility at VOXNOVA" },
      { property: "og:description", content: "Keyboard support, screen-reader labels and multilingual speech for everyone." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Access,
});

const items = [
  ["Keyboard friendly", "Every control is reachable with Tab and shows a clear focus ring."],
  ["Screen-reader labels", "Buttons, sliders and status messages are labelled and announced."],
  ["Three languages", "Listen in English, Telugu or Hindi, whatever language you write in."],
  ["Adjustable text size", "Scale the interface text from Settings to what suits you."],
  ["High contrast", "A stronger-contrast mode is available in Settings for both themes."],
  ["Reduced motion", "Decorative animation stops when your system asks for it, or when you toggle it in Settings."],
];

function Access() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-4xl font-bold">Accessibility</h1>
      <p className="mt-4 text-lg text-muted-foreground">VOXNOVA is built so that everyone can hear the written word.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {items.map(([t, d]) => (
          <div key={t} className="glass-card p-5">
            <h2 className="font-semibold">{t}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
          </div>
        ))}
      </div>
      <Link to="/settings" className="mt-8 inline-flex items-center gap-2 rounded-xl border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary">
        Open display settings <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
