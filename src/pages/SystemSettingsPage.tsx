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
import { useAuth } from "../auth/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import WorkspaceState from "../components/ui/WorkspaceState";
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
    <section className="rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
      <div className="mb-6 flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100"
          aria-hidden="true"
        >
          {icon}
        </div>

        <div>
          <h2 className="text-lg font-black text-slate-950">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="space-y-5">{children}</div>
    </section>
  );
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-bold text-slate-600"
    >
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600";

export default function SystemSettingsPage() {
  const { hasPermission } = useAuth();
  const canManageSettings = hasPermission("settings.manage");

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

  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [message, setMessage] = useState("");

  function applySettings(data: SystemSettings) {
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
  }

  async function loadSettings() {
    try {
      setLoading(true);
      setLoadError("");

      const data = (await getSystemSettings()) as SystemSettings;
      applySettings(data);
    } catch (err) {
      setSettings(null);

      if (err instanceof Error) {
        setLoadError(err.message);
      } else {
        setLoadError("Failed to load system settings.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSettings();
  }, []);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaveError("");
    setMessage("");

    if (!canManageSettings) {
      setSaveError("Your role can view tenant settings but cannot change them.");
      return;
    }

    if (!settings) {
      setSaveError("Settings are not loaded. Reload this page before saving.");
      return;
    }

    if (!companyName.trim()) {
      setSaveError("Company name is required.");
      return;
    }

    if (!certificateMode.trim()) {
      setSaveError("Certificate mode is required.");
      return;
    }

    if (!signingPolicy.trim()) {
      setSaveError("Signing policy is required.");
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
      applySettings(refreshed);

      setMessage("Tenant settings saved successfully.");
    } catch (err) {
      if (err instanceof Error) {
        setSaveError(err.message);
      } else {
        setSaveError("Failed to save tenant settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <WorkspaceState
        kind="loading"
        title="Loading tenant settings"
        message="Retrieving the current organization and signing configuration before edits are enabled."
      />
    );
  }

  if (loadError || !settings) {
    return (
      <WorkspaceState
        kind="error"
        title="Could not load tenant settings"
        message={
          loadError ||
          "The current settings were not available, so editing has been disabled to avoid overwriting unknown configuration."
        }
        action={
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Try again
          </button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Tenant configuration"
        title="Tenant Settings"
        description="Configure organization details, ERP callback settings, certificate mode, device heartbeat behavior, and signing policy."
      />

      {!canManageSettings && (
        <div
          className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900"
          role="note"
        >
          Your role has read-only access to tenant settings. Editing and saving
          require the settings management permission.
        </div>
      )}

      {saveError && (
        <div
          className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
          role="alert"
        >
          {saveError}
        </div>
      )}

      {message && (
        <div
          className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={18} aria-hidden="true" />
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
              <FieldLabel htmlFor="settings-company-name">Company Name</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Building2 size={18} className="text-slate-400" aria-hidden="true" />
                <input
                  id="settings-company-name"
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  placeholder="Organization name"
                  disabled={!canManageSettings}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="settings-company-logo">Company Logo URL</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Globe2 size={18} className="text-slate-400" aria-hidden="true" />
                <input
                  id="settings-company-logo"
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={companyLogoUrl}
                  onChange={(event) => setCompanyLogoUrl(event.target.value)}
                  placeholder="https://example.com/logo.png"
                  disabled={!canManageSettings}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="settings-default-branch">Default Branch</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <MapPin size={18} className="text-slate-400" aria-hidden="true" />
                <input
                  id="settings-default-branch"
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={defaultBranch}
                  onChange={(event) => setDefaultBranch(event.target.value)}
                  placeholder="Accra"
                  disabled={!canManageSettings}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="settings-support-email">Support Email</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Mail size={18} className="text-slate-400" aria-hidden="true" />
                <input
                  id="settings-support-email"
                  type="email"
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={supportEmail}
                  onChange={(event) => setSupportEmail(event.target.value)}
                  placeholder="support@example.com"
                  disabled={!canManageSettings}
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
              <FieldLabel htmlFor="settings-erp-callback">ERP Callback URL</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Cpu size={18} className="text-slate-400" aria-hidden="true" />
                <input
                  id="settings-erp-callback"
                  className="w-full border-0 bg-transparent py-3 text-sm font-medium focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={erpCallbackUrl}
                  onChange={(event) => setErpCallbackUrl(event.target.value)}
                  placeholder="https://erp.example.com/api/signing-callback"
                  disabled={!canManageSettings}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="settings-certificate-mode">Certificate Mode</FieldLabel>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <KeyRound size={18} className="text-slate-400" aria-hidden="true" />

                <select
                  id="settings-certificate-mode"
                  className="w-full border-0 bg-transparent py-3 text-sm font-semibold text-slate-800 focus:shadow-none disabled:cursor-not-allowed disabled:text-slate-600"
                  value={certificateMode}
                  onChange={(event) => setCertificateMode(event.target.value)}
                  disabled={!canManageSettings}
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
              <FieldLabel htmlFor="settings-signing-policy">Signing Policy</FieldLabel>
              <textarea
                id="settings-signing-policy"
                className={`${inputClass} h-32 resize-none leading-6`}
                value={signingPolicy}
                onChange={(event) => setSigningPolicy(event.target.value)}
                placeholder="Describe the document signing policy..."
                disabled={!canManageSettings}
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
                className="h-5 w-5 disabled:cursor-not-allowed"
                disabled={!canManageSettings}
              />
            </label>
          </SectionCard>
        </div>

        <section className="mt-6 rounded-[1.75rem] border border-white/70 bg-white/85 p-6 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100/70 backdrop-blur-xl">
          <div className="mb-4 flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
              aria-hidden="true"
            >
              <Settings size={20} />
            </div>

            <div>
              <h2 className="text-lg font-black text-slate-950">
                Internal Notes
              </h2>
              <p className="text-sm text-slate-500">
                Private admin notes about this deployment.
              </p>
            </div>
          </div>

          <FieldLabel htmlFor="settings-internal-notes">Internal Notes</FieldLabel>
          <textarea
            id="settings-internal-notes"
            className={`${inputClass} h-32 resize-none leading-6`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Internal admin notes..."
            disabled={!canManageSettings}
          />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Last updated:{" "}
            <span className="font-bold text-slate-800">
              {formatDateTime(settings.updatedAtUtc)}
            </span>
          </p>

          {canManageSettings && (
            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-xl shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {saving ? (
                  <>
                    <Loader2
                      className="animate-spin motion-reduce:animate-none"
                      size={16}
                      aria-hidden="true"
                    />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={16} aria-hidden="true" />
                    Save Settings
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      </form>
    </div>
  );
}
