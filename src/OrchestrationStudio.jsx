import React, { useState, useEffect, useRef, useMemo } from "react";

/* ============================================================================
   DEALER RELATIONSHIP PORTAL  —  shell + tabs
   Wraps the Campaign Orchestration Studio (below) as one tab inside a faithful
   recreation of Sean Harrison's DRP v1 shell (Epic AMP-213).

   The shell wears the DRP's own identity — IBM Plex, navy/teal, light surface —
   so it reads as Sean's portal. The Orchestration tab renders the studio
   UNCHANGED inside the content slot; its darker console look is intentional —
   a distinct intelligence tool living inside the portal chrome.

   v1 surfaces here (Dashboard / Campaigns / Milestones) are faithful, lightweight
   stubs of the surfaces Sean's spec describes — enough to make the frame real,
   scoped by the same Partner -> Group -> Rooftop hierarchy selector. They use
   illustrative data. Orchestration is presented as a peer tab.
   ============================================================================ */

/* ---- DRP shell tokens (from Sean's spec) ---- */
const D = {
  navy: "#0d1b2a", ink: "#1c2b3a", inkMid: "#3a4f63", inkLight: "#6b7f91",
  inkFaint: "#a8b8c5", teal: "#0e8a72", tealLight: "#e4f4f0", tealMid: "#b2ddd6",
  amber: "#c47d12", amberLight: "#fef3e2", red: "#c0392b", redLight: "#fdf0ee",
  surface: "#f7f9fa", white: "#ffffff", border: "#dce4ea", borderStrong: "#b5c4cf",
};
const Dmono = "'IBM Plex Mono', ui-monospace, monospace";
const Dsans = "'IBM Plex Sans', system-ui, sans-serif";

/* ---- the dealer hierarchy (illustrative) ---- */
const HIERARCHY = {
  partner: "PDS Automotive (Partner)",
  groups: [
    { name: "Flow Auto Group", rooftops: ["Flow Honda — Winston", "Flow Mazda — Greensboro", "Flow VW — Burlington"] },
    { name: "Motorworks Group", rooftops: ["Motorworks BMW", "Motorworks Mini"] },
  ],
};

/* ---- illustrative campaign data for the v1 stubs ---- */
const STUB_CAMPAIGNS = [
  { name: "Service Interval — Spring", type: "Service Interval", status: "Active", channels: ["Email", "SMS"], start: "May 1", end: "Jun 30", rooftops: 8, group: "Flow Auto Group" },
  { name: "Enhanced Declines Follow-up", type: "Enhanced Declines", status: "Active", channels: ["Email"], start: "May 12", end: "Jul 12", rooftops: 5, group: "Flow Auto Group" },
  { name: "Reactivation Q2", type: "Reactivation", status: "Scheduled", channels: ["Email", "SMS"], start: "Jun 15", end: "Aug 15", rooftops: 11, group: "Motorworks Group" },
  { name: "Trade-In Equity Pulse", type: "Trade-In", status: "Active", channels: ["Email"], start: "Apr 20", end: "Jul 20", rooftops: 6, group: "Flow Auto Group" },
  { name: "End of Warranty — H1", type: "End of Warranty", status: "Completed", channels: ["Email", "SMS"], start: "Feb 1", end: "Apr 30", rooftops: 4, group: "Motorworks Group" },
  { name: "OEM Retention — Honda", type: "OEM Retention", status: "Active", channels: ["Email"], start: "Mar 1", end: "Dec 31", rooftops: 3, group: "Flow Auto Group" },
];

const STUB_MILESTONES = [
  { date: "Jun 8", campaign: "Service Interval — Spring", milestone: "Creative Review", kind: "review" },
  { date: "Jun 12", campaign: "Reactivation Q2", milestone: "Offer Deadline", kind: "offer" },
  { date: "Jun 15", campaign: "Reactivation Q2", milestone: "Launch", kind: "launch" },
  { date: "Jun 20", campaign: "Trade-In Equity Pulse", milestone: "Approval", kind: "approval" },
  { date: "Jun 30", campaign: "Service Interval — Spring", milestone: "End", kind: "end" },
];

const STATUS_COLOR = {
  Active: { c: "#0e8a72", b: "#e4f4f0" },
  Scheduled: { c: "#c47d12", b: "#fef3e2" },
  Completed: { c: "#6b7f91", b: "#f7f9fa" },
  New: { c: "#1b2a6b", b: "#e8ecfb" },
};

/* ---- PER-DEALER DATA ----------------------------------------------------
   Scope selection drives everything: each entry carries the dealer's base
   population, its existing campaigns, and its offer list. Group/partner
   scopes aggregate their rooftops. Keyed by the exact scope-selector label.
   Offer lists are simplified from real dealer offer matrices (e.g. the
   Georgetown Infiniti sheet): category · service · type · range.
------------------------------------------------------------------------- */
const OFFERS_INFINITI = [
  { cat: "Oil", service: "Full Synthetic Oil Change", type: "$", min: 10, max: 20 },
  { cat: "Oil", service: "Oil Change", type: "%", min: 10, max: 20 },
  { cat: "Tires", service: "Tire Rotation & Balance", type: "fixed", lo: 19.99, hi: 29.99 },
  { cat: "Brakes", service: "Brake Pad Replacement", type: "$", min: 25, max: 50 },
  { cat: "Brakes", service: "Brake Pads/Rotors", type: "$", min: 50, max: 100 },
  { cat: "Fluid", service: "Any Fluid Exchange", type: "$", min: 20, max: 50 },
  { cat: "Fluid", service: "Coolant Flush", type: "fixed", lo: 129, hi: 139 },
  { cat: "Interval", service: "Factory Scheduled Service", type: "%", min: 10, max: 20 },
  { cat: "Interval", service: "Multi-Point Inspection", type: "comp" },
  { cat: "Alignment", service: "Wheel Alignment", type: "$", min: 15, max: 25 },
  { cat: "Major", service: "Powertrain Package", type: "$", min: 40, max: 60 },
  { cat: "General", service: "Any Needed Repair", type: "%", min: 10, max: 20 },
];
const OFFERS_HONDA = [
  { cat: "Oil", service: "Oil Change", type: "$", min: 10, max: 30 },
  { cat: "Tires", service: "Tire Rotation", type: "$", min: 5, max: 20 },
  { cat: "Brakes", service: "Brake Service", type: "%", min: 10, max: 25 },
  { cat: "Alignment", service: "Wheel Alignment", type: "$", min: 20, max: 50 },
  { cat: "Interval", service: "Major Service", type: "%", min: 10, max: 20 },
  { cat: "Interval", service: "Multi-Point Inspection", type: "comp" },
  { cat: "Fluid", service: "Fluid Exchange", type: "$", min: 15, max: 40 },
  { cat: "Major", service: "Battery Service", type: "fixed", lo: 129, hi: 129 },
];
const OFFERS_BMW = [
  { cat: "Oil", service: "Synthetic Oil Service", type: "$", min: 20, max: 45 },
  { cat: "Brakes", service: "Brake Service", type: "%", min: 12, max: 28 },
  { cat: "Interval", service: "Inspection I/II", type: "%", min: 10, max: 18 },
  { cat: "Interval", service: "Multi-Point Inspection", type: "comp" },
  { cat: "Tires", service: "Tire Replacement", type: "bundle" },
  { cat: "Major", service: "Cooling System Service", type: "fixed", lo: 189, hi: 219 },
];

const DEALER_DATA = {
  "PDS Automotive (Partner)": { base: 19400, offers: OFFERS_INFINITI, campaigns: [
    { name: "Service Interval — Spring", type: "Service Interval", status: "Active", channels: ["Email", "SMS"], start: "May 1", end: "Jun 30", rooftops: 8, group: "Flow Auto Group" },
    { name: "Reactivation Q2", type: "Reactivation", status: "Scheduled", channels: ["Email", "SMS"], start: "Jun 15", end: "Aug 15", rooftops: 11, group: "Motorworks Group" },
    { name: "Trade-In Equity Pulse", type: "Trade-In", status: "Active", channels: ["Email"], start: "Apr 20", end: "Jul 20", rooftops: 6, group: "Flow Auto Group" },
    { name: "Enhanced Declines Follow-up", type: "Enhanced Declines", status: "Active", channels: ["Email"], start: "May 12", end: "Jul 12", rooftops: 5, group: "Flow Auto Group" },
    { name: "End of Warranty — H1", type: "End of Warranty", status: "Completed", channels: ["Email", "SMS"], start: "Feb 1", end: "Apr 30", rooftops: 4, group: "Motorworks Group" },
    { name: "OEM Retention — Honda", type: "OEM Retention", status: "Active", channels: ["Email"], start: "Mar 1", end: "Dec 31", rooftops: 3, group: "Flow Auto Group" },
  ]},
  "Flow Auto Group": { base: 8400, offers: OFFERS_HONDA, campaigns: [
    { name: "Service Interval — Spring", type: "Service Interval", status: "Active", channels: ["Email", "SMS"], start: "May 1", end: "Jun 30", rooftops: 8, group: "Flow Auto Group" },
    { name: "Enhanced Declines Follow-up", type: "Enhanced Declines", status: "Active", channels: ["Email"], start: "May 12", end: "Jul 12", rooftops: 5, group: "Flow Auto Group" },
    { name: "Trade-In Equity Pulse", type: "Trade-In", status: "Active", channels: ["Email"], start: "Apr 20", end: "Jul 20", rooftops: 6, group: "Flow Auto Group" },
    { name: "OEM Retention — Honda", type: "OEM Retention", status: "Active", channels: ["Email"], start: "Mar 1", end: "Dec 31", rooftops: 3, group: "Flow Auto Group" },
  ]},
  "Flow Honda — Winston": { base: 3100, offers: OFFERS_HONDA, campaigns: [
    { name: "Service Interval — Spring", type: "Service Interval", status: "Active", channels: ["Email", "SMS"], start: "May 1", end: "Jun 30", rooftops: 1, group: "Flow Auto Group" },
    { name: "Enhanced Declines Follow-up", type: "Enhanced Declines", status: "Active", channels: ["Email"], start: "May 12", end: "Jul 12", rooftops: 1, group: "Flow Auto Group" },
  ]},
  "Flow Mazda — Greensboro": { base: 2200, offers: OFFERS_HONDA, campaigns: [
    { name: "Trade-In Equity Pulse", type: "Trade-In", status: "Active", channels: ["Email"], start: "Apr 20", end: "Jul 20", rooftops: 1, group: "Flow Auto Group" },
    { name: "Service Interval — Spring", type: "Service Interval", status: "Active", channels: ["Email"], start: "May 1", end: "Jun 30", rooftops: 1, group: "Flow Auto Group" },
  ]},
  "Flow VW — Burlington": { base: 1900, offers: OFFERS_HONDA, campaigns: [
    { name: "OEM Retention — Honda", type: "OEM Retention", status: "Active", channels: ["Email"], start: "Mar 1", end: "Dec 31", rooftops: 1, group: "Flow Auto Group" },
  ]},
  "Motorworks Group": { base: 6800, offers: OFFERS_BMW, campaigns: [
    { name: "Reactivation Q2", type: "Reactivation", status: "Scheduled", channels: ["Email", "SMS"], start: "Jun 15", end: "Aug 15", rooftops: 2, group: "Motorworks Group" },
    { name: "End of Warranty — H1", type: "End of Warranty", status: "Completed", channels: ["Email", "SMS"], start: "Feb 1", end: "Apr 30", rooftops: 2, group: "Motorworks Group" },
  ]},
  "Motorworks BMW": { base: 4200, offers: OFFERS_BMW, campaigns: [
    { name: "Reactivation Q2", type: "Reactivation", status: "Scheduled", channels: ["Email", "SMS"], start: "Jun 15", end: "Aug 15", rooftops: 1, group: "Motorworks Group" },
  ]},
  "Motorworks Mini": { base: 2600, offers: OFFERS_BMW, campaigns: [
    { name: "End of Warranty — H1", type: "End of Warranty", status: "Completed", channels: ["Email", "SMS"], start: "Feb 1", end: "Apr 30", rooftops: 1, group: "Motorworks Group" },
  ]},
};

function dealerData(scope) {
  return DEALER_DATA[scope] || DEALER_DATA["Flow Auto Group"];
}

/* ============================================================================
   SHELL  (default export App)
   ============================================================================ */
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [scope, setScope] = useState("Flow Auto Group");
  const [period, setPeriod] = useState("June 2026");
  const [intelMode, setIntelMode] = useState("autopilot"); // autopilot | control
  const [ledger, setLedger] = useState([]); // Control Room runs, shared with Dashboard

  useEffect(() => {
    const id = "drp-fonts";
    if (!document.getElementById(id)) {
      const l = document.createElement("style");
      l.id = id;
      l.textContent = `@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500;600&display=swap');`;
      document.head.appendChild(l);
    }
  }, []);

  const NAV = [
    { key: "dashboard", label: "Dashboard" },
    { key: "campaigns", label: "Campaigns" },
    { key: "milestones", label: "Milestones" },
    { key: "offers", label: "Offers" },
    { key: "intelligence", label: "Intelligence" },
  ];

  // build the scope options: partner, each group, "all dealers" per group, each rooftop
  const scopeOptions = [];
  scopeOptions.push(HIERARCHY.partner);
  HIERARCHY.groups.forEach((g) => {
    scopeOptions.push(g.name);
    g.rooftops.forEach((r) => scopeOptions.push("  " + r));
  });

  return (
    <div style={{ fontFamily: Dsans, color: D.ink, background: D.surface, minHeight: 640,
      borderRadius: 14, overflow: "hidden", border: `1px solid ${D.border}`, maxWidth: 940, margin: "0 auto" }}>

      {/* ---- TOP BAR ---- */}
      <div style={{ background: D.navy, padding: "0 22px", display: "flex", alignItems: "center",
        justifyContent: "space-between", height: 56 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 26, height: 26, borderRadius: 6, background: D.teal, display: "flex",
            alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 14, fontFamily: Dsans }}>I</div>
          <span style={{ color: "#fff", fontWeight: 600, fontSize: 15 }}>Dealer Relationship Portal</span>
          <span style={{ fontFamily: Dmono, fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: "0.08em",
            border: "1px solid rgba(255,255,255,0.18)", borderRadius: 4, padding: "1px 6px", marginLeft: 4 }}>v1</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontFamily: Dmono, fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
            Updated 12 min ago
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: D.teal, color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600 }}>SS</div>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 13 }}>Sley Serhan</span>
          </div>
          <span style={{ fontFamily: Dmono, fontSize: 11, color: "rgba(255,255,255,0.45)", cursor: "pointer" }}>Sign out</span>
        </div>
      </div>

      {/* ---- NAV + HIERARCHY SELECTOR ---- */}
      <div style={{ background: D.white, borderBottom: `1px solid ${D.border}`, padding: "0 22px",
        display: "flex", alignItems: "center", justifyContent: "space-between", height: 48 }}>
        <div style={{ display: "flex", gap: 4, height: "100%" }}>
          {NAV.map((n) => {
            const on = tab === n.key;
            return (
              <button key={n.key} onClick={() => setTab(n.key)} style={{ border: "none", background: "none",
                cursor: "pointer", fontFamily: Dsans, fontSize: 13.5, color: on ? D.navy : D.inkLight,
                fontWeight: on ? 600 : 400, height: "100%", padding: "0 14px", position: "relative",
                borderBottom: on ? `2px solid ${D.teal}` : "2px solid transparent" }}>
                {n.label}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontFamily: Dmono, fontSize: 10, color: D.inkFaint, letterSpacing: "0.08em", textTransform: "uppercase" }}>Scope</span>
          <select value={scope} onChange={(e) => setScope(e.target.value.trim())} style={{ fontFamily: Dsans, fontSize: 13,
            color: D.ink, border: `1px solid ${D.border}`, borderRadius: 6, padding: "5px 10px", background: D.white, cursor: "pointer" }}>
            {scopeOptions.map((o, i) => <option key={i} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* ---- CONTENT SLOT ---- */}
      <div style={{ padding: tab === "intelligence" ? "20px" : "24px 26px 40px" }}>
        {tab === "dashboard" && <DashboardTab scope={scope} period={period} setPeriod={setPeriod} setTab={setTab} ledger={ledger} setIntelMode={setIntelMode} />}
        {tab === "campaigns" && <CampaignsTab scope={scope} ledger={ledger} />}
        {tab === "milestones" && <MilestonesTab />}
        {tab === "offers" && <OffersTab scope={scope} />}
        {tab === "intelligence" && <IntelligenceTab mode={intelMode} setMode={setIntelMode} scope={scope} ledger={ledger} setLedger={setLedger} />}
      </div>
    </div>
  );
}

/* ============================================================================
   INTELLIGENCE TAB — two modes of one engine
   Autopilot (the engine decides for one customer, end to end) and
   Control Room (the operator sets levers, runs the month, measures lift).
   Framing: "the engine runs itself; you take control when it matters."
   ============================================================================ */
function IntelligenceTab({ mode, setMode, scope, ledger, setLedger }) {
  const modes = [
    { key: "autopilot", label: "Autopilot",
      tag: "the engine decides",
      blurb: "Watch the intelligence run a single customer end to end — score, segment, offer, channel — with no one touching it." },
    { key: "control", label: "Control Room",
      tag: "you take the controls",
      blurb: "Set the levers across a campaign, run the month, and measure the lift against a hold-out. Every move is recorded so it gets smarter." },
  ];
  return (
    <div>
      {/* section framing */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: Dmono, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: D.teal }}>Intelligence</span>
          <span style={{ fontSize: 13.5, color: D.inkMid, fontStyle: "italic" }}>
            The engine runs itself — you take control when it matters.
          </span>
        </div>
      </div>

      {/* mode switch */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
        {modes.map((m) => {
          const on = mode === m.key;
          return (
            <button key={m.key} onClick={() => setMode(m.key)} style={{ textAlign: "left", cursor: "pointer",
              border: on ? `2px solid ${D.teal}` : `1px solid ${D.border}`,
              background: on ? D.tealLight : D.white, borderRadius: 10, padding: "13px 16px",
              fontFamily: Dsans, transition: "border .15s, background .15s" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: D.navy }}>{m.label}</span>
                <span style={{ fontFamily: Dmono, fontSize: 9.5, letterSpacing: "0.06em", textTransform: "uppercase",
                  color: on ? D.teal : D.inkFaint }}>{m.tag}</span>
              </div>
              <div style={{ fontSize: 12, color: D.inkLight, lineHeight: 1.5 }}>{m.blurb}</div>
            </button>
          );
        })}
      </div>

      {/* the engine surface */}
      <div style={{ borderRadius: 12 }}>
        {mode === "autopilot" ? <DealerEngineAuto scope={scope} /> : <OrchestrationStudio scope={scope} ledger={ledger} setLedger={setLedger} />}
      </div>
    </div>
  );
}

/* ============================================================================
   STUB TAB — DASHBOARD
   ============================================================================ */
function DashboardTab({ scope, period, setPeriod, setTab, ledger = [], setIntelMode }) {
  const dd = dealerData(scope);
  // Control Room runs for THIS scope become "new this month" campaigns
  const newRuns = ledger.filter((r) => r.scope && r.scope.trim() === scope.trim());
  const allCampaigns = [...newRuns.map((r) => ({ name: r.name, type: r.name, status: "New", isNew: true })), ...dd.campaigns];

  const active = dd.campaigns.filter((c) => c.status === "Active").length;
  const scheduled = dd.campaigns.filter((c) => c.status === "Scheduled").length;
  const completed = dd.campaigns.filter((c) => c.status === "Completed").length;
  const rooftopCount = (DEALER_DATA[scope] && scope.includes("—")) ? 1
    : scope.includes("Group") ? (HIERARCHY.groups.find((g) => g.name === scope)?.rooftops.length || 0)
    : scope.includes("Partner") ? HIERARCHY.groups.reduce((a, g) => a + g.rooftops.length, 0) : 1;

  const byType = {};
  allCampaigns.forEach((c) => { byType[c.type] = (byType[c.type] || 0) + 1; });
  const maxByType = Math.max(1, ...Object.values(byType));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 600, color: D.navy }}>Campaign dashboard</div>
          <div style={{ fontSize: 13, color: D.inkLight, marginTop: 2 }}>{scope} · {period} · base {dd.base.toLocaleString()}</div>
        </div>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{ fontFamily: Dsans, fontSize: 13,
          color: D.ink, border: `1px solid ${D.border}`, borderRadius: 6, padding: "6px 10px", background: D.white, cursor: "pointer" }}>
          {["June 2026", "May 2026", "Q2 2026"].map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* summary counts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Active", value: active, color: D.teal },
          { label: "Scheduled", value: scheduled, color: D.amber },
          { label: "Completed", value: completed, color: D.inkLight },
          { label: "Rooftops", value: rooftopCount, color: D.navy },
        ].map((s) => (
          <div key={s.label} style={{ border: `1px solid ${D.border}`, borderRadius: 8, padding: "14px 16px", background: D.white }}>
            <div style={{ fontFamily: Dmono, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", color: D.inkFaint, marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 600, color: s.color, lineHeight: 1 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16 }}>
        {/* campaigns summary by type */}
        <div style={{ border: `1px solid ${D.border}`, borderRadius: 8, background: D.white, overflow: "hidden" }}>
          <div style={{ padding: "10px 16px", borderBottom: `1px solid ${D.border}`, fontSize: 13, fontWeight: 600, color: D.navy }}>Campaigns by type</div>
          <div style={{ padding: "8px 16px 14px" }}>
            {Object.entries(byType).map(([t, n]) => {
              const isNewType = newRuns.some((r) => r.name === t);
              return (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
                  <span style={{ fontSize: 13, color: D.ink, minWidth: 150, display: "flex", alignItems: "center", gap: 6 }}>
                    {t}
                    {isNewType && <span style={{ fontFamily: Dmono, fontSize: 8.5, color: D.navy, background: "#e8ecfb",
                      borderRadius: 3, padding: "1px 5px", letterSpacing: "0.04em" }}>NEW</span>}
                  </span>
                  <div style={{ flex: 1, height: 7, background: D.surface, borderRadius: 5, overflow: "hidden" }}>
                    <div style={{ width: `${(n / maxByType) * 100}%`, height: "100%", background: isNewType ? D.navy : D.tealMid }} />
                  </div>
                  <span style={{ fontFamily: Dmono, fontSize: 12, color: D.inkMid, minWidth: 16 }}>{n}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* upcoming milestones */}
        <div style={{ border: `1px solid ${D.border}`, borderRadius: 8, background: D.white, overflow: "hidden" }}>
          <div style={{ padding: "10px 16px", borderBottom: `1px solid ${D.border}`, fontSize: 13, fontWeight: 600, color: D.navy }}>Upcoming milestones</div>
          <div>
            {STUB_MILESTONES.slice(0, 5).map((m, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 16px",
                borderBottom: i < 4 ? `1px solid ${D.border}` : "none" }}>
                <span style={{ fontFamily: Dmono, fontSize: 11, color: D.teal, minWidth: 44 }}>{m.date}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: D.ink }}>{m.milestone}</div>
                  <div style={{ fontSize: 11, color: D.inkLight }}>{m.campaign}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {newRuns.length > 0 && (
        <div style={{ marginTop: 16, background: "#e8ecfb", border: `1px solid #c2cdf0`, borderRadius: 8, padding: "10px 14px",
          fontSize: 12.5, color: D.navy }}>
          ✦ {newRuns.length} campaign{newRuns.length > 1 ? "s" : ""} launched this month from Control Room — now reflected above.
        </div>
      )}

      <div style={{ marginTop: 16, fontSize: 12, color: D.inkLight, fontStyle: "italic" }}>
        Looking to act on these numbers? <span onClick={() => { setTab("intelligence"); setIntelMode && setIntelMode("control"); }} style={{ color: D.teal, cursor: "pointer", fontWeight: 500 }}>Open Control Room →</span>
      </div>
    </div>
  );
}

/* ============================================================================
   STUB TAB — CAMPAIGNS
   ============================================================================ */
function CampaignsTab({ scope, ledger = [] }) {
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("All");
  const dd = dealerData(scope);
  const newRuns = ledger
    .filter((r) => r.scope && r.scope.trim() === scope.trim())
    .map((r) => ({ name: r.name, type: r.name, status: "New", isNew: true,
      channels: r.channels || ["Email", "SMS"], start: r.start || "Jun", end: r.end || "Jul",
      group: scope, rooftops: 1 }));
  const all = [...newRuns, ...dd.campaigns];
  const rows = all.filter((c) =>
    (statusF === "All" || c.status === statusF) &&
    (q === "" || c.name.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 600, color: D.navy, marginBottom: 4 }}>Campaigns</div>
      <div style={{ fontSize: 13, color: D.inkLight, marginBottom: 16 }}>{scope} · {rows.length} campaigns</div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns…"
          style={{ flex: 1, fontFamily: Dsans, fontSize: 13, color: D.ink, border: `1px solid ${D.border}`,
            borderRadius: 6, padding: "7px 12px", background: D.white }} />
        <select value={statusF} onChange={(e) => setStatusF(e.target.value)} style={{ fontFamily: Dsans, fontSize: 13,
          color: D.ink, border: `1px solid ${D.border}`, borderRadius: 6, padding: "7px 10px", background: D.white, cursor: "pointer" }}>
          {["All", "Active", "Scheduled", "Completed", "New"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div style={{ border: `1px solid ${D.border}`, borderRadius: 8, overflow: "hidden", background: D.white }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1.3fr 1fr 1fr 0.8fr", gap: 10, padding: "9px 16px",
          background: D.surface, borderBottom: `1px solid ${D.border}`, fontFamily: Dmono, fontSize: 10,
          letterSpacing: "0.06em", textTransform: "uppercase", color: D.inkLight }}>
          <div>Campaign</div><div>Type</div><div>Channels</div><div>Dates</div><div>Status</div>
        </div>
        {rows.map((c, i) => {
          const sc = STATUS_COLOR[c.status] || STATUS_COLOR.Active;
          return (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1.3fr 1fr 1fr 0.8fr", gap: 10,
              padding: "11px 16px", borderBottom: i < rows.length - 1 ? `1px solid ${D.border}` : "none", alignItems: "center",
              background: c.isNew ? "#f4f6fe" : "transparent" }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: D.navy, display: "flex", alignItems: "center", gap: 6 }}>
                  {c.name}
                  {c.isNew && <span style={{ fontFamily: Dmono, fontSize: 8.5, color: D.navy, background: "#e8ecfb",
                    borderRadius: 3, padding: "1px 5px", letterSpacing: "0.04em" }}>NEW</span>}
                </div>
                <div style={{ fontSize: 11, color: D.inkLight }}>{c.group} · {c.rooftops} rooftop{c.rooftops > 1 ? "s" : ""}</div>
              </div>
              <div style={{ fontSize: 13, color: D.inkMid }}>{c.type}</div>
              <div style={{ display: "flex", gap: 4 }}>
                {c.channels.map((ch) => (
                  <span key={ch} style={{ fontFamily: Dmono, fontSize: 10, color: D.teal, background: D.tealLight,
                    borderRadius: 3, padding: "1px 6px" }}>{ch}</span>
                ))}
              </div>
              <div style={{ fontFamily: Dmono, fontSize: 11.5, color: D.inkMid }}>{c.start}–{c.end}</div>
              <div><span style={{ fontFamily: Dmono, fontSize: 10.5, color: sc.c, background: sc.b,
                borderRadius: 3, padding: "2px 8px", fontWeight: 500 }}>{c.status}</span></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   STUB TAB — MILESTONES (list + mini calendar)
   ============================================================================ */
function MilestonesTab() {
  const kindColor = { review: D.amber, offer: D.teal, launch: D.navy, approval: D.amber, end: D.inkLight };
  // a tiny June calendar grid with milestone dots
  const days = Array.from({ length: 30 }, (_, i) => i + 1);
  const milestoneDays = { 8: "review", 12: "offer", 15: "launch", 20: "approval", 30: "end" };

  return (
    <div>
      <div style={{ fontSize: 20, fontWeight: 600, color: D.navy, marginBottom: 4 }}>Milestones</div>
      <div style={{ fontSize: 13, color: D.inkLight, marginBottom: 16 }}>June 2026 · upcoming across all campaigns in scope</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* list */}
        <div style={{ border: `1px solid ${D.border}`, borderRadius: 8, overflow: "hidden", background: D.white }}>
          <div style={{ padding: "10px 16px", borderBottom: `1px solid ${D.border}`, fontSize: 13, fontWeight: 600, color: D.navy }}>List</div>
          {STUB_MILESTONES.map((m, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px",
              borderBottom: i < STUB_MILESTONES.length - 1 ? `1px solid ${D.border}` : "none" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: kindColor[m.kind] || D.teal }} />
              <span style={{ fontFamily: Dmono, fontSize: 11, color: D.teal, minWidth: 44 }}>{m.date}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: D.ink }}>{m.milestone}</div>
                <div style={{ fontSize: 11, color: D.inkLight }}>{m.campaign}</div>
              </div>
            </div>
          ))}
        </div>

        {/* calendar */}
        <div style={{ border: `1px solid ${D.border}`, borderRadius: 8, overflow: "hidden", background: D.white }}>
          <div style={{ padding: "10px 16px", borderBottom: `1px solid ${D.border}`, fontSize: 13, fontWeight: 600, color: D.navy }}>Calendar</div>
          <div style={{ padding: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
              {["S","M","T","W","T","F","S"].map((d, i) => (
                <div key={i} style={{ fontFamily: Dmono, fontSize: 9, color: D.inkFaint, textAlign: "center", padding: "2px 0" }}>{d}</div>
              ))}
              {/* June 2026 starts on a Monday -> 1 leading blank */}
              <div></div>
              {days.map((d) => {
                const k = milestoneDays[d];
                return (
                  <div key={d} style={{ aspectRatio: "1", borderRadius: 5, display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center", fontSize: 11, position: "relative",
                    background: k ? D.tealLight : D.surface, color: k ? D.navy : D.inkLight,
                    fontWeight: k ? 600 : 400, border: k ? `1px solid ${D.tealMid}` : "1px solid transparent" }}>
                    {d}
                    {k && <span style={{ width: 4, height: 4, borderRadius: "50%", background: kindColor[k], marginTop: 1 }} />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   STUB TAB — OFFERS (offer configuration, per dealer)
   Simplified from real dealer offer matrices (e.g. Georgetown Infiniti):
   grouped by category, each offer with its discount type and range.
   ============================================================================ */
function OffersTab({ scope }) {
  const dd = dealerData(scope);
  const offers = dd.offers || [];
  // group by category
  const byCat = {};
  offers.forEach((o) => { (byCat[o.cat] = byCat[o.cat] || []).push(o); });

  const typeLabel = (o) => {
    if (o.type === "%") return `${o.min}–${o.max}% off`;
    if (o.type === "$") return `$${o.min}–$${o.max} off`;
    if (o.type === "fixed") return o.lo === o.hi ? `$${o.lo} fixed` : `$${o.lo}–$${o.hi} fixed`;
    if (o.type === "comp") return "Complimentary";
    if (o.type === "bundle") return "Bundle";
    return "—";
  };
  const typeColor = (t) => t === "comp" ? D.teal : t === "%" ? D.amber : t === "bundle" ? D.navy : D.inkMid;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={{ fontSize: 20, fontWeight: 600, color: D.navy }}>Offer configuration</div>
        <span style={{ fontFamily: Dmono, fontSize: 11, color: D.inkLight }}>{offers.length} active offers</span>
      </div>
      <div style={{ fontSize: 13, color: D.inkLight, marginBottom: 16 }}>
        {scope} · the offer matrix the engine draws from when it matches a customer to a deal
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {Object.entries(byCat).map(([cat, list]) => (
          <div key={cat} style={{ border: `1px solid ${D.border}`, borderRadius: 8, background: D.white, overflow: "hidden" }}>
            <div style={{ padding: "8px 14px", borderBottom: `1px solid ${D.border}`, background: D.surface,
              fontFamily: Dmono, fontSize: 10.5, letterSpacing: "0.08em", textTransform: "uppercase", color: D.teal }}>{cat}</div>
            {list.map((o, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                padding: "10px 14px", borderBottom: i < list.length - 1 ? `1px solid ${D.border}` : "none" }}>
                <span style={{ fontSize: 13, color: D.ink }}>{o.service}</span>
                <span style={{ fontFamily: Dmono, fontSize: 11.5, color: typeColor(o.type), whiteSpace: "nowrap" }}>{typeLabel(o)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 16, background: D.surface, border: `1px solid ${D.border}`, borderRadius: 8,
        padding: "10px 14px", fontSize: 12, color: D.inkLight, fontStyle: "italic" }}>
        In v1 this is the read-only view of the dealer's configured offers. The offer-generosity posture in Control Room
        moves the discount within each offer's allowed range — it never invents an offer outside this matrix.
      </div>
    </div>
  );
}

/* ============================================================================
   CAMPAIGN ORCHESTRATION STUDIO  —  v3 (observable-only / hold-out model)
   One screen inside the Dealer Relationship Portal: the dealer's operational cockpit.

   HONEST DATA STANCE — we model only what the DMS lets us observe:
     • A "visit" = a repair order (RO) appears in the attribution window after contact.
     • REDEMPTION IS UNOBSERVABLE. We never claim a customer "used" an offer.
     • The hold-out is the ENTIRE basis for impact: a randomly withheld group gets
       nothing; the difference in visit rate is what the campaign CAUSED.

   TWO INDEPENDENT AXES (recorded separately per campaign):
     Axis 1 — TARGETING (levers): who/how you reach -> t (0..1).
              Tighter -> less reach, wider contacted-vs-holdout gap, higher lift.
              Incremental visits peak at moderate tightness.
     Axis 2 — OFFER GENEROSITY (posture): how strong the offer is -> g (0..1).
              Stronger -> slightly more total visits, but ALSO lifts the
              would-have-come-anyway portion -> lift dilutes. No redemption/$ cost.

   METRICS (all observable):
     reach            contacted customers
     totalVisits      ROs in window among contacted        (HERO — but includes would-haves)
     incremental      totalVisits - (reach x holdoutRate)  (proof point — what we caused)
     lift %           incremental / totalVisits            ("% who came BECAUSE of us")
     dollarPerRO      revenue per RO (we have this)
     attribRevenue    incremental x $/RO                   (honest bottom line)

   Deterministic + monotonic; illustrative coefficients (not production).
   ============================================================================ */

const C = {
  navy: "#1b2a6b", navyDeep: "#0f1845", teal: "#15a0a0", tealBright: "#1fd3c4",
  amber: "#e8923a", red: "#c0453a", paper: "#f6f8fc", panel: "#ffffff",
  line: "#dde3f0", wire: "#c3cde0", text: "#1a2238", muted: "#6b7490",
  good: "#1f9d6b", faint: "#eef2f8",
};
const mono = "'Spline Sans Mono', ui-monospace, monospace";
const sans = "'Plus Jakarta Sans', system-ui, sans-serif";

const RUN_TOTAL_MS = 4200;
const RUN_TICK_MS = RUN_TOTAL_MS / 30;
const RESULT_DELAY_MS = 450;
const BASE_POP = 8400;

const POSTURES = ["conservative", "moderate", "aggressive"];
const POSTURE_G = { conservative: 0, moderate: 0.5, aggressive: 1 };
const POSTURE_DESC = {
  conservative: "Modest offer · short expiry · no stacking",
  moderate: "Standard offer · 30-day expiry · limited stacking",
  aggressive: "Strong offer · long expiry · stacking allowed",
};

/* ============================================================================
   CAMPAIGN DEFINITIONS
   levers map to targeting t; engine coefficients are observable-only.
     reachPenalty   tighter targeting shrinks contacted reach
     holdoutRate    would-have-come-anyway visit rate (campaign baseline)
     contactBase    contacted visit rate at t=0,g=0
     targetGap      how much tighter targeting widens contacted-vs-holdout
     offerNudge     how much generosity raises the contacted visit rate
     offerAnyway    how much generosity ALSO raises the would-have portion (dilutes lift)
     dpr            dollars per RO
   ============================================================================ */
const CAMPAIGNS = {
  enhancedDeclines: {
    name: "Enhanced declines", door: "event", hero: false,
    baseline: 410,
    note: "Event-scored. Confidence floor is an annoyance threshold.",
    levers: [
      { key: "confidence", label: "Confidence floor", kind: "slider",
        min: 90, max: 99, step: 1, unit: "%", tightAt: "high", tighten_only: true,
        help: "Higher floor = tighter, higher-quality targeting. Don't loosen — it annoys loyal customers." },
    ],
    reachPenalty: 0.4, holdoutRate: 0.18, contactBase: 0.30, targetGap: 0.14,
    offerNudge: 0.04, offerAnyway: 0.03, dpr: 210,
  },
  alternateDealer: {
    name: "Alternate dealer", door: "event", hero: false,
    baseline: 320,
    note: "Needs multiple rooftops in proximity. Geography-aware threshold.",
    levers: [
      { key: "driveTime", label: "Drive-time threshold", kind: "slider",
        min: 15, max: 60, step: 5, unit: " min", tightAt: "low",
        help: "Shorter threshold = tighter targeting (clearer 'closer store' case)." },
    ],
    reachPenalty: 0.5, holdoutRate: 0.06, contactBase: 0.12, targetGap: 0.12,
    offerNudge: 0.04, offerAnyway: 0.028, dpr: 360,
  },
  conquest: {
    name: "Conquest", door: "event", hero: true,
    baseline: 640,
    note: "Third-party prospects. Radius, pixel, frequency cap.",
    levers: [
      { key: "radius", label: "Population radius", kind: "slider",
        min: 5, max: 30, step: 5, unit: " mi", tightAt: "low",
        help: "Smaller radius = tighter targeting, fewer but better-matched prospects." },
      { key: "pixel", label: "Pixel campaign", kind: "toggle",
        help: "Pixel prospects are the most likely to visit — raises the contacted-vs-holdout gap." },
      { key: "freqCap", label: "Frequency cap", kind: "slider",
        min: 1, max: 6, step: 1, unit: "/mo", tightAt: "low",
        help: "Lower cap = fewer touches, less fatigue, higher quality." },
    ],
    reachPenalty: 0.55, holdoutRate: 0.04, contactBase: 0.09, targetGap: 0.13,
    offerNudge: 0.045, offerAnyway: 0.03, dpr: 300,
  },
  serviceInterval: {
    name: "Service interval", door: "scored", hero: true,
    baseline: 930,
    note: "Scored door. Mileage window, driver-sensitivity, frequency cap.",
    levers: [
      { key: "window", label: "Mileage window", kind: "slider",
        min: 1000, max: 3000, step: 250, unit: " mi", prefix: "±", tightAt: "low",
        help: "Narrower window = tighter timing, owners closer to their true service moment." },
      { key: "driverSensitive", label: "Driver-sensitive window", kind: "toggle",
        help: "Scale the window to each customer's miles-per-day — raises quality." },
      { key: "freqCap", label: "Frequency cap", kind: "slider",
        min: 1, max: 6, step: 1, unit: "/mo", tightAt: "low",
        help: "Lower cap = fewer touches, less fatigue." },
    ],
    reachPenalty: 0.45, holdoutRate: 0.12, contactBase: 0.20, targetGap: 0.16,
    offerNudge: 0.05, offerAnyway: 0.035, dpr: 340,
  },
  reactivation: {
    name: "Reactivation", door: "scored", hero: false,
    baseline: 540, thin: true,
    note: "Scoring is fixed — we don't touch the model. Mail population + cap.",
    levers: [
      { key: "mailPop", label: "Direct-mail population", kind: "slider",
        min: 100, max: 500, step: 50, unit: "", tightAt: "low",
        help: "Smaller mail population = focus on the very best non-email customers." },
      { key: "freqCap", label: "Frequency cap", kind: "slider",
        min: 1, max: 6, step: 1, unit: "/mo", tightAt: "low",
        help: "Lower cap = fewer touches." },
    ],
    reachPenalty: 0.35, holdoutRate: 0.08, contactBase: 0.16, targetGap: 0.12,
    offerNudge: 0.045, offerAnyway: 0.03, dpr: 310,
  },
  atRisk: {
    name: "At risk", door: "scored", hero: false,
    baseline: 480,
    note: "7–11 months inactive. Multi-point inspection anchor.",
    levers: [
      { key: "inactivityBand", label: "Inactivity band width", kind: "slider",
        min: 1, max: 5, step: 1, unit: " mo", tightAt: "low",
        help: "Narrower band = tighter targeting around the at-risk moment." },
    ],
    reachPenalty: 0.4, holdoutRate: 0.07, contactBase: 0.14, targetGap: 0.13,
    offerNudge: 0.045, offerAnyway: 0.03, dpr: 300,
  },
  endOfWarranty: {
    name: "End of warranty", door: "scored", hero: false,
    baseline: 360,
    note: "Send cadence + a service→sales content tilt as warranty rolls off.",
    levers: [
      { key: "cadence", label: "Send cadence", kind: "slider",
        min: 2, max: 5, step: 1, unit: " sends", tightAt: "low",
        help: "Fewer, better-timed sends = tighter targeting, less fatigue." },
      { key: "salesTilt", label: "Tilt toward sales", kind: "toggle",
        help: "Roll service customers into sales as warranty ends." },
    ],
    reachPenalty: 0.45, holdoutRate: 0.09, contactBase: 0.17, targetGap: 0.12,
    offerNudge: 0.04, offerAnyway: 0.028, dpr: 380,
  },
  tradeIn: {
    name: "Trade-in", door: "scored", hero: true,
    baseline: 700,
    note: "Sample-size requirement + outlier detection. Co-runs with others.",
    levers: [
      { key: "sampleSize", label: "Sample-size requirement", kind: "slider",
        min: 20, max: 30, step: 1, unit: " veh", tightAt: "high",
        help: "Higher requirement = tighter, cleaner patterns (fewer false signals)." },
      { key: "outlier", label: "Outlier detection", kind: "toggle",
        help: "Excludes 1-month flips and 20-year holds — raises quality at smaller samples." },
    ],
    reachPenalty: 0.5, holdoutRate: 0.05, contactBase: 0.11, targetGap: 0.12,
    offerNudge: 0.04, offerAnyway: 0.028, dpr: 520,
  },
  oemRetention: {
    name: "OEM retention", door: "scored", hero: false,
    baseline: 590, thin: true, locked: true,
    note: "Bound by OEM rules — we own none of them. Offer is the only real lever.",
    levers: [
      { key: "offerEmphasis", label: "Offer emphasis", kind: "toggle",
        help: "Eligibility windows are fixed by the OEM. Only the offer flexes." },
    ],
    reachPenalty: 0.1, holdoutRate: 0.16, contactBase: 0.24, targetGap: 0.05,
    offerNudge: 0.04, offerAnyway: 0.03, dpr: 330,
  },
};

const CAMPAIGN_ORDER = [
  "enhancedDeclines", "alternateDealer", "conquest",
  "serviceInterval", "reactivation", "atRisk",
  "endOfWarranty", "tradeIn", "oemRetention",
];

/* ============================================================================
   ENGINE — observable-only, deterministic
   ============================================================================ */
function targetingT(cKey, levers) {
  const c = CAMPAIGNS[cKey];
  const sliders = c.levers.filter((l) => l.kind === "slider");
  let acc = 0, n = 0;
  sliders.forEach((lv) => {
    const v = levers[lv.key];
    let frac = (v - lv.min) / (lv.max - lv.min);
    if (lv.tightAt === "low") frac = 1 - frac;
    acc += frac; n += 1;
  });
  let t = n ? acc / n : 0.5;
  c.levers.filter((l) => l.kind === "toggle").forEach((lv) => {
    if (levers[lv.key]) t = Math.min(1, t + 0.12);
  });
  return Math.max(0, Math.min(1, t));
}

function computeOutcome(cKey, posture, levers, scaleFactor = 1) {
  const c = CAMPAIGNS[cKey];
  const t = targetingT(cKey, levers);
  const g = POSTURE_G[posture];

  const reach = Math.round(c.baseline * scaleFactor * (1 - c.reachPenalty * t));
  const contactedRate = c.contactBase + c.targetGap * t + c.offerNudge * g;
  const holdoutRate = c.holdoutRate + c.offerAnyway * g;          // generosity lifts would-haves too
  const totalVisits = Math.round(reach * contactedRate);
  const wouldHaveAnyway = Math.round(reach * holdoutRate);
  const incremental = Math.max(0, totalVisits - wouldHaveAnyway);
  const lift = totalVisits > 0 ? Math.round((incremental / totalVisits) * 100) : 0;
  const attribRevenue = incremental * c.dpr;

  return { t, g, reach, contactedRate, holdoutRate, totalVisits, wouldHaveAnyway,
    incremental, lift, dpr: c.dpr, attribRevenue, scaleFactor };
}

/* targeting curve (hero): incremental visits peak interior; reach falls; lift rises */
function targetingCurve(cKey, posture) {
  const c = CAMPAIGNS[cKey];
  const g = POSTURE_G[posture];
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const reach = c.baseline * (1 - c.reachPenalty * t);
    const contactedRate = c.contactBase + c.targetGap * t + c.offerNudge * g;
    const holdoutRate = c.holdoutRate + c.offerAnyway * g;
    const total = reach * contactedRate;
    const incr = Math.max(0, total - reach * holdoutRate);
    const lift = total > 0 ? (incr / total) * 100 : 0;
    pts.push({ t, reach, incr, lift });
  }
  return pts;
}

function defaultLevers(cKey) {
  const c = CAMPAIGNS[cKey];
  const out = {};
  c.levers.forEach((lv) => {
    if (lv.kind === "slider") out[lv.key] = Math.round((lv.min + lv.max) / 2 / lv.step) * lv.step;
    else if (lv.kind === "toggle") out[lv.key] = false;
  });
  return out;
}
function aggressiveCount(postures) { return Object.values(postures).filter((p) => p === "aggressive").length; }

/* ============================================================================
   HOOK + FORMAT
   ============================================================================ */
function useRevealCount(target, active, ms = 850) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    if (!active) { setVal(0); return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick); else setVal(target);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, active, ms]);
  return val;
}
const fmt = (n) => Math.round(n).toLocaleString();
const money = (n) => "$" + Math.round(n).toLocaleString();
const moneyK = (n) => "$" + (Math.round(n / 100) / 10).toFixed(1) + "k";

/* ============================================================================
   SMALL UI
   ============================================================================ */
function StageRail({ stage }) {
  const steps = ["Pick", "Set", "Run", "Results"];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
      {steps.map((s, i) => {
        const active = i === stage, done = i < stage;
        return (
          <React.Fragment key={s}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontFamily: mono, fontSize: 11.5,
              letterSpacing: "0.04em", color: active ? C.navy : done ? C.teal : C.muted, fontWeight: active ? 600 : 400 }}>
              <span style={{ width: 18, height: 18, borderRadius: "50%", display: "inline-flex", alignItems: "center",
                justifyContent: "center", fontSize: 10, background: active ? C.navy : done ? C.teal : C.faint,
                color: active || done ? "#fff" : C.muted, border: active || done ? "none" : `1px solid ${C.wire}` }}>
                {done ? "✓" : i + 1}</span>{s}
            </div>
            {i < steps.length - 1 && <span style={{ color: C.wire, fontSize: 12 }}>›</span>}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function Lever({ lever, value, onChange }) {
  if (lever.kind === "toggle") {
    return (
      <div style={{ marginBottom: 11 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, color: C.text }}>{lever.label}</span>
          <button onClick={() => onChange(lever.key, !value)} style={{ border: "none", background: "none",
            cursor: "pointer", padding: 0, color: value ? C.teal : C.wire, fontFamily: mono, fontSize: 12.5,
            display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 30, height: 17, borderRadius: 10, position: "relative",
              background: value ? C.teal : C.wire, transition: "background .2s", display: "inline-block" }}>
              <span style={{ position: "absolute", top: 2, left: value ? 15 : 2, width: 13, height: 13,
                borderRadius: "50%", background: "#fff", transition: "left .2s" }} /></span>
            {value ? "on" : "off"}
          </button>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 3, lineHeight: 1.5 }}>{lever.help}</div>
      </div>
    );
  }
  const display = (lever.prefix || "") + value.toLocaleString() + (lever.unit || "");
  return (
    <div style={{ marginBottom: 11 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 12.5, color: C.text }}>{lever.label}
          {lever.tighten_only && <span style={{ fontFamily: mono, fontSize: 10, color: C.amber, marginLeft: 6 }}>tighten only</span>}
        </span>
        <span style={{ fontFamily: mono, fontSize: 12.5, color: C.navy, fontWeight: 600 }}>{display}</span>
      </div>
      <input type="range" min={lever.min} max={lever.max} step={lever.step} value={value}
        onChange={(e) => onChange(lever.key, Number(e.target.value))} style={{ width: "100%", accentColor: C.teal }} />
      <div style={{ fontSize: 11, color: C.muted, marginTop: 2, lineHeight: 1.5 }}>{lever.help}</div>
    </div>
  );
}

function TargetingCurve({ campaignKey, posture, currentT }) {
  const pts = targetingCurve(campaignKey, posture);
  const W = 300, H = 140, padL = 28, padR = 14, padT = 14, padB = 22;
  const maxReach = Math.max(...pts.map((p) => p.reach));
  const maxIncr = Math.max(...pts.map((p) => p.incr), 1);
  const maxLift = Math.max(...pts.map((p) => p.lift), 1);
  const x = (t) => padL + t * (W - padL - padR);
  const yR = (v) => padT + (1 - v / maxReach) * (H - padT - padB);
  const yI = (v) => padT + (1 - v / maxIncr) * (H - padT - padB);
  const yL = (v) => padT + (1 - Math.max(0, v) / maxLift) * (H - padT - padB);
  const mk = (sel, yfn) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${yfn(sel(p)).toFixed(1)}`).join(" ");
  const peak = pts.reduce((a, b) => (b.incr > a.incr ? b : a), pts[0]);
  const near = pts.reduce((a, b) => (Math.abs(b.t - currentT) < Math.abs(a.t - currentT) ? b : a), pts[0]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img"
      aria-label="Targeting tradeoff: incremental visits peak at moderate tightness; reach falls and lift rises as targeting tightens.">
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={C.line} strokeWidth="1" />
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={C.line} strokeWidth="1" />
      <path d={mk((p) => p.reach, yR)} fill="none" stroke={C.navy} strokeWidth="1.4" opacity="0.35" />
      <path d={mk((p) => p.lift, yL)} fill="none" stroke={C.amber} strokeWidth="1.4" opacity="0.6" />
      <path d={mk((p) => p.incr, yI)} fill="none" stroke={C.teal} strokeWidth="2.4" />
      <circle cx={x(peak.t)} cy={yI(peak.incr)} r="3" fill={C.teal} />
      <text x={x(peak.t) + 5} y={yI(peak.incr) - 3} fontFamily={mono} fontSize="9" fill={C.muted}>peak</text>
      <line x1={x(currentT)} y1={padT} x2={x(currentT)} y2={H - padB} stroke={C.navy} strokeWidth="1" strokeDasharray="3 3" opacity="0.45" />
      <circle cx={x(near.t)} cy={yI(near.incr)} r="4" fill="#fff" stroke={C.navy} strokeWidth="2" />
      <text x={padL + 2} y={padT + 8} fontFamily={mono} fontSize="8" fill={C.navy}>reach</text>
      <text x={W - padR - 26} y={padT + 8} fontFamily={mono} fontSize="8" fill={C.amber}>lift</text>
      <text x={padL + 2} y={H - 5} fontFamily={mono} fontSize="8" fill={C.teal}>incremental visits (← broad · tight →)</text>
    </svg>
  );
}

/* ============================================================================
   MAIN
   ============================================================================ */
function OrchestrationStudio({ scope = "Flow Auto Group", ledger, setLedger }) {
  const [view, setView] = useState("run");
  const [stage, setStage] = useState(0);
  const [picked, setPicked] = useState(null);
  const [postures, setPostures] = useState(() => {
    const o = {}; CAMPAIGN_ORDER.forEach((k) => (o[k] = "moderate")); return o;
  });
  const [leverState, setLeverState] = useState({});
  const [expanded, setExpanded] = useState(null);
  const [runDay, setRunDay] = useState(0);
  const [outcome, setOutcome] = useState(null);
  const REC_THRESHOLD = 5;
  const scopeBase = dealerData(scope).base;

  useEffect(() => {
    const id = "orch-fonts";
    if (!document.getElementById(id)) {
      const l = document.createElement("style");
      l.id = id;
      l.textContent = `@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Spline+Sans+Mono:wght@400;500;600&display=swap');`;
      document.head.appendChild(l);
    }
  }, []);

  function curLevers() { return leverState[picked] || defaultLevers(picked); }
  function setLever(key, val) { setLeverState((s) => ({ ...s, [picked]: { ...curLevers(), [key]: val } })); }
  function setPosture(p) { setPostures((s) => ({ ...s, [picked]: p })); }

  useEffect(() => {
    if (stage !== 2 || !picked) return;
    setRunDay(0);
    let day = 0;
    const iv = setInterval(() => {
      day += 1; setRunDay(day);
      if (day >= 30) {
        clearInterval(iv);
        const oc = computeOutcome(picked, postures[picked], curLevers(), scopeBase / 8400);
        setTimeout(() => { setOutcome(oc); setStage(3); }, RESULT_DELAY_MS);
      }
    }, RUN_TICK_MS);
    return () => clearInterval(iv);
    // eslint-disable-next-line
  }, [stage, picked]);

  function pick(k) {
    setPicked(k);
    if (!leverState[k]) setLeverState((s) => ({ ...s, [k]: defaultLevers(k) }));
    setStage(1);
  }
  function commitAndRun() { setStage(2); }
  function recordAndReset() {
    const c = CAMPAIGNS[picked];
    const row = {
      id: Date.now(),
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      campaign: picked, name: c.name, door: c.door,
      levers: { ...curLevers() },
      targeting_t: +outcome.t.toFixed(2),
      posture: postures[picked],
      reach: outcome.reach, totalVisits: outcome.totalVisits, incremental: outcome.incremental,
      lift: outcome.lift, dpr: outcome.dpr, attribRevenue: outcome.attribRevenue,
      // tags so the Dashboard / Campaigns tabs can surface this run as "new this month"
      scope, type: c.name, status: "New", isNew: true,
      channels: ["Email", "SMS"], start: "Jun", end: "Jul",
    };
    setLedger((l) => [row, ...l]);
    setPicked(null); setOutcome(null); setStage(0);
  }

  const aggro = aggressiveCount(postures);
  const guardrailTrip = picked && postures[picked] === "aggressive" && aggro >= 3;

  return (
    <div style={{ fontFamily: sans, color: C.text, background: C.paper, padding: "24px 28px 36px",
      borderRadius: 14, margin: "0 auto", border: `1px solid ${C.line}` }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 5 }}>
        <div>
          <div style={{ fontSize: 19, fontWeight: 700, color: C.navy, letterSpacing: "-0.01em" }}>Campaign orchestration</div>
          <div style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>
            Set targeting and offer, run the month, prove impact against a hold-out.
          </div>
        </div>
        <div style={{ display: "inline-flex", border: `1px solid ${C.wire}`, borderRadius: 8, overflow: "hidden" }}>
          {["run", "ledger"].map((v) => (
            <button key={v} onClick={() => setView(v)} style={{ border: "none", cursor: "pointer", padding: "6px 14px",
              fontSize: 12.5, fontFamily: sans, textTransform: "capitalize", background: view === v ? C.navy : "#fff",
              color: view === v ? "#fff" : C.muted, fontWeight: view === v ? 600 : 400 }}>
              {v}{v === "ledger" && ledger.length ? ` · ${ledger.length}` : ""}</button>
          ))}
        </div>
      </div>

      <div style={{ fontFamily: mono, fontSize: 11, color: C.wire, marginBottom: 18 }}>
        {scope.trim()} · base {scopeBase.toLocaleString()} customers
      </div>

      {view === "run" ? (
        <RunFlow {...{ stage, picked, postures, setPosture, curLevers, setLever, pick,
          commitAndRun, recordAndReset, runDay, outcome, guardrailTrip, scale: scopeBase / 8400 }} />
      ) : (
        <LedgerView ledger={ledger} expanded={expanded} setExpanded={setExpanded} threshold={REC_THRESHOLD} />
      )}
    </div>
  );
}

/* ============================================================================
   RUN FLOW
   ============================================================================ */
function RunFlow(props) {
  const { stage, picked, postures, setPosture, curLevers, setLever, pick,
    commitAndRun, recordAndReset, runDay, outcome, guardrailTrip, scale = 1 } = props;
  return (
    <div>
      <StageRail stage={stage} />
      {stage === 0 && <PickStage onPick={pick} />}
      {stage === 1 && picked && (
        <LeverStage campaignKey={picked} posture={postures[picked]} setPosture={setPosture}
          levers={curLevers()} setLever={setLever} onCommit={commitAndRun} guardrailTrip={guardrailTrip} scale={scale} />
      )}
      {stage === 2 && picked && <RunStage campaignKey={picked} runDay={runDay} levers={curLevers()} posture={postures[picked]} scale={scale} />}
      {stage === 3 && picked && outcome && (
        <ResultStage campaignKey={picked} posture={postures[picked]} levers={curLevers()} outcome={outcome} onRecord={recordAndReset} />
      )}
    </div>
  );
}

function PickStage({ onPick }) {
  const groups = [
    { label: "Event door", keys: CAMPAIGN_ORDER.filter((k) => CAMPAIGNS[k].door === "event") },
    { label: "Scored door", keys: CAMPAIGN_ORDER.filter((k) => CAMPAIGNS[k].door === "scored") },
  ];
  return (
    <div>
      {groups.map((g) => (
        <div key={g.label} style={{ marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", color: C.wire, marginBottom: 8, textTransform: "uppercase" }}>{g.label}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {g.keys.map((k) => {
              const c = CAMPAIGNS[k];
              return (
                <button key={k} onClick={() => onPick(k)} style={{ textAlign: "left", cursor: "pointer", background: "#fff",
                  border: `1px solid ${C.line}`, borderRadius: 9, padding: "11px 12px", fontFamily: sans, transition: "border .15s" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.teal; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.line; }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, display: "flex", alignItems: "center", gap: 6 }}>
                    {c.door === "event" && <span style={{ color: C.amber, fontSize: 13 }}>⚡</span>}{c.name}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 4, lineHeight: 1.45 }}>{c.note}</div>
                  {(c.thin || c.locked) && (
                    <div style={{ fontFamily: mono, fontSize: 9.5, color: C.amber, marginTop: 6 }}>
                      {c.locked ? "OEM-locked · offer only" : "limited levers"}</div>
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

function LeverStage({ campaignKey, posture, setPosture, levers, setLever, onCommit, guardrailTrip, scale = 1 }) {
  const c = CAMPAIGNS[campaignKey];
  const proj = computeOutcome(campaignKey, posture, levers, scale);
  const reachDelta = proj.reach - Math.round(c.baseline * scale);
  return (
    <div style={{ border: `1px solid ${C.navy}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navy, padding: "8px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>{c.name}</span>
        <span style={{ fontFamily: mono, fontSize: 10.5, color: C.tealBright, letterSpacing: "0.06em" }}>{c.door} door · set the hypothesis</span>
      </div>
      <div style={{ padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: c.hero ? "1.15fr 1fr" : "1fr", gap: 18 }}>
          <div>
            <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: "0.08em", color: C.teal, marginBottom: 8 }}>
              AXIS 1 · TARGETING — who &amp; how you reach</div>
            {c.levers.map((lv) => (<Lever key={lv.key} lever={lv} value={levers[lv.key]} onChange={setLever} />))}
            <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: "0.08em", color: C.amber, margin: "14px 0 8px" }}>
              AXIS 2 · OFFER — how strong the offer is</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 6 }}>
              {POSTURES.map((p) => {
                const on = posture === p;
                return (
                  <button key={p} onClick={() => setPosture(p)} style={{ cursor: "pointer", fontFamily: sans, fontSize: 12.5,
                    padding: "7px 0", textTransform: "capitalize", borderRadius: 8,
                    border: on ? `2px solid ${C.amber}` : `1px solid ${C.line}`,
                    background: on ? "#fdf3e9" : "#fff", color: on ? "#9a5a16" : C.muted, fontWeight: on ? 600 : 400 }}>{p}</button>
                );
              })}
            </div>
            <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.5, minHeight: 30 }}>{POSTURE_DESC[posture]}</div>
          </div>
          {c.hero && (
            <div>
              <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 1 }}>Targeting tradeoff</div>
              <div style={{ fontFamily: mono, fontSize: 10, color: C.wire, marginBottom: 4 }}>incremental visits peak at moderate tightness</div>
              <TargetingCurve campaignKey={campaignKey} posture={posture} currentT={proj.t} />
            </div>
          )}
        </div>

        {/* projection band: reach is set now; visits/lift/revenue are projections */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 14 }}>
          <ProjCell label="Projected reach" value={fmt(proj.reach)} sub={`${reachDelta >= 0 ? "+" : ""}${fmt(reachDelta)} vs base`} subColor={reachDelta >= 0 ? C.teal : C.amber} solid />
          <ProjCell label="Est. total visits" value={fmt(proj.totalVisits)} sub="incl. would-haves" />
          <ProjCell label="Est. incremental" value={fmt(proj.incremental)} sub="caused by us" subColor={C.teal} />
          <ProjCell label="Est. held-out lift" value={`${proj.lift}%`} sub="because of us" subColor={C.good} />
        </div>
        <div style={{ fontFamily: mono, fontSize: 10, color: C.wire, marginTop: 6 }}>
          reach is set now · visits, incremental &amp; lift are projections — the binding result resolves after the 30-day run against a hold-out
        </div>

        {guardrailTrip && (
          <div style={{ marginTop: 12, background: "#fdf3e9", border: `1px solid ${C.amber}`, borderRadius: 8,
            padding: "9px 13px", fontSize: 12, color: "#9a5a16", lineHeight: 1.5 }}>
            ⚠ Three or more campaigns set to a strong offer. Keep at least one conservative — blanket-strong offers train customers to wait for coupons and over-mail your base.
          </div>
        )}
        <div style={{ marginTop: 14 }}>
          <button onClick={onCommit} style={{ cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 600,
            padding: "9px 20px", borderRadius: 8, border: "none", background: C.navy, color: "#fff" }}>
            Commit hypothesis &amp; run 30 days →</button>
        </div>
      </div>
    </div>
  );
}

function ProjCell({ label, value, sub, subColor, solid }) {
  return (
    <div style={{ background: solid ? C.faint : "#fff", border: `1px solid ${C.line}`, borderRadius: 9, padding: "9px 11px" }}>
      <div style={{ fontSize: 10.5, color: C.muted }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: C.navy, fontFamily: mono }}>{value}</div>
      <div style={{ fontSize: 10, color: subColor || C.muted, fontFamily: mono, marginTop: 1 }}>{sub}</div>
    </div>
  );
}

function RunStage({ campaignKey, runDay, levers, posture, scale = 1 }) {
  const c = CAMPAIGNS[campaignKey];
  const proj = computeOutcome(campaignKey, posture, levers, scale);
  const pct = Math.round((runDay / 30) * 100);
  const sent = Math.round(proj.reach * Math.min(1, runDay / 12));
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navyDeep, padding: "8px 16px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.08em", color: C.tealBright }}>
        RUNNING 30 DAYS · DECISION LOCKED · HOLD-OUT WITHHELD</div>
      <div style={{ padding: "34px 20px", textAlign: "center", background: "#fff" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 4 }}>{c.name}</div>
        <div style={{ fontFamily: mono, fontSize: 12, color: C.muted, marginBottom: 18, textTransform: "capitalize" }}>
          {posture} offer · targeting locked</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 16 }}>
          <span style={{ fontFamily: mono, fontSize: 11, color: C.wire }}>day</span>
          <div style={{ width: 200, height: 7, background: C.faint, borderRadius: 7, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: C.teal, transition: "width .1s linear" }} /></div>
          <span style={{ fontFamily: mono, fontSize: 13, color: C.navy, fontWeight: 600, minWidth: 46 }}>{runDay} / 30</span>
        </div>
        <div style={{ fontFamily: mono, fontSize: 11.5, color: C.muted }}>{fmt(sent)} contacted · watching for repair orders…</div>
        <div style={{ fontFamily: mono, fontSize: 10.5, color: C.wire, marginTop: 12 }}>impact measured vs the withheld hold-out at day 30</div>
      </div>
    </div>
  );
}

function ResultStage({ campaignKey, posture, levers, outcome, onRecord }) {
  const c = CAMPAIGNS[campaignKey];
  const totalV = useRevealCount(outcome.totalVisits, true, 750);
  const incr = useRevealCount(outcome.incremental, true, 850);
  const wouldHave = useRevealCount(outcome.wouldHaveAnyway, true, 700);
  const rev = useRevealCount(outcome.attribRevenue, true, 950);
  const lift = useRevealCount(outcome.lift, true, 1000);

  const leverSummary = c.levers.map((lv) => {
    const v = levers[lv.key];
    if (lv.kind === "toggle") return `${lv.label.toLowerCase()} ${v ? "on" : "off"}`;
    return `${lv.label.toLowerCase()} ${(lv.prefix || "")}${v.toLocaleString()}${lv.unit || ""}`;
  }).join(" · ");

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ background: C.navyDeep, padding: "8px 16px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.08em", color: C.tealBright }}>
        RESULTS · MEASURED AGAINST HOLD-OUT</div>
      <div style={{ padding: 16, background: "#fff" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 12 }}>{c.name}</div>

        {/* HERO: total visits, with incremental as the proof point beside it */}
        <div style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr", gap: 8, marginBottom: 8 }}>
          <div style={{ background: C.navy, borderRadius: 10, padding: "12px 14px" }}>
            <div style={{ fontSize: 11, color: C.tealBright }}>Total visits after contact</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: mono, color: "#fff", lineHeight: 1.1 }}>{fmt(totalV)}</div>
            <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.55)", fontFamily: mono, marginTop: 2 }}>
              of {fmt(outcome.reach)} contacted · includes ~{fmt(wouldHave)} who'd have come anyway</div>
          </div>
          <div style={{ background: "#eafaf4", border: `1px solid #b7e6d2`, borderRadius: 10, padding: "12px 14px" }}>
            <div style={{ fontSize: 11, color: C.good, fontWeight: 600 }}>Incremental visits</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: mono, color: C.good, lineHeight: 1.1 }}>{fmt(incr)}</div>
            <div style={{ fontSize: 10.5, color: C.muted, fontFamily: mono, marginTop: 2 }}>cars we actually caused</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          <SecCell label="Held-out lift" value={`${Math.round(lift)}%`} note="came because of us" noteColor={C.good} />
          <SecCell label="Attributable revenue" value={moneyK(rev)} note={`${fmt(incr)} incremental × ${money(outcome.dpr)}/RO`} />
        </div>

        {/* the honest one-liner the dealer can repeat */}
        <div style={{ background: C.faint, borderRadius: 9, padding: "10px 13px", fontSize: 12, color: C.text, lineHeight: 1.6, marginBottom: 12 }}>
          Of the <strong>{fmt(outcome.totalVisits)}</strong> who came in after we reached them, about <strong style={{ color: C.good }}>{outcome.lift}%</strong> came <em>because</em> of us — measured against a randomly withheld hold-out who got nothing. We don't track coupon redemption; the hold-out is the proof.
        </div>

        <div style={{ border: `1px solid ${C.line}`, borderRadius: 9, padding: "10px 13px", display: "flex", gap: 9, alignItems: "flex-start" }}>
          <span style={{ color: C.teal, fontSize: 15, lineHeight: 1.2 }}>⛓</span>
          <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6 }}>
            <span style={{ color: C.teal, fontFamily: mono, fontSize: 11 }}>TARGETING</span> {leverSummary}<br />
            <span style={{ color: C.amber, fontFamily: mono, fontSize: 11 }}>OFFER</span> <span style={{ textTransform: "capitalize", color: C.text }}>{posture}</span>
            <span> — both recorded against this outcome. Repeat across campaigns and the rooftop learns what pays off.</span>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <button onClick={onRecord} style={{ cursor: "pointer", fontFamily: sans, fontSize: 13.5, fontWeight: 600,
            padding: "9px 18px", borderRadius: 8, border: "none", background: C.teal, color: "#fff" }}>
            ↻ Record &amp; run another</button>
        </div>
      </div>
    </div>
  );
}

function SecCell({ label, value, note, noteColor }) {
  return (
    <div style={{ background: C.faint, borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontSize: 11, color: C.muted }}>{label}</div>
      <div style={{ fontSize: 21, fontWeight: 700, fontFamily: mono, color: C.navy, lineHeight: 1.1 }}>{value}</div>
      <div style={{ fontSize: 10.5, color: noteColor || C.muted, fontFamily: mono, marginTop: 2 }}>{note}</div>
    </div>
  );
}

/* ============================================================================
   LEDGER
   ============================================================================ */
function LedgerView({ ledger, expanded, setExpanded, threshold }) {
  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: C.navy, marginBottom: 2 }}>Decision ledger</div>
      <div style={{ fontFamily: mono, fontSize: 11, color: C.muted, marginBottom: 14 }}>
        auditable log · decision → hold-out-measured outcome, dated, across time</div>

      {ledger.length === 0 ? (
        <div style={{ border: `1px dashed ${C.wire}`, borderRadius: 10, padding: "28px 16px", textAlign: "center", color: C.muted, fontSize: 13 }}>
          No decisions logged yet. Run a campaign and the dated decision-outcome row lands here.</div>
      ) : (
        <div style={{ border: `1px solid ${C.line}`, borderRadius: 10, overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1.15fr 0.8fr 0.6fr 0.7fr 0.55fr 0.75fr 22px", gap: 6,
            padding: "7px 12px", background: C.faint, fontFamily: mono, fontSize: 9.5, letterSpacing: "0.03em", color: C.muted }}>
            <div>DATE</div><div>CAMPAIGN</div><div>OFFER</div><div>VISITS</div><div>INCR</div><div>LIFT</div><div>REV</div><div></div>
          </div>
          {ledger.map((r) => {
            const open = expanded === r.id;
            const leverDetail = Object.entries(r.levers).map(([k, v]) =>
              `${k}: ${typeof v === "boolean" ? (v ? "on" : "off") : v.toLocaleString()}`).join(" · ");
            return (
              <div key={r.id}>
                <div onClick={() => setExpanded(open ? null : r.id)} style={{ display: "grid",
                  gridTemplateColumns: "0.7fr 1.15fr 0.8fr 0.6fr 0.7fr 0.55fr 0.75fr 22px", gap: 6, padding: "9px 12px",
                  borderTop: `1px solid ${C.line}`, fontSize: 12, alignItems: "center", cursor: "pointer" }}>
                  <div style={{ fontFamily: mono, fontSize: 10, color: C.muted }}>{r.date}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
                    {r.door === "event" && <span style={{ color: C.amber, fontSize: 10 }}>⚡</span>}
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span></div>
                  <div style={{ textTransform: "capitalize", fontSize: 11.5,
                    color: r.posture === "aggressive" ? C.amber : r.posture === "conservative" ? C.muted : "#9a5a16" }}>{r.posture}</div>
                  <div style={{ fontFamily: mono, fontSize: 11.5 }}>{fmt(r.totalVisits)}</div>
                  <div style={{ fontFamily: mono, fontSize: 11.5, fontWeight: 600, color: C.good }}>{fmt(r.incremental)}</div>
                  <div style={{ fontFamily: mono, fontSize: 11.5, color: C.good }}>{r.lift}%</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: C.navy }}>{moneyK(r.attribRevenue)}</div>
                  <div style={{ color: C.wire }}>{open ? "▾" : "▸"}</div>
                </div>
                {open && (
                  <div style={{ padding: "8px 12px 12px", background: C.faint, borderTop: `1px solid ${C.line}`,
                    fontFamily: mono, fontSize: 10.5, color: C.muted, lineHeight: 1.8 }}>
                    <div><span style={{ color: C.teal }}>targeting (t={r.targeting_t})</span> — {leverDetail}</div>
                    <div><span style={{ color: C.amber }}>offer</span> — {r.posture} · {POSTURE_DESC[r.posture].toLowerCase()}</div>
                    <div><span style={{ color: C.wire }}>total visits:</span> {fmt(r.totalVisits)} &nbsp;·&nbsp;
                      <span style={{ color: C.wire }}>incremental:</span> {fmt(r.incremental)} &nbsp;·&nbsp;
                      <span style={{ color: C.wire }}>lift:</span> {r.lift}% &nbsp;·&nbsp;
                      <span style={{ color: C.wire }}>$/RO:</span> {money(r.dpr)} &nbsp;·&nbsp;
                      <span style={{ color: C.wire }}>attrib revenue:</span> {moneyK(r.attribRevenue)}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 14, border: `1px dashed ${C.wire}`, borderRadius: 9, padding: "11px 14px",
        opacity: 0.65, fontSize: 12.5, color: C.muted, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 15 }}>💡</span>
        <span>Recommendations unlock after {threshold} paired runs{ledger.length ? ` · ${Math.min(ledger.length, threshold)}/${threshold}` : ""} — the system surfaces "at this rooftop, tighter targeting with a moderate offer gave you the best lift."</span>
      </div>
      <div style={{ marginTop: 10, border: `1px dashed ${C.wire}`, borderRadius: 9, padding: "11px 14px",
        opacity: 0.55, fontSize: 12.5, color: C.muted, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 15 }}>⊞</span>
        <span>Run full orchestration — set both axes across all nine campaigns and run the month once. <span style={{ fontFamily: mono, fontSize: 10.5, color: C.wire }}>soon</span></span>
      </div>
    </div>
  );
}

// =====================================================================
// Inmar Automotive — Intelligence Value Chain
// Pick a raw customer (no labels) -> Score (scorecard + matrix) ->
// Segment (knockout bracket) -> Match Offer (dealer matrix + aggressiveness
// toggle, best + alternates) -> Channel. Discovery, not pre-labeling.
// =====================================================================

const CE = {
  navy: "#1b2a6b", navyDeep: "#0f1845", teal: "#15a0a0", tealBright: "#1fd3c4",
  amber: "#e8923a", red: "#c0453a", paper: "#f6f8fc", panel: "#ffffff",
  line: "#dde3f0", wire: "#c3cde0", text: "#1a2238", muted: "#6b7490",
  good: "#1f9d6b", faint: "#eef2f8",
};

// ---------- raw customers (attributes only, NO persona labels) ----------
const CUSTOMERS = [
  { id: 1047, dealer: 21, make: "Honda", model: "Odyssey", year: 2021, mileage: 58200, milesSinceSvc: 40200, intervalAt: 41032, monthsSinceSvc: 13, monthsSinceSale: 30, monthsInactive: 3, lifetimeROs: 9, avgRO: 412, household: 1, hasEmail: true, onBrand: true, segment: "mass", lastCat: "Oil Change", declined: false, offBrand: false, closerStore: false, nearWarranty: false, tradeSignal: false, inMarket: false, hasTransacted: true },
  { id: 2231, dealer: 21, make: "Toyota", model: "RAV4", year: 2020, mileage: 41000, milesSinceSvc: 9000, intervalAt: 40000, monthsSinceSvc: 1, monthsSinceSale: 18, monthsInactive: 1, lifetimeROs: 6, avgRO: 290, household: 2, hasEmail: true, onBrand: true, segment: "mass", lastCat: "Wheel Alignment", declined: true, offBrand: false, closerStore: false, nearWarranty: false, tradeSignal: false, inMarket: false, hasTransacted: true },
  { id: 3392, dealer: 21, make: "Honda", model: "Accord", year: 2018, mileage: 88000, milesSinceSvc: 22000, intervalAt: 40000, monthsSinceSvc: 15, monthsSinceSale: 40, monthsInactive: 15, lifetimeROs: 12, avgRO: 180, household: 1, hasEmail: false, onBrand: true, segment: "mass", lastCat: "Tire Rotation", declined: false, offBrand: false, closerStore: false, nearWarranty: false, tradeSignal: false, inMarket: false, hasTransacted: true },
  { id: 4115, dealer: 21, make: "Chevrolet", model: "Silverado", year: 2023, mileage: 19000, milesSinceSvc: 11000, intervalAt: 40000, monthsSinceSvc: 4, monthsSinceSale: 5, monthsInactive: 4, lifetimeROs: 3, avgRO: 520, household: 3, hasEmail: true, onBrand: false, segment: "lux", lastCat: "Oil Change", declined: false, offBrand: true, closerStore: true, nearWarranty: false, tradeSignal: false, inMarket: false, hasTransacted: true },
  { id: 5567, dealer: 21, make: "Subaru", model: "Outback", year: 2019, mileage: 71000, milesSinceSvc: 6000, intervalAt: 40000, monthsSinceSvc: 8, monthsSinceSale: 52, monthsInactive: 9, lifetimeROs: 14, avgRO: 360, household: 2, hasEmail: true, onBrand: true, segment: "mass", lastCat: "Brake Service", declined: false, offBrand: false, closerStore: false, nearWarranty: true, tradeSignal: true, inMarket: false, hasTransacted: true },
];

// ---------- dealer 21 offer matrix ----------
const DEALER21_OFFERS = [
  { cat: "Oil Change", type: "$", min: 10, max: 30 },
  { cat: "Tire Rotation", type: "$", min: 5, max: 20 },
  { cat: "Brake Service", type: "%", min: 10, max: 25 },
  { cat: "Wheel Alignment", type: "$", min: 20, max: 50 },
  { cat: "Tire Replacement", type: "bundle", bundle: "4 tires + free alignment" },
  { cat: "Major Service", type: "%", min: 10, max: 20 },
  { cat: "Battery Service", type: "fixed", price: 129 },
  { cat: "Engine Diagnostic", type: "fixed", price: 89 },
  { cat: "Fluid Exchange", type: "$", min: 15, max: 40 },
  { cat: "Multi-Point Inspection", type: "bundle", bundle: "complimentary w/ any service" },
];

// ---------- logic ----------
function computeScores(p) {
  let t = 0.5;
  if (p.monthsSinceSvc <= 6) t += 0.25; else if (p.monthsSinceSvc >= 13) t -= 0.25;
  t += p.onBrand ? 0.08 : -0.12; t += Math.min(0.15, p.avgRO / 4000);
  t -= Math.min(0.2, p.monthsInactive / 100); t = Math.max(0.03, Math.min(0.97, t));
  let s = Math.min(0.97, 0.2 + p.avgRO / 700 + (p.segment === "lux" ? 0.15 : 0));
  const g = (v) => (v >= 0.6 ? "A" : v >= 0.35 ? "B" : "C");
  const visitsPred = Math.max(0.5, Math.round((t * 3.2 + p.lifetimeROs / 10) * 10) / 10);
  const cltvNext = Math.round((p.avgRO * visitsPred) / 50) * 50;
  return { typeIdx: t, spendIdx: s, typeGroup: "r" + g(t), spendGroup: "s" + g(s), retention: Math.round(t * 100), loyalty: Math.round(t * 92), visitsPred, cltvNext };
}

const ALL_CAMPAIGNS = ["Enhanced Declines", "Alternate Dealer", "Conquest", "Service Interval", "Reactivation", "At Risk", "End of Warranty", "Trade-In", "OEM Retention"];

function segment(p) {
  const rounds = []; let pool = [...ALL_CAMPAIGNS];
  const elim = (campaign, reason, round) => rounds.push({ campaign, reason, round });
  // R1 eligibility
  const s1 = [];
  for (const c of pool) {
    let ok = true, why = "";
    if (c === "Enhanced Declines") { ok = p.declined; why = "no declined service on record"; }
    else if (c === "Alternate Dealer") { ok = p.offBrand && p.closerStore; why = "no off-brand purchase with a closer in-network store"; }
    else if (c === "Conquest") { ok = p.inMarket && !p.hasTransacted; why = "has transaction history — not a conquest prospect"; }
    else if (c === "Service Interval") { ok = p.milesSinceSvc >= p.intervalAt - 1000; why = `mileage delta ${p.milesSinceSvc.toLocaleString()} below threshold`; }
    else if (c === "Reactivation") { ok = p.monthsInactive >= 12; why = `inactive ${p.monthsInactive}mo, under 12mo lost-soul line`; }
    else if (c === "At Risk") { ok = p.monthsInactive >= 7 && p.monthsInactive < 12; why = `inactive ${p.monthsInactive}mo, outside 7–11mo band`; }
    else if (c === "End of Warranty") { ok = p.nearWarranty; why = "not within warranty-end window"; }
    else if (c === "Trade-In") { ok = p.tradeSignal; why = "no trade-in pattern match"; }
    else if (c === "OEM Retention") { ok = p.onBrand && p.monthsSinceSvc >= 9; why = "OEM retention window not active"; }
    if (ok) s1.push(c); else elim(c, why, 1);
  }
  pool = s1;
  // R2 event short-circuit
  const ev = pool.filter((c) => ["Enhanced Declines", "Alternate Dealer"].includes(c));
  if (ev.length) { pool.filter((c) => !ev.includes(c)).forEach((c) => elim(c, "an event-triggered campaign claims the customer this period", 2)); pool = ev; }
  // R3 hierarchy
  if (pool.includes("Service Interval") || pool.includes("Reactivation")) {
    const top = pool.includes("Service Interval") ? "Service Interval" : "Reactivation";
    pool.filter((c) => c !== top && c !== "Trade-In").forEach((c) => elim(c, `${top} outranks it in the service hierarchy`, 3));
    pool = pool.filter((c) => c === top || c === "Trade-In");
  }
  // R4 exclusivity
  const coRun = pool.includes("Trade-In") && pool.some((c) => c !== "Trade-In") ? ["Trade-In"] : [];
  const winner = pool.find((c) => c !== "Trade-In") || pool[0] || "No active campaign";
  return { rounds, winner, coRun };
}

function predictedCategory(p, campaign) {
  if (campaign === "Enhanced Declines") return p.lastCat;
  if (campaign === "Service Interval") { const d = p.milesSinceSvc; if (d >= p.intervalAt - 1000) return p.lastCat !== "Brake Service" ? "Brake Service" : "Major Service"; if (d >= 25000) return "Tire Replacement"; return "Oil Change"; }
  if (campaign === "Reactivation") return "Oil Change";
  if (campaign === "At Risk") return "Multi-Point Inspection";
  if (campaign === "Trade-In") return "Major Service";
  if (campaign === "Alternate Dealer") return "Oil Change";
  if (campaign === "End of Warranty") return "Multi-Point Inspection";
  return "Oil Change";
}
function offerDisplay(o, f) {
  if (o.type === "fixed") return `$${o.price} flat`;
  if (o.type === "bundle") return o.bundle;
  const v = Math.round(o.min + (o.max - o.min) * f);
  return o.type === "%" ? `${v}% off` : `$${v} off`;
}
function matchOffers(p, scores, campaign, aggr) {
  const cat = predictedCategory(p, campaign);
  const primary = DEALER21_OFFERS.find((o) => o.cat === cat) || DEALER21_OFFERS[0];
  const frac = aggr === "aggressive" ? 0.9 : aggr === "mild" ? 0.55 : 0.25;
  const nudge = scores.spendGroup === "sA" ? 0.1 : scores.spendGroup === "sC" ? -0.1 : 0;
  const f = Math.max(0, Math.min(1, frac + nudge));
  // alternates: plausible adjacent categories from the same matrix
  const altCats = cat === "Oil Change" ? ["Tire Rotation", "Multi-Point Inspection"]
    : cat === "Brake Service" ? ["Wheel Alignment", "Multi-Point Inspection"]
    : ["Oil Change", "Multi-Point Inspection"];
  const alternates = altCats.map((ac) => DEALER21_OFFERS.find((o) => o.cat === ac)).filter(Boolean).slice(0, 2);
  // predicted conversion rate: primary (matched to predicted need) is highest;
  // value posture & spend score nudge it. alternates score lower (off predicted need).
  const base = 0.18 + scores.typeIdx * 0.22 + f * 0.06; // 18%..~50%
  const primaryConv = Math.min(0.62, base);
  // alternates: off-need penalty varies by how far the category is from the need
  const altPenalty = [0.28, 0.42]; // first alt closer to need, second further
  const altConvs = alternates.map((_, i) => Math.max(0.04, primaryConv * (1 - altPenalty[i]) - scores.spendIdx * 0.02));
  const lift = (ac) => Math.round(((primaryConv - ac) / ac) * 100);
  return {
    f, cat,
    primary: { ...primary, display: offerDisplay(primary, f), conv: primaryConv },
    alternates: alternates.map((o, i) => ({ ...o, display: offerDisplay(o, f), conv: altConvs[i], lift: lift(altConvs[i]) })),
    avgLift: Math.round(altConvs.reduce((s, a) => s + ((primaryConv - a) / a) * 100, 0) / altConvs.length),
  };
}
function matchChannel(c, p) {
  if (c === "No active campaign") return { channel: "—", note: "No send." };
  const core = ["Reactivation", "Service Interval", "Conquest"].includes(c);
  if (p.hasEmail) return { channel: core ? "Email + Social" : "Email", note: core ? "Core campaign: email is primary with social reinforcement, since the customer has a deliverable email on file." : "Email-primary campaign; customer is email-reachable." };
  if (core) return { channel: "Direct Mail", note: "No active email on file, but this is a high-value core target — so the customer falls to direct mail rather than being dropped." };
  return { channel: "No deliverable channel", note: "Email-only campaign and no email on file." };
}

// =====================================================================
// COMPUTE-MOMENT UTILITIES (the "Palantir" theater)
// =====================================================================
const CINEMATIC_MS = 2500;
const SCORE_MS = 2600;
const SEGMENT_CALC_MS = 2400;   // slower probability calc
const SEGMENT_STEP_MS = 520;    // slower per-elimination
const OFFER_MS = 3400;          // slower combinatorial search
const CHANNEL_STEP_MS = 850;    // ~4s total across 4 checks + reveal

// counts a number up to target over `ms`, easing out
function useCountUp(target, ms, run) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) { setV(target); return; }
    let raf, start;
    setV(0);
    const tick = (ts) => {
      if (!start) start = ts;
      const t = Math.min(1, (ts - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      setV(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setV(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, run]);
  return v;
}

// animates 0 -> target once `active` becomes true, then holds target
function useRevealCountDE(target, ms, active) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) { setV(0); return; }
    let raf, start;
    const tick = (ts) => {
      if (!start) start = ts;
      const t = Math.min(1, (ts - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      setV(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick); else setV(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target, ms]);
  return v;
}

// a value that flickers through random options, then locks to final
function useFlicker(options, finalVal, ms, run, intervalMs = 70) {
  const [v, setV] = useState(finalVal);
  useEffect(() => {
    if (!run) { setV(finalVal); return; }
    let iv = setInterval(() => setV(options[Math.floor(Math.random() * options.length)]), intervalMs);
    const to = setTimeout(() => { clearInterval(iv); setV(finalVal); }, ms);
    return () => { clearInterval(iv); clearTimeout(to); };
  }, [run]);
  return v;
}

// generic "compute then reveal" wrapper: shows children(running) for ms, then onDone
function useCompute(run, ms = CINEMATIC_MS, onDone) {
  useEffect(() => {
    if (!run) return;
    const to = setTimeout(() => onDone && onDone(), ms);
    return () => clearTimeout(to);
  }, [run]);
}

// =====================================================================
function DealerEngineAuto({ scope = "Flow Auto Group" }) {
  const [sel, setSel] = useState(null); // customer id
  const [mode, setMode] = useState("pick"); // pick | score | segment | offer | channel | done
  const [aggr, setAggr] = useState("mild");
  const p = useMemo(() => CUSTOMERS.find((c) => c.id === sel) || null, [sel]);
  const scores = useMemo(() => (p ? computeScores(p) : null), [p]);
  const seg = useMemo(() => (p ? segment(p) : null), [p]);
  const offers = useMemo(() => (p && seg ? matchOffers(p, scores, seg.winner, aggr) : null), [p, scores, seg, aggr]);
  const channel = useMemo(() => (p && seg ? matchChannel(seg.winner, p) : null), [p, seg]);

  const STAGES = [["score", "Score"], ["segment", "Segment"], ["offer", "Match Offer"], ["channel", "Match Channel"]];
  const stageIdx = STAGES.findIndex(([m]) => m === mode);
  const pick = (id) => { setSel(id); setMode("score"); setAggr("mild"); };
  const next = () => { const order = ["score", "segment", "offer", "channel", "done"]; setMode(order[order.indexOf(mode) + 1]); };
  const reset = () => { setSel(null); setMode("pick"); };

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", background: CE.paper, color: CE.text, padding: "4px 0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Spline+Sans+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        @keyframes slideUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fillBar { from{width:0} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.25} }
        @keyframes strike { from{ background:rgba(192,69,58,.12) } to { background:transparent } }
        .mono{font-family:'Spline Sans Mono',monospace} .in{animation:slideUp .4s ease both}
        input[type=range]{accent-color:${CE.navy}}
        tr.row:hover{ background:${CE.faint}!important; cursor:pointer }
      `}</style>

      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        {/* header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: CE.navy, margin: 0, letterSpacing: "-.02em" }}>Autopilot</h1>
              <span style={{ fontSize: 11, fontWeight: 800, color: CE.teal, letterSpacing: ".14em" }}>INMAR AUTOMOTIVE · {scope.trim().toUpperCase()}</span>
            </div>
            <p style={{ color: CE.muted, fontSize: 13, margin: "5px 0 0" }}>Pick a customer. The engine discovers who they are, what campaign they qualify for, and the offer that fits.</p>
          </div>
          {p && <button onClick={reset} style={{ padding: "8px 14px", borderRadius: 9, border: `1px solid ${CE.line}`, background: CE.panel, color: CE.muted, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>← Pick another</button>}
        </div>

        {/* stage rail */}
        {p && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 12, padding: "12px 16px", marginBottom: 16 }}>
            {STAGES.map(([m, label], i) => {
              const st = (mode === "done" || i < stageIdx) ? "done" : i === stageIdx ? "active" : "idle";
              return (
                <React.Fragment key={m}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, flex: 1 }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: st === "done" ? CE.good : st === "active" ? CE.navy : CE.panel, color: st === "idle" ? CE.muted : "#fff", border: `2px solid ${st === "idle" ? CE.line : st === "done" ? CE.good : CE.navy}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 12.5, transition: "all .35s" }}>{st === "done" ? "✓" : i + 1}</div>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: st === "idle" ? CE.muted : CE.text }}>{label}</span>
                  </div>
                  {i < 3 && <div style={{ height: 2, flex: 1, background: (mode === "done" || i < stageIdx) ? CE.good : CE.line, transition: "background .35s" }} />}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* ============ PICK ============ */}
        {mode === "pick" && (
          <div className="in" style={{ background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 14, padding: 18, overflowX: "auto" }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, color: CE.navy, margin: "0 0 4px" }}>Customer book — Dealer 21</h2>
            <p style={{ fontSize: 12, color: CE.muted, margin: "0 0 14px" }}>Raw records. No labels, no segments yet — that's what the engine determines. Click a customer to run them through.</p>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ textAlign: "left" }}>
                  {["ID", "Vehicle", "Mileage", "Mo. since svc", "Mo. inactive", "Lifetime ROs", "Avg $/RO", "Household", "Email"].map((h) => (
                    <th key={h} className="mono" style={{ padding: "8px 10px", fontSize: 10, letterSpacing: ".04em", textTransform: "uppercase", color: CE.muted, borderBottom: `2px solid ${CE.line}`, fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CUSTOMERS.map((c) => (
                  <tr key={c.id} className="row" onClick={() => pick(c.id)} style={{ borderBottom: `1px solid ${CE.faint}`, transition: "background .15s" }}>
                    <td className="mono" style={{ padding: "11px 10px", fontWeight: 700, color: CE.navy }}>#{c.id}</td>
                    <td style={{ padding: "11px 10px", fontWeight: 600 }}>{c.year} {c.make} {c.model}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>{c.mileage.toLocaleString()}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>{c.monthsSinceSvc}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>{c.monthsInactive}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>{c.lifetimeROs}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>${c.avgRO}</td>
                    <td className="mono" style={{ padding: "11px 10px" }}>{c.household}</td>
                    <td className="mono" style={{ padding: "11px 10px", color: c.hasEmail ? CE.good : CE.muted }}>{c.hasEmail ? "yes" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ============ SCORE (scorecard + matrix) ============ */}
        {mode === "score" && p && <ScoreCard p={p} scores={scores} onNext={next} />}

        {/* ============ SEGMENT (knockout bracket) ============ */}
        {mode === "segment" && p && <SegmentBracket p={p} seg={seg} onNext={next} />}

        {/* ============ OFFER ============ */}
        {mode === "offer" && p && <OfferStage p={p} scores={scores} seg={seg} offers={offers} aggr={aggr} setAggr={setAggr} onNext={next} />}

        {/* ============ CHANNEL ============ */}
        {mode === "channel" && p && <ChannelStage p={p} seg={seg} channel={channel} offers={offers} scores={scores} onNext={next} />}

        {/* ============ DONE ============ */}
        {mode === "done" && p && (
          <div className="in" style={{ background: `linear-gradient(135deg, ${CE.navyDeep}, ${CE.navy})`, borderRadius: 16, padding: 28, color: "#fff" }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".14em", color: CE.tealBright, marginBottom: 6 }}>JOURNEY ORCHESTRATED</div>
            <h2 style={{ fontSize: 21, fontWeight: 800, margin: "0 0 4px" }}>Customer #{p.id} → {seg.winner}{seg.coRun.length ? ` (+ ${seg.coRun.join(", ")})` : ""}</h2>
            <p style={{ fontSize: 13, opacity: .8, margin: "0 0 18px" }}>{p.year} {p.make} {p.model} · Dealer 21</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
              <Result k="Score" v={`${scores.spendGroup}, ${scores.typeGroup}`} sub={`CLV ~$${scores.cltvNext.toLocaleString()}/yr · ${scores.visitsPred} visits`} />
              <Result k="Campaign" v={seg.winner} sub="highest-probability eligible" />
              <Result k="Best Offer" v={`${offers.primary.cat}`} sub={offers.primary.display} />
              <Result k="Channel" v={channel.channel} sub="optimal reach" />
            </div>
            <button onClick={reset} style={{ marginTop: 22, background: "#fff", color: CE.navy, border: "none", borderRadius: 10, padding: "12px 22px", fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>↺ Run another customer</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============ SCORE STAGE ============
function ScoreCard({ p, scores, onNext }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(false); }, [p]);
  useCompute(!ready, SCORE_MS, () => setReady(true));

  const m = ["A", "B", "C"];
  const signals = [
    ["Months since service", p.monthsSinceSvc], ["Months inactive", p.monthsInactive],
    ["Lifetime ROs", p.lifetimeROs], ["Avg $ / RO", "$" + p.avgRO],
    ["Mileage", p.mileage.toLocaleString()], ["On-brand", p.onBrand ? "yes" : "no"],
    ["Household vehicles", p.household], ["Segment", p.segment],
  ];
  // animated headline counters — animate when the output reveals
  const cltv = useRevealCountDE(scores.cltvNext, 1400, ready);
  const visits = useRevealCountDE(scores.visitsPred, 1400, ready);
  const ret = useRevealCountDE(scores.retention, 1400, ready);

  return (
    <div className="in" style={{ background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 14, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <div><h2 style={{ fontSize: 16, fontWeight: 800, color: CE.navy, margin: 0 }}>Stage 1 — Score</h2>
          <p style={{ fontSize: 12, color: CE.muted, margin: "3px 0 0" }}>Signal values resolve into propensity scores, predicted value, and visit forecast.</p></div>
        {!ready && <span className="mono" style={{ fontSize: 12, color: CE.teal, display: "flex", alignItems: "center", gap: 7 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: CE.teal, animation: "blink .8s infinite" }} />reading signals…</span>}
      </div>

      {/* COMPUTE: signal cascade */}
      {!ready && (
        <div style={{ marginTop: 14 }}>
          <SignalCascade signals={signals} />
        </div>
      )}

      {/* OUTPUT */}
      {ready && (
        <div className="in" style={{ display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 18, marginTop: 12 }}>
          <div style={{ border: `1px solid ${CE.line}`, borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>Customer #{p.id} · {p.year} {p.make} {p.model}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 18px" }}>
              {signals.map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${CE.faint}`, paddingBottom: 5 }}>
                  <span style={{ fontSize: 12, color: CE.muted }}>{k}</span>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: CE.text }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
              <Headline label="Predicted CLV (next yr)" value={`$${Math.round(cltv).toLocaleString()}`} color={CE.navy} />
              <Headline label="Predicted visits" value={visits.toFixed(1)} color={CE.teal} />
              <Headline label="Retention" value={Math.round(ret) + "%"} color={CE.amber} />
            </div>
          </div>
          <div style={{ border: `1px solid ${CE.line}`, borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>Retention × Spend propensity</div>
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,52px)", gridTemplateRows: "repeat(3,52px)", gap: 4 }}>
                {m.map((s) => m.map((r) => {
                  const here = scores.spendGroup === "s" + s && scores.typeGroup === "r" + r;
                  return <div key={s + r} className="mono" style={{ borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, background: here ? CE.navy : "rgba(27,42,107,.05)", color: here ? "#fff" : CE.muted, border: here ? `2px solid ${CE.amber}` : `1px solid ${CE.line}`, transition: "all .5s" }}>s{s},r{r}</div>;
                }))}
              </div>
              <div style={{ flex: 1, fontSize: 12.5, lineHeight: 1.55, alignSelf: "center" }}>
                <b className="mono" style={{ fontSize: 15, color: CE.navy }}>{scores.spendGroup}, {scores.typeGroup}</b><br /><span style={{ color: CE.muted }}>{scores.spendGroup[1] === "A" ? "High" : scores.spendGroup[1] === "B" ? "Mid" : "Low"} spend, {scores.typeGroup[1] === "A" ? "high" : scores.typeGroup[1] === "B" ? "mid" : "low"} return likelihood.</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {ready && <button className="in" onClick={onNext} style={btnPrimary}>Run segmentation →</button>}
    </div>
  );
}

// signal cascade: names rapid-tick as "read", filling a progress sense
function SignalCascade({ signals }) {
  const pool = [...signals.map((s) => s[0]), "TypeIndex weighting", "SpendIndex weighting", "RFM cohort lookup", "OEM rule check", "Service taxonomy map", "Drive-time calc", "Household rollup", "Decline-history scan"];
  const [lit, setLit] = useState(0);
  useEffect(() => {
    let i = 0; const iv = setInterval(() => { i++; setLit(i); if (i >= pool.length) i = 0; }, 90);
    return () => clearInterval(iv);
  }, []);
  return (
    <div style={{ border: `1px solid ${CE.faint}`, borderRadius: 10, background: "#fff", padding: "16px 18px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "6px 14px" }}>
        {pool.map((s, i) => {
          const active = i < (lit % (pool.length + 1));
          return (
            <div key={s} className="mono" style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 6, padding: "3px 0", color: active ? CE.text : "#c8d0e0", transition: "color .15s" }}>
              <span style={{ color: active ? CE.good : "#dfe5f0" }}>▸</span>{s}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 14, height: 4, background: CE.faint, borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", background: `linear-gradient(90deg,${CE.teal},${CE.navy})`, width: "100%", animation: "fillBar 2.6s ease-out" }} />
      </div>
    </div>
  );
}
const Headline = ({ label, value, color }) => (
  <div style={{ flex: 1 }}>
    <div style={{ fontSize: 19, fontWeight: 800, color }}>{value}</div>
    <div style={{ fontSize: 10, color: CE.muted, fontWeight: 600, lineHeight: 1.2 }}>{label}</div>
  </div>
);

// ============ SEGMENT STAGE (knockout bracket) ============
function SegmentBracket({ p, seg, onNext }) {
  // phase: "calc" (all campaigns scoring) -> "knockout" (eliminations) -> done
  const [phase, setPhase] = useState("calc");
  const [shown, setShown] = useState(0);
  const total = seg.rounds.length;
  useEffect(() => {
    setPhase("calc"); setShown(0);
    const toKnockout = setTimeout(() => setPhase("knockout"), SEGMENT_CALC_MS);
    return () => clearTimeout(toKnockout);
  }, [p]);
  useEffect(() => {
    if (phase !== "knockout") return;
    let i = 0;
    const iv = setInterval(() => { i++; setShown(i); if (i >= total) clearInterval(iv); }, SEGMENT_STEP_MS);
    return () => clearInterval(iv);
  }, [phase, total]);
  const allShown = phase === "knockout" && shown >= total;

  return (
    <div className="in" style={{ background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 14, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <div><h2 style={{ fontSize: 16, fontWeight: 800, color: CE.navy, margin: 0 }}>Stage 2 — Segment</h2>
          <p style={{ fontSize: 12, color: CE.muted, margin: "3px 0 0" }}>Every campaign enters. Each is eliminated by a rule until the highest-probability eligible one remains. A customer can hold only one primary campaign this period.</p></div>
        {!allShown && <span className="mono" style={{ fontSize: 12, color: CE.teal, display: "flex", alignItems: "center", gap: 7 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: CE.teal, animation: "blink .8s infinite" }} />{phase === "calc" ? "scoring 9 campaigns…" : "eliminating…"}</span>}
      </div>

      {/* CALC PHASE: all campaigns scoring simultaneously */}
      {phase === "calc" && <CampaignScoring />}

      {/* KNOCKOUT PHASE */}
      {phase !== "calc" && (
        <div className="in" style={{ display: "grid", gridTemplateColumns: "1fr .8fr", gap: 18, marginTop: 12 }}>
          <div style={{ border: `1px solid ${CE.line}`, borderRadius: 10, padding: "8px 0", maxHeight: 360, overflow: "auto" }}>
            {seg.rounds.map((r, i) => (
              <div key={r.campaign} style={{ opacity: i < shown ? 1 : 0, transform: i < shown ? "none" : "translateX(-6px)", transition: "all .3s", display: "flex", alignItems: "center", gap: 10, padding: "8px 14px", borderBottom: `1px solid ${CE.faint}`, animation: i < shown ? "strike 1s ease" : "none" }}>
                <span className="mono" style={{ fontSize: 9, color: CE.muted, width: 16 }}>R{r.round}</span>
                <span style={{ color: CE.red, fontSize: 13 }}>✕</span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: CE.muted, textDecoration: "line-through", minWidth: 130 }}>{r.campaign}</span>
                <span style={{ fontSize: 11.5, color: CE.muted, lineHeight: 1.4 }}>{r.reason}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ border: `2px solid ${allShown ? CE.good : CE.line}`, borderRadius: 12, padding: "18px 16px", background: allShown ? "rgba(31,157,107,.05)" : "#fafbfe", transition: "all .5s", textAlign: "center" }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Winner — highest eligibility</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: allShown ? CE.good : CE.muted }}>{allShown ? seg.winner : "…"}</div>
              {allShown && seg.coRun.length > 0 && <div style={{ fontSize: 12, color: CE.muted, marginTop: 6 }}>co-runs with <b>{seg.coRun.join(", ")}</b> (distinct cadence)</div>}
            </div>
            {allShown && (
              <div className="in" style={{ fontSize: 12, color: CE.muted, lineHeight: 1.55, border: `1px solid ${CE.line}`, borderRadius: 10, padding: "12px 14px" }}>
                <b style={{ color: CE.text }}>Why {seg.winner}:</b> it survived every elimination round — it cleared the eligibility gate{seg.winner === "Service Interval" || seg.winner === "Reactivation" ? " and outranks the other service campaigns in the suppression hierarchy" : ""}. {seg.coRun.length ? "Trade-In rides alongside it because its content and cadence don't conflict." : ""}
              </div>
            )}
          </div>
        </div>
      )}
      {allShown && <button className="in" onClick={onNext} style={btnPrimary}>Pull dealer offer matrix →</button>}
    </div>
  );
}

// all 9 campaigns scoring probability simultaneously — converging, not pure noise
function CampaignScoring() {
  const [vals, setVals] = useState(() => ALL_CAMPAIGNS.map(() => 15 + Math.random() * 30));
  const targets = useRef(ALL_CAMPAIGNS.map(() => 15 + Math.random() * 80));
  useEffect(() => {
    targets.current = ALL_CAMPAIGNS.map(() => 15 + Math.random() * 80);
    const iv = setInterval(() => {
      setVals((prev) => prev.map((v, i) => {
        const tgt = targets.current[i];
        const jitter = (Math.random() - 0.5) * 8;
        return Math.max(5, Math.min(99, v + (tgt - v) * 0.18 + jitter));
      }));
    }, 130);
    return () => clearInterval(iv);
  }, []);
  return (
    <div style={{ border: `1px solid ${CE.faint}`, borderRadius: 10, background: "#fff", padding: "16px 18px", marginTop: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 24px" }}>
        {ALL_CAMPAIGNS.map((c, i) => (
          <div key={c} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 11.5, color: CE.muted, minWidth: 120 }}>{c}</span>
            <div style={{ flex: 1, height: 6, background: CE.faint, borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: vals[i] + "%", height: "100%", background: CE.teal, borderRadius: 4, transition: "width .13s linear" }} />
            </div>
            <span className="mono" style={{ fontSize: 10, color: CE.muted, width: 30, textAlign: "right" }}>{vals[i].toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ OFFER STAGE ============
function OfferStage({ p, scores, seg, offers, aggr, setAggr, onNext }) {
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const runSearch = () => { setSearched(false); setSearching(true); };
  useEffect(() => { setSearched(false); setSearching(false); }, [p]);
  useCompute(searching, OFFER_MS, () => { setSearching(false); setSearched(true); });

  return (
    <div className="in" style={{ background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 14, padding: 20 }}>
      <h2 style={{ fontSize: 16, fontWeight: 800, color: CE.navy, margin: 0 }}>Stage 3 — Match Offer</h2>
      <p style={{ fontSize: 12, color: CE.muted, margin: "3px 0 14px" }}>Dealer 21's approved offer matrix. The engine finds the best combination of category (predicted next service), type, and value for customer #{p.id} in <b>{seg.winner}</b>.</p>

      {/* dealer matrix */}
      <div style={{ border: `1px solid ${CE.line}`, borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
        <div style={{ background: "#fafbfe", padding: "8px 14px", fontSize: 11, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".06em", borderBottom: `1px solid ${CE.line}` }}>Dealer 21 — Offer Matrix (10 approved)</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <tbody>
            {DEALER21_OFFERS.map((o, i) => {
              const isPrimary = searched && o.cat === offers.primary.cat;
              const isAlt = searched && offers.alternates.some((a) => a.cat === o.cat);
              const scanning = searching;
              return (
                <tr key={o.cat} style={{ borderBottom: i < 9 ? `1px solid ${CE.faint}` : "none", background: isPrimary ? "rgba(31,157,107,.08)" : isAlt ? "rgba(21,160,160,.05)" : "transparent", transition: "background .4s", animation: scanning ? `blink ${0.5 + (i % 4) * 0.12}s infinite` : "none" }}>
                  <td style={{ padding: "8px 14px", fontWeight: isPrimary ? 800 : 600, color: isPrimary ? CE.good : CE.text, width: "32%" }}>{o.cat}{isPrimary && " ★"}</td>
                  <td className="mono" style={{ padding: "8px 14px", color: CE.muted, width: "18%" }}>{o.type === "fixed" ? "fixed" : o.type === "bundle" ? "bundle" : o.type === "%" ? "% off" : "$ off"}</td>
                  <td className="mono" style={{ padding: "8px 14px", color: CE.muted }}>{o.type === "fixed" ? `$${o.price}` : o.type === "bundle" ? o.bundle : o.type === "%" ? `${o.min}–${o.max}%` : `$${o.min}–$${o.max}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* aggressiveness toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700 }}>Offer posture:</span>
        <div style={{ display: "flex", gap: 4 }}>
          {["conservative", "mild", "aggressive"].map((a) => (
            <button key={a} onClick={() => { setAggr(a); setSearched(false); setSearching(false); }} style={{ padding: "7px 16px", fontSize: 12, fontWeight: 700, textTransform: "capitalize", cursor: "pointer", border: `1px solid ${aggr === a ? CE.amber : CE.line}`, background: aggr === a ? CE.amber : CE.panel, color: aggr === a ? "#fff" : CE.muted, borderRadius: 8 }}>{a}</button>
          ))}
        </div>
        <button onClick={runSearch} disabled={searching} style={{ marginLeft: "auto", background: searching ? CE.muted : CE.teal, color: "#fff", border: "none", borderRadius: 9, padding: "9px 18px", fontSize: 12.5, fontWeight: 800, cursor: searching ? "default" : "pointer" }}>{searched ? "↻ Re-run match" : searching ? "searching…" : "Run offer match →"}</button>
      </div>

      {/* COMPUTE: combinatorial search */}
      {searching && <OfferSearch offers={offers} aggr={aggr} />}

      {!searched && !searching && <div style={{ textAlign: "center", padding: "30px 0", color: CE.muted, fontSize: 13 }}>Set a posture and run the match to see the recommended offer.</div>}

      {searched && (
        <div className="in" style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 14 }}>
          <div style={{ background: `linear-gradient(135deg,${CE.navy},${CE.navyDeep})`, borderRadius: 12, padding: "20px 22px", color: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontSize: 11, letterSpacing: ".1em", color: CE.tealBright, fontWeight: 700 }}>BEST OFFER</div>
              <div style={{ fontSize: 11, fontWeight: 800, background: "rgba(31,157,107,.25)", color: "#7ef0c0", padding: "4px 10px", borderRadius: 20 }}>+{offers.avgLift}% conversion vs alternatives</div>
            </div>
            <div style={{ fontSize: 25, fontWeight: 800 }}>{offers.primary.display}</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{offers.primary.cat}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 22, fontWeight: 800, color: CE.tealBright }}>{Math.round(offers.primary.conv * 100)}%</span>
              <span style={{ fontSize: 12, opacity: .8 }}>predicted conversion</span>
            </div>
            <div style={{ fontSize: 12, opacity: .85, lineHeight: 1.55 }}>
              Category predicted from {p.year} {p.make} {p.model} (mileage delta {p.milesSinceSvc.toLocaleString()} vs {p.intervalAt.toLocaleString()}, last done: {p.lastCat}). Value set <b>{aggr}</b> within the dealer's approved range, nudged by the <span className="mono">{scores.spendGroup}</span> spend score. It's the predicted next service — that's why it converts higher than off-need offers.
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".06em" }}>Alternates considered</div>
            {offers.alternates.map((a) => (
              <div key={a.cat} style={{ border: `1px solid ${CE.line}`, borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700 }}>{a.cat}</span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: CE.teal }}>{a.display}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: CE.muted }}>{Math.round(a.conv * 100)}% predicted conversion</span>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: CE.red }}>−{a.lift}% vs best</span>
                </div>
              </div>
            ))}
            <div style={{ fontSize: 10.5, color: CE.muted, lineHeight: 1.5, fontStyle: "italic" }}>Lower because they aren't the customer's predicted next service.</div>
          </div>
        </div>
      )}

      {searched && <button className="in" onClick={onNext} style={btnPrimary}>Assign channel →</button>}
    </div>
  );
}

// combinatorial search: flickers category × type × value, real combo counter climbs to 375
function OfferSearch({ offers, aggr }) {
  const cats = DEALER21_OFFERS.map((o) => o.cat);
  const types = ["% off", "$ off", "bundle", "fixed"];
  const cat = useFlicker(cats, offers.primary.cat, OFFER_MS, true, 65);
  const type = useFlicker(types, offers.primary.type === "%" ? "% off" : offers.primary.type === "$" ? "$ off" : offers.primary.type, OFFER_MS, true, 55);
  const val = useFlicker(["10", "15", "20", "25", "30", "40", "50"], offers.primary.display.replace(/[^0-9]/g, "") || "—", OFFER_MS, true, 50);
  const combos = useCountUp(375, OFFER_MS, true); // honest: 125 value-points × 3 postures
  return (
    <div style={{ border: `1px solid ${CE.faint}`, borderRadius: 10, background: "#fff", padding: "20px 18px", marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <span className="mono" style={{ fontSize: 12, color: CE.teal, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: CE.teal, animation: "blink .8s infinite" }} />searching offer space…
        </span>
        <span className="mono" style={{ fontSize: 12, color: CE.muted }}>{Math.round(combos)} / 375 combinations evaluated</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
        {[["CATEGORY", cat], ["TYPE", type], ["VALUE", val]].map(([lab, v]) => (
          <div key={lab} style={{ border: `1px dashed ${CE.wire}`, borderRadius: 8, padding: "14px 12px", textAlign: "center" }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: CE.muted, letterSpacing: ".1em", marginBottom: 6 }}>{lab}</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: CE.navy }}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, height: 4, background: CE.faint, borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", background: `linear-gradient(90deg,${CE.amber},${CE.teal})`, width: "100%", animation: "fillBar 3.4s ease-out" }} />
      </div>
    </div>
  );
}

// ============ CHANNEL STAGE ============
function ChannelStage({ p, seg, channel, offers, scores, onNext }) {
  const none = channel.channel.includes("No deliverable") || channel.channel === "—";
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => { setReady(false); setStep(0); }, [p]);
  useEffect(() => {
    if (ready) return;
    const checks = 4;
    const iv = setInterval(() => setStep((s) => { if (s + 1 >= checks) { clearInterval(iv); setTimeout(() => setReady(true), 700); } return s + 1; }), CHANNEL_STEP_MS);
    return () => clearInterval(iv);
  }, [ready, p]);

  const core = ["Reactivation", "Service Interval", "Conquest"].includes(seg.winner);
  const checks = [
    { label: "Email on file", pass: p.hasEmail },
    { label: "Email consent / not unsubscribed", pass: p.hasEmail },
    { label: "Core campaign (social eligible)", pass: core },
    { label: "Direct-mail fallback available", pass: !p.hasEmail && core },
  ];

  return (
    <div className="in" style={{ background: CE.panel, border: `1px solid ${CE.line}`, borderRadius: 14, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div><h2 style={{ fontSize: 16, fontWeight: 800, color: CE.navy, margin: 0 }}>Stage 4 — Match Channel</h2>
          <p style={{ fontSize: 12, color: CE.muted, margin: "3px 0 16px" }}>Reachability and consent select how the offer is delivered — then the creative renders.</p></div>
        {!ready && <span className="mono" style={{ fontSize: 12, color: CE.teal, display: "flex", alignItems: "center", gap: 7 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: CE.teal, animation: "blink .8s infinite" }} />checking reachability…</span>}
      </div>

      {!ready && (
        <div style={{ border: `1px solid ${CE.faint}`, borderRadius: 10, background: "#fff", padding: "16px 18px", marginBottom: 8 }}>
          {checks.map((c, i) => (
            <div key={c.label} style={{ opacity: i <= step ? 1 : 0.25, transition: "opacity .3s", display: "flex", alignItems: "center", gap: 10, padding: "11px 0", borderBottom: i < 3 ? `1px solid ${CE.faint}` : "none" }}>
              <span style={{ fontSize: 14, color: i < step ? (c.pass ? CE.good : CE.muted) : CE.wire }}>{i < step ? (c.pass ? "✓" : "✕") : "○"}</span>
              <span style={{ fontSize: 12.5, color: CE.text }}>{c.label}</span>
              {i < step && <span className="mono" style={{ fontSize: 10.5, color: c.pass ? CE.good : CE.muted, marginLeft: "auto" }}>{c.pass ? "pass" : "n/a"}</span>}
            </div>
          ))}
        </div>
      )}

      {ready && (
        <div className="in">
          <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            {["Email", "Social", "Direct Mail", "SMS"].map((ch) => {
              const active = channel.channel.includes(ch === "Social" ? "Social" : ch);
              return (
                <div key={ch} style={{ flex: 1, textAlign: "center", padding: "14px 8px", borderRadius: 10, border: `2px solid ${active ? CE.teal : CE.line}`, background: active ? "rgba(21,160,160,.08)" : "#fafbfe", opacity: active ? 1 : .5 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: active ? "#0d6e6e" : CE.muted }}>{ch}</div>
                  <div style={{ fontSize: 10, color: CE.muted, marginTop: 2 }}>{active ? "selected" : "—"}</div>
                </div>
              );
            })}
          </div>
          <div style={{ border: `1px solid ${CE.line}`, borderRadius: 10, padding: "14px 16px", marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: none ? CE.amber : CE.navy, marginBottom: 4 }}>{channel.channel}</div>
            <div style={{ fontSize: 12.5, color: CE.muted, lineHeight: 1.55 }}>{channel.note}</div>
          </div>

          {/* rendered creative */}
          {!none && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: CE.muted, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Creative preview — how it renders</div>
              <Creative p={p} seg={seg} offers={offers} channel={channel.channel} />
            </>
          )}
        </div>
      )}
      {ready && <button className="in" onClick={onNext} style={btnPrimary}>See full journey →</button>}
    </div>
  );
}

// campaign-specific copy (implies the campaign without naming it like a label)
function campaignCopy(seg, p) {
  const first = "there"; // no PII first-name; dealer can merge
  const map = {
    "Service Interval": { subj: `Your ${p.make} ${p.model} may be due for service`, head: "Service may be due soon", body: `Based on how your ${p.year} ${p.make} ${p.model} has been driven, it's about time for your next visit. Bring it in and let our team keep it running its best.` },
    "Reactivation": { subj: `We'd love to see your ${p.make} again`, head: "It's been a while", body: `It's been some time since your last visit. Here's a little something to welcome you and your ${p.year} ${p.make} ${p.model} back to our service lane.` },
    "Enhanced Declines": { subj: `Finish the service we recommended`, head: "Let's complete your service", body: `Last time you were in, a recommended service on your ${p.make} ${p.model} was left for later. Now's a great time to take care of it.` },
    "Alternate Dealer": { subj: `Service your ${p.make} closer to home`, head: "A location closer to you", body: `Did you know one of our group stores is closer to your home? Wherever you bought your ${p.make} ${p.model}, our certified techs would love to take care of it.` },
    "At Risk": { subj: `A little something for your ${p.make}`, head: "We appreciate you", body: `It's been a few months — here's an offer to make your next visit with your ${p.year} ${p.make} ${p.model} an easy yes.` },
    "Trade-In": { subj: `Curious what your ${p.make} is worth?`, head: "Your trade-in value may surprise you", body: `Vehicles like your ${p.year} ${p.make} ${p.model} are in demand right now. Stop by for a no-obligation appraisal.` },
    "OEM Retention": { subj: `Keep your ${p.make} in top shape`, head: "Time for your scheduled service", body: `Your ${p.make} ${p.model} is due for its manufacturer-recommended service. Keep your maintenance on track with us.` },
    "End of Warranty": { subj: `Make the most of your warranty`, head: "Before your warranty ends", body: `Your ${p.year} ${p.make} ${p.model} is approaching the end of its warranty period. Come in for a check while it's still covered.` },
  };
  return map[seg.winner] || { subj: `An offer for your ${p.make}`, head: "We'd love to see you", body: `Here's an offer for your ${p.year} ${p.make} ${p.model}.` };
}

function Coupon({ offers }) {
  return (
    <div style={{ border: `2px dashed ${CE.amber}`, borderRadius: 10, padding: "14px 16px", background: "#fffaf2", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, color: CE.amber, lineHeight: 1 }}>{offers.primary.display}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: CE.text, marginTop: 4 }}>{offers.primary.cat}</div>
        <div style={{ fontSize: 10, color: CE.muted, marginTop: 4 }}>Valid for your vehicle · cannot combine with other offers</div>
      </div>
      <div style={{ textAlign: "center", borderLeft: `1px dashed ${CE.wire}`, paddingLeft: 14 }}>
        <div className="mono" style={{ fontSize: 9, color: CE.muted }}>CODE</div>
        <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: CE.navy }}>SVC{Math.floor(1000 + Math.random() * 9000)}</div>
      </div>
    </div>
  );
}

function Creative({ p, seg, offers, channel }) {
  const copy = campaignCopy(seg, p);
  const isMail = channel.includes("Direct Mail");
  return (
    <div style={{ maxWidth: 480, border: `1px solid ${CE.line}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 6px 24px rgba(15,24,69,.08)" }}>
      {/* header bar */}
      <div style={{ background: CE.navy, color: "#fff", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontWeight: 800, fontSize: 13 }}>{p.make} of Dealer 21</span>
        <span style={{ fontSize: 10, opacity: .7 }}>{isMail ? "Direct Mail" : "Email"} · Schedule Service</span>
      </div>
      {/* faux hero */}
      <div style={{ height: 80, background: `linear-gradient(120deg, ${CE.navyDeep}, ${CE.teal})`, display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,.85)", fontSize: 12, letterSpacing: ".1em" }}>
        {p.year} {p.make.toUpperCase()} {p.model.toUpperCase()}
      </div>
      <div style={{ padding: "16px 18px" }}>
        {!isMail && <div style={{ fontSize: 11, color: CE.muted, marginBottom: 8 }}>Subject: <b style={{ color: CE.text }}>{copy.subj}</b></div>}
        <div style={{ fontSize: 16, fontWeight: 800, color: CE.navy, marginBottom: 6 }}>{copy.head}</div>
        <div style={{ fontSize: 12.5, color: CE.text, lineHeight: 1.6, marginBottom: 14 }}>Hello there,<br />{copy.body}</div>
        <Coupon offers={offers} />
        <div style={{ marginTop: 14, textAlign: "center" }}>
          <span style={{ display: "inline-block", background: CE.amber, color: "#fff", fontWeight: 800, fontSize: 12.5, padding: "10px 22px", borderRadius: 8 }}>Schedule Service →</span>
        </div>
        <div style={{ marginTop: 12, fontSize: 9.5, color: CE.muted, textAlign: "center", lineHeight: 1.4 }}>
          {offers.alternates.length ? `Also available: ${offers.alternates.map((a) => a.cat).join(", ")}.` : ""} Offer valid for your vehicle. {isMail ? "" : "Unsubscribe anytime."}
        </div>
      </div>
    </div>
  );
}

const btnPrimary = { marginTop: 18, background: CE.good, color: "#fff", border: "none", borderRadius: 10, padding: "12px 22px", fontSize: 13.5, fontWeight: 800, cursor: "pointer" };
const Result = ({ k, v, sub }) => (
  <div style={{ background: "rgba(255,255,255,.08)", borderRadius: 10, padding: "12px 13px" }}>
    <div style={{ fontSize: 10.5, letterSpacing: ".1em", color: CE.tealBright, fontWeight: 700, marginBottom: 5 }}>{k.toUpperCase()}</div>
    <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.25 }}>{v}</div>
    <div style={{ fontSize: 10.5, opacity: .7, marginTop: 3 }}>{sub}</div>
  </div>
);
