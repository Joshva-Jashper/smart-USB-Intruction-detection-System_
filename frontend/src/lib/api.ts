/**
 * Client for the existing Flask API in server.py / server_linux.py.
 * Endpoints and payloads are exactly the ones the old dashboard used:
 *   GET  /devices
 *   POST /device/<id>/action   { "action": "allow" | "block" | "remove" }
 * Relative URLs, so it works on Windows (port 8000) and on the Linux random port.
 */

export type DeviceType = "whitelisted" | "blocked" | "unknown" | (string & {});
export type ThreatLevel = "low" | "high" | "unknown" | (string & {});
export type DeviceAction = "allow" | "block" | "remove";

export interface ApiDevice {
  id: string;
  usb_vid: string;
  usb_pid: string;
  usb_serial: string;
  device_type: DeviceType;
  threat_level: ThreatLevel;
  interface_count: number;
  serials: string[];
}

export interface ActionResult {
  status: string;
  vid: string;
  pid: string;
  interfaces: number;
  affected: number;
  message: string;
}

export async function fetchDevices(signal?: AbortSignal): Promise<ApiDevice[]> {
  const res = await fetch("/devices", { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`Server answered ${res.status}`);
  const data = (await res.json()) as ApiDevice[];
  return Array.isArray(data) ? data : [];
}

export async function postDeviceAction(id: string, action: DeviceAction): Promise<ActionResult> {
  const res = await fetch(`/device/${id}/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const msg = (body as { error?: string } | null)?.error ?? `Server answered ${res.status}`;
    throw new Error(msg);
  }
  return body as ActionResult;
}

/** Normalised "VID:PID" key, the same grouping the backend uses. */
export const idKey = (vid: string, pid: string) => `${(vid || "").toLowerCase()}:${(pid || "").toLowerCase()}`;

export const statusOf = (t: DeviceType): "whitelisted" | "blocked" | "unknown" => {
  const v = String(t || "").toLowerCase();
  return v === "whitelisted" ? "whitelisted" : v === "blocked" ? "blocked" : "unknown";
};
