import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useReducedMotion, type Variants } from "motion/react";
import { Check, Copy, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Status } from "./types";

export const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const E_P4: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const E_IN: [number, number, number, number] = [0.4, 0, 1, 1];
export const E_INOUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

export const viewV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } },
  exit: { opacity: 0, y: 12, transition: { duration: 0.2, ease: E_IN } },
};
export const cardV: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: E_OUT } },
};
export const fadeV: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: E_OUT } },
};

/* ---------------------------------------------------------------- brand */

export function ShieldLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 3.5 26.5 7.4v7.8c0 6.4-4.4 11.6-10.5 13.3C9.9 26.8 5.5 21.6 5.5 15.2V7.4L16 3.5Z" />
      <path d="M16 10.5v9" />
      <path d="M12.8 14.2 16 11l3.2 3.2" />
      <circle cx="16" cy="21.6" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* ---------------------------------------------------------------- layout */

export function Card({ children, className = "", area, label, lift, id }: { children: ReactNode; className?: string; area?: string; label?: string; lift?: boolean; id?: string }) {
  return (
    <motion.section
      id={id}
      variants={cardV}
      aria-label={label}
      whileHover={lift ? { y: -3, transition: { duration: 0.4, ease: E_OUT } } : undefined}
      style={area ? { gridArea: area } : undefined}
      className={cn("relative min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--ug-shadow)] sm:p-5", className)}
    >
      {children}
    </motion.section>
  );
}

export function CardTitle({ children, id, sub }: { children: ReactNode; id?: string; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <h2 id={id} className="text-[17px] font-semibold tracking-[-0.02em]">
        {children}
      </h2>
      {sub ? <p className="mt-0.5 text-[13px] text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export function RiseTitle({ text, id }: { text: string; id: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1 id={id} aria-label={text} className="text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[32px] xl:text-[36px]">
      {words.map((w, wi) => (
        <span key={wi}>
          {wi > 0 ? " " : null}
          <span aria-hidden="true" className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em] align-top">
            {[...w].map((c, ci) => {
              const i = n++;
              return (
                <motion.span key={ci} className="inline-block" initial={{ y: "115%" }} animate={{ y: "0%" }} transition={{ duration: 0.8, ease: E_P4, delay: 0.04 + i * 0.02 }}>
                  {c}
                </motion.span>
              );
            })}
          </span>
        </span>
      ))}
    </h1>
  );
}

export function ViewHead({ title, sub, id, children }: { title: string; sub: ReactNode; id: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1 sm:mb-6 sm:px-0">
      <div className="min-w-0">
        <RiseTitle text={title} id={id} />
        <motion.p variants={fadeV} className="mt-1.5 max-w-[60ch] text-muted-foreground">
          {sub}
        </motion.p>
      </div>
      {children ? (
        <motion.div variants={fadeV} className="flex w-full flex-wrap gap-2.5 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- controls */

type BtnTone = "primary" | "ghost" | "danger" | "chip";

export function Button({
  children,
  onClick,
  tone = "ghost",
  icon: Icon,
  size = "md",
  className = "",
  disabled,
  type = "button",
  label,
}: {
  children?: ReactNode;
  onClick?: () => void;
  tone?: BtnTone;
  icon?: LucideIcon;
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  label?: string;
}) {
  const h = size === "sm" ? "h-9 px-3.5 text-[13.5px] gap-1.5" : size === "lg" ? "h-12 px-6 text-[15px] gap-2.5" : "h-11 px-5 text-[14.5px] gap-2";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "ug-focus inline-flex flex-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,color,opacity,transform] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        `ug-${tone}`,
        h,
        className,
      )}
    >
      {Icon ? <Icon className={size === "sm" ? "h-[15px] w-[15px]" : "h-[18px] w-[18px]"} strokeWidth={2} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, onClick, className = "", active }: { icon: LucideIcon; label: string; onClick: () => void; className?: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      aria-pressed={active}
      className={cn("ug-focus grid h-9 w-9 flex-none place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", className)}
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
    </button>
  );
}

export function Seg<T extends string>({ options, value, onChange, label, id }: { options: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div role="group" aria-label={label} className="ug-noscroll relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-card p-[5px] shadow-[var(--ug-shadow)]">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "ug-focus-in relative h-9 flex-none whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200",
              on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {on ? <motion.span layoutId={`${id}-pill`} className="ug-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.45 }} /> : null}
            <span className="relative inline-flex items-center gap-1.5">
              {o.label}
              {o.count !== undefined ? (
                <span className={cn("rounded-full px-1.5 text-[11px] leading-[18px]", on ? "bg-white/20" : "bg-muted")}>{o.count}</span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ on, onToggle, labelledBy, describedBy }: { on: boolean; onToggle: () => void; labelledBy?: string; describedBy?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={onToggle}
      className={cn(
        "ug-focus relative h-8 w-[52px] flex-none rounded-full transition-[background-color,box-shadow] duration-300",
        on ? "bg-[var(--ug-700)]" : "bg-[var(--border)] shadow-[inset_0_0_0_1.5px_var(--ug-hatch)]",
      )}
    >
      <motion.span
        aria-hidden="true"
        className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]"
        initial={false}
        animate={{ x: on ? 20 : 0 }}
        transition={{ duration: 0.35, ease: E_OUT }}
      />
    </button>
  );
}

/* ---------------------------------------------------------------- badges */

export const STATUS_META: Record<Status, { label: string; short: string; cls: string; dot: string }> = {
  whitelisted: { label: "Whitelisted", short: "Allowed", cls: "text-[var(--ug-ok)] bg-[var(--ug-ok-bg)]", dot: "var(--ug-ok)" },
  blocked: { label: "Blocked", short: "Blocked", cls: "text-[var(--ug-rose)] bg-[var(--ug-rose-bg)]", dot: "var(--ug-rose)" },
  unknown: { label: "Unknown", short: "Review", cls: "text-[var(--ug-amber)] bg-[var(--ug-amber-bg)]", dot: "var(--ug-amber)" },
};

export function StatusBadge({ status, className = "" }: { status: Status; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span className={cn("inline-flex flex-none items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12px] font-semibold", m.cls, className)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: m.dot }} />
      {m.label}
    </span>
  );
}

export function ThreatBadge({ level }: { level: string }) {
  const l = (level || "unknown").toLowerCase();
  const cls =
    l === "high" ? "text-[var(--ug-rose)]" : l === "low" ? "text-[var(--ug-ok)]" : l === "medium" ? "text-[var(--ug-amber)]" : "text-muted-foreground";
  const bars = l === "high" ? 3 : l === "medium" ? 2 : l === "low" ? 1 : 0;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-semibold capitalize", cls)}>
      <span aria-hidden="true" className="flex items-end gap-[2px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("w-[3px] rounded-full", i < bars ? "bg-current" : "bg-[var(--border)]")} style={{ height: 5 + i * 3 }} />
        ))}
      </span>
      {l}
    </span>
  );
}

export function UsbId({ vid, pid, className = "" }: { vid: string; pid: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-lg bg-muted px-2 py-1 font-mono text-[12.5px] font-medium tracking-tight shadow-[inset_0_0_0_1px_var(--border)]", className)}>
      <span className="text-[var(--ug-text)]">{(vid || "????").toUpperCase()}</span>
      <span className="px-0.5 text-[var(--ug-faint)]">:</span>
      <span>{(pid || "????").toUpperCase()}</span>
    </span>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1400);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      aria-label={`${label}: ${text}`}
      title={label}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => setDone(true), () => setDone(false));
      }}
      className="ug-focus grid h-8 w-8 flex-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {done ? <Check className="h-4 w-4 text-[var(--ug-ok)]" strokeWidth={2.4} /> : <Copy className="h-[15px] w-[15px]" />}
    </button>
  );
}

export function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-[16px] px-4 py-10 text-center shadow-[inset_0_0_0_1.5px_var(--border)]">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--ug-soft)] text-[var(--ug-text)]">
        <Icon className="h-6 w-6" strokeWidth={1.8} />
      </span>
      <p className="mt-1 text-[15px] font-semibold">{title}</p>
      {children ? <div className="max-w-[46ch] text-[13.5px] text-muted-foreground">{children}</div> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- numbers */

export function useCountUp(to: number, { duration = 1.2, delay = 0.3 }: { duration?: number; delay?: number } = {}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const cur = useRef(reduce ? to : 0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) {
      cur.current = to;
      setV(to);
      return;
    }
    const c = animate(cur.current, to, {
      duration: first.current ? duration : 0.6,
      delay: first.current ? delay : 0,
      ease: E_OUT,
      onUpdate: (x) => {
        cur.current = x;
        setV(x);
      },
    });
    first.current = false;
    return () => c.stop();
  }, [to, reduce, duration, delay]);
  return v;
}

export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useCountUp(value);
  return (
    <>
      {Math.round(v)}
      {suffix}
    </>
  );
}

/* ---------------------------------------------------------------- time */

export function ago(ts: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export const fmtTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const fmtDateTime = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const csvCell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
