import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import {
  Building2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  User,
} from "lucide-react";

import { useAuth } from "../auth/AuthContext";
import loginHeroBank from "../assets/login-hero-bank.webp";
import loginHeroDelivery from "../assets/login-hero-delivery.webp";
import loginHeroHealthcare from "../assets/login-hero-healthcare.webp";
import loginHeroMain from "../assets/login-hero-main.webp";

const HERO_SLIDES = [
  {
    src: loginHeroMain,
    alt: "Customer completing a digital signature on a tablet with professional assistance",
  },
  {
    src: loginHeroBank,
    alt: "Customer signing digitally at a professional service desk",
  },
  {
    src: loginHeroHealthcare,
    alt: "Patient completing a digital signature with healthcare staff assistance",
  },
  {
    src: loginHeroDelivery,
    alt: "Customer completing a delivery signature on a tablet",
  },
] as const;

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
  const [heroIndex, setHeroIndex] = useState(0);

  const fromPath = location.state?.from?.pathname ?? "/";

  useEffect(() => {
    HERO_SLIDES.forEach(({ src }) => {
      const image = new Image();
      image.src = src;
    });
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_SLIDES.length);
    }, 7000);

    return () => window.clearInterval(timer);
  }, []);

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
        <div className="hidden min-h-screen p-6 lg:block xl:p-8">
          <div className="relative h-full min-h-[calc(100vh-3rem)] overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-2xl shadow-black/30 xl:min-h-[calc(100vh-4rem)]">
            {HERO_SLIDES.map((slide, index) => (
              <img
                key={slide.src}
                src={slide.src}
                alt={index === heroIndex ? slide.alt : ""}
                aria-hidden={index !== heroIndex}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 motion-reduce:transition-none ${
                  index === heroIndex ? "opacity-100" : "opacity-0"
                }`}
                decoding="async"
              />
            ))}
            <div
              className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-black/5"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-[linear-gradient(135deg,rgba(94,106,210,0.12),transparent_45%)]"
              aria-hidden="true"
            />

            <div className="relative flex h-full min-h-[calc(100vh-3rem)] flex-col justify-between p-8 xl:min-h-[calc(100vh-4rem)] xl:p-10">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/70 text-xl font-black text-white ring-1 ring-white/15 backdrop-blur-md"
                  aria-hidden="true"
                >
                  S
                </div>
                <div>
                  <h1 className="text-xl font-black tracking-tight text-white">
                    Signing Admin
                  </h1>
                  <p className="text-sm font-medium text-white/65">
                    Tenant Operations Portal
                  </p>
                </div>
              </div>

              <div className="max-w-xl">
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-md">
                  <ShieldCheck size={16} aria-hidden="true" />
                  Secure digital signing
                </p>
                <h2 className="max-w-lg text-4xl font-black tracking-tight text-white xl:text-5xl">
                  Sign with confidence. Work without paper.
                </h2>
                <p className="mt-4 max-w-md text-base leading-7 text-white/70">
                  A secure workspace for digital signing, records, and approvals.
                </p>
              </div>
            </div>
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
