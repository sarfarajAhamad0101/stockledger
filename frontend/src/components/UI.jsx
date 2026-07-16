export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between px-8 pt-8 pb-6">
      <div>
        <h1 className="font-display font-800 text-2xl text-navy-800">{title}</h1>
        {subtitle && <p className="text-sm text-navy-400 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white rounded-xl shadow-card border border-navy-50 ${className}`}>
      {children}
    </div>
  );
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const variants = {
    primary: 'bg-teal-500 hover:bg-teal-600 text-white',
    secondary: 'bg-navy-50 hover:bg-navy-100 text-navy-700',
    danger: 'bg-danger-500/10 hover:bg-danger-500/20 text-danger-500',
    ghost: 'hover:bg-navy-50 text-navy-600',
  };
  return (
    <button
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-semibold text-navy-400 mb-1">{label}</span>}
      <input
        className={`w-full px-3 py-2 rounded-lg border border-navy-100 bg-white text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-teal-400/40 focus:border-teal-400 ${className}`}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-semibold text-navy-400 mb-1">{label}</span>}
      <select
        className={`w-full px-3 py-2 rounded-lg border border-navy-100 bg-white text-sm text-navy-800 focus:outline-none focus:ring-2 focus:ring-teal-400/40 focus:border-teal-400 ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Badge({ children, className = '' }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${className}`}>
      {children}
    </span>
  );
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-xl w-full ${width} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-navy-50 sticky top-0 bg-white rounded-t-2xl">
          <h2 className="font-display font-700 text-lg text-navy-800">{title}</h2>
          <button onClick={onClose} className="text-navy-400 hover:text-navy-800 text-xl leading-none px-2">&times;</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <div className="w-14 h-14 rounded-2xl bg-navy-50 flex items-center justify-center mb-4"><Icon size={26} className="text-navy-400" /></div>}
      <div className="font-display font-700 text-navy-800">{title}</div>
      {subtitle && <div className="text-sm text-navy-400 mt-1 max-w-sm">{subtitle}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
