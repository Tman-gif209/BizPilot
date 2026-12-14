import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";


import {
  BarChart3,
  Users,
  FileText,
  Wallet,
  Target,
  CheckSquare,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
  Rocket,
} from "lucide-react";

export default function Sidebar() {
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<any>(null)
    useEffect(() => {
      supabase.auth.getUser().then(({ data }) => {
        setUser(data.user);
      });
    }, []);

  async function handleLogout() {
    navigate("/logout");
    await supabase.auth.signOut();
  };


  const navItems = [
    {
      path: "/dashboard",
      label: "Dashboard",
      icon: <BarChart3 size={20} />,
    },
    {
      path: "/customers",
      label: "Customers",
      icon: <Users size={20} />,
    },
    {
      path: "/invoices",
      label: "Invoices",
      icon: <FileText size={20} />,
    },
    {
      path: "/expenses",
      label: "Expenses",
      icon: <Wallet size={20} />,
    },
    {
      path: "/leads",
      label: "Leads",
      icon: <Target size={20} />,
    },
    {
      path: "/tasks",
      label: "Tasks",
      icon: <CheckSquare size={20} />,
    },
    {
      path: "/reports",
      label: "Reports",
      icon: <TrendingUp size={20} />,
    },
    {
      path: "/settings",
      label: "Settings",
      icon: <Settings size={20} />,
    },
  ];

  const navClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? `
        bg-gradient-to-r
        from-blue-600
        to-cyan-500
        text-white
        shadow-lg
        shadow-blue-500/20
        rounded-xl
        px-4
        py-3
        flex
        items-center
        gap-3
      `
      : `
        text-slate-400
        hover:text-white
        hover:bg-slate-800
        rounded-xl
        px-4
        py-3
        flex
        items-center
        gap-3
        transition-all
      `;

  return (
    <>
      {/* Mobile Top Bar */}

      <div className="md:hidden sticky top-0 z-40 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">

            <img
              src="/logo.png"
              alt="BizPilot"
              className="h-10 w-10 object-contain"
            />

             {!collapsed && (
              <h1 className="text-3xl font-bold text-white">
                BizPilot
              </h1>
             )}

        </div>

          <button
            onClick={() => setMobileOpen(true)}
            className="text-slate-300"
          >
            <Menu />
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}

      <aside
        className={`
          fixed top-0 left-0 h-dvh w-[min(20rem,100vw)] overflow-y-auto
          bg-slate-950
          border-r border-slate-800
          z-50
          transition-transform
          duration-300
          md:hidden
          ${
            mobileOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h1 className="text-3xl font-bold text-white">
                BizPilot
              </h1>

              <p className="text-slate-400 text-sm">
                Business Operating System
              </p>
            </div>

            <button
              onClick={() => setMobileOpen(false)}
              className="text-slate-400"
            >
              <X />
            </button>
          </div>

          <nav className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={navClass}
                onClick={() => setMobileOpen(false)}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            onClick={handleLogout}
            className="
              mt-8
              w-full
              rounded-xl
              bg-red-600
              py-3
              text-white
              hover:bg-red-700
              transition-all
            "
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Desktop Sidebar */}

      <aside
        className={`
          hidden
          md:flex
          flex-col
          min-h-screen
          sticky
          top-0
          bg-slate-950
          border-r
          border-slate-800
          transition-all
          duration-300
          ${collapsed ? "w-24" : "w-72"}
        `}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-10">
            {!collapsed && (
              <div>
                <div className="flex items-center gap-2">
                  <Rocket
                    className="text-cyan-400"
                    size={24}
                  />

                  <h1 className="text-3xl font-bold text-white">
                    BizPilot
                  </h1>
                </div>

                <p className="text-slate-400 text-sm mt-3">
                  Run your business smarter.
                </p>
              </div>
            )}

            <button
              onClick={() => setCollapsed(!collapsed)}
              className="text-slate-400 hover:text-white"
            >
              <Menu />
            </button>
          </div>

          <nav className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={navClass}
              >
                {item.icon}

                {!collapsed && item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-6 p-4 rounded-2xl bg-slate-800 border border-slate-700">
              <p className="text-xs text-slate-400">
                Signed in as
              </p>

              <p className="text-sm font-medium text-white">
                {user?.user_metadata?.full_name}
              </p>
            </div>

        <div className="mt-auto p-6 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="
              w-full
              rounded-xl
              bg-gradient-to-r
              from-red-600
              to-red-500
              py-3
              text-white
              hover:scale-[1.02]
              transition-all
              flex
              items-center
              justify-center
              gap-2
            "
          >
            <LogOut size={18} />

            {!collapsed && "Logout"}
          </button>
        </div>
      </aside>
    </>
  );
}