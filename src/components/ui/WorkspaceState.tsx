import type { ReactNode } from "react";
import {
  AlertTriangle,
  Inbox,
  Loader2,
  SearchX,
  ShieldX,
} from "lucide-react";

export type WorkspaceStateKind =
  | "loading"
  | "error"
  | "empty"
  | "permissionDenied"
  | "notFound";

type WorkspaceStateProps = {
  kind: WorkspaceStateKind;
  title: string;
  message: string;
  action?: ReactNode;
};

const stateStyles: Record<
  WorkspaceStateKind,
  { icon: typeof Loader2; iconClassName: string; surfaceClassName: string }
> = {
  loading: {
    icon: Loader2,
    iconClassName: "animate-spin motion-reduce:animate-none text-blue-700",
    surfaceClassName: "border-blue-200 bg-blue-50",
  },
  error: {
    icon: AlertTriangle,
    iconClassName: "text-red-700",
    surfaceClassName: "border-red-200 bg-red-50",
  },
  empty: {
    icon: Inbox,
    iconClassName: "text-slate-600",
    surfaceClassName: "border-slate-200 bg-slate-50",
  },
  permissionDenied: {
    icon: ShieldX,
    iconClassName: "text-red-700",
    surfaceClassName: "border-red-200 bg-red-50",
  },
  notFound: {
    icon: SearchX,
    iconClassName: "text-slate-600",
    surfaceClassName: "border-slate-200 bg-slate-50",
  },
};

export default function WorkspaceState({
  kind,
  title,
  message,
  action,
}: WorkspaceStateProps) {
  const state = stateStyles[kind];
  const Icon = state.icon;
  const isAlert = kind === "error" || kind === "permissionDenied";

  return (
    <section
      className={`mx-auto flex min-h-72 max-w-3xl flex-col items-center justify-center rounded-[1.75rem] border p-8 text-center shadow-sm ${state.surfaceClassName}`}
      role={isAlert ? "alert" : "status"}
      aria-live={kind === "loading" ? "polite" : undefined}
      aria-busy={kind === "loading" ? true : undefined}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
        <Icon aria-hidden="true" className={state.iconClassName} size={26} />
      </div>

      <h2 className="mt-5 text-xl font-black tracking-tight text-slate-950">
        {title}
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
        {message}
      </p>

      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
