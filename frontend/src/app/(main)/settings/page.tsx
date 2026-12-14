import type { Metadata } from "next";
import SettingsView from "./SettingsView";

// Client-rendered page behind login: opt out of instant-navigation validation
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsView />;
}
