import { useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  ChevronUp,
  Database,
  Download,
  Fingerprint,
  KeyboardOff,
  Pause,
  Play,
  PlugZap,
  RefreshCw,
  ShieldBan,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  TriangleAlert,
  Usb,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Card, CardTitle, CountUp, E_INOUT, E_OUT, EmptyState, StatusBadge, UsbId, ViewHead, ago, useCountUp } from "./primitives";
import type { ActivityEvent, Conn, Device, RunAction, Status, View } from "./types";
import { EventIcon } from "./activity-view";

interface Props {
  devices: Device[];
  events: ActivityEvent[];
  conn: Conn;
  lastSync: number | null;
  latency: number | null;
  now: number;
  interval: number;
  paused: boolean;
  busy: Set<string>;
  onPause: () => void;
  onRefresh: () => void;
  onGo: (v: View, filter?: Status | "all") => void;
  onOpen: (d: Device) => void;
  onAction: RunAction;
  onExport: () => void;
}

function StatCard({ title, value, note, icon: Icon, hero, area, onOpen, trend }: { title: string; value: number; note: string; icon: typeof Usb; hero?: boolean; area: string; onOpen: () => void; trend?: string }) {
  return (
    <Card area={area} lift className={cn("flex min-h-[150px] flex-col xl:min-h-[160px]", hero && "ug-hero")}>
      <div className="relative z-[1] flex items-start justify-between gap-2.5">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className={cn("hidden h-9 w-9 flex-none place-items-center rounded-xl sm:grid", hero ? "bg-white/15" : "bg-[var(--ug-soft)] text-[var(--ug-text)]")}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </span>
          <h2 className="text-[14px] font-medium leading-tight tracking-[-0.015em] sm:truncate sm:text-[15.5px]">{title}</h2>
        </span>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Show ${title.toLowerCase()}`}
          className={cn(
            "ug-focus grid h-[30px] w-[30px] flex-none place-items-center rounded-full transition-[transform,background-color,color] duration-300 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:rotate-45 sm:h-[36px] sm:w-[36px]",
            hero ? "bg-[#f1f8f3] text-[var(--ug-950)] hover:bg-[var(--ug-400)]" : "shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-foreground hover:text-card",
          )}
        >
          <ArrowUpRight className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </button>
      </div>
      <p className="relative z-[1] mb-2 mt-auto pt-3 text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[46px]">
        <CountUp value={value} />
      </p>
      <p className={cn("relative z-[1] flex items-center gap-2 text-[11.5px] sm:text-[12.5px]", hero ? "text-[#b9e6cb]" : "text-muted-foreground")}>
        {trend ? (
          <span className="inline-flex items-center gap-px rounded-[5px] px-1 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
            {trend}
            <ChevronUp className="h-2.5 w-2.5" strokeWidth={2.6} />
          </span>
        ) : null}
        {note}
      </p>
    </Card>
  );
}

function ThreatGauge({ low, high, unknown }: { low: number; high: number; unknown: number }) {
  const raw = useId();
  const pid = `ug-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const total = low + high + unknown;
  const share = (n: number) => (total ? (n / total) * 100 : 0);
  const safe = useCountUp(Math.round(share(low)), { duration: 1.2, delay: 0.4 });
  let at = 0;
  const segs = [
    { k: "low", len: share(low), stroke: "var(--ug-700)" },
    { k: "high", len: share(high), stroke: "#d24b4b" },
    { k: "unknown", len: share(unknown), stroke: `url(#${pid})` },
  ].map((s) => {
    const r = { ...s, off: -at };
    at += s.len;
    return r;
  });
  const D = "M32 120a98 98 0 0 1 196 0";
  return (
    <div className="relative mx-auto mt-3 grid w-full max-w-[280px] flex-1 place-items-end">
      <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
            <rect width="8" height="8" style={{ fill: "var(--card)" }} />
            <path d="M-2 2l4-4M0 8l8-8M6 10l4-4" style={{ stroke: "var(--ug-hatch)", strokeWidth: 2 }} />
          </pattern>
        </defs>
        <path d={D} pathLength={100} fill="none" strokeWidth={40} strokeLinecap="round" style={{ stroke: "var(--muted)" }} />
        {[...segs].reverse().map((s, i) => (
          <motion.path
            key={s.k}
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={40}
            strokeLinecap="round"
            style={{ stroke: s.stroke }}
            initial={{ strokeDasharray: "0 100", strokeDashoffset: 0, opacity: 0 }}
            animate={{ strokeDasharray: `${s.len} 100`, strokeDashoffset: s.off, opacity: s.len < 0.5 ? 0 : 1 }}
            transition={{ duration: 1.2, ease: E_INOUT, delay: 0.35 + (2 - i) * 0.08 }}
          />
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[40px] font-semibold leading-none tracking-[-0.05em]">{total ? `${Math.round(safe)}%` : "–"}</span>
        <span className="mt-1 text-[12.5px] text-muted-foreground">Low threat</span>
      </p>
    </div>
  );
}

const PIPELINE = [
  { icon: PlugZap, t: "Detect", d: "USB connect event" },
  { icon: Fingerprint, t: "Identify", d: "VID, PID & serial" },
  { icon: Database, t: "Lookup", d: "PostgreSQL record" },
  { icon: Activity, t: "Capture", d: "5 s keystroke window" },
  { icon: BrainCircuit, t: "Analyse", d: "ML + security rules" },
  { icon: KeyboardOff, t: "Verify", d: "CAPTCHA, input locked" },
  { icon: ShieldCheck, t: "Decide", d: "Allow or block" },
  { icon: Sparkles, t: "Record", d: "Save & update UI" },
];

export function OverviewView(p: Props) {
  const { devices, events, conn } = p;
  const count = (s: Status) => devices.filter((d) => d.status === s).length;
  const lvl = (l: string) => devices.filter((d) => (d.threat_level || "unknown").toLowerCase() === l).length;
  const attention = devices
    .filter((d) => d.status === "unknown")
    .sort((a, b) => Number(!!b.vendor?.programmable) - Number(!!a.vendor?.programmable) || Number(b.watched) - Number(a.watched));
  const programmable = devices.filter((d) => d.vendor?.programmable).length;
  const online = conn === "online";

  return (
    <>
      <ViewHead title="Security overview" sub="Live status of every USB device your monitor has detected, checked and decided on." id="ug-h-overview">
        <Button tone="primary" size="lg" icon={ShieldQuestion} onClick={() => p.onGo("devices", "unknown")}>
          Review devices
        </Button>
        <Button tone="ghost" size="lg" icon={Download} onClick={p.onExport} disabled={!devices.length}>
          Export report
        </Button>
      </ViewHead>

      <div className="ug-grid">
        <StatCard area="s1" hero icon={Usb} title="Devices on record" value={devices.length} note={programmable ? `${programmable} programmable-board vendor${programmable > 1 ? "s" : ""}` : "Grouped by VID:PID"} onOpen={() => p.onGo("devices", "all")} />
        <StatCard area="s2" icon={ShieldCheck} title="Whitelisted" value={count("whitelisted")} note="Verified and enabled" onOpen={() => p.onGo("devices", "whitelisted")} />
        <StatCard area="s3" icon={ShieldBan} title="Blocked" value={count("blocked")} note="Re-blocked on every connect" onOpen={() => p.onGo("devices", "blocked")} />
        <StatCard area="s4" icon={ShieldQuestion} title="Awaiting review" value={count("unknown")} note={count("unknown") ? "Needs a decision" : "Nothing pending"} onOpen={() => p.onGo("devices", "unknown")} />

        <Card area="at" className="flex flex-col" label="Needs attention">
          <div className="flex items-start justify-between gap-3">
            <CardTitle sub="Devices without a decision yet. Programmable boards are listed first.">Needs attention</CardTitle>
            {attention.length ? (
              <span className="flex-none rounded-full bg-[var(--ug-amber-bg)] px-2.5 py-1 text-[12px] font-semibold text-[var(--ug-amber)]">{attention.length} pending</span>
            ) : null}
          </div>
          <ul className="ug-scroll mt-4 grid max-h-[300px] gap-2 overflow-y-auto overscroll-contain pr-1">
            <AnimatePresence initial={false}>
              {attention.slice(0, 8).map((d, i) => {
                const b = p.busy.has(d.key);
                return (
                  <motion.li
                    key={d.key}
                    layout="position"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0, transition: { duration: 0.45, ease: E_OUT, delay: 0.3 + i * 0.04 } }}
                    exit={{ opacity: 0, x: 16, transition: { duration: 0.2 } }}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] bg-muted p-2.5 pl-3"
                  >
                    <button type="button" onClick={() => p.onOpen(d)} className="ug-focus flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left">
                      <UsbId vid={d.usb_vid} pid={d.usb_pid} />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold">{d.label || d.vendor?.name || "Unrecognised vendor"}</span>
                        <span className="flex items-center gap-1.5 truncate text-[12px] text-muted-foreground">
                          {d.vendor?.programmable ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--ug-rose)]">
                              <TriangleAlert className="h-3 w-3" /> Programmable HID vendor
                            </span>
                          ) : (
                            <>Serial {d.usb_serial || "unknown"}</>
                          )}
                        </span>
                      </span>
                    </button>
                    <span className="flex flex-none gap-1.5">
                      <Button size="sm" tone="ghost" icon={ShieldCheck} disabled={b} onClick={() => p.onAction(d, "allow")}>
                        Allow
                      </Button>
                      <Button size="sm" tone="danger" icon={ShieldBan} disabled={b} onClick={() => p.onAction(d, "block")}>
                        Block
                      </Button>
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {attention.length === 0 ? (
            <div className="mt-1 flex-1">
              <EmptyState icon={CheckCircle2} title={online ? "All clear" : "Waiting for the monitor"}>
                {online ? "Every detected device has a decision. New devices will appear here the moment they connect." : "Start the monitor (os_detect.py) and this list fills in automatically."}
              </EmptyState>
            </div>
          ) : null}
          {attention.length > 8 ? (
            <button type="button" onClick={() => p.onGo("devices", "unknown")} className="ug-focus mt-3 self-start rounded-md text-[13.5px] font-semibold text-[var(--ug-text)] hover:underline">
              View all {attention.length} pending devices
            </button>
          ) : null}
        </Card>

        <Card area="th" className="flex flex-col" label="Threat levels">
          <CardTitle sub="Threat level stored for each device">Threat breakdown</CardTitle>
          <ThreatGauge low={lvl("low")} high={lvl("high")} unknown={devices.length - lvl("low") - lvl("high")} />
          <ul className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              { l: "Low", n: lvl("low"), sw: <span className="h-3 w-3 rounded-full bg-[var(--ug-700)]" /> },
              { l: "High", n: lvl("high"), sw: <span className="h-3 w-3 rounded-full bg-[#d24b4b]" /> },
              { l: "Unrated", n: devices.length - lvl("low") - lvl("high"), sw: <span className="ug-sw-hatch h-3 w-3 rounded-full" /> },
            ].map((x) => (
              <li key={x.l} className="rounded-[12px] bg-muted px-2 py-2.5">
                <span className="flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
                  {x.sw}
                  {x.l}
                </span>
                <span className="mt-0.5 block text-[20px] font-semibold tracking-[-0.03em]">{x.n}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card area="ac" className="flex flex-col" label="Recent activity">
          <div className="flex items-start justify-between gap-3">
            <CardTitle sub="What changed while this dashboard was open">Recent activity</CardTitle>
            <Button size="sm" tone="chip" onClick={() => p.onGo("activity")}>
              View all
            </Button>
          </div>
          {events.length ? (
            <ol className="mt-4 grid gap-1">
              {events.slice(0, 6).map((e, i) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: 0.45, ease: E_OUT, delay: 0.35 + i * 0.04 } }}
                  className="flex items-center gap-3 rounded-xl p-2 hover:bg-muted"
                >
                  <EventIcon kind={e.kind} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{e.title}</span>
                    {e.detail ? <span className="block truncate text-[12.5px] text-muted-foreground">{e.detail}</span> : null}
                  </span>
                  <time className="flex-none text-[12px] text-[var(--ug-faint)]" dateTime={new Date(e.at).toISOString()}>
                    {ago(e.at, p.now)}
                  </time>
                </motion.li>
              ))}
            </ol>
          ) : (
            <div className="mt-4">
              <EmptyState icon={Activity} title="No activity yet">
                Device detections, status changes and your decisions show up here.
              </EmptyState>
            </div>
          )}
        </Card>

        <motion.section
          variants={{ hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: E_OUT } } }}
          style={{ gridArea: "hl" }}
          aria-label="Monitor health"
          className="ug-swirl flex min-h-[230px] flex-col rounded-[20px] p-[18px] shadow-[var(--ug-shadow)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Monitor link</h2>
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12.5px] font-semibold",
                online ? "bg-[#eef6f1] text-[var(--ug-950)]" : conn === "offline" ? "bg-[#f8d4d4] text-[#7d1d1d]" : "bg-white/15",
              )}
            >
              <span className="relative flex h-2 w-2">
                {online && !p.paused ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--ug-600)] opacity-70" /> : null}
                <span className={cn("relative inline-flex h-2 w-2 rounded-full", online ? "bg-[var(--ug-600)]" : conn === "offline" ? "bg-[#c23b3b]" : "bg-white/70")} />
              </span>
              {online ? (p.paused ? "Paused" : "Live") : conn === "offline" ? "Offline" : "Connecting"}
            </span>
          </div>
          <dl className="mt-auto grid grid-cols-3 gap-3 pt-5">
            {[
              { k: "Last sync", v: p.lastSync ? ago(p.lastSync, p.now) : "–" },
              { k: "Latency", v: p.latency !== null ? `${p.latency} ms` : "–" },
              { k: "Refresh", v: p.paused ? "Off" : `${p.interval}s` },
            ].map((x) => (
              <div key={x.k}>
                <dt className="text-[11.5px] uppercase tracking-[0.06em] text-[#b9d4c3]">{x.k}</dt>
                <dd className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{x.v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex gap-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={p.onRefresh}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#f1f8f3] text-[14px] font-semibold text-[var(--ug-950)] outline-none focus-visible:shadow-[0_0_0_3px_var(--ug-deep),0_0_0_5px_#f1f8f3]"
            >
              <RefreshCw className="h-4 w-4" /> Sync now
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={p.onPause}
              aria-label={p.paused ? "Resume auto-refresh" : "Pause auto-refresh"}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-[#f1f8f3] outline-none hover:bg-white/25 focus-visible:shadow-[0_0_0_2px_#f1f8f3]"
            >
              {p.paused ? <Play className="h-[18px] w-[18px] translate-x-px" fill="currentColor" strokeWidth={0} /> : <Pause className="h-[18px] w-[18px]" fill="currentColor" strokeWidth={0} />}
            </motion.button>
          </div>
        </motion.section>

        <Card area="pp" label="Detection pipeline">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <CardTitle sub="What happens every time a USB device is plugged in">Detection pipeline</CardTitle>
            <Button size="sm" tone="chip" onClick={() => p.onGo("protection")}>
              How it works
            </Button>
          </div>
          <ol className="ug-noscroll mt-5 flex gap-2 overflow-x-auto pb-1 xl:grid xl:grid-cols-8">
            {PIPELINE.map((s, i) => (
              <motion.li
                key={s.t}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: E_OUT, delay: 0.45 + i * 0.05 } }}
                className="relative min-w-[128px] flex-1 rounded-[14px] bg-muted p-3"
              >
                <span className="flex items-center justify-between">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--ug-soft)] text-[var(--ug-text)]">
                    <s.icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ug-faint)]">0{i + 1}</span>
                </span>
                <span className="mt-2.5 block text-[14px] font-semibold">{s.t}</span>
                <span className="block text-[12px] leading-snug text-muted-foreground">{s.d}</span>
              </motion.li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
            <StatusBadge status="whitelisted" /> passed verification
            <span className="mx-1 text-[var(--border)]">|</span>
            <StatusBadge status="blocked" /> failed or flagged
            <span className="mx-1 text-[var(--border)]">|</span>
            <StatusBadge status="unknown" /> waiting for a decision
          </div>
        </Card>
      </div>
    </>
  );
}
