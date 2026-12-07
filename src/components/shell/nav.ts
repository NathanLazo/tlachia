import { Activity, Building2, LayoutGrid, QrCode, Tag } from "lucide-react";

export const APP_NAV = [
  { key: "overview", href: "/dashboard", icon: LayoutGrid },
  { key: "animals", href: "/animals", icon: Tag },
  { key: "events", href: "/events", icon: Activity },
  { key: "organization", href: "/organization", icon: Building2 },
  { key: "scan", href: "/scan", icon: QrCode },
] as const;

export type NavKey = (typeof APP_NAV)[number]["key"];
