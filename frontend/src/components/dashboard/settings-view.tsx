import { useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, Database, Gauge, Moon, Palette, Sun, Trash2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Card, E_IN, E_OUT, Switch, ViewHead } from "./primitives";
import type { Prefs } from "./types";

type Tab = "look" | "monitor" | "data";
const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "look", label: "Appearance", icon: Palette },
  { id: "monitor", label: "Monitoring", icon: Gauge },
  { id: "data", label: "Local data", icon: Database },
];

export const ACCENTS = [
  { id: "#1d7347", label: "Forest" },
  { id: "#1f4fa8", label: "Ocean" },
  { id: "#0f766e", label: "Teal" },
  { id: "#5b3fb5", label: "Violet" },
  { id: "#b1491d", label: "Ember" },
];

function Radios<T extends string | number>({ label, options, value, onChange }: { label: string; options: { id: T; label: string; hex?: string; icon?: LucideIcon }[]; value: T; onChange: (v: T) => void }) {
  const gid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.id === value);
  const onKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const j = (i + n + options.length) % options.length;
    onChange(options[j].id);
    refs.current[j]?.focus();
  };
  return (
    <div>
      <p id={gid} className="text-[13.5px] font-semibold text-muted-foreground">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={gid} className="mt-3 flex flex-wrap gap-2.5">
        {options.map((o, i) => {
          const on = i === idx;
          return (
            <button
              key={String(o.id)}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
              onClick={() => onChange(o.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "ug-focus inline-flex h-11 items-center gap-2.5 rounded-full text-[14px] font-medium transition-[background-color,box-shadow,color] duration-300",
                o.hex || o.icon ? "pl-2 pr-4" : "px-5",
                on ? "bg-[var(--ug-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--ug-600)]" : "bg-muted text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] hover:text-foreground",
              )}
            >
              {o.hex ? (
                <span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: o.hex }}>
                  <AnimatePresence initial={false}>
                    {on ? (
                      <motion.span key="c" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} className="grid">
                        <Check className="h-4 w-4" strokeWidth={2.6} />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </span>
              ) : o.icon ? (
                <span className={cn("grid h-7 w-7 place-items-center rounded-full", on ? "ug-primary" : "bg-card")}>
                  <o.icon className="h-4 w-4" />
                </span>
              ) : null}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: (labelledBy: string, describedBy: string) => React.ReactNode }) {
  const id = useId();
  return (
    <li className="flex items-center justify-between gap-4 py-4 first:pt-1 last:pb-1">
      <div className="min-w-0">
        <p id={`${id}-t`} className="text-[15px] font-semibold">
          {title}
        </p>
        <p id={`${id}-d`} className="mt-0.5 text-[13.5px] text-muted-foreground">
          {desc}
        </p>
      </div>
      {children(`${id}-t`, `${id}-d`)}
    </li>
  );
}

interface Props {
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  counts: { events: number; tags: number };
  onClearEvents: () => void;
  onClearTags: () => void;
  onToast: (m: string) => void;
}

export function SettingsView({ prefs, setPrefs, counts, onClearEvents, onClearTags, onToast }: Props) {
  const [tab, setTab] = useState<Tab>("look");
  const uid = useId();
  const notifSupported = typeof window !== "undefined" && "Notification" in window;

  const toggleNotify = async () => {
    if (prefs.notify) {
      setPrefs({ notify: false });
      return;
    }
    if (!notifSupported) {
      onToast("This browser doesn't support desktop notifications");
      return;
    }
    const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (perm === "granted") {
      setPrefs({ notify: true });
      onToast("Desktop alerts on");
    } else onToast("Notifications are blocked for this page in your browser settings");
  };

  return (
    <>
      <ViewHead title="Settings" sub="How the dashboard looks, how often it syncs with the monitor, and what it keeps in this browser." id="ug-h-settings" />
      <div className="ug-set">
        <Card className="!p-2 sm:!p-2.5" label="Settings sections">
          <div role="tablist" aria-label="Settings sections" className="grid grid-cols-3 gap-1 md:flex md:flex-col">
            {TABS.map((t) => {
              const on = t.id === tab;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${t.id}`}
                  aria-selected={on}
                  aria-controls={`${uid}-pane`}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "ug-focus-in relative flex h-11 min-w-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-2 text-[13.5px] font-medium transition-colors duration-300 sm:px-4 sm:text-[14.5px] md:justify-start",
                    on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {on ? <motion.span layoutId="ug-set-pill" className="ug-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.45 }} /> : null}
                  <t.icon className="relative hidden h-[18px] w-[18px] sm:block" strokeWidth={1.9} />
                  <span className="relative truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="min-h-[380px] overflow-hidden" label="Settings">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              id={`${uid}-pane`}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-${tab}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: E_OUT } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: E_IN } }}
            >
              {tab === "look" ? (
                <div className="grid gap-7">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Appearance</h2>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">Theme and accent re-tint the whole dashboard.</p>
                  </div>
                  <Radios label="Theme" value={prefs.theme} onChange={(theme) => setPrefs({ theme })} options={[{ id: "light", label: "Light", icon: Sun }, { id: "dark", label: "Dark", icon: Moon }]} />
                  <Radios label="Accent" value={prefs.accent} onChange={(accent) => setPrefs({ accent })} options={ACCENTS.map((a) => ({ ...a, hex: a.id }))} />
                </div>
              ) : tab === "monitor" ? (
                <div className="grid gap-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Monitoring</h2>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">The dashboard polls GET /devices. The monitor itself keeps running either way.</p>
                  </div>
                  <Radios label="Refresh every" value={prefs.interval} onChange={(interval) => setPrefs({ interval })} options={[2, 3, 5, 10, 30].map((s) => ({ id: s, label: `${s} s` }))} />
                  <ul className="divide-y divide-[var(--border)]">
                    <Row title="Live auto-refresh" desc="Turn off to freeze the view while you investigate.">
                      {(l, d) => <Switch on={!prefs.paused} onToggle={() => setPrefs({ paused: !prefs.paused })} labelledBy={l} describedBy={d} />}
                    </Row>
                    <Row title="Confirm before actions" desc="Ask before allowing, blocking or removing a device.">
                      {(l, d) => <Switch on={prefs.confirm} onToggle={() => setPrefs({ confirm: !prefs.confirm })} labelledBy={l} describedBy={d} />}
                    </Row>
                    <Row title="Desktop alerts" desc={notifSupported ? "Browser notification when a new or watched device appears." : "Not supported in this browser."}>
                      {(l, d) => <Switch on={prefs.notify} onToggle={() => void toggleNotify()} labelledBy={l} describedBy={d} />}
                    </Row>
                  </ul>
                </div>
              ) : (
                <div className="grid gap-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Local data</h2>
                    <p className="mt-0.5 text-[14px] text-muted-foreground">Only kept in this browser. The PostgreSQL database is never touched from here.</p>
                  </div>
                  <ul className="divide-y divide-[var(--border)]">
                    <Row title="Activity log" desc={`${counts.events} event${counts.events === 1 ? "" : "s"} stored`}>
                      {() => (
                        <Button size="sm" tone="ghost" icon={Trash2} disabled={!counts.events} onClick={onClearEvents}>
                          Clear
                        </Button>
                      )}
                    </Row>
                    <Row title="ID registry" desc={`${counts.tags} labelled or watched ID${counts.tags === 1 ? "" : "s"}`}>
                      {() => (
                        <Button size="sm" tone="ghost" icon={Trash2} disabled={!counts.tags} onClick={onClearTags}>
                          Clear
                        </Button>
                      )}
                    </Row>
                  </ul>
                  <p className="flex items-center gap-2 rounded-[14px] bg-muted p-3.5 text-[13px] text-muted-foreground">
                    <Bell className="h-4 w-4 flex-none" /> Tip: press <kbd className="rounded-md bg-card px-1.5 py-0.5 font-mono text-[12px] shadow-[inset_0_0_0_1px_var(--border)]">/</kbd> anywhere to jump to search.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </Card>
      </div>
    </>
  );
}
