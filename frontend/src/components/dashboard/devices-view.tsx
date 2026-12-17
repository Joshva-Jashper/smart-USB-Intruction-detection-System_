import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownUp,
  ChevronRight,
  Columns3,
  Ellipsis,
  Eye,
  FileJson,
  FileSpreadsheet,
  Layers,
  SearchX,
  ShieldBan,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Usb,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, E_OUT, EmptyState, Highlight, STATUS_META, Seg, StatusBadge, ThreatBadge, UsbId, ViewHead, cardV, csvCell, downloadFile } from "./primitives";
import type { Device, RunAction, Status } from "./types";

type Filter = Status | "all";
type Layout = "table" | "board";
type Sort = "recent" | "id" | "threat" | "status";

interface Props {
  devices: Device[];
  q: string;
  filter: Filter;
  onFilter: (f: Filter) => void;
  layout: Layout;
  onLayout: (l: Layout) => void;
  busy: Set<string>;
  online: boolean;
  onOpen: (d: Device) => void;
  onAction: RunAction;
}

const matchesQ = (d: Device, q: string) =>
  !q || [d.usb_vid, d.usb_pid, `${d.usb_vid}:${d.usb_pid}`, d.usb_serial, ...(d.serials ?? []), d.vendor?.name ?? "", d.label ?? ""].some((v) => (v || "").toLowerCase().includes(q));

const THREAT_RANK: Record<string, number> = { high: 0, medium: 1, unknown: 2, low: 3 };
const STATUS_RANK: Record<Status, number> = { unknown: 0, blocked: 1, whitelisted: 2 };

export function exportDevices(devices: Device[], kind: "csv" | "json") {
  const stamp = new Date().toISOString().slice(0, 10);
  if (kind === "json") {
    const data = devices.map(({ id, usb_vid, usb_pid, usb_serial, device_type, threat_level, interface_count, serials, label, vendor, watched }) => ({
      id, usb_vid, usb_pid, usb_serial, device_type, threat_level, interface_count, serials, label: label ?? null, vendor: vendor?.name ?? null, watched,
    }));
    downloadFile(`usb-devices-${stamp}.json`, JSON.stringify(data, null, 2), "application/json");
    return;
  }
  const head = ["id", "vid", "pid", "vendor", "label", "status", "threat", "interfaces", "serials", "watched"];
  const rows = devices.map((d) => [d.id, d.usb_vid, d.usb_pid, d.vendor?.name ?? "", d.label ?? "", d.status, d.threat_level, d.interface_count, (d.serials ?? []).join(" | "), d.watched ? "yes" : "no"]);
  downloadFile(`usb-devices-${stamp}.csv`, [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
}

function RowMenu({ d, onAction, onOpen, disabled }: { d: Device; onAction: RunAction; onOpen: (d: Device) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const item = "flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] outline-none hover:bg-[var(--ug-soft)] focus-visible:bg-[var(--ug-soft)] disabled:opacity-40";
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        aria-label={`More actions for ${d.usb_vid}:${d.usb_pid}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="ug-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <Ellipsis className="h-[18px] w-[18px]" />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            ref={ref}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            className="absolute right-0 top-10 z-30 min-w-[190px] origin-top-right rounded-[14px] bg-card p-1.5 shadow-[var(--ug-pop)]"
          >
            <button role="menuitem" type="button" className={item} onClick={pick(() => onOpen(d))}>
              <Eye className="h-4 w-4" /> View details
            </button>
            <button role="menuitem" type="button" className={item} disabled={disabled || d.status === "whitelisted"} onClick={pick(() => onAction(d, "allow"))}>
              <ShieldCheck className="h-4 w-4 text-[var(--ug-ok)]" /> Allow device
            </button>
            <button role="menuitem" type="button" className={item} disabled={disabled || d.status === "blocked"} onClick={pick(() => onAction(d, "block"))}>
              <ShieldBan className="h-4 w-4 text-[var(--ug-rose)]" /> Block device
            </button>
            <div className="my-1 h-px bg-[var(--border)]" />
            <button role="menuitem" type="button" className={cn(item, "text-[var(--ug-rose)]")} disabled={disabled} onClick={pick(() => onAction(d, "remove"))}>
              <Trash2 className="h-4 w-4" /> Remove records
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function DeviceName({ d, q }: { d: Device; q: string }) {
  return (
    <span className="min-w-0">
      <span className="flex items-center gap-1.5 truncate text-[14.5px] font-semibold">
        <span className="truncate">
          <Highlight text={d.label || d.vendor?.name || "Unrecognised vendor"} q={q} />
        </span>
        {d.watched ? <Eye aria-label="Watched ID" className="h-3.5 w-3.5 flex-none text-[#7a4bc9]" /> : null}
        {d.vendor?.programmable ? <TriangleAlert aria-label="Programmable HID vendor" className="h-3.5 w-3.5 flex-none text-[var(--ug-rose)]" /> : null}
      </span>
      <span className="block truncate text-[12.5px] text-muted-foreground">
        {d.label && d.vendor ? `${d.vendor.name} · ` : ""}Serial <Highlight text={d.usb_serial || "Unknown"} q={q} />
      </span>
    </span>
  );
}

function TableLayout({ list, q, busy, onOpen, onAction }: { list: Device[]; q: string; busy: Set<string>; onOpen: (d: Device) => void; onAction: RunAction }) {
  return (
    <motion.div variants={cardV} className="rounded-[20px] bg-card p-2 shadow-[var(--ug-shadow)] sm:p-2.5">
      <div role="table" aria-label="USB devices" className="grid">
        <div role="row" className="hidden grid-cols-[150px_minmax(0,1fr)_120px_100px_90px_208px] items-center gap-3 px-3 pb-2 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ug-faint)] lg:grid">
          <span role="columnheader">VID : PID</span>
          <span role="columnheader">Device</span>
          <span role="columnheader">Status</span>
          <span role="columnheader">Threat</span>
          <span role="columnheader">Interfaces</span>
          <span role="columnheader" className="text-right">
            Actions
          </span>
        </div>
        <AnimatePresence initial={false}>
          {list.map((d, i) => {
            const b = busy.has(d.key);
            return (
              <motion.div
                key={d.key}
                role="row"
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: E_OUT, delay: Math.min(i, 14) * 0.025 } }}
                exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
                onClick={() => onOpen(d)}
                className={cn(
                  "group grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 rounded-[14px] px-3 py-3 transition-colors hover:bg-muted lg:grid-cols-[150px_minmax(0,1fr)_120px_100px_90px_208px]",
                  i > 0 && "border-t border-[var(--border)] hover:border-transparent",
                  b && "opacity-60",
                )}
              >
                <span role="cell" className="order-1 lg:order-none">
                  <UsbId vid={d.usb_vid} pid={d.usb_pid} />
                </span>
                <span role="cell" className="order-3 col-span-2 min-w-0 lg:order-none lg:col-span-1">
                  <DeviceName d={d} q={q} />
                </span>
                <span role="cell" className="order-2 justify-self-end lg:order-none lg:justify-self-start">
                  <StatusBadge status={d.status} />
                </span>
                <span role="cell" className="order-4 lg:order-none">
                  <ThreatBadge level={d.threat_level} />
                </span>
                <span role="cell" className="order-5 inline-flex items-center gap-1.5 justify-self-end text-[13px] text-muted-foreground lg:order-none lg:justify-self-start">
                  <Layers className="h-3.5 w-3.5" /> {d.interface_count}
                </span>
                <span role="cell" className="order-6 col-span-2 flex items-center justify-end gap-1.5 lg:order-none lg:col-span-1" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" tone="ghost" icon={ShieldCheck} disabled={b || d.status === "whitelisted"} onClick={() => onAction(d, "allow")}>
                    Allow
                  </Button>
                  <Button size="sm" tone="danger" icon={ShieldBan} disabled={b || d.status === "blocked"} onClick={() => onAction(d, "block")}>
                    Block
                  </Button>
                  <RowMenu d={d} onAction={onAction} onOpen={onOpen} disabled={b} />
                  <ChevronRight className="hidden h-4 w-4 text-[var(--ug-faint)] opacity-0 transition-opacity group-hover:opacity-100 xl:block" />
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const COLS: { id: Status; hint: string }[] = [
  { id: "unknown", hint: "Waiting for a decision" },
  { id: "whitelisted", hint: "Drop here to allow" },
  { id: "blocked", hint: "Drop here to block" },
];

function BoardLayout({ list, q, busy, onOpen, onAction }: { list: Device[]; q: string; busy: Set<string>; onOpen: (d: Device) => void; onAction: RunAction }) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const dragged = list.find((d) => d.key === dragKey);
  const canDrop = (s: Status) => !!dragged && s !== "unknown" && s !== dragged.status;
  const onDrop = (e: DragEvent, s: Status) => {
    e.preventDefault();
    setOver(null);
    if (dragged && canDrop(s)) onAction(dragged, s === "whitelisted" ? "allow" : "block");
    setDragKey(null);
  };
  return (
    <div className="ug-board ug-scroll">
      {COLS.map((c) => {
        const items = list.filter((d) => d.status === c.id);
        const m = STATUS_META[c.id];
        const ok = canDrop(c.id);
        return (
          <motion.section
            key={c.id}
            variants={cardV}
            aria-label={`${m.label}, ${items.length} devices`}
            onDragOver={(e) => {
              if (!ok) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setOver(c.id);
            }}
            onDragLeave={() => setOver((o) => (o === c.id ? null : o))}
            onDrop={(e) => onDrop(e, c.id)}
            className={cn(
              "flex min-h-[420px] min-w-0 flex-col rounded-[20px] p-3.5 transition-[background-color,box-shadow,opacity] duration-200",
              over === c.id ? "bg-[var(--ug-soft)] shadow-[inset_0_0_0_2px_var(--ug-400)]" : "bg-[color-mix(in_srgb,var(--card)_55%,transparent)] shadow-[inset_0_0_0_1px_var(--border)]",
              dragged && !ok && "opacity-60",
            )}
          >
            <div className="flex items-center gap-2.5 px-1 pb-3 pt-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.dot }} />
              <h2 className="text-[15px] font-semibold">{m.label}</h2>
              <span className="ml-auto min-w-7 rounded-full bg-card px-2 py-0.5 text-center text-[12.5px] font-semibold shadow-[inset_0_0_0_1px_var(--border)]">{items.length}</span>
            </div>
            <div className="grid min-w-0 flex-1 content-start gap-2.5">
              <AnimatePresence initial={false}>
                {items.map((d) => {
                  const b = busy.has(d.key);
                  return (
                    <motion.article
                      key={d.key}
                      layout
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: dragKey === d.key ? 0.45 : 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                      className={cn("rounded-2xl bg-card shadow-[var(--ug-shadow)]", b && "animate-pulse")}
                    >
                      <div
                        draggable={!b}
                        onDragStart={(e: DragEvent) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", d.key);
                          setDragKey(d.key);
                        }}
                        onDragEnd={() => {
                          setDragKey(null);
                          setOver(null);
                        }}
                        onClick={() => onOpen(d)}
                        className="cursor-grab p-3.5 active:cursor-grabbing"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <UsbId vid={d.usb_vid} pid={d.usb_pid} />
                          <ThreatBadge level={d.threat_level} />
                        </div>
                        <div className="mt-2.5">
                          <DeviceName d={d} q={q} />
                        </div>
                        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                          <Layers className="h-3.5 w-3.5" /> {d.interface_count} interface{d.interface_count === 1 ? "" : "s"}
                          <span className="ml-auto" onClick={(e) => e.stopPropagation()}>
                            <RowMenu d={d} onAction={onAction} onOpen={onOpen} disabled={b} />
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
              {items.length === 0 ? (
                <p className="rounded-[14px] px-2.5 py-6 text-center text-[13px] text-[var(--ug-faint)] shadow-[inset_0_0_0_1.5px_var(--border)]">{c.hint}</p>
              ) : null}
            </div>
          </motion.section>
        );
      })}
    </div>
  );
}

export function DevicesView({ devices, q, filter, onFilter, layout, onLayout, busy, online, onOpen, onAction }: Props) {
  const [sort, setSort] = useState<Sort>("recent");
  const base = useMemo(() => devices.filter((d) => matchesQ(d, q)), [devices, q]);
  const list = useMemo(() => {
    const l = base.filter((d) => filter === "all" || layout === "board" || d.status === filter);
    if (sort === "id") return [...l].sort((a, b) => a.key.localeCompare(b.key));
    if (sort === "threat") return [...l].sort((a, b) => (THREAT_RANK[a.threat_level] ?? 2) - (THREAT_RANK[b.threat_level] ?? 2));
    if (sort === "status") return [...l].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
    return l; // API order = most recently seen first
  }, [base, filter, sort, layout]);
  const count = (s: Filter) => base.filter((d) => s === "all" || d.status === s).length;
  const sortLabel: Record<Sort, string> = { recent: "Recently seen", id: "VID:PID", threat: "Threat level", status: "Status" };
  const nextSort: Record<Sort, Sort> = { recent: "threat", threat: "status", status: "id", id: "recent" };

  return (
    <>
      <ViewHead title="Devices" sub="Every USB device in the database, grouped by VID:PID. Allow, block or remove — changes are enforced on the machine right away." id="ug-h-devices">
        <Button tone="ghost" size="lg" icon={FileSpreadsheet} onClick={() => exportDevices(list, "csv")} disabled={!list.length}>
          CSV
        </Button>
        <Button tone="ghost" size="lg" icon={FileJson} onClick={() => exportDevices(list, "json")} disabled={!list.length}>
          JSON
        </Button>
      </ViewHead>

      <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        {layout === "table" ? (
          <Seg<Filter>
            id="ug-dev-filter"
            label="Filter devices by status"
            value={filter}
            onChange={onFilter}
            options={[
              { id: "all", label: "All", count: count("all") },
              { id: "unknown", label: "Unknown", count: count("unknown") },
              { id: "whitelisted", label: "Whitelisted", count: count("whitelisted") },
              { id: "blocked", label: "Blocked", count: count("blocked") },
            ]}
          />
        ) : (
          <p className="px-1 text-[13.5px] text-muted-foreground">Drag a card to <b className="text-foreground">Whitelisted</b> or <b className="text-foreground">Blocked</b> to decide.</p>
        )}
        <div className="flex items-center gap-2">
          {layout === "table" ? (
            <button
              type="button"
              onClick={() => setSort(nextSort[sort])}
              className="ug-focus inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-[13.5px] font-medium shadow-[var(--ug-shadow)] hover:text-[var(--ug-text)]"
            >
              <ArrowDownUp className="h-4 w-4" /> {sortLabel[sort]}
            </button>
          ) : null}
          <Seg<Layout>
            id="ug-layout"
            label="Layout"
            value={layout}
            onChange={onLayout}
            options={[
              { id: "table", label: "List" },
              { id: "board", label: "Board" },
            ]}
          />
        </div>
      </motion.div>

      {list.length === 0 && layout === "table" ? (
        <motion.div variants={cardV} className="rounded-[20px] bg-card p-5 shadow-[var(--ug-shadow)]">
          {devices.length === 0 ? (
            <EmptyState icon={Usb} title={online ? "No devices recorded yet" : "Can't reach the monitor"}>
              {online ? "Plug in a USB device. Once the monitor records it, it shows up here within a few seconds." : "The dashboard keeps retrying. Make sure usb_monitor (or os_detect.py) is running."}
            </EmptyState>
          ) : (
            <EmptyState icon={SearchX} title="No devices match">
              Try a different filter, or search by VID, PID, serial, vendor or label.
            </EmptyState>
          )}
        </motion.div>
      ) : layout === "table" ? (
        <TableLayout list={list} q={q} busy={busy} onOpen={onOpen} onAction={onAction} />
      ) : (
        <BoardLayout list={list} q={q} busy={busy} onOpen={onOpen} onAction={onAction} />
      )}
      {layout === "table" && list.length ? (
        <p className="mt-3 flex items-center gap-1.5 px-2 text-[12.5px] text-[var(--ug-faint)]">
          <Columns3 className="h-3.5 w-3.5" /> {list.length} of {devices.length} devices · click a row for full details
        </p>
      ) : null}
    </>
  );
}
