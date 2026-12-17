/**
 * USB Guard — dashboard for the Smart USB Intrusion Detection System.
 * Talks only to the existing Flask API (GET /devices, POST /device/<id>/action).
 * Visual language inspired by the Fernly dashboard (soft cards, accent-mixed palette, motion).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion, useAnimate, useReducedMotion } from "motion/react";
import {
  Activity,
  Bell,
  CircleAlert,
  CircleCheck,
  Ellipsis,
  Fingerprint,
  Info,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Usb,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchDevices, idKey, postDeviceAction, statusOf, type ApiDevice, type DeviceAction } from "@/lib/api";
import { vendorOf } from "@/lib/usb-vendors";
import { useLocalState } from "@/hooks/use-local-state";
import { E_IN, E_INOUT, E_OUT, ShieldLogo, ago, viewV } from "@/components/dashboard/primitives";
import { OverviewView } from "@/components/dashboard/overview-view";
import { DevicesView, exportDevices } from "@/components/dashboard/devices-view";
import { LookupView } from "@/components/dashboard/lookup-view";
import { ActivityView, EventIcon } from "@/components/dashboard/activity-view";
import { ProtectionView } from "@/components/dashboard/protection-view";
import { SettingsView } from "@/components/dashboard/settings-view";
import { DeviceDrawer } from "@/components/dashboard/device-drawer";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import type { ActivityEvent, Conn, Device, EventKind, IdTag, Prefs, Status, View } from "@/components/dashboard/types";

/* ------------------------------------------------------------------ nav */

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
}
const NAV_GROUPS: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: "monitor",
    label: "Monitor",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "devices", label: "Devices", icon: Usb },
      { id: "lookup", label: "ID Lookup", icon: Fingerprint },
      { id: "activity", label: "Activity", icon: Activity },
    ],
  },
  {
    id: "system",
    label: "System",
    items: [
      { id: "protection", label: "Protection", icon: ShieldCheck },
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];
const NAV = NAV_GROUPS.flatMap((g) => g.items);
const PHONE_IDS: View[] = ["overview", "devices", "lookup"];

const DEFAULT_PREFS: Prefs = { theme: "light", accent: "#1d7347", interval: 3, paused: false, confirm: true, notify: false };
const MAX_EVENTS = 300;

type Toast = { id: number; msg: string; tone: "ok" | "error" | "info" };

/* ---------------------------------------------------------------- sidebar */

function Sidebar({ view, onGo, pending, conn, paused }: { view: View; onGo: (v: View) => void; pending: number; conn: Conn; paused: boolean }) {
  const reduce = useReducedMotion();
  const [scope, run] = useAnimate<HTMLSpanElement>();
  const refs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});
  const lastY = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = refs.current[view];
    const rail = scope.current;
    if (!el || !rail) return;
    const y = el.offsetTop + (el.offsetHeight - 40) / 2;
    if (lastY.current === null || reduce) {
      run(rail, { y, opacity: 1 }, { duration: 0 });
      if (lastY.current === null && !reduce) run(rail, { scaleY: [0, 1] }, { duration: 0.6, delay: 0.4, ease: E_OUT });
    } else run(rail, { y }, { duration: 0.45, ease: E_INOUT });
    lastY.current = y;
  }, [view, reduce, run, scope]);

  const online = conn === "online";
  return (
    <motion.aside
      aria-label="Primary"
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: E_OUT }}
      className="ug-scroll hidden h-full w-[232px] flex-none flex-col overflow-y-auto overscroll-contain rounded-[26px] bg-muted pb-[18px] pt-[22px] lg:flex xl:w-[256px]"
    >
      <div className="flex items-center gap-3 px-[24px]">
        <span className="ug-primary grid h-10 w-10 flex-none place-items-center rounded-[12px]">
          <ShieldLogo className="h-6 w-6" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[18px] font-semibold tracking-[-0.03em]">USB Guard</span>
          <span className="block truncate text-[12px] text-muted-foreground">Smart Intrusion Detection</span>
        </span>
      </div>
      <div className="relative mt-8">
        <span ref={scope} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[1] h-10 w-[5px] origin-center rounded-r-md bg-[var(--ug-700)] opacity-0" />
        {NAV_GROUPS.map((g, gi) => (
          <nav key={g.id} aria-labelledby={`ug-nav-${g.id}`} className={gi ? "mt-5" : ""}>
            <p id={`ug-nav-${g.id}`} className="px-7 pb-2.5 text-[11.5px] font-medium uppercase tracking-[0.06em] text-[var(--ug-faint)]">
              {g.label}
            </p>
            <ul>
              {g.items.map((n) => {
                const on = n.id === view;
                return (
                  <li key={n.id}>
                    <button
                      ref={(el) => {
                        refs.current[n.id] = el;
                      }}
                      type="button"
                      aria-current={on ? "page" : undefined}
                      onClick={() => onGo(n.id)}
                      className={cn(
                        "ug-focus-in relative flex w-full items-center gap-3.5 px-7 py-2.5 text-left text-[15.5px] transition-colors duration-200",
                        on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <n.icon className={cn("h-[21px] w-[21px] flex-none transition-colors", on && "text-[var(--ug-mark)]")} strokeWidth={1.7} />
                      {n.label}
                      {n.id === "devices" && pending > 0 ? (
                        <motion.span
                          key={pending}
                          initial={{ scale: 0.6 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", bounce: 0, duration: 0.45 }}
                          title={`${pending} awaiting review`}
                          className="ml-auto rounded-md bg-[var(--ug-amber)] px-[7px] py-0.5 text-[10.5px] font-semibold text-white"
                        >
                          {pending}
                        </motion.span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <div className="ug-swirl mx-[16px] mt-auto rounded-[20px] px-4 pb-4 pt-[18px]">
        <span className="grid h-[28px] w-[28px] place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
          <ShieldCheck className="h-[15px] w-[15px]" strokeWidth={2.2} />
        </span>
        <p className="mt-3 max-w-[10em] text-[18px] leading-[1.15] tracking-[-0.02em]">{online ? "Protection is active" : conn === "offline" ? "Monitor unreachable" : "Connecting to monitor"}</p>
        <p className="mt-1.5 text-[12px] text-[#b9d4c3]">
          {online ? (pending ? `${pending} device${pending > 1 ? "s" : ""} awaiting review` : paused ? "Auto-refresh paused" : "All devices have a decision") : "Start os_detect.py to begin"}
        </p>
        <button
          type="button"
          onClick={() => onGo(pending ? "devices" : "overview")}
          className="mt-4 block w-full rounded-full bg-[var(--ug-800)] p-2.5 text-center text-[13.5px] font-semibold text-inherit transition-colors hover:bg-[var(--ug-700)] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#eef6f1]"
        >
          {pending ? "Review now" : "Open overview"}
        </button>
      </div>
    </motion.aside>
  );
}

/* ----------------------------------------------------------- mobile nav */

function TabBar({ view, onGo, pending }: { view: View; onGo: (v: View) => void; pending: number }) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const moreOn = !PHONE_IDS.includes(view);
  const main = NAV.filter((n) => PHONE_IDS.includes(n.id));
  const more = NAV.filter((n) => !PHONE_IDS.includes(n.id));

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("[data-sheet-item]")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const wide = () => mq.matches && setOpen(false);
    document.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return () => {
      document.removeEventListener("keydown", key);
      mq.removeEventListener("change", wide);
    };
  }, [open]);

  const cell = (on: boolean) =>
    cn(
      "ug-focus-in relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-full text-[11.5px] font-semibold leading-none transition-colors sm:text-[12.5px]",
      on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground",
    );
  const pill = <motion.span layoutId="ug-tab-pill" className="ug-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.45 }} />;

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open ? (
          <motion.button
            key="scrim"
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[39] cursor-default bg-[rgb(13_24_17/0.32)] backdrop-blur-[2px]"
          />
        ) : null}
        {open ? (
          <motion.div
            key="sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="More pages"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            className="fixed inset-x-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[41] mx-auto max-w-[360px] origin-bottom-right rounded-[22px] bg-card p-2.5 shadow-[var(--ug-pop)]"
          >
            <ul className="grid gap-0.5">
              {more.map((n) => {
                const on = n.id === view;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      data-sheet-item
                      aria-current={on ? "page" : undefined}
                      onClick={() => {
                        onGo(n.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "ug-focus-in flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] transition-colors",
                        on ? "bg-[var(--ug-soft)] font-semibold" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <n.icon className={cn("h-5 w-5", on && "text-[var(--ug-mark)]")} strokeWidth={1.8} />
                      {n.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid w-full max-w-[380px] grid-cols-4 gap-1 rounded-full bg-card p-1.5 shadow-[0_0_0_1px_var(--border),0_18px_40px_-14px_rgb(19_26_21/0.35)]">
          {main.map((n) => {
            const on = n.id === view;
            return (
              <li key={n.id}>
                <button type="button" aria-current={on ? "page" : undefined} onClick={() => onGo(n.id)} className={cell(on)}>
                  {on ? pill : null}
                  <span className="relative">
                    <n.icon className="h-5 w-5" strokeWidth={1.8} />
                    {n.id === "devices" && pending ? (
                      <span className="absolute -right-3 -top-1.5 rounded-md bg-[var(--ug-amber)] px-1 text-[9.5px] leading-[14px] text-white shadow-[0_0_0_2px_var(--card)]">{pending}</span>
                    ) : null}
                  </span>
                  <span className="relative">{n.id === "lookup" ? "Lookup" : n.label}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button ref={moreRef} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cell(moreOn)}>
              {moreOn ? pill : null}
              <Ellipsis className="relative h-5 w-5" strokeWidth={1.8} />
              <span className="relative">More</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

/* ---------------------------------------------------------- alerts tray */

function AlertsTray({ events, seenAt, now, onClose, onOpenAll, onPick, bellRef }: { events: ActivityEvent[]; seenAt: number; now: number; onClose: () => void; onOpenAll: () => void; onPick: (e: ActivityEvent) => void; bellRef: React.RefObject<HTMLButtonElement | null> }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !bellRef.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        bellRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [onClose, bellRef]);
  const list = events.slice(0, 6);
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label="Alerts"
      initial={{ opacity: 0, scale: 0.92, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.15 } }}
      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
      className="fixed inset-x-3 top-[76px] z-50 origin-top-right rounded-[20px] bg-card p-3.5 shadow-[var(--ug-pop)] sm:absolute sm:inset-x-auto sm:right-[-8px] sm:top-[calc(100%+12px)] sm:w-[380px]"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="font-semibold">Alerts</p>
        <button type="button" onClick={onOpenAll} className="ug-focus rounded-md text-[13px] font-semibold text-[var(--ug-text)] hover:underline">
          Open activity log
        </button>
      </div>
      {list.length ? (
        <ul className="grid gap-1">
          {list.map((e, i) => (
            <motion.li key={e.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 + i * 0.035, duration: 0.3, ease: E_OUT }}>
              <button
                type="button"
                onClick={() => onPick(e)}
                className={cn("ug-focus flex w-full items-start gap-3 rounded-[14px] p-2.5 text-left transition-colors hover:bg-muted", e.at > seenAt && "bg-[var(--ug-soft)]")}
              >
                <EventIcon kind={e.kind} size={34} />
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold leading-snug">{e.title}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {e.detail ? `${e.detail} · ` : ""}
                    {ago(e.at, now)}
                  </span>
                </span>
              </button>
            </motion.li>
          ))}
        </ul>
      ) : (
        <p className="px-1 py-6 text-center text-[13.5px] text-muted-foreground">No alerts yet. New and watched devices will show up here.</p>
      )}
    </motion.div>
  );
}

/* -------------------------------------------------------------- component */

export interface UsbGuardDashboardProps {
  className?: string;
}

export default function UsbGuardDashboard({ className = "" }: UsbGuardDashboardProps) {
  const [prefs, setPrefsState] = useLocalState<Prefs>("ug.prefs", DEFAULT_PREFS);
  const p: Prefs = { ...DEFAULT_PREFS, ...prefs };
  const setPrefs = useCallback((patch: Partial<Prefs>) => setPrefsState((x) => ({ ...DEFAULT_PREFS, ...x, ...patch })), [setPrefsState]);

  const [events, setEvents] = useLocalState<ActivityEvent[]>("ug.events", []);
  const [tags, setTags] = useLocalState<Record<string, IdTag>>("ug.tags", {});
  const [firstSeen, setFirstSeen] = useLocalState<Record<string, number>>("ug.firstSeen", {});
  const [alertsSeen, setAlertsSeen] = useLocalState<number>("ug.alertsSeen", 0);
  const [layout, setLayout] = useLocalState<"table" | "board">("ug.layout", "table");

  const [api, setApi] = useState<ApiDevice[]>([]);
  const [conn, setConn] = useState<Conn>("connecting");
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const [view, setView] = useState<View>("overview");
  const [devFilter, setDevFilter] = useState<Status | "all">("all");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ device: Device; action: DeviceAction } | null>(null);
  const [working, setWorking] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<Toast | null>(null);
  const [tray, setTray] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const prevRef = useRef<Map<string, ApiDevice> | null>(null);
  const expectRef = useRef<Map<string, Status | "removed">>(new Map());
  const connRef = useRef<Conn>("connecting");
  const inflight = useRef<AbortController | null>(null);
  const tagsRef = useRef(tags);
  tagsRef.current = tags;
  const notifyRef = useRef(p.notify);
  notifyRef.current = p.notify;

  const dark = p.theme === "dark";
  const q = query.trim().toLowerCase();

  /* --------------------------------------------------- helpers */

  const say = useCallback((msg: string, tone: Toast["tone"] = "info") => setToast({ id: Date.now() + Math.random(), msg, tone }), []);

  const log = useCallback(
    (kind: EventKind, title: string, detail?: string, key?: string) =>
      setEvents((es) => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), kind, title, detail, key }, ...es].slice(0, MAX_EVENTS)),
    [setEvents],
  );

  const notify = useCallback((title: string, body: string) => {
    if (!notifyRef.current || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      new Notification(title, { body, tag: title });
    } catch {
      /* some browsers only allow notifications from a service worker */
    }
  }, []);

  const nameFor = useCallback((vid: string, pid: string) => {
    const k = idKey(vid, pid);
    return tagsRef.current[k]?.label || vendorOf(vid)?.name || "Unrecognised vendor";
  }, []);

  /* --------------------------------------------------- polling + change detection */

  const diff = useCallback(
    (list: ApiDevice[]) => {
      const next = new Map(list.map((d) => [idKey(d.usb_vid, d.usb_pid), d]));
      const prev = prevRef.current;
      const exp = expectRef.current;
      const seen: Record<string, number> = {};
      if (!prev) {
        log("system", "Dashboard connected", `${list.length} device${list.length === 1 ? "" : "s"} on record`);
      } else {
        for (const [k, d] of next) {
          const id = `${d.usb_vid}:${d.usb_pid}`.toUpperCase();
          const st = statusOf(d.device_type);
          const old = prev.get(k);
          if (!old) {
            seen[k] = Date.now();
            const watched = tagsRef.current[k]?.watched;
            if (watched) {
              log("watch", `Watched ID connected: ${nameFor(d.usb_vid, d.usb_pid)}`, `${id} · ${st}`, k);
              say(`Watched ID ${id} connected`, "error");
              notify("Watched USB ID connected", `${nameFor(d.usb_vid, d.usb_pid)} (${id})`);
            } else {
              log("detected", `New device detected: ${id}`, `${nameFor(d.usb_vid, d.usb_pid)} · ${st}`, k);
              say(`New USB device detected · ${id}`, "info");
              notify("New USB device detected", `${nameFor(d.usb_vid, d.usb_pid)} (${id})`);
            }
          } else {
            const was = statusOf(old.device_type);
            if (was !== st) {
              if (exp.get(k) === st) exp.delete(k);
              else {
                log(st === "blocked" ? "blocked" : st === "whitelisted" ? "allowed" : "status", `Monitor marked ${id} as ${st}`, `${nameFor(d.usb_vid, d.usb_pid)} · threat ${d.threat_level}`, k);
                if (st === "blocked") {
                  say(`${id} was blocked by the detector`, "error");
                  notify("USB device blocked", `${nameFor(d.usb_vid, d.usb_pid)} (${id}) failed verification`);
                }
              }
            }
          }
        }
        for (const [k, d] of prev) {
          if (next.has(k)) continue;
          if (exp.get(k) === "removed") exp.delete(k);
          else log("removed", `Record removed: ${`${d.usb_vid}:${d.usb_pid}`.toUpperCase()}`, "Deleted outside this dashboard", k);
        }
      }
      // remember when each ID was first seen by this dashboard
      const missing = [...next.keys()].filter((k) => !(k in firstSeen) && !(k in seen));
      if (missing.length || Object.keys(seen).length) {
        setFirstSeen((f) => {
          const out = { ...f, ...seen };
          for (const k of missing) out[k] ??= Date.now();
          return out;
        });
      }
      prevRef.current = next;
    },
    [firstSeen, log, nameFor, notify, say, setFirstSeen],
  );

  const refresh = useCallback(async () => {
    inflight.current?.abort();
    const ctl = new AbortController();
    inflight.current = ctl;
    setSyncing(true);
    const t0 = performance.now();
    try {
      const list = await fetchDevices(ctl.signal);
      if (ctl.signal.aborted) return;
      setLatency(Math.round(performance.now() - t0));
      setApi(list);
      setLastSync(Date.now());
      if (connRef.current === "offline") {
        log("system", "Reconnected to monitor");
        say("Reconnected to the monitor", "ok");
      }
      connRef.current = "online";
      setConn("online");
      diff(list);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      if (connRef.current !== "offline") {
        if (connRef.current === "online") log("system", "Lost connection to monitor", (err as Error).message);
        connRef.current = "offline";
        setConn("offline");
      }
    } finally {
      if (inflight.current === ctl) {
        inflight.current = null;
        setSyncing(false);
      }
    }
  }, [diff, log, say]);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    void refreshRef.current();
  }, []);

  useEffect(() => {
    if (p.paused) return;
    const id = window.setInterval(() => void refreshRef.current(), Math.max(1, p.interval) * 1000);
    return () => window.clearInterval(id);
  }, [p.paused, p.interval]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  /* --------------------------------------------------- derived */

  const devices: Device[] = useMemo(
    () =>
      api.map((d) => {
        const key = idKey(d.usb_vid, d.usb_pid);
        const tag = tags[key];
        return {
          ...d,
          serials: Array.isArray(d.serials) ? d.serials : [],
          interface_count: Number(d.interface_count) || 1,
          key,
          status: statusOf(d.device_type),
          vendor: vendorOf(d.usb_vid),
          label: tag?.label || undefined,
          watched: !!tag?.watched,
          firstSeen: firstSeen[key],
        };
      }),
    [api, tags, firstSeen],
  );
  const pending = devices.filter((d) => d.status === "unknown").length;
  const openDevice = openKey ? devices.find((d) => d.key === openKey) : undefined;
  const alertEvents = useMemo(() => events.filter((e) => e.kind !== "system" || e.title.startsWith("Lost")), [events]);
  const unread = alertEvents.filter((e) => e.at > alertsSeen).length;

  useEffect(() => {
    if (openKey && !openDevice && conn === "online") setOpenKey(null);
  }, [openKey, openDevice, conn]);

  /* --------------------------------------------------- actions */

  const execute = useCallback(
    async (d: Device, action: DeviceAction) => {
      setBusy((b) => new Set(b).add(d.key));
      const id = `${d.usb_vid}:${d.usb_pid}`.toUpperCase();
      try {
        const res = await postDeviceAction(d.id, action);
        const n = res?.interfaces ?? d.interface_count;
        if (action === "remove") {
          expectRef.current.set(d.key, "removed");
          setApi((l) => l.filter((x) => idKey(x.usb_vid, x.usb_pid) !== d.key));
          log("removed", `Removed ${id} from the database`, `${res?.affected ?? 0} record(s) deleted from dashboard`, d.key);
          say(`${id} removed`, "ok");
          setOpenKey((k) => (k === d.key ? null : k));
        } else {
          const st: Status = action === "allow" ? "whitelisted" : "blocked";
          expectRef.current.set(d.key, st);
          setApi((l) => l.map((x) => (idKey(x.usb_vid, x.usb_pid) === d.key ? { ...x, device_type: st, threat_level: action === "allow" ? "low" : "high" } : x)));
          log(action === "allow" ? "allowed" : "blocked", `${action === "allow" ? "Allowed" : "Blocked"} ${id} from dashboard`, `${nameFor(d.usb_vid, d.usb_pid)} · ${n} interface${n === 1 ? "" : "s"}`, d.key);
          say(action === "allow" ? `${id} allowed — enabling device` : `${id} blocked — disabling device`, "ok");
        }
        window.setTimeout(() => void refreshRef.current(), 400);
        return true;
      } catch (err) {
        say(`Couldn't ${action} ${id}: ${(err as Error).message}`, "error");
        return false;
      } finally {
        setBusy((b) => {
          const n = new Set(b);
          n.delete(d.key);
          return n;
        });
      }
    },
    [log, nameFor, say],
  );

  const runAction = useCallback(
    (d: Device, action: DeviceAction) => {
      if (p.confirm) setConfirm({ device: d, action });
      else void execute(d, action);
    },
    [p.confirm, execute],
  );

  const onTag = useCallback(
    (key: string, tag: IdTag | null) => {
      setTags((t) => {
        const n = { ...t };
        if (tag) n[key] = tag;
        else delete n[key];
        return n;
      });
      const id = key.toUpperCase();
      if (!tag) say(`${id} removed from the ID registry`);
      else if (tag.watched && !tags[key]?.watched) log("watch", `Now watching ${id}`, tag.label || undefined, key);
    },
    [setTags, say, log, tags],
  );

  const go = useCallback((v: View, filter?: Status | "all") => {
    setTray(false);
    if (filter) setDevFilter(filter);
    if (filter && filter !== "all") setLayout("table");
    setView(v);
    mainRef.current?.scrollTo({ top: 0 });
    if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo({ top: 0 });
  }, [setLayout]);

  /* --------------------------------------------------- global effects */

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.tone === "error" ? 5000 : 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.classList.toggle("ug-dark", dark);
  }, [dark]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && !(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  const online = conn === "online";
  const placeholder: Record<View, string> = {
    overview: "Search devices by VID, PID, serial…",
    devices: "Search VID, PID, serial, vendor, label…",
    lookup: "Search devices…",
    activity: "Search activity…",
    protection: "Search devices…",
    settings: "Search devices…",
  };
  const searchable = view === "devices" || view === "activity";

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("ug-root w-full", dark && "ug-dark", className)} style={{ "--ug-a": p.accent } as CSSProperties}>
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[100rem] gap-[14px] p-2.5 sm:p-[14px] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          <Sidebar view={view} onGo={go} pending={pending} conn={conn} paused={p.paused} />

          <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-[14px] lg:min-h-0">
            <motion.header
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: E_OUT, delay: 0.06 }}
              className="relative z-30 flex items-center gap-2 rounded-[22px] bg-muted p-2.5 sm:gap-3 sm:rounded-[26px] sm:px-4 sm:py-3"
            >
              <span className="ug-primary grid h-11 w-11 flex-none place-items-center rounded-[14px] lg:hidden" title="USB Guard">
                <ShieldLogo className="h-6 w-6" />
                <span className="sr-only">USB Guard</span>
              </span>
              <form
                role="search"
                className="relative min-w-0 flex-1 sm:max-w-[420px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!searchable) go("devices");
                }}
              >
                <label htmlFor="ug-search" className="sr-only">
                  Search
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground" aria-hidden="true" />
                <input
                  ref={searchRef}
                  id="ug-search"
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (!searchable && e.target.value) go("devices");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setQuery("");
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder={placeholder[view]}
                  className="h-11 w-full rounded-full border-0 bg-card pl-11 pr-12 text-[15px] text-foreground outline-none placeholder:text-[var(--ug-faint)] focus-visible:shadow-[0_0_0_3px_var(--muted),0_0_0_5px_var(--ug-600)] sm:h-12 sm:pl-12 [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="ug-focus absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11.5px] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] sm:block">/</kbd>
                )}
              </form>

              <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
                <span
                  role="status"
                  className={cn(
                    "hidden h-11 items-center gap-2 rounded-full bg-card px-4 text-[13px] font-semibold md:inline-flex sm:h-12",
                    online ? "text-foreground" : conn === "offline" ? "text-[var(--ug-rose)]" : "text-muted-foreground",
                  )}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    {online && !p.paused ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--ug-600)] opacity-60" /> : null}
                    <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", online ? (p.paused ? "bg-[var(--ug-hatch)]" : "bg-[var(--ug-600)]") : conn === "offline" ? "bg-[var(--ug-rose)]" : "bg-[var(--ug-hatch)]")} />
                  </span>
                  {online ? (p.paused ? "Paused" : "Live") : conn === "offline" ? "Monitor offline" : "Connecting"}
                  {online && lastSync ? <span className="hidden font-normal text-muted-foreground xl:inline">· synced {ago(lastSync, now)}</span> : null}
                </span>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  onClick={() => void refresh()}
                  aria-label="Sync now"
                  title="Sync now"
                  className="ug-focus grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
                >
                  <RefreshCw className={cn("h-5 w-5", syncing && "animate-spin")} strokeWidth={1.8} />
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
                  aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
                  className="ug-focus relative grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-card sm:h-12 sm:w-12"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={p.theme} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.25, ease: E_OUT }}>
                      {dark ? <Sun className="h-5 w-5" strokeWidth={1.8} /> : <Moon className="h-5 w-5" strokeWidth={1.8} />}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
                <div className="sm:relative">
                  <motion.button
                    ref={bellRef}
                    type="button"
                    whileHover={{ y: -2 }}
                    onClick={() => {
                      setTray((o) => !o);
                      if (!tray) window.setTimeout(() => setAlertsSeen(Date.now()), 1500);
                    }}
                    aria-expanded={tray}
                    aria-label={unread ? `Alerts, ${unread} new` : "Alerts"}
                    className="ug-focus relative grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
                  >
                    <Bell className="h-5 w-5" strokeWidth={1.8} />
                    <AnimatePresence>
                      {unread ? (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          aria-hidden="true"
                          className="absolute right-[7px] top-[7px] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--ug-rose)] px-1 text-[10px] font-bold text-white shadow-[0_0_0_2px_var(--card)] sm:right-[8px] sm:top-[8px]"
                        >
                          {unread > 9 ? "9+" : unread}
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </motion.button>
                  <AnimatePresence>
                    {tray ? (
                      <AlertsTray
                        events={alertEvents}
                        seenAt={alertsSeen}
                        now={now}
                        bellRef={bellRef}
                        onClose={() => setTray(false)}
                        onOpenAll={() => go("activity")}
                        onPick={(e) => {
                          setTray(false);
                          if (e.key && devices.some((d) => d.key === e.key)) setOpenKey(e.key);
                          else go("activity");
                        }}
                      />
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </motion.header>

            <AnimatePresence>
              {conn === "offline" ? (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: E_OUT }}
                  className="overflow-hidden"
                >
                  <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[18px] bg-[var(--ug-rose-bg)] px-4 py-3 text-[13.5px] text-[var(--ug-rose)]">
                    <CircleAlert className="h-5 w-5 flex-none" />
                    <p className="min-w-0 flex-1">
                      <b className="font-semibold">Can't reach the monitor API.</b> <span className="text-foreground/75">Showing the last known data. Retrying every {p.interval}s — check that the USB monitor is running.</span>
                    </p>
                    <button type="button" onClick={() => void refresh()} className="ug-focus rounded-full bg-card px-3.5 py-1.5 text-[13px] font-semibold text-foreground">
                      Retry now
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.main
              ref={(el: HTMLElement | null) => {
                mainRef.current = el;
              }}
              aria-labelledby={`ug-h-${view}`}
              className="ug-scroll min-w-0 flex-1 rounded-[22px] bg-muted px-2.5 pb-28 pt-6 sm:rounded-[26px] sm:px-[22px] lg:min-h-0 lg:overflow-y-auto lg:pb-[22px]"
            >
              <AnimatePresence mode="wait">
                <motion.div key={view} variants={viewV} initial="hidden" animate="show" exit="exit" className="lg:flex lg:min-h-full lg:flex-col">
                  {view === "overview" ? (
                    <OverviewView
                      devices={devices}
                      events={events}
                      conn={conn}
                      lastSync={lastSync}
                      latency={latency}
                      now={now}
                      interval={p.interval}
                      paused={p.paused}
                      busy={busy}
                      onPause={() => setPrefs({ paused: !p.paused })}
                      onRefresh={() => void refresh()}
                      onGo={go}
                      onOpen={(d) => setOpenKey(d.key)}
                      onAction={runAction}
                      onExport={() => exportDevices(devices, "csv")}
                    />
                  ) : view === "devices" ? (
                    <DevicesView
                      devices={devices}
                      q={q}
                      filter={devFilter}
                      onFilter={setDevFilter}
                      layout={layout}
                      onLayout={setLayout}
                      busy={busy}
                      online={online}
                      onOpen={(d) => setOpenKey(d.key)}
                      onAction={runAction}
                    />
                  ) : view === "lookup" ? (
                    <LookupView devices={devices} tags={tags} onTag={onTag} onOpen={(d) => setOpenKey(d.key)} onToast={(m) => say(m, "ok")} />
                  ) : view === "activity" ? (
                    <ActivityView
                      events={events}
                      q={q}
                      now={now}
                      onClear={() => {
                        setEvents([]);
                        say("Activity log cleared");
                      }}
                    />
                  ) : view === "protection" ? (
                    <ProtectionView />
                  ) : (
                    <SettingsView
                      prefs={p}
                      setPrefs={setPrefs}
                      counts={{ events: events.length, tags: Object.keys(tags).length }}
                      onClearEvents={() => {
                        setEvents([]);
                        say("Activity log cleared");
                      }}
                      onClearTags={() => {
                        setTags({});
                        say("ID registry cleared");
                      }}
                      onToast={say}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.main>
          </div>
        </div>

        <TabBar view={view} onGo={go} pending={pending} />

        <AnimatePresence>
          {openDevice ? (
            <DeviceDrawer key="drawer" device={openDevice} tag={tags[openDevice.key]} busy={busy.has(openDevice.key)} onClose={() => setOpenKey(null)} onAction={runAction} onTag={onTag} />
          ) : null}
        </AnimatePresence>

        <AnimatePresence>
          {confirm ? (
            <ConfirmDialog
              key="confirm"
              device={confirm.device}
              action={confirm.action}
              working={working}
              onCancel={() => setConfirm(null)}
              onConfirm={async () => {
                setWorking(true);
                await execute(confirm.device, confirm.action);
                setWorking(false);
                setConfirm(null);
              }}
            />
          ) : null}
        </AnimatePresence>

        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[88px] z-[90] flex justify-center px-4 lg:bottom-6">
          <AnimatePresence>
            {toast ? (
              <motion.p
                key={toast.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, transition: { duration: 0.25, ease: E_IN } }}
                transition={{ type: "spring", bounce: 0, duration: 0.45 }}
                className={cn(
                  "inline-flex max-w-full items-center gap-2.5 rounded-full px-[18px] py-3 text-sm font-medium shadow-[0_16px_40px_-14px_rgb(13_58_35/0.6)]",
                  toast.tone === "error" ? "bg-[#8f2323] text-[#fff3f3]" : "bg-[var(--ug-950)] text-[#f1f8f3]",
                )}
              >
                {toast.tone === "error" ? <CircleAlert className="h-4 w-4 flex-none" /> : toast.tone === "ok" ? <CircleCheck className="h-4 w-4 flex-none" /> : <Info className="h-4 w-4 flex-none" />}
                {toast.msg}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
