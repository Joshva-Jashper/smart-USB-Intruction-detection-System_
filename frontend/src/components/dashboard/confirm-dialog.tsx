import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Loader2, ShieldBan, ShieldCheck, Trash2 } from "lucide-react";
import type { DeviceAction } from "@/lib/api";
import { Button, E_OUT, UsbId } from "./primitives";
import type { Device } from "./types";

const COPY: Record<DeviceAction, { title: string; body: string; cta: string; icon: typeof ShieldBan; tone: "primary" | "danger" }> = {
  allow: {
    title: "Allow this device?",
    body: "It is marked whitelisted with low threat, and the device is re-enabled on this machine (devcon / registry on Windows, udev / sysfs on Linux).",
    cta: "Allow device",
    icon: ShieldCheck,
    tone: "primary",
  },
  block: {
    title: "Block this device?",
    body: "It is marked blocked with high threat and disabled at the operating-system level. It will be blocked again automatically every time it is plugged in.",
    cta: "Block device",
    icon: ShieldBan,
    tone: "danger",
  },
  remove: {
    title: "Remove device records?",
    body: "Every database record for this VID:PID is deleted. The device is not blocked or allowed by this — if it connects again it goes through detection from scratch.",
    cta: "Remove records",
    icon: Trash2,
    tone: "danger",
  },
};

export function ConfirmDialog({ device, action, working, onCancel, onConfirm }: { device: Device; action: DeviceAction; working: boolean; onCancel: () => void; onConfirm: () => void }) {
  const c = COPY[action];
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLButtonElement>("[data-confirm]")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !working) onCancel();
      if (e.key === "Tab" && ref.current) {
        const els = [...ref.current.querySelectorAll<HTMLElement>("button:not([disabled])")];
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, [onCancel, working]);

  return (
    <motion.div className="fixed inset-0 z-[80] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" tabIndex={-1} aria-label="Cancel" onClick={() => !working && onCancel()} className="absolute inset-0 cursor-default bg-[rgb(13_24_17/0.45)] backdrop-blur-[3px]" />
      <motion.div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ug-confirm-t"
        aria-describedby="ug-confirm-d"
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.15 } }}
        transition={{ duration: 0.35, ease: E_OUT }}
        className="relative w-full max-w-[420px] rounded-[24px] bg-card p-6 text-foreground shadow-[0_30px_80px_-20px_rgb(19_26_21/0.45)]"
      >
        <span className={`grid h-12 w-12 place-items-center rounded-2xl ${c.tone === "danger" ? "bg-[var(--ug-rose-bg)] text-[var(--ug-rose)]" : "bg-[var(--ug-soft)] text-[var(--ug-text)]"}`}>
          <c.icon className="h-6 w-6" strokeWidth={1.9} />
        </span>
        <h2 id="ug-confirm-t" className="mt-4 text-[21px] font-semibold tracking-[-0.03em]">
          {c.title}
        </h2>
        <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-muted p-2.5">
          <UsbId vid={device.usb_vid} pid={device.usb_pid} />
          <span className="min-w-0 truncate text-[13.5px] font-semibold">{device.label || device.vendor?.name || "Unrecognised vendor"}</span>
        </div>
        <p id="ug-confirm-d" className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          {c.body}
          {device.interface_count > 1 ? ` This applies to all ${device.interface_count} interfaces.` : ""}
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button tone="ghost" onClick={onCancel} disabled={working}>
            Cancel
          </Button>
          <button
            type="button"
            data-confirm
            onClick={onConfirm}
            disabled={working}
            className={`ug-focus ug-${c.tone} inline-flex h-11 min-w-[150px] items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-medium disabled:opacity-80`}
          >
            {working ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <c.icon className="h-[18px] w-[18px]" />}
            {working ? "Working…" : c.cta}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
