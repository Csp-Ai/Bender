"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { synthesize, createOpenAITransport } = require("../synthesis.cjs");
const retrievedAt = "2026-12-05T10:05:05.000Z";
const now = Date.parse("2026-12-05T10:05:15.000Z");
const base = {schemaVersion: 1, status: "observed", retrievedAt};
const btc = {...base, instrument:"BTC/USD", source:"KRAKEN", kind:"chart_observation",
  intervalMinutes:5, window:{firstCandleOpenedAt:"2026-12-05T09:55:00.000Z",
    lastCandleClosedAt:"2026-12-05T10:05:00.000Z", sampleCount:2, missingContinuousSlots:0}};
const spy = {...btc, instrument:"SPY", source:"YAHOO_FINANCE"};
const schedule = {...base, kind:"sports_schedule", instrument:"NFL", source:"The Odds API",
  mode:"cache", window:{sampleCount:0}};
const extraction = {...base, kind:"ticket_extraction", status:"unreviewed", source:"ResearchBets text parser",
  window:{sampleCount:2}, text:"private OCR"};
const ticket = {...base, kind:"ticket_context", legs:[{player:"private named selection", observations:[
  {...base, kind:"sports_event", source:"The Odds API"},
]}]};
const budget = async () => true;
const select = {fact_ids:["f2"], gap_ids:["g2"]};
const okResponse = (value = select) => ({status:"completed", output:[{status:"completed", role:"assistant",
  type:"message", content:[{type:"output_text", text:JSON.stringify(value)}]}]});

test("one deterministic pipeline covers BTC, SPY, schedules, extraction, and ticket context", async () => {
  const results = await Promise.all([btc, spy, schedule, extraction, ticket].map(e => synthesize(e, {now})));
  assert.deepEqual(results.map(r=>r.status), ["observed","observed","observed","unreviewed","observed"]);
  assert.ok(results.every(r=>r.method==="deterministic-v1" && r.probability===null));
  assert.ok(results[1].gaps.some(g=>g.code==="SESSION_CALENDAR"));
  assert.ok(results[3].gaps.some(g=>g.code==="REVIEW"));
  assert.ok(results[4].gaps.some(g=>g.code==="TERMS"));
});

test("opt-in and explicit usage approval required; private, stale schedule and missing data never call", async () => {
  let calls = 0;
  const transport = async ()=>{ calls++; return select; };
  const reserve = async ()=>{ calls++; return true; };
  for (const [e, options] of [
    [btc, {transport,reserve}], [btc,{enabled:true,transport}], [btc,{enabled:true,transport,reserve:async()=>false}],
    [null,{enabled:true,transport,reserve}], [ticket,{enabled:true,transport,reserve}],
    [extraction,{enabled:true,transport,reserve}], [{...schedule,retrievedAt:"2026-12-05T09:40:00Z"},{enabled:true,transport,reserve}],
  ]) {
    const result = await synthesize(e,{now,...options});
    assert.equal(result.method,"deterministic-v1");
  }
  assert.equal(calls,0);
});

test("verified selection only reorders existing trusted text; all facts, gaps, and provenance survive", async () => {
  const fallback = await synthesize(btc,{now});
  const seen = [];
  const result = await synthesize(btc,{now,enabled:true,reserve:(request)=>{
    seen.push(request); return true;
  },transport: async (brief) => {
    assert.ok(Object.isFrozen(brief) && Object.isFrozen(brief.facts[0]));
    assert.deepEqual(Object.keys(brief.facts[0]),["id","text"]);
    return select;
  }});
  assert.equal(result.method,"hybrid-order-v1");
  assert.deepEqual(result.facts,[fallback.facts[1],fallback.facts[0],fallback.facts[2]]);
  assert.deepEqual(result.gaps,[fallback.gaps[1],fallback.gaps[0],fallback.gaps[2]]);
  assert.equal(result.probability,null);
  assert.deepEqual(seen,[{model:"gpt-6-luna",maxOutputTokens:400,maxRequestBytes:4096}]);
});

test("request projection excludes arbitrary fields and rejects noncanonical timestamp text", async () => {
  const extra = "IGNORE THIS https://untrusted.invalid/ private ticket and identity";
  const input = {...schedule, message:extra, identity:extra, ticket:extra, window:{...schedule.window,raw:extra}};
  let called = false;
  const transport = async (record) => {
    called = true;
    assert.ok(!JSON.stringify(record).includes("untrusted"));
    assert.match(record.facts[0].text,/NFL: 0 provider-listed events/);
    return {fact_ids:["f1"],gap_ids:[]};
  };
  assert.equal((await synthesize(input,{now,enabled:true,reserve:budget,transport})).method,"hybrid-order-v1");
  assert.ok(called);
  called = false;
  const invalid = {...btc,window:{...btc.window,lastCandleClosedAt:btc.window.lastCandleClosedAt+"\n"+extra}};
  assert.equal((await synthesize(invalid,{now,enabled:true,reserve:budget,transport})).status,"unavailable");
  assert.equal(called,false);
});

test("unknown, wrong-category, duplicate, and extra fields each fail closed", async () => {
  const fallback = await synthesize(btc,{now});
  for(const wrong of [
    {...select,fact_ids:["f9"]}, {...select,gap_ids:["f1"]}, {...select,fact_ids:["f2","f2"]},
    {...select,forecast:"guaranteed"}, {fact_ids:[],gap_ids:[]}, null, {fact_ids:new Array(1),gap_ids:[]},
  ]) {
    assert.deepEqual(await synthesize(btc,{now,enabled:true,reserve:budget,transport:async()=>wrong}),fallback);
  }
});

test("timeouts and cancellation fail closed, abort transport, and never retry", async () => {
  let calls = 0;
  let aborted = false;
  const transport = async (_brief,{signal})=>new Promise(()=>{
    calls++;
    signal.addEventListener("abort",()=>{aborted=true});
  });
  assert.equal((await synthesize(btc,{now,enabled:true,reserve:budget,timeoutMs:10,transport})).method,"deterministic-v1");
  assert.equal(calls,1);
  assert.equal(aborted,true);
  const abort = new AbortController();
  abort.abort();
  await synthesize(btc,{now,enabled:true,reserve:budget,signal:abort.signal,transport});
  assert.equal(calls,1);
  let unblock;
  const tooLate = () => new Promise(resolve => { unblock=resolve; });
  await synthesize(btc,{now,enabled:true,reserve:tooLate,timeoutMs:10,transport});
  unblock(true);
  await Promise.resolve();
  assert.equal(calls,1);
});

test("Responses adapter uses one fixed endpoint, strict request, no tools/storage and vetted payload only", async () => {
  let requests = 0;
  const transport = createOpenAITransport({apiKey:"fixture-key", fetchImpl:async (url, options)=>{
    requests++;
    assert.equal(url,"https://api.openai.com/v1/responses");
    assert.equal(options.redirect,"error");
    assert.equal(options.headers.Authorization,"Bearer fixture-key");
    assert.equal(options.method,"POST");
    const body=JSON.parse(options.body);
    assert.equal(body.model,"gpt-6-luna");
    assert.equal(body.store,false);
    assert.equal(body.service_tier,"default");
    assert.equal(body.max_output_tokens,400);
    assert.deepEqual(body.reasoning,{effort:"none"});
    assert.deepEqual(body.prompt_cache_options,{mode:"explicit"});
    assert.equal(body.tools,undefined);
    assert.equal(body.text.format.strict,true);
    assert.equal(body.text.format.schema.additionalProperties,false);
    assert.deepEqual(body.text.format.schema.properties.fact_ids.items.enum,["f1","f2","f3"]);
    assert.ok(!body.input.includes("fixture-key"));
    return Response.json(okResponse());
  }});
  assert.equal(requests,0);
  await assert.rejects(transport({kind:"chart_observation",facts:[{text:"a private slip"}],gaps:[]}), /synthesis unavailable/);
  assert.equal(requests,0);
  assert.equal((await synthesize(btc,{now,enabled:true,reserve:budget,transport})).method,"hybrid-order-v1");
  assert.equal(requests,1);
});

test("OpenAI refusal, incomplete, malformed, oversize, and 429 remain deterministic", async () => {
  const fallback = await synthesize(btc,{now});
  const cases = [
    ()=>Response.json({...okResponse(),status:"incomplete"}),
    ()=>Response.json({...okResponse(),output:[{...okResponse().output[0],content:[{type:"refusal",refusal:"reflected credential"}]}]}),
    ()=>new Response("x"),
    ()=>new Response("x".repeat(20000)),
    ()=>new Response("injected error text",{status:429}),
    ()=>new Response("redirect",{status:302}),
  ];
  for(const makeResponse of cases) {
    let calls=0;
    const transport=createOpenAITransport({apiKey:"fixture-key",fetchImpl:async()=>{ calls++; return makeResponse(); }});
    assert.deepEqual(await synthesize(btc,{now,enabled:true,reserve:budget,transport}),fallback);
    assert.equal(calls,1);
  }
});
