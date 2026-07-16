import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, Users, FileText, ShoppingCart,
  Wallet, BarChart3, Settings, Boxes, Menu, X, LogOut
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/items', label: 'Items & Stock', icon: Package },
  { to: '/parties', label: 'Parties', icon: Users },
  { to: '/sales', label: 'Sale Invoices', icon: FileText },
  { to: '/purchases', label: 'Purchase Bills', icon: ShoppingCart },
  { to: '/payments', label: 'Payments', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const username = localStorage.getItem('username');

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login', { replace: true });
  }

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-teal-500 flex items-center justify-center">
            <Boxes size={20} className="text-white" />
          </div>
          <div>
            <div className="font-display font-800 text-white text-lg leading-none">StockLedger</div>
            <div className="text-[11px] text-navy-100/60 mt-0.5">Inventory &amp; Billing</div>
          </div>
        </div>
        <button className="lg:hidden text-navy-100/70" onClick={() => setOpen(false)}>
          <X size={22} />
        </button>
      </div>
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-500 text-white shadow-card'
                  : 'text-navy-100/70 hover:bg-navy-700 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-4 border-t border-navy-700">
        <div className="flex items-center justify-between px-2 mb-1">
          <div className="text-xs text-navy-100/60 truncate">Signed in as <span className="text-navy-100 font-medium">{username || 'owner'}</span></div>
        </div>
        <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-navy-100/70 hover:bg-navy-700 hover:text-white transition-colors">
          <LogOut size={16} /> Log out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 h-14 bg-navy-800 flex items-center justify-between px-4">
        <button onClick={() => setOpen(true)} className="text-white"><Menu size={22} /></button>
        <div className="font-display font-800 text-white">StockLedger</div>
        <div className="w-6" />
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-navy-900/50" onClick={() => setOpen(false)} />
          <aside className="relative w-64 bg-navy-800 text-navy-50 flex flex-col h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-navy-800 text-navy-50 flex-col">
        {sidebarContent}
      </aside>

      <main className="flex-1 bg-[#F6F7FB] min-h-screen pt-14 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
}
