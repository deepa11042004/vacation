"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Loader2, Save, CheckCircle, AlertCircle } from "lucide-react";

interface Series {
  prefix: string;
  start_number: number;
  next_number: number;
  padding: number;
  next: string;
}

const inp =
  "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white";

interface ParsedSeries { prefix: string; start_number: number; padding: number }

/**
 * Reads a series typed as one text, e.g. "INV-0001" or "MWV2026514": the digits at the end are the
 * counter (their length is the zero-padding), everything before them is the prefix.
 */
function parseSeries(text: string): ParsedSeries | { error: string } {
  const value = text.trim();
  const m = value.match(/^(.*?)(\d+)$/);
  if (!m) return { error: "End the series with a number, e.g. INV-0001." };
  const [, prefix, digits] = m;
  if (digits.length > 9) return { error: "The number at the end can have at most 9 digits." };
  if (prefix.length > 20) return { error: "The text before the number can be at most 20 characters." };
  if (!/^[A-Za-z0-9\-_/]*$/.test(prefix)) return { error: "Use only letters, numbers, - _ / in the series." };
  const start_number = Number(digits);
  if (start_number < 1) return { error: "The number at the end must be 1 or higher." };
  return { prefix, start_number, padding: digits.length };
}

const formatSeries = (p: ParsedSeries, offset = 0) => `${p.prefix}${String(p.start_number + offset).padStart(p.padding, "0")}`;

export default function SeriesSettingsForm({
  title,
  description,
  endpoint,
  prefixHelp,
  singleField = false,
}: {
  title: string;
  description: string;
  endpoint: string;
  prefixHelp: string;
  /** One text box (e.g. INV-0001) instead of separate prefix / start number / digits fields. */
  singleField?: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefix, setPrefix] = useState("");
  const [start, setStart] = useState("1");
  const [padding, setPadding] = useState("4");
  const [next, setNext] = useState("");
  const [seriesText, setSeriesText] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  function apply(s: Series) {
    setPrefix(s.prefix);
    setStart(String(s.start_number));
    setPadding(String(s.padding));
    setNext(s.next);
    setSeriesText(formatSeries({ prefix: s.prefix, start_number: s.start_number, padding: s.padding }));
  }

  useEffect(() => {
    api.get<{ data: Series }>(endpoint)
      .then(res => apply(res.data))
      .catch(e => setToast({ type: "error", msg: e?.message ?? "Failed to load settings." }))
      .finally(() => setLoading(false));
  }, [endpoint]);

  // Live example of the first number the series will produce
  const parsed = singleField ? parseSeries(seriesText) : null;
  const parseError = parsed && "error" in parsed ? parsed.error : "";
  const validSeries = parsed && !("error" in parsed) ? parsed : null;
  const example = singleField
    ? (validSeries ? formatSeries(validSeries) : "")
    : `${prefix}${String(Number(start) || 0).padStart(Number(padding) || 1, "0")}`;

  async function save() {
    setToast(null);
    if (singleField && !validSeries) {
      setToast({ type: "error", msg: parseError || "Enter a series such as INV-0001." });
      return;
    }
    setSaving(true);
    try {
      const body = singleField && validSeries
        ? { prefix: validSeries.prefix, start_number: validSeries.start_number, padding: validSeries.padding }
        : { prefix: prefix.trim(), start_number: Number(start), padding: Number(padding) };
      const res = await api.put<{ data: Series }>(endpoint, body);
      apply(res.data);
      setToast({ type: "success", msg: "Saved. New numbers will follow this series." });
    } catch (e: unknown) {
      setToast({ type: "error", msg: (e as { message?: string })?.message ?? "Failed to save." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-1">{description}</p>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 text-sm px-4 py-3 rounded-lg border ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          {toast.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        {singleField ? (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Invoice number series</label>
            <input
              className={`${inp} font-mono`}
              value={seriesText}
              maxLength={30}
              onChange={e => setSeriesText(e.target.value)}
              placeholder="e.g. INV-0001"
            />
            {parseError && seriesText.trim() && <p className="mt-1.5 text-xs text-red-600">{parseError}</p>}
          </div>
        ) : (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-3 sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Prefix</label>
            <input className={inp} value={prefix} maxLength={20} onChange={e => setPrefix(e.target.value)} placeholder="e.g. INV-" />
          </div>
          <div className="col-span-3 sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Start number</label>
            <input className={inp} type="number" min={1} value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <div className="col-span-3 sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Digits (zero padding)</label>
            <input className={inp} type="number" min={1} max={10} value={padding} onChange={e => setPadding(e.target.value)} />
          </div>
        </div>
        )}
        <p className="text-xs text-slate-500">{prefixHelp}</p>

        <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm space-y-1">
          <p>
            <span className="text-slate-500">Series starts at:</span>{" "}
            <span className="font-mono font-semibold text-slate-800">{example || "—"}</span>
            {singleField && validSeries && (
              <span className="text-slate-400"> then {formatSeries(validSeries, 1)}, {formatSeries(validSeries, 2)}, …</span>
            )}
          </p>
          <p>
            <span className="text-slate-500">Next number to be issued:</span>{" "}
            <span className="font-mono font-semibold text-blue-600">{next || "—"}</span>
          </p>
        </div>

        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Saving restarts the series at the start number. Numbers already in use are skipped automatically, so existing records are never duplicated.
        </p>

        <button
          onClick={save}
          disabled={saving || (singleField ? !validSeries : !Number(start) || Number(start) < 1)}
          className="flex items-center gap-2 bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving…" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
