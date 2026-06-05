import React, { useState, useEffect, useRef } from "react";

/* ============================================================================
   CAMPAIGN ORCHESTRATION STUDIO
   Companion to DealerEngine (the one-customer demo). Where DealerEngine walks
   ONE customer through scoring->segment->offer->channel, this walks ONE CAMPAIGN
   through set-levers -> run 30 days -> results, recording each decision against
   its outcome in a persistent ledger (the compounding asset).

   Honesty stance (matches DealerEngine): illustrative numbers, but DETERMINISTIC
   and MONOTONIC per lever. Same input -> same output. More aggressive -> more
   reach, lower per-contact conversion. Lift shown only at the end, framed as
   hold-out (Inmar's real attribution moat).
   ============================================================================ */

/* ---- color tokens (identical to DealerEngine's C map) ---- */
const C = {
  navy: "#1b2a6b", navyDeep: "#0f1845", teal: "#15a0a0", tealBright: "#1fd3c4",
  amber: "#e8923a", red: "#c0453a", paper: "#f6f8fc", panel: "#ffffff",
  line: "#dde3f0", wire: "#c3cde0", text: "#1a2238", muted: "#6b7490",
  good: "#1f9d6b", faint: "#eef2f8",
};

/* ---- timing constants (tune here) ---- */
const RUN_TOTAL_MS = 4200;   // the 30-day cinematic
const RUN_TICK_MS = RUN_TOTAL_MS / 30;
const RESULT_DELAY_MS = 450;

/* ---- dealer base ---- */
const BASE_POP = 8400;

/* ============================================================================
   CAMPAIGN DEFINITIONS
   Each campaign carries: door type, baseline eligible count, its REAL levers
   (from the Nate transcript), and tuning constants for the reach/conversion
   response. hero=true campaigns get the tradeoff curve.
   ============================================================================ */

const POSTURES = ["conservative", "moderate", "aggressive"];

/* posture -> fraction along each lever's range */
const POSTURE_F = { conservative: 0.2, moderate: 0.55, aggressive: 0.9 };

const CAMPAIGNS = {
  enhancedDeclines: {
    name: "Enhanced declines", door: "event", hero: false,
    baseline: 410,
    note: "Event-scored. Confidence acts as an annoyance threshold.",
    levers: [
      { key: "confidence", label: "Confidence floor", kind: "slider",
        min: 90, max: 99, step: 1, unit: "%", tighten_only: true,
        help: "Tighten only — loosening risks annoying loyal customers." },
    ],
    // tighter confidence -> smaller reach, higher conversion
    reachAt: (f) => Math.round(410 * (1 - 0.45 * f)),
    convAt:  (f) => 0.30 + 0.10 * f,
  },
  alternateDealer: {
    name: "Alternate dealer", door: "event", hero: false,
    baseline: 320,
    note: "Needs multiple rooftops in proximity. Geography-aware threshold.",
    levers: [
      { key: "driveTime", label: "Drive-time threshold", kind: "slider",
        min: 15, max: 60, step: 5, unit: " min",
        help: "Longer threshold catches more candidates; weakens the 'closer store' logic." },
    ],
    reachAt: (f) => Math.round(320 * (1 + 1.4 * f)),
    convAt:  (f) => 0.24 - 0.07 * f,
  },
  conquest: {
    name: "Conquest", door: "event", hero: true,
    baseline: 640,
    note: "Third-party prospects. Radius + pixel + sales/service split.",
    levers: [
      { key: "radius", label: "Population radius", kind: "slider",
        min: 5, max: 30, step: 5, unit: " mi",
        help: "Wider radius reaches more prospects who convert less reliably." },
      { key: "pixel", label: "Pixel campaign", kind: "toggle",
        help: "Pixel prospects are the most likely to convert." },
    ],
    reachAt: (f) => Math.round(640 * (1 + 2.2 * f)),
    convAt:  (f) => 0.13 - 0.105 * f * f,
  },
  serviceInterval: {
    name: "Service interval", door: "scored", hero: true,
    baseline: 930,
    note: "Scored door. Mileage window, optionally scaled to driving behavior.",
    levers: [
      { key: "window", label: "Mileage window", kind: "slider",
        min: 1000, max: 3000, step: 250, unit: " mi", prefix: "±",
        help: "Wider window reaches more owners further from their true service moment." },
      { key: "driverSensitive", label: "Driver-sensitive window", kind: "toggle",
        help: "Scale the window to each customer's miles-per-day." },
    ],
    reachAt: (f) => Math.round(930 * (1 + 0.9 * f)),
    convAt:  (f) => 0.27 - 0.20 * f * f,
  },
  reactivation: {
    name: "Reactivation", door: "scored", hero: false,
    baseline: 540, thin: true,
    note: "Scoring is fixed — we don't touch the model. Only the mail population.",
    levers: [
      { key: "mailPop", label: "Direct-mail population", kind: "slider",
        min: 100, max: 500, step: 50, unit: "",
        help: "Best customers without email get direct mail. Scoring untouched." },
    ],
    reachAt: (f) => Math.round(540 * (1 + 0.35 * f)),
    convAt:  (f) => 0.20 - 0.03 * f,
  },
  atRisk: {
    name: "At risk", door: "scored", hero: false,
    baseline: 480,
    note: "7–11 months inactive. Multi-point inspection anchor.",
    levers: [
      { key: "offerAggr", label: "Offer aggressiveness", kind: "posture-linked",
        help: "Stronger offers lift response but cost margin." },
    ],
    reachAt: () => 480,
    convAt:  (f) => 0.16 + 0.06 * f,
  },
  endOfWarranty: {
    name: "End of warranty", door: "scored", hero: false,
    baseline: 360,
    note: "Cadence + a service→sales content tilt as the warranty rolls off.",
    levers: [
      { key: "cadence", label: "Send cadence", kind: "slider",
        min: 2, max: 5, step: 1, unit: " sends",
        help: "More touches before/after expiry; watch fatigue." },
      { key: "salesTilt", label: "Tilt toward sales", kind: "toggle",
        help: "Roll service customers into sales as warranty ends." },
    ],
    reachAt: (f) => Math.round(360 * (1 + 0.5 * f)),
    convAt:  (f) => 0.19 - 0.04 * f,
  },
  tradeIn: {
    name: "Trade-in", door: "scored", hero: true,
    baseline: 700,
    note: "Sample-size requirement + outlier detection. Co-runs with others.",
    levers: [
      { key: "sampleSize", label: "Sample-size requirement", kind: "slider",
        min: 20, max: 30, step: 1, unit: " vehicles", invert: true,
        help: "Lower requirement = bigger population, more noise risk." },
      { key: "outlier", label: "Outlier detection", kind: "toggle",
        help: "Excludes 1-month flips and 20-year holds at smaller samples." },
    ],
    // invert: smaller requirement -> bigger reach, so f already flipped in lever handling
    reachAt: (f) => Math.round(700 * (1 + 1.1 * f)),
    convAt:  (f) => 0.155 - 0.115 * f * f,
  },
  oemRetention: {
    name: "OEM retention", door: "scored", hero: false,
    baseline: 590, thin: true, locked: true,
    note: "Bound by OEM rules — we don't own a single one. Only offer richness.",
    levers: [
      { key: "offerRichness", label: "Offer richness", kind: "posture-linked",
        help: "Eligibility windows are fixed by the OEM. Offers are the only lever." },
    ],
    reachAt: () => 590,
    convAt:  (f) => 0.21 + 0.04 * f,
  },
};

const CAMPAIGN_ORDER = [
  "enhancedDeclines", "alternateDealer", "conquest",      // event door
  "serviceInterval", "reactivation", "atRisk",            // scored door
  "endOfWarranty", "tradeIn", "oemRetention",
];

/* ============================================================================
   ENGINE — pure, deterministic, monotonic
   ============================================================================ */

/* resolve the effective fraction f (0..1) for a campaign given posture + lever state */
function effectiveF(cKey, posture, levers) {
  const c = CAMPAIGNS[cKey];
  let f = POSTURE_F[posture];

  // sliders nudge f toward their own position; toggles add small bumps
  c.levers.forEach((lv) => {
    if (lv.kind === "slider") {
      const v = levers[lv.key];
      let frac = (v - lv.min) / (lv.max - lv.min);
      if (lv.invert) frac = 1 - frac;        // lower requirement = more aggressive
      // blend posture with the explicit slider position
      f = 0.5 * f + 0.5 * frac;
    } else if (lv.kind === "toggle") {
      if (levers[lv.key]) f = Math.min(1, f + 0.08);
    }
  });
  return Math.max(0, Math.min(1, f));
}

function projectReach(cKey, posture, levers) {
  const c = CAMPAIGNS[cKey];
  const f = effectiveF(cKey, posture, levers);
  return c.reachAt(f);
}

/* the run resolves conversions + revenue + hold-out lift. Deterministic. */
function resolveOutcome(cKey, posture, levers) {
  const c = CAMPAIGNS[cKey];
  const f = effectiveF(cKey, posture, levers);
  const reach = c.reachAt(f);
  const convRate = c.convAt(f);
  const conversions = Math.round(reach * convRate);
  const avgRevenue = 145;                       // per converted RO, illustrative
  const revenue = conversions * avgRevenue;
  // hold-out lift: incremental over a random hold-out. Better targeting -> higher.
  // tighter f (more conservative) generally yields higher per-contact lift.
  const lift = Math.round((convRate * 100 - 9) * (1.1 - 0.25 * f));
  return { reach, conversions, convRate, revenue, lift: Math.max(4, lift) };
}

/* build the tradeoff curve points for hero campaigns (reach, rate, total) */
function curvePoints(cKey) {
  const c = CAMPAIGNS[cKey];
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const f = i / 20;
    const reach = c.reachAt(f);
    const rate = c.convAt(f);
    pts.push({ f, reach, rate, total: reach * rate });
  }
  return pts;
}

/* default lever state for a campaign */
function defaultLevers(cKey) {
  const c = CAMPAIGNS[cKey];
  const out = {};
  c.levers.forEach((lv) => {
    if (lv.kind === "slider") out[lv.key] = Math.round((lv.min + lv.max) / 2);
    else if (lv.kind === "toggle") out[lv.key] = false;
  });
  return out;
}

/* count aggressive campaigns for the guardrail */
function aggressiveCount(postures) {
  return Object.values(postures).filter((p) => p === "aggressive").length;
}

/* ============================================================================
   ANIMATION HOOKS
   ============================================================================ */

/* animate a number from 0 -> target once active, then hold (mirrors useRevealCount) */
function useRevealCount(target, active, ms = 900) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    if (!active) { setVal(0); return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setVal(target);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, active, ms]);
  return val;
}

/* ============================================================================
   SMALL UI PARTS
   ============================================================================ */

const mono = "'Spline Sans Mono', ui-monospace, monospace";
const sans = "'Plus Jakarta Sans', system-ui, sans-serif";

function StageRail({ stage }) {
  const steps = ["Pick", "Set levers", "Run", "Results"];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>
      {steps.map((s, i) => {
        const active = i === stage;
        const done = i < stage;
        return (
          <React.Fragment key={s}>
            <div style={{
              display: "flex", alignItems: "center", gap: 7,
              fontFamily: mono, fontSize: 11.5, letterSpacing: "0.04em",
              color: active ? C.navy : done ? C.teal : C.muted,
              fontWeight: active ? 600 : 400,
            }}>
              <span style={{
                width: 18, height: 18, borderRadius: "50%",
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                fontSize: 10,
                background: active ? C.navy : done ? C.teal : C.faint,
                color: active || done ? "#fff" : C.muted,
                border: active || done ? "none" : `1px solid ${C.wire}`,
              }}>{done ? "✓" : i + 1}</span>
              {s}
            </div>
            {i < steps.length - 1 && (
              <span style={{ color: C.wire, fontSize: 12 }}>›</span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function Lever({ campaignKey, lever, value, posture, onChange }) {
  const locked = CAMPAIGNS[campaignKey].locked && lever.kind === "posture-linked";
  if (lever.kind === "posture-linked") {
    return (
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, color: C.text }}>{lever.label}</span>
          <span style={{ fontFamily: mono, fontSize: 11.5, color: C.muted, textTransform: "capitalize" }}>
            follows posture · {posture}
          </span>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{lever.help}</div>
      </div>
    );
  }
  if (lever.kind === "toggle") {
    return (
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, color: C.text }}>{lever.label}</span>
          <button onClick={() => onChange(lever.key, !value)} style={{
            border: "none", background: "none", cursor: "pointer", padding: 0,
            color: value ? C.teal : C.wire, fontFamily: mono, fontSize: 12.5,
            display: "flex", alignItems: "center", gap: 5,
          }}>
            <span style={{
              width: 30, height: 17, borderRadius: 10, position: "relative",
              background: value ? C.teal : C.wire, transition: "background .2s",
              display: "inline-block",
            }}>
              <span style={{
                position: "absolute", top: 2, left: value ? 15 : 2,
                width: 13, height: 13, borderRadius: "50%", background: "#fff",
                transition: "left .2s",
              }} />
            </span>
            {value ? "on" : "off"}
          </button>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{lever.help}</div>
      </div>
    );
  }
  // slider
  const display = (lever.prefix || "") + value.toLocaleString() + (lever.unit || "");
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 12.5, color: C.text }}>
          {lever.label}
          {lever.tighten_only && (
            <span style={{ fontFamily: mono, fontSize: 10, color: C.amber, marginLeft: 6 }}>tighten only</span>
          )}
        </span>
        <span style={{ fontFamily: mono, fontSize: 12.5, color: C.navy, fontWeight: 600 }}>{display}</span>
      </div>
      <input type="range" min={lever.min} max={lever.max} step={lever.step} value={value}
        onChange={(e) => onChange(lever.key, Number(e.target.value))}
        style={{ width: "100%", accentColor: C.teal }} />
      <div style={{ fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.5 }}>{lever.help}</div>
    </div>
  );
}

/* ============================================================================
   MAIN COMPONENT
   ============================================================================ */

export default function App() {
  const [view, setView] = useState("run");           // 'run' | 'ledger'
  const [stage, setStage] = useState(0);             // 0 pick, 1 levers, 2 run, 3 results
  const [picked, setPicked] = useState(null);        // campaign key
  const [postures, setPostures] = useState(() => {
    const o = {}; CAMPAIGN_ORDER.forEach((k) => (o[k] = "moderate")); return o;
  });
  const [leverState, setLeverState] = useState({});  // per-campaign lever values
  const [ledger, setLedger] = useState([]);          // completed runs
  const [expanded, setExpanded] = useState(null);
  const [runDay, setRunDay] = useState(0);
  const [outcome, setOutcome] = useState(null);

  const REC_THRESHOLD = 5;

  /* ---- font injection ---- */
  useEffect(() => {
    const id = "orch-fonts";
    if (!document.getElementById(id)) {
      const l = document.createElement("style");
      l.id = id;
      l.textContent = `@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500;600&display=swap');`;
      document.head.appendChild(l);
    }
  }, []);

  /* ---- run animation ---- */
  useEffect(() => {
    if (stage !== 2 || !picked) return;
    setRunDay(0);
    let day = 0;
    const iv = setInterval(() => {
      day += 1;
      setRunDay(day);
      if (day >= 30) {
        clearInterval(iv);
        const oc = resolveOutcome(picked, postures[picked], curLevers());
        setTimeout(() => { setOutcome(oc); setStage(3); }, RESULT_DELAY_MS);
      }
    }, RUN_TICK_MS);
    return () => clearInterval(iv);
    // eslint-disable-next-line
  }, [stage, picked]);

  function curLevers() {
    return leverState[picked] || defaultLevers(picked);
  }
  function setLever(key, val) {
    setLeverState((s) => ({ ...s, [picked]: { ...curLevers(), [key]: val } }));
  }
  function setPosture(p) {
    setPostures((s) => ({ ...s, [picked]: p }));
  }

  function pick(k) {
    setPicked(k);
    if (!leverState[k]) setLeverState((s) => ({ ...s, [k]: defaultLevers(k) }));
    setStage(1);
  }

  function commitAndRun() {
    setStage(2);
  }

  function recordAndReset() {
    const row = {
      id: Date.now(),
      campaign: picked,
      name: CAMPAIGNS[picked].name,
      door: CAMPAIGNS[picked].door,
      posture: postures[picked],
      levers: { ...curLevers() },
      ...outcome,
      date: "Jun 2026",
    };
    setLedger((l) => [row, ...l]);
    setPicked(null); setOutcome(null); setStage(0);
  }

  const aggro = aggressiveCount(postures);
  const guardrailTrip = picked && postures[picked] === "aggressive" && aggro >= 3;

  /* ---------- shell ---------- */
  return (
    <div style={{
      fontFamily: sans, color: C.text, background: C.paper,
      padding: "26px 30px 40px", borderRadius: 14, maxWidth: 760, margin: "0 auto",
      border: `1px solid ${C.line}`,
    }}>
      {/* header + toggle */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
        <div>
          <div style={{ fontSize: 19, fontWeight: 700, color: C.navy, letterSpacing: "-0.01em" }}>
            Campaign orchestration studio
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>
            Tune one campaign, run the month, record the decision against the outcome.
          </div>
        </div>
        <div style={{ display: "inline-flex", border: `1px solid ${C.wire}`, borderRadius: 8, overflow: "hidden" }}>
          {["run", "ledger"].map((v) => (
            <button key={v} onClick={() => setView(v)} style={{
              border: "none", cursor: "pointer", padding: "6px 14px", fontSize: 12.5,
              fontFamily: sans, textTransform: "capitalize",
              background: view === v ? C.navy : "#fff",
              color: view === v ? "#fff" : C.muted, fontWeight: view === v ? 600 : 400,
            }}>
              {v}{v === "ledger" && ledger.length ? ` · ${ledger.length}` : ""}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontFamily: mono, fontSize: 11, color: C.wire, marginBottom: 20 }}>
        Dealer 21 · base {BASE_POP.toLocaleString()} customers
      </div>

      {view === "run" ? (
        <RunFlow {...{
          stage, picked, postures, setPosture, curLevers, setLever, setPicked, setStage,
          pick, commitAndRun, recordAndReset, runDay, outcome, guardrailTrip, aggro,
        }} />
      ) : (
        <LedgerView ledger={ledger} expanded={expanded} setExpanded={setExpanded} threshold={REC_THRESHOLD} />
      )}
    </div>
  );
}

/* ============================================================================
   RUN FLOW — the four gated stages
   ============================================================================ */

function RunFlow(props) {
  const {
    stage, picked, postures, setPosture, curLevers, setLever,
    pick, commitAndRun, recordAndReset, runDay, outcome, guardrailTrip,
  } = props;

  return (
    <div>
      <StageRail stage={stage} />

      {stage === 0 && <PickStage onPick={pick} />}
      {stage === 1 && picked && (
        <LeverStage
          campaignKey={picked}
          posture={postures[picked]}
          setPosture={setPosture}
          levers={curLevers()}
          setLever={setLever}
          onCommit={commitAndRun}
          guardrailTrip={guardrailTrip}
        />
      )}
      {stage === 2 && picked && <RunStage campaignKey={picked} runDay={runDay} levers={curLevers()} posture={postures[picked]} />}
      {stage === 3 && picked && outcome && (
        <ResultStage campaignKey={picked} posture={postures[picked]} levers={curLevers()} outcome={outcome} onRecord={recordAndReset} />
      )}
    </div>
  );
}

/* ---- Stage 0: pick ---- */
function PickStage({ onPick }) {
  const groups = [
    { label: "Event door", keys: CAMPAIGN_ORDER.filter((k) => CAMPAIGNS[k].door === "event") },
    { label: "Scored door", keys: CAMPAIGN_ORDER.filter((k) => CAMPAIGNS[k].door === "scored") },
  ];
  return (
    <div>
      {groups.map((g) => (
        <div key={g.label} style={{ marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", color: C.wire, marginBottom: 8, textTransform: "uppercase" }}>
            {g.label}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {g.keys.map((k) => {
              const c = CAMPAIGNS[k];
              return (
                <button key={k} onClick={() => onPick(k)} style={{
                  textAlign: "left", cursor: "pointer", background: "#fff",
                  border: `1px solid ${C.line}`, borderRadius: 9, padding: "11px 12px",
                  fontFamily: sans, transition: "border .15s, transform .1s",
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.teal; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.line; }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, display: "flex", alignItems: "center", gap: 6 }}>
                    {c.door === "event" && <span style={{ color: C.amber, fontSize: 13 }}>⚡</span>}
                    {c.name}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 4, lineHeight: 1.45 }}>{c.note}</div>
                  {(c.thin || c.locked) && (
                    <div style={{ fontFamily: mono, fontSize: 9.5, color: C.amber, marginTop: 6 }}>
                      {c.locked ? "OEM-locked · limited levers" : "limited levers"}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---- Stage 1: levers ---- */
function LeverStage({ campaignKey, posture, setPosture, levers, setLever, onCommit, guardrailTrip }) {
  const c = CAMPAIGNS[campaignKey];
  const reach = projectReach(campaignKey, posture, levers);
  const delta = reach - c.baseline;
  const f = effectiveF(campaignKey, posture, levers);

  return (
    <div style={{ border: `1px solid ${C.navy}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navy, padding: "8px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>{c.name}</span>
        <span style={{ fontFamily: mono, fontSize: 10.5, color: C.tealBright, letterSpacing: "0.06em" }}>
          {c.door} door · set the hypothesis
        </span>
      </div>

      <div style={{ padding: 16, display: "grid", gridTemplateColumns: c.hero ? "1.2fr 1fr" : "1fr", gap: 18 }}>
        <div>
          {/* posture */}
          <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 6 }}>Posture</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 16 }}>
            {POSTURES.map((p) => {
              const on = posture === p;
              return (
                <button key={p} onClick={() => setPosture(p)} style={{
                  cursor: "pointer", fontFamily: sans, fontSize: 12.5, padding: "7px 0",
                  textTransform: "capitalize", borderRadius: 8,
                  border: on ? `2px solid ${C.teal}` : `1px solid ${C.line}`,
                  background: on ? C.faint : "#fff",
                  color: on ? C.navy : C.muted, fontWeight: on ? 600 : 400,
                }}>{p}</button>
              );
            })}
          </div>

          {/* levers */}
          {c.levers.map((lv) => (
            <Lever key={lv.key} campaignKey={campaignKey} lever={lv}
              value={levers[lv.key]} posture={posture} onChange={setLever} />
          ))}

          {/* projected reach (input side only — no conversions yet) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
            <div style={{ background: C.faint, borderRadius: 8, padding: "9px 11px" }}>
              <div style={{ fontSize: 11, color: C.muted }}>Projected reach</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: C.navy, fontFamily: mono }}>{reach.toLocaleString()}</div>
            </div>
            <div style={{ background: C.faint, borderRadius: 8, padding: "9px 11px" }}>
              <div style={{ fontSize: 11, color: C.muted }}>vs baseline</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono, color: delta >= 0 ? C.teal : C.amber }}>
                {delta >= 0 ? "+" : ""}{delta.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {c.hero && (
          <div>
            <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 2 }}>
              Reach ↑ / conversion rate ↓
            </div>
            <div style={{ fontFamily: mono, fontSize: 10, color: C.wire, marginBottom: 6 }}>total conversions peak in the middle</div>
            <CurveWithDot campaignKey={campaignKey} currentF={f} />
          </div>
        )}
      </div>

      {guardrailTrip && (
        <div style={{ margin: "0 16px 12px", background: "#fdf3e9", border: `1px solid ${C.amber}`, borderRadius: 8, padding: "9px 13px", fontSize: 12, color: "#9a5a16", lineHeight: 1.5 }}>
          ⚠ Three or more campaigns set to aggressive. Keep at least one conservative — going all-aggressive will over-mail your customers.
        </div>
      )}

      <div style={{ padding: "0 16px 16px" }}>
        <button onClick={onCommit} style={{
          cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 600,
          padding: "9px 20px", borderRadius: 8, border: "none",
          background: C.navy, color: "#fff",
        }}>Commit hypothesis &amp; run 30 days →</button>
      </div>
    </div>
  );
}

/* curve with live current-position dot drawn in overlay (avoids the helper hack) */
function CurveWithDot({ campaignKey, currentF }) {
  const pts = curvePoints(campaignKey);
  const W = 300, H = 150, padL = 30, padR = 14, padT = 14, padB = 24;
  const maxReach = Math.max(...pts.map((p) => p.reach));
  const maxRate = Math.max(...pts.map((p) => p.rate));
  const maxTotal = Math.max(...pts.map((p) => p.total));
  const x = (f) => padL + f * (W - padL - padR);
  const yR = (v) => padT + (1 - v / maxReach) * (H - padT - padB);
  const yRate = (v) => padT + (1 - v / maxRate) * (H - padT - padB);
  const yT = (v) => padT + (1 - v / maxTotal) * (H - padT - padB);
  const mk = (sel, yfn) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.f).toFixed(1)} ${yfn(sel(p)).toFixed(1)}`).join(" ");
  const peak = pts.reduce((a, b) => (b.total > a.total ? b : a), pts[0]);
  // total at currentF (interp by nearest)
  const near = pts.reduce((a, b) => (Math.abs(b.f - currentF) < Math.abs(a.f - currentF) ? b : a), pts[0]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img"
      aria-label="Tradeoff curve with the current lever position marked.">
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={C.line} strokeWidth="1" />
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={C.line} strokeWidth="1" />
      <path d={mk((p) => p.reach, yR)} fill="none" stroke={C.navy} strokeWidth="1.6" opacity="0.5" />
      <path d={mk((p) => p.rate, yRate)} fill="none" stroke={C.amber} strokeWidth="1.6" opacity="0.7" />
      <path d={mk((p) => p.total, yT)} fill="none" stroke={C.teal} strokeWidth="2.4" />
      <circle cx={x(peak.f)} cy={yT(peak.total)} r="3" fill={C.teal} />
      <text x={x(peak.f) + 5} y={yT(peak.total) - 3} fontFamily={mono} fontSize="9" fill={C.muted}>peak</text>
      <line x1={x(currentF)} y1={padT} x2={x(currentF)} y2={H - padB} stroke={C.navy} strokeWidth="1" strokeDasharray="3 3" opacity="0.45" />
      <circle cx={x(near.f)} cy={yT(near.total)} r="4" fill="#fff" stroke={C.navy} strokeWidth="2" />
      <text x={padL + 3} y={padT + 8} fontFamily={mono} fontSize="8.5" fill={C.navy}>reach</text>
      <text x={W - padR - 46} y={H - padB - 4} fontFamily={mono} fontSize="8.5" fill={C.amber}>conv rate</text>
      <text x={padL + 4} y={H - 5} fontFamily={mono} fontSize="8.5" fill={C.teal}>total conversions</text>
    </svg>
  );
}

/* ---- Stage 2: run (cinematic) ---- */
function RunStage({ campaignKey, runDay, levers, posture }) {
  const c = CAMPAIGNS[campaignKey];
  const reach = projectReach(campaignKey, posture, levers);
  const pct = Math.round((runDay / 30) * 100);
  const sent = Math.round(reach * Math.min(1, runDay / 12));
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navyDeep, padding: "8px 16px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.08em", color: C.tealBright }}>
        RUNNING 30 DAYS · DECISION LOCKED
      </div>
      <div style={{ padding: "36px 20px", textAlign: "center", background: "#fff" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 4 }}>{c.name}</div>
        <div style={{ fontFamily: mono, fontSize: 12, color: C.muted, marginBottom: 20, textTransform: "capitalize" }}>
          {posture} · simulating month
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 16 }}>
          <span style={{ fontFamily: mono, fontSize: 11, color: C.wire }}>day</span>
          <div style={{ width: 200, height: 7, background: C.faint, borderRadius: 7, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: C.teal, transition: "width .1s linear" }} />
          </div>
          <span style={{ fontFamily: mono, fontSize: 13, color: C.navy, fontWeight: 600, minWidth: 46 }}>{runDay} / 30</span>
        </div>

        <div style={{ fontFamily: mono, fontSize: 11.5, color: C.muted }}>
          {sent.toLocaleString()} contacts sent · responses accruing…
        </div>
        <div style={{ fontFamily: mono, fontSize: 10.5, color: C.wire, marginTop: 14 }}>
          outcome resolves at day 30
        </div>
      </div>
    </div>
  );
}

/* ---- Stage 3: results (decision <-> outcome bound) ---- */
function ResultStage({ campaignKey, posture, levers, outcome, onRecord }) {
  const c = CAMPAIGNS[campaignKey];
  const reach = useRevealCount(outcome.reach, true, 700);
  const conv = useRevealCount(outcome.conversions, true, 800);
  const rev = useRevealCount(outcome.revenue, true, 900);
  const lift = useRevealCount(outcome.lift, true, 950);

  const moved = c.levers.map((lv) => {
    const v = levers[lv.key];
    if (lv.kind === "toggle") return `${lv.label.toLowerCase()} ${v ? "on" : "off"}`;
    if (lv.kind === "posture-linked") return null;
    return `${lv.label.toLowerCase()} ${(lv.prefix || "")}${v.toLocaleString()}${lv.unit || ""}`;
  }).filter(Boolean).join(" · ");

  const cell = (label, value, color) => (
    <div style={{ background: C.faint, borderRadius: 9, padding: "11px 12px" }}>
      <div style={{ fontSize: 11, color: C.muted }}>{label}</div>
      <div style={{ fontSize: 21, fontWeight: 700, fontFamily: mono, color: color || C.navy }}>{value}</div>
    </div>
  );

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navyDeep, padding: "8px 16px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.08em", color: C.tealBright }}>
        RESULTS · DECISION ↔ OUTCOME BOUND
      </div>
      <div style={{ padding: 16, background: "#fff" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 12 }}>{c.name}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 14 }}>
          {cell("Reach", Math.round(reach).toLocaleString())}
          {cell("Conversions", Math.round(conv).toLocaleString())}
          {cell("Revenue", "$" + (Math.round(rev / 100) / 10).toFixed(1) + "k")}
          {cell("Lift vs hold-out", "+" + Math.round(lift) + "%", C.good)}
        </div>

        <div style={{ border: `1px solid ${C.line}`, borderRadius: 9, padding: "10px 13px", display: "flex", gap: 9, alignItems: "flex-start" }}>
          <span style={{ color: C.teal, fontSize: 15, lineHeight: 1.2 }}>⛓</span>
          <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.55 }}>
            <span style={{ color: C.text, fontWeight: 600, textTransform: "capitalize" }}>{posture}</span>
            {moved ? <span style={{ color: C.text }}> · {moved}</span> : null}
            <span> — recorded against this result. Repeat across campaigns and the rooftop learns which levers pay off.</span>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <button onClick={onRecord} style={{
            cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 600,
            padding: "9px 18px", borderRadius: 8, border: "none", background: C.teal, color: "#fff",
          }}>↻ Record &amp; run another</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   LEDGER VIEW — the compounding asset
   ============================================================================ */

function LedgerView({ ledger, expanded, setExpanded, threshold }) {
  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 2 }}>Decision ledger</div>
      <div style={{ fontFamily: mono, fontSize: 11, color: C.muted, marginBottom: 14 }}>
        every lever-pull recorded against its measured outcome
      </div>

      {ledger.length === 0 ? (
        <div style={{ border: `1px dashed ${C.wire}`, borderRadius: 10, padding: "28px 16px", textAlign: "center", color: C.muted, fontSize: 13 }}>
          No runs yet. Tune a campaign in the Run tab and the decision-outcome pair lands here.
        </div>
      ) : (
        <div style={{ border: `1px solid ${C.line}`, borderRadius: 10, overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 0.8fr 0.7fr 0.7fr 24px", gap: 8, padding: "7px 14px", background: C.faint, fontFamily: mono, fontSize: 10, letterSpacing: "0.05em", color: C.muted }}>
            <div>CAMPAIGN</div><div>POSTURE</div><div>REACH</div><div>CONV</div><div>LIFT</div><div></div>
          </div>
          {ledger.map((r) => {
            const open = expanded === r.id;
            const moved = Object.entries(r.levers).map(([k, v]) =>
              `${k}: ${typeof v === "boolean" ? (v ? "on" : "off") : v.toLocaleString()}`).join(" · ");
            return (
              <div key={r.id}>
                <div onClick={() => setExpanded(open ? null : r.id)} style={{
                  display: "grid", gridTemplateColumns: "1.5fr 1fr 0.8fr 0.7fr 0.7fr 24px", gap: 8,
                  padding: "10px 14px", borderTop: `1px solid ${C.line}`, fontSize: 13, alignItems: "center", cursor: "pointer",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {r.door === "event" && <span style={{ color: C.amber, fontSize: 11 }}>⚡</span>}{r.name}
                  </div>
                  <div style={{ textTransform: "capitalize", color: r.posture === "aggressive" ? C.amber : r.posture === "conservative" ? C.muted : C.teal }}>{r.posture}</div>
                  <div style={{ fontFamily: mono }}>{r.reach.toLocaleString()}</div>
                  <div style={{ fontFamily: mono }}>{r.conversions.toLocaleString()}</div>
                  <div style={{ fontFamily: mono, color: C.good }}>+{r.lift}%</div>
                  <div style={{ color: C.wire }}>{open ? "▾" : "▸"}</div>
                </div>
                {open && (
                  <div style={{ padding: "8px 14px 12px", background: C.faint, borderTop: `1px solid ${C.line}`, fontFamily: mono, fontSize: 11, color: C.muted, lineHeight: 1.7 }}>
                    <span style={{ color: C.wire }}>moved:</span> {moved} &nbsp;·&nbsp;
                    <span style={{ color: C.wire }}>revenue:</span> ${(Math.round(r.revenue / 100) / 10).toFixed(1)}k &nbsp;·&nbsp;
                    <span style={{ color: C.wire }}>run:</span> {r.date}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* inert recommendation hook */}
      <div style={{
        marginTop: 14, border: `1px dashed ${C.wire}`, borderRadius: 9, padding: "11px 14px",
        opacity: 0.65, fontSize: 12.5, color: C.muted, display: "flex", alignItems: "center", gap: 8,
      }}>
        <span style={{ fontSize: 15 }}>💡</span>
        <span>
          Recommendations unlock after {threshold} paired runs
          {ledger.length > 0 ? ` · ${Math.min(ledger.length, threshold)}/${threshold}` : ""} — the system surfaces "you usually get +X% when you pull this here."
        </span>
      </div>

      {/* inert orchestration hook */}
      <div style={{
        marginTop: 10, border: `1px dashed ${C.wire}`, borderRadius: 9, padding: "11px 14px",
        opacity: 0.55, fontSize: 12.5, color: C.muted, display: "flex", alignItems: "center", gap: 8,
      }}>
        <span style={{ fontSize: 15 }}>⊞</span>
        <span>Run full orchestration — set levers across all nine campaigns and run the month once. <span style={{ fontFamily: mono, fontSize: 10.5, color: C.wire }}>soon</span></span>
      </div>
    </div>
  );
}
