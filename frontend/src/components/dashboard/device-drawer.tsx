import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Clock, Eye, EyeOff, Hash, Layers, Save, ShieldBan, ShieldCheck, Tag, Trash2, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, CopyButton, E_OUT, StatusBadge, ThreatBadge, Switch, fmtDateTime } from "./primitives";
import type { Device, IdTag, RunAction } from "./types";

interface Props {
  device: Device;
  tag?: IdTag;
  busy: boolean;
  onClose: () => void;
  onAction: RunAction;
  onTag: (key: string, tag: IdTag | null) => void;
}

export function DeviceDrawer({ device: d, tag, busy, onClose, onAction, onTag }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState(tag?.label ?? "");
  useEffect(() => setLabel(tag?.label ?? ""), [tag?.label, d.key]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const els = [...ref.current.querySelectorAll<HTMLElement>("button:not([disabled]),input")];
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [onClose]);

  const saveLabel = () => {
    const l = label.trim().slice(0, 48);
    if (!l && !tag?.watched) onTag(d.key, null);
    else onTag(d.key, { label: l, watched: tag?.watched ?? false, note: tag?.note, at: tag?.at ?? Date.now() });
  };
  const toggleWatch = () => onTag(d.key, { label: tag?.label ?? label.trim(), watched: !(tag?.watched ?? false), note: tag?.note, at: tag?.at ?? Date.now() });
  const usbId = `${d.usb_vid}:${d.usb_pid}`.toUpperCase();
  const winId = `USB\\VID_${d.usb_vid.toUpperCase()}&PID_${d.usb_pid.toUpperCase()}`;

  return (
    <motion.div className="fixed inset-0 z-[60]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.1 } }}>
      <button type="button" tabIndex={-1} aria-label="Close details" onClick={onClose} className="absolute inset-0 cursor-default bg-[rgb(13_24_17/0.38)] backdrop-blur-[3px]" />
      <motion.aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ug-drawer-t"
        initial={{ x: "104%" }}
        animate={{ x: 0 }}
        exit={{ x: "104%", transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
        transition={{ duration: 0.5, ease: E_OUT }}
        className="ug-scroll absolute inset-y-2 right-2 flex w-[min(460px,calc(100%-16px))] flex-col overflow-y-auto rounded-[24px] bg-card text-foreground shadow-[var(--ug-pop)]"
      >
        <div className={cn("relative flex-none overflow-hidden rounded-t-[24px] p-5 pb-6", d.status === "blocked" ? "ug-swirl" : "ug-hero")}>
          <div className="relative z-[1] flex items-start justify-between gap-3">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">Record #{d.id}</span>
            <button type="button" data-autofocus onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/15 outline-none hover:bg-white/25 focus-visible:shadow-[0_0_0_2px_#f1f8f3]">
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>
          <p className="relative z-[1] mt-5 font-mono text-[34px] font-semibold leading-none tracking-[-0.03em]">{usbId}</p>
          <h2 id="ug-drawer-t" className="relative z-[1] mt-2 text-[17px] font-medium text-white/85">
            {d.label || d.vendor?.name || "Unrecognised vendor"}
          </h2>
        </div>

        <div className="grid flex-none gap-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={d.status} />
            <span className="rounded-full bg-muted px-2.5 py-[3px]">
              <ThreatBadge level={d.threat_level} />
            </span>
            {d.watched ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(122_75_201/0.12)] px-2.5 py-[3px] text-[12px] font-semibold text-[#7a4bc9]">
                <Eye className="h-3.5 w-3.5" /> Watched
              </span>
            ) : null}
          </div>

          {d.vendor?.programmable ? (
            <div className="flex gap-3 rounded-[14px] bg-[var(--ug-rose-bg)] p-3.5 text-[13.5px] text-[var(--ug-rose)]">
              <TriangleAlert className="mt-0.5 h-[18px] w-[18px] flex-none" />
              <p>
                <b className="font-semibold">Programmable HID vendor.</b> <span className="text-foreground/80">{d.vendor.note}</span> A matching ID is not proof of an attack — the ML detector and CAPTCHA make the call.
              </p>
            </div>
          ) : d.vendor?.note ? (
            <p className="rounded-[14px] bg-muted p-3.5 text-[13.5px] text-muted-foreground">{d.vendor.note}</p>
          ) : null}

          <dl className="grid grid-cols-2 gap-2.5">
            {[
              { icon: Hash, k: "Vendor ID", v: d.usb_vid.toUpperCase(), copy: true },
              { icon: Hash, k: "Product ID", v: d.usb_pid.toUpperCase(), copy: true },
              { icon: Layers, k: "Interfaces", v: String(d.interface_count) },
              { icon: Clock, k: "First seen here", v: d.firstSeen ? fmtDateTime.format(d.firstSeen) : "–" },
            ].map((x) => (
              <div key={x.k} className="rounded-[14px] bg-muted p-3">
                <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--ug-faint)]">
                  <x.icon className="h-3.5 w-3.5" />
                  {x.k}
                </dt>
                <dd className="mt-1 flex items-center justify-between gap-1 font-mono text-[16px] font-semibold">
                  {x.v}
                  {x.copy ? <CopyButton text={x.v} label={`Copy ${x.k}`} /> : null}
                </dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Hardware ID</p>
            <div className="mt-1.5 flex items-center gap-2 rounded-[12px] bg-muted py-1 pl-3 pr-1 font-mono text-[12.5px]">
              <span className="min-w-0 flex-1 truncate">{winId}</span>
              <CopyButton text={winId} label="Copy hardware ID" />
            </div>
          </div>

          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Serial numbers ({d.serials?.length || 0})</p>
            <ul className="ug-scroll mt-1.5 grid max-h-[150px] gap-1 overflow-y-auto">
              {(d.serials?.length ? d.serials : [d.usb_serial || "Unknown"]).map((s) => (
                <li key={s} className="flex items-center gap-2 rounded-[12px] bg-muted py-1 pl-3 pr-1 font-mono text-[12.5px]">
                  <span className="min-w-0 flex-1 truncate">{s}</span>
                  <CopyButton text={s} label="Copy serial" />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[16px] p-3.5 shadow-[inset_0_0_0_1.5px_var(--border)]">
            <label htmlFor="ug-label" className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
              <Tag className="h-3.5 w-3.5" /> Device label
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="ug-label"
                value={label}
                maxLength={48}
                placeholder="e.g. Lab test Rubber Ducky"
                onChange={(e) => setLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveLabel();
                }}
                className="h-10 min-w-0 flex-1 rounded-xl border-[1.5px] border-border bg-muted px-3 text-[14px] outline-none focus-visible:border-[var(--ug-600)]"
              />
              <Button size="sm" tone="primary" icon={Save} onClick={saveLabel} className="h-10" disabled={label.trim() === (tag?.label ?? "")}>
                Save
              </Button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span>
                <span id="ug-watch-t" className="flex items-center gap-1.5 text-[14px] font-semibold">
                  {d.watched ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />} Watch this ID
                </span>
                <span id="ug-watch-d" className="block text-[12.5px] text-muted-foreground">
                  Alert me when this VID:PID shows up or changes.
                </span>
              </span>
              <Switch on={d.watched} onToggle={toggleWatch} labelledBy="ug-watch-t" describedBy="ug-watch-d" />
            </div>
            <p className="mt-2 text-[11.5px] text-[var(--ug-faint)]">Labels and watches are stored in this browser only.</p>
          </div>
        </div>

        <div className="sticky bottom-0 mt-auto flex gap-2 border-t border-[var(--border)] bg-card p-4">
          <Button tone="ghost" icon={ShieldCheck} disabled={busy || d.status === "whitelisted"} onClick={() => onAction(d, "allow")} className="flex-1">
            Allow
          </Button>
          <Button tone="danger" icon={ShieldBan} disabled={busy || d.status === "blocked"} onClick={() => onAction(d, "block")} className="flex-1">
            Block
          </Button>
          <Button tone="ghost" icon={Trash2} disabled={busy} onClick={() => onAction(d, "remove")} label="Remove records" className="w-11 px-0" />
        </div>
      </motion.aside>
    </motion.div>
  );
}
