import { useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookmarkPlus, CircleHelp, Cpu, Eye, Fingerprint, ScanSearch, Tag, Trash2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { idKey } from "@/lib/api";
import { VENDORS, parseUsbId, vendorOf } from "@/lib/usb-vendors";
import { Button, Card, CardTitle, E_OUT, EmptyState, StatusBadge, Switch, UsbId, ViewHead, fmtDateTime } from "./primitives";
import type { Device, IdTag } from "./types";

interface Props {
  devices: Device[];
  tags: Record<string, IdTag>;
  onTag: (key: string, tag: IdTag | null) => void;
  onOpen: (d: Device) => void;
  onToast: (m: string) => void;
}

const EXAMPLES = ["03eb:2401", "VID_2341&PID_8036", "16c0 0482", "046d:c52b"];

export function LookupView({ devices, tags, onTag, onOpen, onToast }: Props) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<{ vid: string; pid: string } | null>(null);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [watch, setWatch] = useState(true);

  const run = (value: string) => {
    const r = parseUsbId(value);
    if (!r) {
      setResult(null);
      setError("Enter a VID and PID as 4-digit hex, e.g. 03eb:2401 or VID_03EB&PID_2401.");
      return;
    }
    setError("");
    setResult(r);
    const t = tags[idKey(r.vid, r.pid)];
    setLabel(t?.label ?? "");
    setNote(t?.note ?? "");
    setWatch(t?.watched ?? true);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(input);
  };

  const key = result ? idKey(result.vid, result.pid) : "";
  const vendor = result ? vendorOf(result.vid) : undefined;
  const record = result ? devices.find((d) => d.key === key) : undefined;
  const sameVendor = result ? devices.filter((d) => d.usb_vid.toLowerCase() === result.vid && d.key !== key) : [];
  const existing = key ? tags[key] : undefined;

  const save = () => {
    if (!result) return;
    onTag(key, { label: label.trim().slice(0, 48), note: note.trim().slice(0, 140) || undefined, watched: watch, at: existing?.at ?? Date.now() });
    onToast(`${result.vid.toUpperCase()}:${result.pid.toUpperCase()} ${existing ? "updated" : "added to your ID registry"}`);
  };

  const tagList = useMemo(() => Object.entries(tags).sort((a, b) => b[1].at - a[1].at), [tags]);
  const programmable = useMemo(() => Object.entries(VENDORS).filter(([, v]) => v.programmable), []);

  return (
    <>
      <ViewHead title="ID lookup" sub="Identify any USB VID:PID, see whether it is on record, and register IDs you want to name or watch — like your own test Rubber Ducky." id="ug-h-lookup" />

      <div className="grid gap-3 md:gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div className="grid content-start gap-3 md:gap-4">
          <Card label="Look up an ID">
            <form onSubmit={submit} className="grid gap-3">
              <label htmlFor="ug-lookup" className="flex items-center gap-2 text-[15px] font-semibold">
                <ScanSearch className="h-[18px] w-[18px] text-[var(--ug-text)]" /> Device identifier
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="ug-lookup"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="VID:PID, e.g. 03eb:2401"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={!!error}
                  aria-describedby={error ? "ug-lookup-err" : "ug-lookup-hint"}
                  className="h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-border bg-muted px-4 font-mono text-[15px] outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--ug-600)] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ug-600)_20%,transparent)] aria-[invalid=true]:border-[var(--ug-rose)]"
                />
                <Button type="submit" tone="primary" size="lg" icon={Fingerprint}>
                  Identify
                </Button>
              </div>
              {error ? (
                <p id="ug-lookup-err" className="text-[13px] text-[var(--ug-rose)]">
                  {error}
                </p>
              ) : (
                <p id="ug-lookup-hint" className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted-foreground">
                  Try:
                  {EXAMPLES.map((x) => (
                    <button
                      key={x}
                      type="button"
                      onClick={() => {
                        setInput(x);
                        run(x);
                      }}
                      className="ug-focus rounded-md bg-muted px-2 py-0.5 font-mono text-[12px] hover:bg-[var(--ug-soft)]"
                    >
                      {x}
                    </button>
                  ))}
                </p>
              )}
            </form>

            <AnimatePresence mode="wait" initial={false}>
              {result ? (
                <motion.div key={key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }} transition={{ duration: 0.4, ease: E_OUT }} className="mt-5 grid gap-4 border-t border-[var(--border)] pt-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <UsbId vid={result.vid} pid={result.pid} className="px-3 py-1.5 text-[18px]" />
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold">{vendor?.name ?? "Vendor not in the offline list"}</p>
                      <p className="text-[12.5px] text-muted-foreground">Vendor ID 0x{result.vid.toUpperCase()} · Product ID 0x{result.pid.toUpperCase()}</p>
                    </div>
                  </div>

                  {vendor?.programmable ? (
                    <div className="flex gap-3 rounded-[14px] bg-[var(--ug-rose-bg)] p-3.5 text-[13.5px] text-[var(--ug-rose)]">
                      <TriangleAlert className="mt-0.5 h-[18px] w-[18px] flex-none" />
                      <p>
                        <b className="font-semibold">Programmable HID vendor.</b> <span className="text-foreground/80">{vendor.note}</span>
                      </p>
                    </div>
                  ) : vendor ? (
                    <p className="rounded-[14px] bg-muted p-3.5 text-[13.5px] text-muted-foreground">{vendor.note ?? "Mainstream hardware vendor. Note that IDs can be spoofed, so behaviour analysis still runs."}</p>
                  ) : (
                    <p className="flex gap-2.5 rounded-[14px] bg-muted p-3.5 text-[13.5px] text-muted-foreground">
                      <CircleHelp className="mt-0.5 h-4 w-4 flex-none" /> Unknown vendor ID. That is common for cheap or custom hardware — rely on the keystroke analysis.
                    </p>
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-[14px] bg-muted p-3.5">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--ug-faint)]">In your database</p>
                      {record ? (
                        <button type="button" onClick={() => onOpen(record)} className="ug-focus mt-1.5 flex items-center gap-2 rounded-md text-left">
                          <StatusBadge status={record.status} />
                          <span className="text-[13px] font-semibold text-[var(--ug-text)] hover:underline">Open record #{record.id}</span>
                        </button>
                      ) : (
                        <p className="mt-1.5 text-[14px] font-semibold">Not seen yet</p>
                      )}
                    </div>
                    <div className="rounded-[14px] bg-muted p-3.5">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--ug-faint)]">Same vendor on record</p>
                      <p className="mt-1.5 text-[14px] font-semibold">{sameVendor.length ? `${sameVendor.length} other device${sameVendor.length > 1 ? "s" : ""}` : "None"}</p>
                    </div>
                  </div>

                  <div className="rounded-[16px] p-4 shadow-[inset_0_0_0_1.5px_var(--border)]">
                    <p className="flex items-center gap-2 text-[15px] font-semibold">
                      <BookmarkPlus className="h-[18px] w-[18px] text-[var(--ug-text)]" /> {existing ? "Update registered ID" : "Register this ID"}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
                        Label
                        <input value={label} maxLength={48} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Red-team Rubber Ducky #2" className="h-11 rounded-xl border-[1.5px] border-border bg-muted px-3 text-[14px] text-foreground outline-none focus-visible:border-[var(--ug-600)]" />
                      </label>
                      <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
                        Note
                        <input value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder="Owner, purpose, where it's kept" className="h-11 rounded-xl border-[1.5px] border-border bg-muted px-3 text-[14px] text-foreground outline-none focus-visible:border-[var(--ug-600)]" />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        <Switch on={watch} onToggle={() => setWatch((w) => !w)} labelledBy="ug-lk-watch" />
                        <span id="ug-lk-watch" className="text-[13.5px] font-medium">
                          Alert when it connects
                        </span>
                      </span>
                      <span className="flex gap-2">
                        {existing ? (
                          <Button tone="ghost" size="sm" icon={Trash2} onClick={() => onTag(key, null)}>
                            Unregister
                          </Button>
                        ) : null}
                        <Button tone="primary" size="sm" icon={Tag} onClick={save} disabled={!label.trim() && !watch}>
                          {existing ? "Save" : "Register ID"}
                        </Button>
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </Card>

          <Card label="Programmable HID vendors">
            <CardTitle sub="Vendor IDs of boards that can be flashed to type like a keyboard. Click one to look it up.">Known programmable-board vendors</CardTitle>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {programmable.map(([vid, v]) => (
                <li key={vid}>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(`${vid}:`);
                      setResult(null);
                      document.getElementById("ug-lookup")?.focus();
                    }}
                    className="ug-focus flex w-full items-center gap-3 rounded-[14px] bg-muted p-2.5 text-left transition-colors hover:bg-[var(--ug-soft)]"
                  >
                    <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-card text-[var(--ug-text)] shadow-[inset_0_0_0_1px_var(--border)]">
                      <Cpu className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[12.5px] font-semibold text-[var(--ug-text)]">{vid.toUpperCase()}</span>
                      <span className="block truncate text-[13px] font-medium">{v.name}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="self-start xl:sticky xl:top-0" label="Registered IDs">
          <div className="flex items-start justify-between gap-3">
            <CardTitle sub="Named and watched IDs, saved in this browser">ID registry</CardTitle>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold">{tagList.length}</span>
          </div>
          {tagList.length ? (
            <ul className="mt-4 grid gap-2">
              <AnimatePresence initial={false}>
                {tagList.map(([k, t]) => {
                  const [vid, pid] = k.split(":");
                  const rec = devices.find((d) => d.key === k);
                  return (
                    <motion.li key={k} layout="position" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12, transition: { duration: 0.15 } }} className="rounded-[14px] bg-muted p-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setInput(k);
                            run(k);
                          }}
                          className="ug-focus flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left"
                        >
                          <UsbId vid={vid} pid={pid} className="bg-card" />
                          <span className="min-w-0 truncate text-[14px] font-semibold">{t.label || vendorOf(vid)?.name || "Unlabelled"}</span>
                        </button>
                        {t.watched ? <Eye aria-label="Watched" className="h-4 w-4 flex-none text-[#7a4bc9]" /> : null}
                        <button type="button" aria-label={`Unregister ${k}`} onClick={() => onTag(k, null)} className="ug-focus grid h-8 w-8 flex-none place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-[var(--ug-rose)]">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className={cn("mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground")}>
                        {rec ? <StatusBadge status={rec.status} /> : <span className="rounded-full bg-card px-2.5 py-[3px] font-semibold">Not seen yet</span>}
                        <span>Registered {fmtDateTime.format(t.at)}</span>
                      </div>
                      {t.note ? <p className="mt-1.5 text-[12.5px] text-muted-foreground">{t.note}</p> : null}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState icon={Tag} title="No IDs registered">
                Look up an ID and register it to give it a name and get an alert the moment it connects.
              </EmptyState>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
