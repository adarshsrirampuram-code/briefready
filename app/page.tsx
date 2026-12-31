"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  FileText,
  ListChecks,
  MessageSquare,
  Plus,
  Trash2,
  Download,
  RotateCcw,
} from "lucide-react";
import type { BriefAnalysis } from "@/lib/schema";

const SAMPLE_REQUESTS = [
  {
    label: "Vague Website Request",
    text: "Hi! We need you to build a modern, clean website for our bakery quickly. It should look user-friendly and have a contact form. Let us know when you can start ASAP.",
  },
  {
    label: "Partial E-Commerce Brief",
    text: "Looking for a simple e-commerce store with checkout and an admin panel. Budget is around ₹45,000 and we want to launch by next month. We will provide product photos.",
  },
  {
    label: "Messy WhatsApp Message",
    text: "Hey bro need a portfolio landing page + booking system for my studio. Keep it affordable and fast, nothing too complicated.",
  },
];

function redactPII(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/(\+?\d[\d\s-]{8,}\d)/g, "[REDACTED_PHONE]");
}

export default function BriefReadyPage() {
  const [input, setInput] = useState(SAMPLE_REQUESTS[0].text);
  const [maskPII, setMaskPII] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<"analysis" | "brief" | "questions">("analysis");
  const [statusFilter, setStatusFilter] = useState<"All" | "Confirmed" | "Unclear" | "Missing">("All");
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [copiedKey , setCopiedKey] = useState<string | null>(null);
  const [newChecklistText, setNewChecklistText] = useState("");

  const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;

 const handleCopyQuestions = async () => {
    const list = analysis?.clientQuestions ?? [];
    if (list.length === 0) return;

    const formatted = [
      "Hi! Thanks for sharing the project details. To finalize the scope and get started, could you clarify a few quick points?",
      "",
      ...list.map((q: { question: string }, idx: number) => `${idx + 1}. ${q.question}`),
      "",
      "Once we confirm these, I'll send over the updated brief."
    ].join("\n");

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedKey("client-questions");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error("Failed to copy questions:", err);
    }
  };    async function handleAnalyze() {
    if (!input.trim()) {
      setError("Please paste a client project request before analyzing.");
      return;
    }
    setLoading(true);
    setError(null);
    setActiveQuote(null);
    try {
      const payloadText = maskPII ? redactPII(input) : input;
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: payloadText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Analysis failed. Please try again.");
        return;
      }
      setAnalysis(data);
      setStatusFilter("All");
      setActiveTab("analysis");
    } catch {
      setError("Network error: could not reach the analyzer. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setInput("");
    setAnalysis(null);
    setError(null);
    setActiveQuote(null);
    setStatusFilter("All");
  }

  async function copyToClipboard(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setError("Clipboard access was blocked. Please select and copy the text manually.");
    }
  }

  function buildBriefText(): string {
    if (!analysis) return "";
    const fields = analysis.briefFields
      .map((f) => `- **${f.label}:** ${f.value}`)
      .join("\n");
    const checks = analysis.checklist
      .map((c) => `- [${c.checked ? "x" : " "}] ${c.text}`)
      .join("\n");
    return `# Project Brief (Draft)\n\n${fields}\n\n## Deliverables Checklist\n${checks}`;
  }

  function downloadBriefMarkdown() {
    if (!analysis) return;
    const blob = new Blob([buildBriefText()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "briefready-draft.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function buildQuestionsText(): string {
    if (!analysis) return "";
    const qs = analysis.clientQuestions
      .map((q, idx) => `${idx + 1}. [${q.priority}] ${q.question}`)
      .join("\n");
    return `Hi! Thanks for sharing the project details. Before we begin, could you clarify a few quick points so we're 100% aligned?\n\n${qs}\n\nOnce confirmed, I'll finalize the brief and get started!`;
  }

  function addChecklistItem() {
    if (!analysis || !newChecklistText.trim()) return;
    setAnalysis({
      ...analysis,
      checklist: [
        ...analysis.checklist,
        {
          id: `chk-${Date.now()}`,
          text: newChecklistText.trim(),
          confirmed: true,
          checked: false,
        },
      ],
    });
    setNewChecklistText("");
  }

  function renderHighlightedOriginal() {
    const displayText = maskPII ? redactPII(input) : input;
    if (!activeQuote) {
      return <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">{displayText}</p>;
    }

    const idx = displayText.toLowerCase().indexOf(activeQuote.toLowerCase());
    if (idx === -1) {
      return <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">{displayText}</p>;
    }

    const before = displayText.slice(0, idx);
    const match = displayText.slice(idx, idx + activeQuote.length);
    const after = displayText.slice(idx + activeQuote.length);

    return (
      <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
        {before}
        <mark className="bg-amber-200 text-slate-900 px-1 rounded font-medium">
          {match}
        </mark>
        {after}
      </p>
    );
  }

  const confirmedCount = analysis?.items.filter((i) => i.status === "Confirmed").length ?? 0;
  const unclearCount = analysis?.items.filter((i) => i.status === "Unclear").length ?? 0;
  const missingCount = analysis?.items.filter((i) => i.status === "Missing").length ?? 0;

  const filteredItems = analysis
    ? statusFilter === "All"
      ? analysis.items
      : analysis.items.filter((i) => i.status === statusFilter)
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
              B
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">BriefReady</h1>
              <p className="text-xs text-slate-500">
                Turn vague requests into verified briefs — zero invented assumptions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500 font-medium">Try sample:</span>
            {SAMPLE_REQUESTS.map((s) => (
              <button
                key={s.label}
                onClick={() => {
                  setInput(s.text);
                  setAnalysis(null);
                  setError(null);
                }}
                className="text-xs px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 transition"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-800">
                1. Paste Client Project Request
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={maskPII}
                  onChange={(e) => setMaskPII(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Mask PII
              </label>
            </div>

            <textarea
              rows={6}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Paste a messy WhatsApp message, Slack thread, or client email..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />

            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>{wordCount} words</span>
              {wordCount > 0 && wordCount < 10 && (
                <span className="text-amber-700">
                  Short request — many fields will be marked To be confirmed.
                </span>
              )}
            </div>

            {error && (
              <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <button
                onClick={handleAnalyze}
                disabled={loading || !input.trim()}
                className="flex-1 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium text-sm flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? "Analyzing & Verifying Quotes..." : "Analyze Request"}
              </button>
              <button
                onClick={handleReset}
                title="Clear request"
                className="px-3 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-600 text-sm flex items-center justify-center transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {analysis && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-slate-800">
                  Original Request (Click any item to trace)
                </h2>
                {activeQuote && (
                  <button
                    onClick={() => setActiveQuote(null)}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    Clear highlight
                  </button>
                )}
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                {renderHighlightedOriginal()}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-7">
          {!analysis ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              <FileText className="w-10 h-10 mx-auto mb-3 text-slate-400" />
              <p className="font-medium text-slate-700">No brief generated yet</p>
              <p className="text-sm mt-1">
                Paste a client request on the left (or pick a sample above) and click{" "}
                <strong>Analyze Request</strong>.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">Brief Readiness:</span>
                    <span className="text-sm font-bold text-indigo-700">
                      {analysis.readinessScore}%
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      Engine: {analysis.engine}
                    </span>
                  </div>
                  <div className="w-56 h-2 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${analysis.readinessScore}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-1 bg-slate-200/70 p-1 rounded-lg">
                  <button
                    onClick={() => setActiveTab("analysis")}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                      activeTab === "analysis"
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Breakdown ({analysis.items.length})
                  </button>
                  <button
                    onClick={() => setActiveTab("brief")}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                      activeTab === "brief"
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Editable Brief
                  </button>
                  <button
                    onClick={() => setActiveTab("questions")}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                      activeTab === "questions"
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Questions ({analysis.clientQuestions.length})
                  </button>
                </div>
              </div>

              {activeTab === "analysis" && (
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-100">
                    {(
                      [
                        { label: "All", count: analysis.items.length },
                        { label: "Confirmed", count: confirmedCount },
                        { label: "Unclear", count: unclearCount },
                        { label: "Missing", count: missingCount },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.label}
                        onClick={() => setStatusFilter(f.label)}
                        className={`text-xs px-2.5 py-1 rounded-full border font-medium transition ${
                          statusFilter === f.label
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {f.label} ({f.count})
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                    {filteredItems.map((item) => {
                      const badgeStyle =
                        item.status === "Confirmed"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : item.status === "Unclear"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-rose-50 text-rose-700 border-rose-200";

                      const Icon =
                        item.status === "Confirmed"
                          ? CheckCircle2
                          : item.status === "Unclear"
                          ? AlertTriangle
                          : HelpCircle;

                      return (
                        <div
                          key={item.id}
                          onClick={() => item.source_quote && setActiveQuote(item.source_quote)}
                          className={`p-3 rounded-lg border transition ${
                            item.source_quote ? "cursor-pointer hover:border-indigo-400" : ""
                          } ${
                            activeQuote && activeQuote === item.source_quote
                              ? "border-indigo-500 ring-1 ring-indigo-300 bg-indigo-50/20"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              {item.category}
                            </span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 ${badgeStyle}`}
                            >
                              <Icon className="w-3 h-3" />
                              {item.status}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-800">{item.summary}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{item.reason}</p>
                          {item.source_quote && (
                            <blockquote className="mt-2 pl-2.5 border-l-2 border-indigo-400 text-xs italic text-slate-600">
                              “{item.source_quote}”
                            </blockquote>
                          )}
                        </div>
                      );
                    })}
                    {filteredItems.length === 0 && (
                      <p className="text-sm text-slate-500 text-center py-6">
                        No items match this filter.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "brief" && (
                <div className="p-4 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Editable Draft Brief</h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={downloadBriefMarkdown}
                        className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-medium flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download .md
                      </button>
                      <button
                        onClick={() => copyToClipboard("brief", buildBriefText())}
                        className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
                      >
                        {copiedKey === "brief" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === "brief" ? "Copied" : "Copy Brief & Checklist"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {analysis.briefFields.map((field, idx) => (
                      <div key={field.id}>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          {field.label}
                        </label>
                        <input
                          type="text"
                          value={field.value}
                          onChange={(e) => {
                            const updated = [...analysis.briefFields];
                            updated[idx] = { ...field, value: e.target.value };
                            setAnalysis({ ...analysis, briefFields: updated });
                          }}
                          className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                            field.value === "To be confirmed"
                              ? "border-amber-300 bg-amber-50/50 text-amber-900"
                              : "border-slate-300 bg-white"
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold mb-2">Deliverables Checklist</h4>
                    <div className="space-y-2">
                      {analysis.checklist.map((item, idx) => (
                        <div key={item.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => {
                              const updated = [...analysis.checklist];
                              updated[idx] = { ...item, checked: !item.checked };
                              setAnalysis({ ...analysis, checklist: updated });
                            }}
                            className="rounded border-slate-300 text-indigo-600"
                          />
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) => {
                              const updated = [...analysis.checklist];
                              updated[idx] = { ...item, text: e.target.value };
                              setAnalysis({ ...analysis, checklist: updated });
                            }}
                            className="flex-1 text-sm border border-slate-200 rounded px-2 py-1"
                          />
                          <button
                            onClick={() =>
                              setAnalysis({
                                ...analysis,
                                checklist: analysis.checklist.filter((c) => c.id !== item.id),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <input
                        type="text"
                        value={newChecklistText}
                        onChange={(e) => setNewChecklistText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") addChecklistItem();
                        }}
                        placeholder="Add deliverable..."
                        className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-1.5"
                      />
                      <button
                        onClick={addChecklistItem}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "questions" && (
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Client Follow-Up Questions
                    </h3>
                    <button
                      onClick={() => copyToClipboard("questions", buildQuestionsText())}
                      className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
                    >
                      {copiedKey === "questions" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === "questions" ? "Copied" : "Copy Message for Client"}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {analysis.clientQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start gap-2.5"
                      >
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                                q.priority === "Critical Blocker"
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {q.priority}
                            </span>
                            <span className="text-xs text-slate-500">{q.relatedTo}</span>
                          </div>
                          <input
                            type="text"
                            value={q.question}
                            onChange={(e) => {
                              const updated = [...analysis.clientQuestions];
                              updated[idx] = { ...q, question: e.target.value };
                              setAnalysis({ ...analysis, clientQuestions: updated });
                            }}
                            className="w-full text-sm bg-white border border-slate-200 rounded px-2.5 py-1.5"
                          />
                        </div>
                        <button
                          onClick={() =>
                            setAnalysis({
                              ...analysis,
                              clientQuestions: analysis.clientQuestions.filter((x) => x.id !== q.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 mt-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
