import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import {
  Building2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  User,
  Workflow,
} from "lucide-react";

import { useAuth } from "../auth/AuthContext";

function FeatureItem({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-blue-200"
        aria-hidden="true"
      >
        {icon}
      </div>
      <div>
        <p className="font-bold text-white">{title}</p>
        <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [tenantSlug, setTenantSlug] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fromPath = location.state?.from?.pathname ?? "/";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(username, password, tenantSlug);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (user) return <Navigate to="/" replace />;

  return (
    <div className="signy-login min-h-screen overflow-hidden bg-slate-950">
      <div
        className="signy-login-backdrop absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.35),transparent_28rem),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.2),transparent_26rem)]"
        aria-hidden="true"
      />

      <div className="relative grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <div>
            <div className="flex items-center gap-3">
              <div
                className="flex h-13 w-13 items-center justify-center rounded-3xl bg-white text-xl font-black text-slate-950 shadow-2xl"
                aria-hidden="true"
              >
                S
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white">
                  Signing Admin
                </h1>
                <p className="text-sm font-medium text-slate-400">
                  Tenant Operations Portal
                </p>
              </div>
            </div>

            <div className="mt-20 max-w-xl">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-blue-200">
                <ShieldCheck size={16} aria-hidden="true" />
                Signing operations workspace
              </p>

              <h2 className="text-4xl font-black tracking-tight text-white xl:text-5xl">
                <span className="block">Signing operations.</span>
                <span className="block text-blue-200">One workspace.</span>
              </h2>

              <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">
                Manage forms, signing requests, submitted records, signing desks,
                users, and audit activity from the tenant workspace.
              </p>
            </div>
          </div>

          <div className="grid max-w-2xl grid-cols-1 gap-6 xl:grid-cols-2">
            <FeatureItem
              icon={<FileText size={20} />}
              title="Forms & Templates"
              text="Create and manage reusable form definitions for Android tablet workflows."
            />
            <FeatureItem
              icon={<Workflow size={20} />}
              title="Signing Requests"
              text="Review signing work dispatched through the platform."
            />
            <FeatureItem
              icon={<ClipboardList size={20} />}
              title="Documents & Records"
              text="Review captured form records and generated PDF output."
            />
            <FeatureItem
              icon={<ShieldCheck size={20} />}
              title="Access Control"
              text="Manage portal users and review administrative audit activity."
            />
          </div>
        </div>

        <div className="flex items-center justify-center p-4 md:p-8">
          <div className="signy-login-card w-full max-w-md rounded-[2rem] border border-white/70 bg-white/95 p-8 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <div className="mb-8 text-center">
              <div
                className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-950 text-2xl font-black text-white shadow-xl"
                aria-hidden="true"
              >
                S
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-950">
                Welcome back
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Sign in to your tenant workspace.
              </p>
            </div>

            {error && (
              <div
                id="login-error"
                className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
                role="alert"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
              aria-busy={submitting}
              aria-describedby={error ? "login-error" : undefined}
            >
              <div>
                <label
                  htmlFor="login-tenant"
                  className="mb-2 block text-sm font-bold text-slate-600"
                >
                  Organisation
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <Building2 size={18} className="text-slate-400" aria-hidden="true" />
                  <input
                    id="login-tenant"
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-500"
                    placeholder="your-organisation-slug"
                    value={tenantSlug}
                    onChange={(event) => setTenantSlug(event.target.value)}
                    autoComplete="organization"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-username"
                  className="mb-2 block text-sm font-bold text-slate-600"
                >
                  Username
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <User size={18} className="text-slate-400" aria-hidden="true" />
                  <input
                    id="login-username"
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-500"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="username"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-2 block text-sm font-bold text-slate-600"
                >
                  Password
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <LockKeyhole
                    size={18}
                    className="text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-500"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="shrink-0 rounded-lg p-1 text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    disabled={submitting}
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-4 py-3 font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      size={18}
                      aria-hidden="true"
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} aria-hidden="true" />
                    Sign In
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
