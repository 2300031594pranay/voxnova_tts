import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Contrast, Moon, Settings2, Sun, Type, Zap } from "lucide-react";
import { Panel } from "@/components/tespa/ui";
import { applyDisplaySettings, applyTheme, getDisplaySettings, getTheme, type DisplaySettings, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — VOXNOVA" },
      { name: "description", content: "Theme, text size, contrast and motion preferences for VOXNOVA." },
      { property: "og:title", content: "VOXNOVA Settings" },
      { property: "og:description", content: "Personalize theme, text size, contrast and motion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

function Settings() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [display, setDisplay] = useState<DisplaySettings>({ textScale: 1, highContrast: false, reduceMotion: false });

  useEffect(() => {
    setTheme(getTheme());
    setDisplay(getDisplaySettings());
  }, []);

  const pickTheme = (t: Theme) => {
    setTheme(t);
    applyTheme(t);
  };

  const updateDisplay = (patch: Partial<DisplaySettings>) => {
    const next = { ...display, ...patch };
    setDisplay(next);
    applyDisplaySettings(next);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <header className="py-10">
        <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
          <Settings2 className="h-3.5 w-3.5" /> Preferences
        </span>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Settings</h1>
        <p className="mt-2 max-w-lg text-muted-foreground">Saved on this device and applied instantly.</p>
      </header>

      <div className="space-y-6">
        <Panel title="Theme" icon={theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Theme">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t} role="radio" aria-checked={theme === t} onClick={() => pickTheme(t)}
                className={cn(
                  "rounded-xl border p-4 text-left text-sm transition-all",
                  theme === t ? "border-primary bg-secondary shadow-glow" : "bg-background/60 hover:bg-secondary",
                )}
              >
                <div className="flex items-center gap-2 font-semibold capitalize">
                  {t === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} {t}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {t === "dark" ? "Midnight navy studio (default)" : "Soft light for bright rooms"}
                </div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Text size" icon={<Type className="h-4 w-4" />}>
          <label className="block text-sm font-medium" htmlFor="text-scale">
            Interface text scale
          </label>
          <div className="mt-3 flex items-center gap-4">
            <span className="text-xs text-muted-foreground">A</span>
            <input
              id="text-scale" type="range" min={0.9} max={1.3} step={0.05} value={display.textScale}
              onChange={(e) => updateDisplay({ textScale: +e.target.value })}
              className="flex-1 accent-primary"
            />
            <span className="text-lg text-muted-foreground">A</span>
            <span className="w-12 text-right text-sm tabular-nums text-muted-foreground">{Math.round(display.textScale * 100)}%</span>
          </div>
        </Panel>

        <Panel title="Contrast & motion" icon={<Contrast className="h-4 w-4" />}>
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 rounded-xl border bg-background/60 p-4">
              <span>
                <span className="flex items-center gap-2 text-sm font-semibold"><Contrast className="h-4 w-4 text-primary" /> High contrast</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Stronger borders and text for easier reading.</span>
              </span>
              <input
                type="checkbox" checked={display.highContrast}
                onChange={(e) => updateDisplay({ highContrast: e.target.checked })}
                className="h-5 w-9 accent-primary" aria-label="High contrast"
              />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-xl border bg-background/60 p-4">
              <span>
                <span className="flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-primary" /> Reduce motion</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Turns off decorative animations. Your system's reduced-motion setting is always respected.</span>
              </span>
              <input
                type="checkbox" checked={display.reduceMotion}
                onChange={(e) => updateDisplay({ reduceMotion: e.target.checked })}
                className="h-5 w-9 accent-primary" aria-label="Reduce motion"
              />
            </label>
          </div>
        </Panel>
      </div>
    </div>
  );
}
