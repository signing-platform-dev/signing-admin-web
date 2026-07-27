import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Cpu,
  Globe2,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Save,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { getSystemSettings, updateSystemSettings } from "../api/apiClient";
import PageHeader from "../components/ui/PageHeader";
import type {
  SystemSettings,
  UpdateSystemSettingsRequest,
} from "../types/adminTypes";
import { formatDateTime } from "../utils/formDisplay";

function SectionCard({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="mb-6 flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
          {icon}
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-950">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="space-y-5">{children}</div>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-2 block text-sm font-bold text-slate-600">
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium text-slate-900 placeholder:text-slate-400";

export default function SystemSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");
  const [defaultBranch, setDefaultBranch] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [erpCallbackUrl, setErpCallbackUrl] = useState("");
  const [certificateMode, setCertificateMode] = useState("Not configured");
  const [signingPolicy, setSigningPolicy] = useState("Basic approval signature");
  const [allowDeviceHeartbeat, setAllowDeviceHeartbeat] = useState(true);
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = (await getSystemSettings()) as SystemSettings;

        setSettings(data);
        setCompanyName(data.companyName ?? "");
        setCompanyLogoUrl(data.companyLogoUrl ?? "");
        setDefaultBranch(data.defaultBranch ?? "");
        setSupportEmail(data.supportEmail ?? "");
        setErpCallbackUrl(data.erpCallbackUrl ?? "");
        setCertificateMode(data.certificateMode ?? "Not configured");
        setSigningPolicy(data.signingPolicy ?? "Basic approval signature");
        setAllowDeviceHeartbeat(data.allowDeviceHeartbeat);
        setNotes(data.notes ?? "");
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load system settings.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!companyName.trim()) {
      setError("Company name is required.");
      return;
    }

    if (!certificateMode.trim()) {
      setError("Certificate mode is required.");
      return;
    }

    if (!signingPolicy.trim()) {
      setError("Signing policy is required.");
      return;
    }

    const request: UpdateSystemSettingsRequest = {
      companyName: companyName.trim(),
      companyLogoUrl: companyLogoUrl.trim() || null,
      defaultBranch: defaultBranch.trim() || null,
      supportEmail: supportEmail.trim() || null,
      erpCallbackUrl: erpCallbackUrl.trim() || null,
      certificateMode: certificateMode.trim(),
      signingPolicy: signingPolicy.trim(),
      allowDeviceHeartbeat,
      notes: notes.trim() || null,
    };

    try {
      setSaving(true);
      await updateSystemSettings(request);

      const refreshed = (await getSystemSettings()) as SystemSettings;
      setSettings(refreshed);

      setMessage("System settings saved successfully.");
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to save system settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-slate-600 shadow-xl shadow-slate-200">
          <Loader2 className="animate-spin" size={20} />
          Loading system settings...
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Platform configuration"
        title="System Settings"
        description="Configure organization details, ERP callback settings, certificate mode, device heartbeat behavior, and signing policy."
      />

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SectionCard
            title="Organization Details"
            description="Basic information shown across the portal and used for generated documents."
            icon={<Building2 size={22} />}
          >
            <div>
              <FieldLabel>Company Name</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Building2 size={18} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  placeholder="UGMC"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Company Logo URL</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Globe2 size={18} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none"
                  value={companyLogoUrl}
                  onChange={(event) => setCompanyLogoUrl(event.target.value)}
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Default Branch</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <MapPin size={18} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none"
                  value={defaultBranch}
                  onChange={(event) => setDefaultBranch(event.target.value)}
                  placeholder="Accra"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Support Email</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Mail size={18} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none"
                  value={supportEmail}
                  onChange={(event) => setSupportEmail(event.target.value)}
                  placeholder="support@example.com"
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Signing and Integration"
            description="ERP callbacks, certificate ownership, and document signing behavior."
            icon={<ShieldCheck size={22} />}
          >
            <div>
              <FieldLabel>ERP Callback URL</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Cpu size={18} className="text-slate-400" />
                <input
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none"
                  value={erpCallbackUrl}
                  onChange={(event) => setErpCallbackUrl(event.target.value)}
                  placeholder="https://erp.example.com/api/signing-callback"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Certificate Mode</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <KeyRound size={18} className="text-slate-400" />

                <select
                  className="w-full border-0 bg-transparent py-3 text-sm font-semibold text-slate-800 focus:shadow-none"
                  value={certificateMode}
                  onChange={(event) => setCertificateMode(event.target.value)}
                >
                  <option>Not configured</option>
                  <option>Windows Certificate Store</option>
                  <option>HSM</option>
                  <option>Cloud Key Vault</option>
                  <option>Managed Signing Service</option>
                </select>
              </div>
            </div>

            <div>
              <FieldLabel>Signing Policy</FieldLabel>
              <textarea
                className={`${inputClass} h-32 resize-none leading-6`}
                value={signingPolicy}
                onChange={(event) => setSigningPolicy(event.target.value)}
                placeholder="Describe the document signing policy..."
              />
            </div>

            <label className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="font-bold text-slate-900">
                  Allow device heartbeat
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Lets registered tablets periodically report that they are
                  online.
                </p>
              </div>

              <input
                type="checkbox"
                checked={allowDeviceHeartbeat}
                onChange={(event) =>
                  setAllowDeviceHeartbeat(event.target.checked)
                }
                className="h-5 w-5"
              />
            </label>
          </SectionCard>
        </div>

        <div className="mt-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <Settings size={20} />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-950">
                Internal Notes
              </h3>
              <p className="text-sm text-slate-500">
                Private admin notes about this deployment.
              </p>
            </div>
          </div>

          <textarea
            className={`${inputClass} h-32 resize-none leading-6`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Internal admin notes..."
          />

          {settings && (
            <p className="mt-4 text-sm font-medium text-slate-500">
              Last updated:{" "}
              <span className="font-bold text-slate-800">
                {formatDateTime(settings.updatedAtUtc)}
              </span>
            </p>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save Settings
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}