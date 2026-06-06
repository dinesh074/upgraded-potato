"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Car,
  LayoutDashboard,
  Truck,
  Building2,
  Users,
  CalendarClock,
  Wrench,
  ShieldAlert,
  Settings,
  LogOut,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { isManager } from "@/lib/roles";
import type { Role } from "@/lib/types";
import { switchOrg } from "./org-actions";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  managerOnly?: boolean;
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/fleet", label: "Fleet", icon: Truck },
  { href: "/dashboard/vendors", label: "Vendors", icon: Building2 },
  { href: "/dashboard/drivers", label: "Drivers", icon: Car },
  { href: "/dashboard/employees", label: "Employees", icon: Users },
  { href: "/dashboard/trips", label: "Trips & Roster", icon: CalendarClock },
  { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/dashboard/safety", label: "Safety / SOS", icon: ShieldAlert },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, managerOnly: true },
];

export function Sidebar({
  orgs,
  activeOrgId,
  role,
  userName,
}: {
  orgs: { id: string; name: string }[];
  activeOrgId: string;
  role: Role;
  userName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [, startSwitch] = useTransition();

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const items = NAV.filter((n) => !n.managerOnly || isManager(role));

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r bg-card">
      <div className="flex items-center gap-2 border-b px-5 py-4 font-semibold">
        <Car className="size-6 text-primary" /> Convoy
      </div>
      <div className="border-b px-5 py-3">
        {orgs.length > 1 ? (
          <select
            value={activeOrgId}
            onChange={(e) => startSwitch(() => switchOrg(e.target.value))}
            className="w-full rounded-md border bg-background px-2 py-1.5 text-sm font-medium outline-none focus:border-primary"
          >
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        ) : (
          <p className="truncate text-sm font-medium">{orgs[0]?.name}</p>
        )}
        <p className="mt-1 text-xs capitalize text-muted">{role}</p>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-background"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <p className="truncate px-3 pb-2 text-xs text-muted">{userName}</p>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-background"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}

