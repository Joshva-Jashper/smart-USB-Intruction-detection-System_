import type { ApiDevice, DeviceAction } from "@/lib/api";
import type { VendorInfo } from "@/lib/usb-vendors";

export type View = "overview" | "devices" | "lookup" | "activity" | "protection" | "settings";
export type Theme = "light" | "dark";
export type Status = "whitelisted" | "blocked" | "unknown";
export type Conn = "connecting" | "online" | "offline";

/** A device from the API plus what the dashboard knows about it locally. */
export interface Device extends ApiDevice {
  key: string; // "vid:pid"
  status: Status;
  vendor?: VendorInfo;
  label?: string;
  watched: boolean;
  firstSeen?: number;
}

export type EventKind = "detected" | "allowed" | "blocked" | "removed" | "status" | "system" | "watch";

export interface ActivityEvent {
  id: string;
  at: number;
  kind: EventKind;
  title: string;
  detail?: string;
  key?: string;
}

export interface IdTag {
  label: string;
  watched: boolean;
  note?: string;
  at: number;
}

export interface Prefs {
  theme: Theme;
  accent: string;
  interval: number; // seconds
  paused: boolean;
  confirm: boolean;
  notify: boolean;
}

export type RunAction = (d: Device, action: DeviceAction) => void;
