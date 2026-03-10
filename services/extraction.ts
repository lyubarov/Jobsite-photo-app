import { StructuredLog, TradeType, StatusType } from "../types";


const TRADE_KEYWORDS: Record<TradeType, string[]> = {
  Electrical: ["electrical", "conduit", "wiring", "switchgear", "panel", "circuit", "electrician", "wire", "outlet", "breaker"],
  Mechanical: ["mechanical", "hvac", "duct", "plumbing", "pipe", "fitting", "valve", "boiler", "chiller", "fan"],
  GC: ["concrete", "framing", "drywall", "structural", "foundation", "rebar", "formwork", "gc", "general"],
  Other: [],
};

const STATUS_KEYWORDS: Record<StatusType, string[]> = {
  Completed:    ["complete", "completed", "done", "finished", "100%"],
  "In Progress":["in progress", "ongoing", "underway", "started", "working", "partial"],
  Blocked:      ["blocked", "waiting", "on hold", "delay", "delayed", "pending delivery", "can't proceed"],
  "Not Started":["not started", "haven't started", "yet to begin"],
};

const RISK_SIGNALS = ["delay", "delayed", "waiting on", "blocked", "issue", "problem", "concern", "risk", "inspector", "violation"];
const MATERIAL_SIGNALS = ["delivery", "delivered", "on site", "arrived", "material", "equipment", "switchgear", "conduit", "wire", "pipe", "duct"];


function extractPercent(text: string): number {
  const match = text.match(/(\d{1,3})\s*(%|percent)/i);
  if (match) {
    const n = parseInt(match[1], 10);
    if (n >= 0 && n <= 100) return n;
  }
  if (/complete|done|finished/i.test(text)) return 100;
  if (/not started|haven.t started/i.test(text)) return 0;
  if (/halfway|half way/i.test(text)) return 50;
  return 50;
}

function detectTrade(text: string): TradeType {
  const lower = text.toLowerCase();
  for (const [trade, keywords] of Object.entries(TRADE_KEYWORDS) as [TradeType, string[]][]) {
    if (trade === "Other") continue;
    if (keywords.some((k) => lower.includes(k))) return trade;
  }
  return "Other";
}

function detectStatus(text: string): StatusType {
  const lower = text.toLowerCase();
  for (const [status, keywords] of Object.entries(STATUS_KEYWORDS) as [StatusType, string[]][]) {
    if (keywords.some((k) => lower.includes(k))) return status;
  }
  return "In Progress";
}

function extractSentencesContaining(text: string, signals: string[]): string[] {
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  return sentences.filter((s) =>
    signals.some((sig) => s.toLowerCase().includes(sig))
  );
}

function extractTags(text: string): string[] {
  const lower = text.toLowerCase();
  const candidates = [
    "rough-in", "switchgear", "inspection", "conduit", "framing", "drywall",
    "electrical", "mechanical", "plumbing", "hvac", "concrete", "rebar",
    "panel", "wiring", "duct", "pipe", "valve", "delivery", "blocked",
  ];
  return candidates.filter((tag) => lower.includes(tag));
}

function extractArea(text: string): string | undefined {
  const match = text.match(
    /(?:floor|level|zone|area|section|building|wing|room|corridor)\s+[\w\d-]+/i
  );
  return match ? match[0] : undefined;
}

function extractProject(text: string): string | undefined {
  const match = text.match(/(?:project|job|site)\s+['""]?([A-Za-z0-9 \-]+)['""]?/i);
  return match ? match[1].trim() : undefined;
}

function computeConfidence(log: Omit<StructuredLog, "confidence">): number {
  let score = 0.5;
  if (log.trade !== "Other") score += 0.1;
  if (log.percent_complete !== 50) score += 0.1;
  if (log.risks.length > 0) score += 0.1;
  if (log.tags.length >= 2) score += 0.1;
  if (log.materials_on_site.length > 0) score += 0.05;
  if (log.next_steps.length > 0) score += 0.05;
  return Math.min(score, 1.0);
}

export function extractStructuredLog(transcript: string): StructuredLog {
  const trade = detectTrade(transcript);
  const status = detectStatus(transcript);
  const percent_complete = extractPercent(transcript);
  const risks = extractSentencesContaining(transcript, RISK_SIGNALS);
  const materials_on_site = extractSentencesContaining(transcript, MATERIAL_SIGNALS);
  const tags = extractTags(transcript);
  const area = extractArea(transcript);
  const project = extractProject(transcript);

  const next_steps = extractSentencesContaining(transcript, [
    "next", "schedule", "scheduled", "will", "plan", "expect", "tomorrow", "monday", "friday",
  ]);

  const sentences = transcript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const progress_summary = sentences.slice(0, 2).join(". ") + (sentences.length > 1 ? "." : "");

  const partial: Omit<StructuredLog, "confidence"> = {
    project,
    area,
    trade,
    status,
    progress_summary,
    risks,
    next_steps,
    materials_on_site,
    percent_complete,
    tags,
  };

  return { ...partial, confidence: computeConfidence(partial) };
}
