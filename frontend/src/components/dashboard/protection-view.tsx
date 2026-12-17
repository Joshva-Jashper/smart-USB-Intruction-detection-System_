import { motion } from "motion/react";
import {
  Activity,
  BrainCircuit,
  Database,
  Delete,
  Fingerprint,
  Gauge,
  KeyboardOff,
  Monitor,
  PlugZap,
  CornerDownLeft,
  Repeat,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  Timer,
  Type,
} from "lucide-react";
import { Card, CardTitle, E_OUT, ViewHead } from "./primitives";

const STEPS = [
  { icon: PlugZap, t: "Detect the connection", d: "usb-monitor on Windows and pyudev on Linux raise an event the instant a device is plugged in." },
  { icon: Fingerprint, t: "Read the identity", d: "Vendor ID, product ID and serial number are read from the device descriptor." },
  { icon: Database, t: "Check the record", d: "PostgreSQL is checked. Devices already marked blocked are blocked again immediately." },
  { icon: Activity, t: "Capture keystrokes", d: "HID input is recorded for a five-second analysis window." },
  { icon: BrainCircuit, t: "Run the detector", d: "The machine-learning model and security rules classify the input as HUMAN or USB_DUCKY." },
  { icon: KeyboardOff, t: "Verify the user", d: "A CAPTCHA appears while keyboard input is temporarily locked, so injected keystrokes go nowhere." },
  { icon: ShieldCheck, t: "Allow or block", d: "Verified devices are allowed. Failures are disabled with devcon & registry policy or udev & sysfs." },
  { icon: Sparkles, t: "Save and show", d: "The decision is written to the database and appears on this dashboard within seconds." },
];

const FEATURES = [
  { icon: Gauge, k: "avg_speed", d: "Average keys per second" },
  { icon: Delete, k: "error_rate", d: "Backspace and Delete frequency" },
  { icon: CornerDownLeft, k: "command_rate", d: "Enter and Return frequency" },
  { icon: Type, k: "keyword_rate", d: "Suspicious command keywords" },
  { icon: Timer, k: "variance", d: "Timing variation between keys" },
  { icon: SquareTerminal, k: "terminal_triggered", d: "Terminal-opening pattern detected" },
];

const PLATFORM = [
  ["USB event monitoring", "usb-monitor", "pyudev"],
  ["Keyboard protection", "Win32 BlockInput", "xinput"],
  ["USB blocking", "devcon.exe + registry policy", "udev rules + sysfs"],
  ["Database helper", "db.py", "db_linux.py"],
  ["Dashboard server", "server.py · port 8000", "server_linux.py · auto port"],
];

export function ProtectionView() {
  return (
    <>
      <ViewHead title="How protection works" sub="The layers between a plugged-in USB device and your keyboard input, from detection to decision." id="ug-h-protection" />
      <div className="grid gap-3 md:gap-4">
        <Card label="Workflow">
          <CardTitle sub="Runs for every device, every time it connects">Detection workflow</CardTitle>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.t}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: E_OUT, delay: 0.25 + i * 0.05 } }}
                className="relative rounded-[16px] bg-muted p-4"
              >
                <div className="flex items-center justify-between">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${i === 5 ? "ug-primary" : "bg-[var(--ug-soft)] text-[var(--ug-text)]"}`}>
                    <s.icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[var(--ug-faint)]">STEP {String(i + 1).padStart(2, "0")}</span>
                </div>
                <p className="mt-3 text-[15px] font-semibold">{s.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.d}</p>
              </motion.li>
            ))}
          </ol>
        </Card>

        <div className="grid gap-3 md:gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Card label="Machine-learning features">
            <CardTitle sub="Model: usb_ducky_detector.pkl · classes HUMAN / USB_DUCKY">What the detector measures</CardTitle>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.k} className="flex items-center gap-3 rounded-[14px] bg-muted p-3">
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-card text-[var(--ug-text)] shadow-[inset_0_0_0_1px_var(--border)]">
                    <f.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[12.5px] font-semibold">{f.k}</span>
                    <span className="block text-[12.5px] text-muted-foreground">{f.d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="ug-swirl mt-4 flex items-center gap-3 rounded-[16px] p-4">
              <Repeat className="h-5 w-5 flex-none" />
              <p className="text-[13.5px] leading-relaxed text-[#d6e9dd]">
                Security rules run alongside the model: extreme typing speeds and terminal-opening sequences are flagged even if the model is unsure.
              </p>
            </div>
          </Card>

          <Card label="Platform support">
            <CardTitle sub="The right monitor is chosen automatically by os_detect.py">Platform implementation</CardTitle>
            <div className="mt-4 overflow-hidden rounded-[14px] shadow-[inset_0_0_0_1px_var(--border)]">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-muted text-[11.5px] uppercase tracking-[0.05em] text-[var(--ug-faint)]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Capability</th>
                    <th className="px-3 py-2.5 font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Monitor className="h-3.5 w-3.5" /> Windows
                      </span>
                    </th>
                    <th className="px-3 py-2.5 font-semibold">Linux</th>
                  </tr>
                </thead>
                <tbody>
                  {PLATFORM.map((r) => (
                    <tr key={r[0]} className="border-t border-[var(--border)]">
                      <td className="px-3 py-2.5 font-semibold">{r[0]}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{r[1]}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{r[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[12.5px] text-[var(--ug-faint)]">Run only on systems and USB devices you own or are authorised to administer.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
