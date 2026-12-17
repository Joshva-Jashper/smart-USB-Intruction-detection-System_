import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Activity, Download, Eye, PlugZap, ServerCog, ShieldBan, ShieldCheck, ShieldAlert, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Card, E_OUT, EmptyState, Highlight, Seg, ViewHead, ago, csvCell, downloadFile, fmtTime } from "./primitives";
import type { ActivityEvent, EventKind } from "./types";

const KIND_META: Record<EventKind, { icon: typeof Activity; cls: string; label: string }> = {
  detected: { icon: PlugZap, cls: "text-[#3b5bdb] bg-[rgb(59_91_219/0.12)]", label: "Detected" },
  allowed: { icon: ShieldCheck, cls: "text-[var(--ug-ok)] bg-[var(--ug-ok-bg)]", label: "Allowed" },
  blocked: { icon: ShieldBan, cls: "text-[var(--ug-rose)] bg-[var(--ug-rose-bg)]", label: "Blocked" },
  removed: { icon: Trash2, cls: "text-muted-foreground bg-muted", label: "Removed" },
  status: { icon: ShieldAlert, cls: "text-[var(--ug-amber)] bg-[var(--ug-amber-bg)]", label: "Status" },
  system: { icon: ServerCog, cls: "text-[var(--ug-text)] bg-[var(--ug-soft)]", label: "System" },
  watch: { icon: Eye, cls: "text-[#7a4bc9] bg-[rgb(122_75_201/0.12)]", label: "Watched ID" },
};

export function EventIcon({ kind, size = 36 }: { kind: EventKind; size?: number }) {
  const m = KIND_META[kind] ?? KIND_META.system;
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center rounded-xl", m.cls)} style={{ width: size, height: size }}>
      <m.icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
    </span>
  );
}

type Filter = "all" | "detections" | "decisions" | "system";
const GROUP: Record<Filter, EventKind[] | null> = {
  all: null,
  detections: ["detected", "watch", "status"],
  decisions: ["allowed", "blocked", "removed"],
  system: ["system"],
};

const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });

export function ActivityView({ events, q, now, onClear }: { events: ActivityEvent[]; q: string; now: number; onClear: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = useMemo(
    () =>
      events.filter((e) => {
        const g = GROUP[filter];
        if (g && !g.includes(e.kind)) return false;
        return !q || `${e.title} ${e.detail ?? ""}`.toLowerCase().includes(q);
      }),
    [events, filter, q],
  );
  const groups = useMemo(() => {
    const m = new Map<string, ActivityEvent[]>();
    for (const e of shown) {
      const k = dayFmt.format(e.at);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(e);
    }
    return [...m.entries()];
  }, [shown]);
  const count = (f: Filter) => events.filter((e) => !GROUP[f] || GROUP[f]!.includes(e.kind)).length;

  const exportCsv = () => {
    const rows = [["time", "type", "title", "detail", "vid_pid"], ...shown.map((e) => [new Date(e.at).toISOString(), e.kind, e.title, e.detail ?? "", e.key ?? ""])];
    downloadFile(`usb-activity-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
  };

  return (
    <>
      <ViewHead title="Activity log" sub="A timeline of detections, monitor decisions and dashboard actions, kept in this browser." id="ug-h-activity">
        <Button tone="ghost" size="lg" icon={Download} onClick={exportCsv} disabled={!shown.length}>
          Export CSV
        </Button>
        <Button tone="ghost" size="lg" icon={Trash2} onClick={onClear} disabled={!events.length}>
          Clear log
        </Button>
      </ViewHead>
      <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Seg<Filter>
          id="ug-act"
          label="Filter activity"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "All", count: count("all") },
            { id: "detections", label: "Detections", count: count("detections") },
            { id: "decisions", label: "Decisions", count: count("decisions") },
            { id: "system", label: "System", count: count("system") },
          ]}
        />
      </motion.div>
      <Card label="Timeline">
        {groups.length === 0 ? (
          <EmptyState icon={Activity} title={q ? "No events match your search" : "Nothing logged yet"}>
            Events are recorded while the dashboard is open: new devices, status changes made by the monitor, and allow / block / remove actions.
          </EmptyState>
        ) : (
          <div className="grid gap-6">
            {groups.map(([day, list]) => (
              <section key={day} aria-label={day}>
                <h2 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ug-faint)]">{day}</h2>
                <ol className="relative grid gap-1 before:absolute before:bottom-4 before:left-[27px] before:top-4 before:w-px before:bg-[var(--border)]">
                  {list.map((e, i) => (
                    <motion.li
                      key={e.id}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0, transition: { duration: 0.4, ease: E_OUT, delay: Math.min(i, 12) * 0.03 } }}
                      className="relative flex items-start gap-3 rounded-xl p-2.5 hover:bg-muted"
                    >
                      <span className="relative z-[1] rounded-xl bg-card">
                        <EventIcon kind={e.kind} />
                      </span>
                      <span className="min-w-0 flex-1 pt-0.5">
                        <span className="block text-[14.5px] font-semibold leading-snug">
                          <Highlight text={e.title} q={q} />
                        </span>
                        {e.detail ? (
                          <span className="block text-[13px] text-muted-foreground">
                            <Highlight text={e.detail} q={q} />
                          </span>
                        ) : null}
                      </span>
                      <span className="flex-none pt-0.5 text-right">
                        <time className="block font-mono text-[12px] text-muted-foreground" dateTime={new Date(e.at).toISOString()}>
                          {fmtTime.format(e.at)}
                        </time>
                        <span className="block text-[11.5px] text-[var(--ug-faint)]">{ago(e.at, now)}</span>
                      </span>
                    </motion.li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
