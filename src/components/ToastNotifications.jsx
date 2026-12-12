import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const STYLE_MAP = {
  success: {
    container: 'border-emerald-400 bg-emerald-50 text-emerald-950 shadow-emerald-200/60',
    iconCls: 'text-emerald-600',
    icon: CheckCircle2,
  },
  error: {
    container: 'border-red-400 bg-red-50 text-red-950 shadow-red-200/60',
    iconCls: 'text-red-600',
    icon: AlertCircle,
  },
  warning: {
    container: 'border-amber-400 bg-amber-50 text-amber-950 shadow-amber-200/60',
    iconCls: 'text-amber-600',
    icon: AlertTriangle,
  },
  info: {
    container: 'border-orange-400 bg-yellow-50 text-orange-950 shadow-orange-200/60',
    iconCls: 'text-orange-600',
    icon: Info,
  },
};

export default function ToastNotifications({ notifications = [], onDismiss = () => {} }) {
  if (!notifications.length) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      {notifications.map((note) => {
        const meta = STYLE_MAP[note.type] || STYLE_MAP.info;
        const Icon = meta.icon;
        return (
          <div
            key={note.id}
            role="status"
            className={`uw-animate-pop uw-panel-3d pointer-events-auto flex items-start gap-3 rounded-2xl border-2 p-3.5 ${meta.container}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconCls}`} />
            <div className="min-w-0 flex-1">
              {note.title && (
                <div className="text-xs font-extrabold tracking-wide uppercase">
                  {note.title}
                </div>
              )}
              <p className="mt-0.5 text-xs font-semibold leading-snug">{note.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(note.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
