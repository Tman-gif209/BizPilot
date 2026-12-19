import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";
import {
  BarChart3, Users, FileText, Wallet, Target, CheckSquare,
  TrendingUp, Settings, LogOut, Menu, X, Rocket,
} from "lucide-react";

const navItems = [
  { path: "/dashboard", label: "Dashboard", Icon: BarChart3 },
  { path: "/customers", label: "Customers", Icon: Users },
  { path: "/invoices", label: "Invoices", Icon: FileText },
  { path: "/expenses", label: "Expenses", Icon: Wallet },
  { path: "/leads", label: "Leads", Icon: Target },
  { path: "/tasks", label: "Tasks", Icon: CheckSquare },
  { path: "/reports", label: "Reports", Icon: TrendingUp },
  { path: "/settings", label: "Settings", Icon: Settings },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [fullName, setFullName] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLElement>(null);
  const previousOpen = useRef(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setFullName(String(data.user?.user_metadata?.full_name || data.user?.email || ""));
    });
    return () => { active = false; };
  }, []);

  // Close the drawer after navigating, including browser Back/Forward.
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) {
      if (previousOpen.current) menuButtonRef.current?.focus();
      previousOpen.current = false;
      return;
    }
    previousOpen.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = mobilePanelRef.current;
    const firstLink = panel?.querySelector<HTMLAnchorElement>("a[href]");
    firstLink?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
    function onDesktop(event: MediaQueryListEvent) {
      if (event.matches) setMobileOpen(false);
    }
    const desktop = window.matchMedia("(min-width: 768px)");
    desktop.addEventListener("change", onDesktop);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [mobileOpen]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setMobileOpen(false);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
      setLogoutError("Could not sign out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
      isActive
        ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/20"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  const links = (isMobile: boolean) => navItems.map(({ path, label, Icon }) => (
    <NavLink key={path} to={path} end className={navClass}
      title={!isMobile && collapsed ? label : undefined}
      aria-label={!isMobile && collapsed ? label : undefined}
      onClick={isMobile ? () => setMobileOpen(false) : undefined}>
      <Icon size={20} className="shrink-0" aria-hidden="true" />
      {(isMobile || !collapsed) && <span className="min-w-0 truncate">{label}</span>}
    </NavLink>
  ));

  return (
    <>
      {/* Visible only below Tailwind's md breakpoint (768px). */}
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 text-white md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <Rocket size={25} className="shrink-0 text-cyan-400" aria-hidden="true" />
          <span className="truncate text-xl font-bold">BizPilot</span>
        </div>
        <button ref={menuButtonRef} type="button" aria-label="Open navigation menu"
          aria-controls="bizpilot-mobile-navigation" aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
          <Menu size={25} aria-hidden="true" />
        </button>
      </header>

      {mobileOpen && <button type="button" aria-label="Close navigation menu"
        tabIndex={-1} onClick={() => setMobileOpen(false)}
        className="fixed inset-0 z-40 bg-black/75 md:hidden" />}

      <aside ref={mobilePanelRef} id="bizpilot-mobile-navigation"
        role="dialog" aria-modal={mobileOpen ? "true" : undefined} aria-label="BizPilot navigation"
        aria-hidden={!mobileOpen}
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100vw-2rem))] max-w-full flex-col border-r border-slate-800 bg-slate-950 text-white shadow-2xl transition-transform duration-300 ease-out md:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"}`}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 p-4">
          <div className="flex min-w-0 items-center gap-2">
            <Rocket size={23} className="shrink-0 text-cyan-400" aria-hidden="true" />
            <span className="truncate text-xl font-bold">BizPilot</span>
          </div>
          <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-200 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
            <X size={24} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Mobile navigation" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-4 py-5">
          {links(true)}
        </nav>
        <div className="shrink-0 border-t border-slate-800 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {fullName && <p className="mb-3 break-words text-xs text-slate-400">Signed in as {fullName}</p>}
          {logoutError && <p role="alert" className="mb-2 text-sm text-red-300">{logoutError}</p>}
          <button type="button" disabled={loggingOut} onClick={() => void handleLogout()}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-3 font-medium hover:bg-red-800 disabled:opacity-50">
            <LogOut size={18} aria-hidden="true" />{loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </aside>

      {/* Desktop sidebar: keep the existing expanded/collapsed behavior. */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-slate-800 bg-slate-950 text-white transition-[width] duration-300 md:flex ${collapsed ? "w-20" : "w-72"}`}>
        <div className="flex items-start justify-between gap-2 p-4 pt-6">
          {!collapsed && <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Rocket size={23} className="shrink-0 text-cyan-400" aria-hidden="true" />
              <h1 className="truncate text-2xl font-bold">BizPilot</h1>
            </div>
            <p className="mt-3 text-xs text-slate-400">Run your business smarter.</p>
          </div>}
          <button type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
            <Menu size={23} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Desktop navigation" className="flex flex-1 flex-col gap-2 px-3 py-6">
          {links(false)}
        </nav>
        <div className="border-t border-slate-800 p-3">
          {!collapsed && <p className="mb-3 break-words px-2 text-xs text-slate-400">Signed in as {fullName || "User"}</p>}
          {logoutError && !collapsed && <p role="alert" className="mb-2 text-xs text-red-300">{logoutError}</p>}
          <button type="button" disabled={loggingOut} onClick={() => void handleLogout()}
            aria-label={collapsed ? "Logout" : undefined} title={collapsed ? "Logout" : undefined}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-3 py-3 font-medium hover:bg-red-800 disabled:opacity-50">
            <LogOut size={18} aria-hidden="true" />{!collapsed && (loggingOut ? "Signing out..." : "Logout")}
          </button>
        </div>
      </aside>
    </>
  );
}
