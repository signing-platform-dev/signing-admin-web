import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Tablet,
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
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-blue-200">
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

  const [tenantSlug, setTenantSlug] = useState("platform-default");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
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
    <div className="min-h-screen overflow-hidden bg-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.35),transparent_28rem),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.2),transparent_26rem)]" />
      <div className="relative grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-13 w-13 items-center justify-center rounded-3xl bg-white text-xl font-black text-slate-950 shadow-2xl">
                S
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-white">
                  Signing Admin
                </h1>
                <p className="text-sm font-medium text-slate-400">
                  Enterprise Portal
                </p>
              </div>
            </div>
            <div className="mt-20 max-w-xl">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-blue-200">
                <ShieldCheck size={16} /> Secure document workflow
              </p>
              <h2 className="text-4xl font-black tracking-tight text-white xl:text-5xl">
                <span className="block">Secure signing.</span>
                <span className="block text-blue-200">Simplified.</span>
              </h2>
              <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">
                Manage forms, signing jobs, submissions, devices, users, and
                audit records from one clean enterprise console.
              </p>
            </div>
          </div>
          <div className="grid max-w-2xl grid-cols-1 gap-6 xl:grid-cols-2">
            <FeatureItem
              icon={<FileText size={20} />}
              title="Dynamic Forms"
              text="Create and manage reusable forms for Android signing devices."
            />
            <FeatureItem
              icon={<Workflow size={20} />}
              title="Signing Jobs"
              text="Track pending, in-progress, completed, and failed signing work."
            />
            <FeatureItem
              icon={<ClipboardList size={20} />}
              title="Submissions"
              text="Review captured answers, signatures, and generated PDFs."
            />
            <FeatureItem
              icon={<Tablet size={20} />}
              title="Device Fleet"
              text="Manage Wacom tablets and signing stations from the portal."
            />
          </div>
        </div>

        <div className="flex items-center justify-center p-4 md:p-8">
          <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/95 p-8 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-950 text-2xl font-black text-white shadow-xl">
                S
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-950">
                Welcome back
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Sign in to manage forms, submissions, jobs, users, devices, and
                audit records.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-600">
                  Organisation
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <Building2 size={18} className="text-slate-400" />
                  <input
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none"
                    placeholder="your-organisation-slug"
                    value={tenantSlug}
                    onChange={(e) => setTenantSlug(e.target.value)}
                    autoComplete="organization"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-600">
                  Username
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <User size={18} className="text-slate-400" />
                  <input
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-600">
                  Password
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <LockKeyhole size={18} className="text-slate-400" />
                  <input
                    className="w-full border-0 bg-transparent py-3 text-sm font-medium text-slate-900 focus:shadow-none"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="shrink-0 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Signing in...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Sign In
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
              <p className="mb-3 flex items-center gap-2 font-black text-slate-900">
                <CheckCircle2 size={17} className="text-emerald-600" />{" "}
                Development users
              </p>
              <div className="space-y-1.5">
                <p>Organisation: platform-default</p>
                <p>Admin: admin / admin123</p>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Field Officer users are for the Android app only.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
