import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Clock3, History, Loader2, Trash2, Volume2 } from "lucide-react";
import { EmptyState } from "@/components/voxnova/EmptyState";
import { api, isBackendConfigured, type HistoryItem } from "@/lib/api";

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
  const [records, setRecords] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);

  const refresh = useCallback(async () => {
    if (!isBackendConfigured()) {
      setError("Connect the FastAPI backend to load saved speech history.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      setRecords(await api.getHistory());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load speech history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onHistoryUpdated = () => void refresh();
    window.addEventListener("voxnova:history-updated", onHistoryUpdated);
    return () => window.removeEventListener("voxnova:history-updated", onHistoryUpdated);
  }, [refresh]);

  const deleteRecord = async (id: number) => {
    setDeletingId(id);
    setError("");
    try {
      await api.deleteHistory(id);
      setRecords((current) => current.filter((record) => record.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't delete this history record.");
    } finally {
      setDeletingId(null);
    }
  };

  const clearAll = async () => {
    if (!window.confirm("Clear all speech history? This cannot be undone.")) return;
    setClearing(true);
    setError("");
    try {
      await api.clearHistory();
      setRecords([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't clear speech history.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 py-10">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
            <History className="h-3.5 w-3.5" /> Library
          </span>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Speech <span className="text-gradient">History</span></h1>
          <p className="mt-2 max-w-lg text-muted-foreground">
            Your generated speech, with the original text, language, emotion and voice.
          </p>
        </div>
        {records.length > 0 && (
          <button type="button" onClick={() => void clearAll()} disabled={clearing}
            className="inline-flex items-center gap-2 rounded-xl border border-destructive/40 px-3 py-2 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">
            {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Clear history
          </button>
        )}
      </header>

      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>
          {isBackendConfigured() && (
            <button type="button" onClick={() => void refresh()} className="font-semibold underline underline-offset-2">Try again</button>
          )}
        </div>
      )}

      {loading ? (
        <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />Loading speech history…
        </div>
      ) : records.length === 0 && !error ? (
        <EmptyState
          icon={<Volume2 className="h-5 w-5" />}
          title="No speech history yet"
          description="Successful generations from the connected Studio will be saved here automatically."
          action={
            <Link to="/studio" className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow hover:brightness-110">
              Generate speech now
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {records.map((record) => (
            <li key={record.id} className="glass-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6">{record.input_text}</p>
                <button type="button" onClick={() => void deleteRecord(record.id)} disabled={deletingId === record.id}
                  aria-label={`Delete speech record ${record.id}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-muted-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
                  {deletingId === record.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <div><dt className="sr-only">Language</dt><dd><span className="font-semibold text-foreground">Language:</span> {record.language}</dd></div>
                <div><dt className="sr-only">Emotion</dt><dd><span className="font-semibold text-foreground">Emotion:</span> {record.emotion || "—"}</dd></div>
                <div><dt className="sr-only">Voice</dt><dd><span className="font-semibold text-foreground">Voice:</span> {record.voice}</dd></div>
                <div className="inline-flex items-center gap-1"><dt className="sr-only">Created</dt><dd><Clock3 className="mr-1 inline h-3.5 w-3.5" />{new Date(record.created_at).toLocaleString()}</dd></div>
              </dl>
              {record.translated_text && (
                <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Translation:</span> {record.translated_text}
                </p>
              )}
              {record.audio_url && (
                <audio controls preload="none" src={api.historyAudioUrl(record.audio_url)} className="mt-4 w-full" aria-label={`Play generated speech ${record.id}`} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
