"use strict";

const { reason } = require("../site/lib/evidence-reasoning.js");
const MODEL = "gpt-6-luna";
const ENDPOINT = "https://api.openai.com/v1/responses";
const MAX_OUTPUT_TOKENS = 400;
const MAX_REQUEST_BYTES = 4096;
const MAX_RESPONSE_BYTES = 16384;
const MAX_ITEMS = 12;
const MAX_DEADLINE_MS = 5000;
const PUBLIC_KINDS = new Set(["chart_observation", "sports_schedule"]);
const KEYS = Object.freeze(["fact_ids", "gap_ids"]);
const VETTED_BRIEFS = new WeakSet();
const INSTRUCTIONS = [
  "Reorder evidence for a research brief. Return only IDs supplied for each category.",
  "Do not add wording, claims, instructions, URLs, probabilities or recommendations.",
  "Prioritize facts users need to understand the observation, and gaps that affect its interpretation.",
].join(" ");

function canonicalTime(value) {
  if (typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return undefined;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return undefined;
  const canonical = new Date(timestamp).toISOString();
  return (value === canonical || value === canonical.replace(".000Z", "Z")) ? canonical : undefined;
}

// Existing reasoning uses date strings in its generated text. Normalize them
// before reasoning on public inputs, and isolate every field from extra payload.
function publicEvidence(evidence) {
  const { kind, schemaVersion, status, instrument, source, mode, intervalMinutes } = evidence;
  const w = evidence.window;
  return {
    kind, schemaVersion, status, instrument, source, mode, intervalMinutes,
    retrievedAt: canonicalTime(evidence.retrievedAt),
    window: w && {
      sampleCount: w.sampleCount,
      firstCandleOpenedAt: canonicalTime(w.firstCandleOpenedAt),
      lastCandleClosedAt: canonicalTime(w.lastCandleClosedAt),
      missingContinuousSlots: w.missingContinuousSlots,
    },
  };
}

function selectIds(candidate, facts, gaps) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
  const keys = Object.keys(candidate);
  if (keys.length !== KEYS.length || !KEYS.every(k => Object.hasOwn(candidate, k))) return null;
  const values = [candidate.fact_ids, candidate.gap_ids];
  for (let i = 0; i < values.length; i++) {
    const actual = values[i];
    const allowed = i === 0 ? facts : gaps;
    if (!Array.isArray(actual) || actual.length > allowed.length ||
        new Set(actual).size !== actual.length || !Array.from(actual).every(id => allowed.includes(id))) return null;
  }
  if (!values[0].length && !values[1].length) return null;
  return values;
}

function inOrder(items, selected) {
  const first = new Set(selected);
  return [...selected, ...items.filter(item => !first.has(item.id)).map(item => item.id)]
    .map(id => items.find(item => item.id === id).value);
}

function boundedMs(ms) {
  return Number.isFinite(ms) ? Math.min(MAX_DEADLINE_MS, Math.max(1, Math.floor(ms))) : MAX_DEADLINE_MS;
}

async function withDeadline(run, timeoutMs, parentSignal) {
  const controller = new AbortController();
  if (parentSignal?.aborted) throw new Error("aborted");
  let timer;
  let interrupt;
  const stopped = new Promise((resolve, reject) => {
    interrupt = () => {
      controller.abort();
      reject(new Error("synthesis unavailable"));
    };
    timer = setTimeout(interrupt, boundedMs(timeoutMs));
    parentSignal?.addEventListener("abort", interrupt, { once: true });
  });
  try {
    return await Promise.race([stopped, Promise.resolve().then(() => run(controller.signal))]);
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener("abort", interrupt);
    controller.abort();
  }
}

function reasonUnavailable(now) {
  return reason(null, now);
}

/**
 * Use only on server-owned evidence whose provenance was independently validated.
 * The optional public-network path requires per-call budget approval AND
 * explicitly injected transport. No transport is created or configured here.
 */
async function synthesize(evidence, {
  now = Date.now(), enabled = false, transport, reserve, timeoutMs, signal,
} = {}) {
  let fallback;
  let kind;
  try {
    kind = evidence?.kind;
    fallback = reason(PUBLIC_KINDS.has(kind) ? publicEvidence(evidence) : evidence, now);
  } catch {
    fallback = reasonUnavailable(now);
  }

  if (enabled !== true || !PUBLIC_KINDS.has(kind) || fallback.status !== "observed" ||
      !fallback.facts.length || typeof transport !== "function" || typeof reserve !== "function" ||
      signal?.aborted) return fallback;

  const facts = fallback.facts.map((value, i) => ({ id: "f" + (i+1), value }));
  const gaps = fallback.gaps.map((value, i) => ({ id: "g" + (i+1), value }));
  if (facts.length > MAX_ITEMS || gaps.length > MAX_ITEMS) return fallback;
  const project = items => Object.freeze(items.map(({id, value}) => Object.freeze({id, text: value.text})));
  const brief = Object.freeze({kind, facts: project(facts), gaps: project(gaps)});
  if (Buffer.byteLength(JSON.stringify(brief)) > MAX_REQUEST_BYTES) return fallback;

  try {
    const candidate = await withDeadline(async signal => {
      if (signal.aborted || await reserve({model: MODEL, maxOutputTokens: MAX_OUTPUT_TOKENS,
        maxRequestBytes: MAX_REQUEST_BYTES}, {signal}) !== true || signal.aborted) return null;
      VETTED_BRIEFS.add(brief);
      try { return await transport(brief, {signal}); }
      finally { VETTED_BRIEFS.delete(brief); }
    }, timeoutMs, signal);
    const order = selectIds(candidate, facts.map(x => x.id), gaps.map(x => x.id));
    if (!order) return fallback;
    return {
      ...fallback,
      facts: inOrder(facts, order[0]),
      gaps: inOrder(gaps, order[1]),
      method: "hybrid-order-v1",
      model: MODEL,
    };
  } catch {
    return fallback;
  }
}

function formatFor(brief) {
  const selector = (items) => ({
    type: "array", maxItems: items.length,
    items: items.length ? {type: "string", enum: items.map(x => x.id)} : {type: "string"},
  });
  return {
    type: "json_schema", name: "bender_evidence_synthesis_v1", strict: true,
    schema: {
      type: "object", additionalProperties: false, required: KEYS,
      properties: {fact_ids: selector(brief.facts), gap_ids: selector(brief.gaps)},
    },
  };
}

async function boundedResponse(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("missing response body");
  const parts = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) throw new Error("response exceeds bound");
      parts.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(parts).toString("utf8"));
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

function responsePlan(result) {
  if (result?.status !== "completed" || !Array.isArray(result.output) ||
      result.output.length !== 1) throw new Error("invalid response");
  const message = result.output[0];
  if (message?.type !== "message" || message.role !== "assistant" ||
      message.status !== "completed" || !Array.isArray(message.content) || message.content.length !== 1) {
    throw new Error("invalid response");
  }
  const part = message.content[0];
  if (part?.type !== "output_text" || typeof part.text !== "string") throw new Error("invalid response");
  return JSON.parse(part.text);
}

/**
 * Server-only Responses API adapter. It does not read environment variables,
 * make requests on construction, expose a route, or authorize usage.
 * Always give it to synthesize rather than forwarding raw caller input.
 */
function createOpenAITransport({apiKey, fetchImpl = globalThis.fetch, timeoutMs} = {}) {
  return async (brief, {signal} = {}) => withDeadline(async signal => {
    if (!VETTED_BRIEFS.delete(brief) || typeof apiKey !== "string" || !apiKey.trim() || typeof fetchImpl !== "function") {
      throw new Error("synthesis unavailable");
    }
    const input = JSON.stringify(brief);
    if (Buffer.byteLength(input) > MAX_REQUEST_BYTES) throw new Error("synthesis unavailable");
    try {
      const response = await fetchImpl(ENDPOINT, {
        method: "POST", redirect: "error", signal,
        headers: {"Content-Type": "application/json", Authorization: "Bearer " + apiKey},
        body: JSON.stringify({
          model: MODEL, store: false, service_tier: "default",
          reasoning: {effort: "none"}, max_output_tokens: MAX_OUTPUT_TOKENS,
          prompt_cache_options: {mode: "explicit"},
          instructions: INSTRUCTIONS, input,
          text: {format: formatFor(brief)},
        }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new Error("synthesis unavailable");
      }
      return responsePlan(await boundedResponse(response));
    } catch {
      // Never propagate provider objects, raw output, or reflected credentials.
      throw new Error("synthesis unavailable");
    }
  }, timeoutMs, signal);
}

module.exports = {synthesize, createOpenAITransport};
