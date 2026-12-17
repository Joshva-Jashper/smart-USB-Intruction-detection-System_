/**
 * Small offline USB ID reference used by the dashboard for context only.
 * It never decides anything: allow/block decisions stay with the ML detector,
 * CAPTCHA and the operator. "programmable" marks vendor IDs used by
 * hobbyist microcontroller boards that can be flashed to act as a keyboard,
 * which is how USB Rubber Ducky / BadUSB-style payloads usually present.
 */

export interface VendorInfo {
  name: string;
  note?: string;
  programmable?: boolean;
}

export const VENDORS: Record<string, VendorInfo> = {
  "03eb": { name: "Atmel / Microchip", programmable: true, note: "Microcontroller vendor. Its USB chips power several programmable HID boards, including the original USB Rubber Ducky." },
  "2341": { name: "Arduino", programmable: true, note: "Arduino boards such as Leonardo and Micro can act as a USB keyboard." },
  "2a03": { name: "Arduino (arduino.org)", programmable: true, note: "Arduino-compatible boards with native USB HID." },
  "1b4f": { name: "SparkFun", programmable: true, note: "Pro Micro and similar ATmega32U4 boards can emulate a keyboard." },
  "16c0": { name: "Van Ooijen / shared VID (Teensy, V-USB)", programmable: true, note: "Shared vendor ID used by Teensy and V-USB hobby projects, popular for HID payloads." },
  "16d0": { name: "MCS / Digistump", programmable: true, note: "Used by Digispark ATtiny85 boards, a common low-cost BadUSB platform." },
  "239a": { name: "Adafruit", programmable: true, note: "CircuitPython boards can run keyboard-injection scripts." },
  "2e8a": { name: "Raspberry Pi (RP2040)", programmable: true, note: "Raspberry Pi Pico boards can run Ducky-style HID scripts." },
  "1209": { name: "pid.codes (open hardware)", programmable: true, note: "Shared vendor ID for open-source hardware projects." },
  "303a": { name: "Espressif", programmable: true, note: "ESP32-S2/S3 boards with native USB can act as HID devices." },
  "0483": { name: "STMicroelectronics", programmable: true, note: "STM32 development boards can be flashed as HID devices." },
  "1a86": { name: "QinHeng (CH340/CH341)", note: "USB-serial bridge chip, common on clone dev boards." },
  "10c4": { name: "Silicon Labs", note: "USB-UART bridges and embedded devices." },
  "0403": { name: "FTDI", note: "USB-serial adapters." },
  "046d": { name: "Logitech" },
  "045e": { name: "Microsoft" },
  "05ac": { name: "Apple" },
  "413c": { name: "Dell" },
  "03f0": { name: "HP" },
  "17ef": { name: "Lenovo" },
  "04f2": { name: "Chicony Electronics" },
  "0bda": { name: "Realtek" },
  "8087": { name: "Intel" },
  "8086": { name: "Intel" },
  "1d6b": { name: "Linux Foundation (root hub)" },
  "0781": { name: "SanDisk" },
  "0951": { name: "Kingston" },
  "090c": { name: "Silicon Motion" },
  "058f": { name: "Alcor Micro" },
  "13fe": { name: "Phison" },
  "0930": { name: "Toshiba" },
  "04e8": { name: "Samsung" },
  "1532": { name: "Razer" },
  "1038": { name: "SteelSeries" },
  "046a": { name: "Cherry" },
  "258a": { name: "Sinowealth (keyboard/mouse controllers)" },
  "093a": { name: "Pixart Imaging" },
  "1c4f": { name: "SiGma Micro" },
  "04d9": { name: "Holtek" },
  "0c45": { name: "Microdia" },
  "18d1": { name: "Google" },
  "2717": { name: "Xiaomi" },
  "22b8": { name: "Motorola" },
  "12d1": { name: "Huawei" },
};

export const vendorOf = (vid: string): VendorInfo | undefined => VENDORS[(vid || "").toLowerCase()];

const HEX4 = /^[0-9a-f]{4}$/i;

/** Accepts "03eb:2401", "03EB 2401", "VID_03EB&PID_2401", "0x03eb 0x2401". */
export function parseUsbId(input: string): { vid: string; pid: string } | null {
  const s = input.trim().toLowerCase();
  const win = s.match(/vid_([0-9a-f]{4}).*pid_([0-9a-f]{4})/);
  if (win) return { vid: win[1], pid: win[2] };
  const parts = s.replace(/0x/g, "").split(/[^0-9a-f]+/).filter(Boolean);
  if (parts.length >= 2 && HEX4.test(parts[0]) && HEX4.test(parts[1])) return { vid: parts[0], pid: parts[1] };
  if (parts.length === 1 && /^[0-9a-f]{8}$/.test(parts[0])) return { vid: parts[0].slice(0, 4), pid: parts[0].slice(4) };
  return null;
}

export const isHex4 = (s: string) => HEX4.test(s.trim());
