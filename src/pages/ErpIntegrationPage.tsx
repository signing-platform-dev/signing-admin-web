import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clipboard,
  KeyRound,
  Link2,
  PlugZap,
  RefreshCcw,
  Server,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import {
  getConnectorApiBaseUrl,
  getErpIntegrationConsole,
  testErpCredential,
  type ErpIntegrationConsole,
} from "../api/erpIntegrationClient";
import { getSystemSettings, updateSystemSettings } from "../api/apiClient";
import type { SystemSettings, UpdateSystemSettingsRequest } from "../types/adminTypes";

function formatDate(value?: string | null) {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function StatusPill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black",
        ok
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
      ].join(" ")}
    >
      <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-500"}`} />
      {children}
    </span>
  );
}

export default function ErpIntegrationPage() {
  const [integration, setIntegration] = useState<ErpIntegrationConsole | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [callbackUrl, setCallbackUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const apiBaseUrl = getConnectorApiBaseUrl();

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [integrationData, settingsData] = await Promise.all([
        getErpIntegrationConsole(),
        getSystemSettings() as Promise<SystemSettings>,
      ]);
      setIntegration(integrationData);
      setSettings(settingsData);
      setCallbackUrl(settingsData.erpCallbackUrl || integrationData.callbackUrl || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load ERP integration settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function copy(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(null), 1400);
  }

  async function saveCallback() {
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const trimmed = callbackUrl.trim();
      if (trimmed) {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          throw new Error("Callback URL must be a non-loopback HTTPS address.");
        }
      }

      const request: UpdateSystemSettingsRequest = {
        companyName: settings.companyName,
        companyLogoUrl: settings.companyLogoUrl,
        defaultBranch: settings.defaultBranch,
        supportEmail: settings.supportEmail,
        erpCallbackUrl: trimmed || null,
        certificateMode: settings.certificateMode,
        signingPolicy: settings.signingPolicy,
        allowDeviceHeartbeat: settings.allowDeviceHeartbeat,
        notes: settings.notes,
      };

      await updateSystemSettings(request);
      setSettings({ ...settings, erpCallbackUrl: trimmed || null });
      setMessage("ERP callback configuration saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save callback configuration.");
    } finally {
      setSaving(false);
    }
  }

  async function verifyCredential() {
    if (!integration || !apiKey.trim()) return;
    setTesting(true);
    setMessage(null);
    setError(null);
    try {
      const result = await testErpCredential(integration.tenantSlug, apiKey.trim());
      setMessage(result.message || "ERP credential verified successfully.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ERP credential verification failed.");
    } finally {
      setTesting(false);
    }
  }

  const connectorConfig = useMemo(() => {
    if (!integration) return "";
    return [
      `SIGNY_API_BASE_URL=${apiBaseUrl}`,
      `SIGNY_TENANT_SLUG=${integration.tenantSlug}`,
      "SIGNY_ERP_API_KEY=<YOUR_ERP_API_KEY>",
      `SIGNY_ERP_API_KEY_HEADER=${integration.connector.credentialHeader}`,
      `SIGNY_CALLBACK_URL=${callbackUrl.trim() || "<YOUR_HTTPS_CALLBACK_URL>"}`,
    ].join("\n");
  }, [apiBaseUrl, callbackUrl, integration]);

  const testCommand = useMemo(() => {
    if (!integration) return "";
    return `curl -H "${integration.connector.credentialHeader}: <YOUR_ERP_API_KEY>" \\\n  "${apiBaseUrl}${integration.connector.connectionTestPath}"`;
  }, [apiBaseUrl, integration]);

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-bold text-slate-500">
          <RefreshCcw className="animate-spin" size={18} /> Loading ERP integration…
        </div>
      </div>
    );
  }

  if (!integration) {
    return <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 font-semibold text-rose-700">{error || "ERP integration information is unavailable."}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900">
        <div className="grid gap-8 p-7 md:grid-cols-[1.4fr_0.6fr] md:p-9">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
              <PlugZap size={14} /> ERP Integration
            </div>
            <h2 className="max-w-3xl text-3xl font-black tracking-tight text-slate-950 dark:text-white md:text-4xl">
              Connect {integration.tenantName} to Signy
            </h2>
            <p className="mt-3 max-w-3xl text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">
              Configure the REST connector used by your ERP or middleware to create signing jobs, track status and receive completion callbacks.
            </p>
          </div>
          <div className="flex flex-col items-start justify-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-white/5">
            <StatusPill ok={integration.credential.configured && integration.credential.active}>
              {integration.credential.configured ? "Credential configured" : "Credential not issued"}
            </StatusPill>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              Tenant ERP keys are issued securely. Raw keys are never stored by Signy after generation.
            </p>
          </div>
        </div>
      </section>

      {(message || error) && (
        <div className={`rounded-2xl border px-5 py-4 text-sm font-bold ${error ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
          {error || message}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: <Server size={18} />, label: "API base URL", value: apiBaseUrl, copyValue: apiBaseUrl },
          { icon: <Link2 size={18} />, label: "Tenant slug", value: integration.tenantSlug, copyValue: integration.tenantSlug },
          { icon: <KeyRound size={18} />, label: "Credential", value: integration.credential.keyPrefix ? `${integration.credential.keyPrefix}…` : "Not issued", copyValue: "" },
          { icon: <Webhook size={18} />, label: "Last ERP use", value: formatDate(integration.credential.lastUsedAtUtc), copyValue: "" },
        ].map((item) => (
          <article key={item.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">{item.icon}</div>
            <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">{item.label}</p>
            <div className="mt-2 flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-sm font-black text-slate-900 dark:text-white">{item.value}</p>
              {item.copyValue && (
                <button onClick={() => void copy(item.label, item.copyValue)} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/10" title={`Copy ${item.label}`}>
                  {copied === item.label ? <CheckCircle2 size={15} /> : <Clipboard size={15} />}
                </button>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900 md:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-600">Connector configuration</p>
              <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">Values to enter in your ERP connector</h3>
            </div>
            <ShieldCheck className="text-emerald-600" size={24} />
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs font-black uppercase tracking-[0.1em] text-slate-500">API base URL</span>
              <div className="flex gap-2">
                <input readOnly value={apiBaseUrl} className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold dark:border-white/10 dark:bg-white/5" />
                <button onClick={() => void copy("base", apiBaseUrl)} className="rounded-2xl border border-slate-200 px-4 font-bold dark:border-white/10">Copy</button>
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-black uppercase tracking-[0.1em] text-slate-500">Tenant slug</span>
              <input readOnly value={integration.tenantSlug} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold dark:border-white/10 dark:bg-white/5" />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-black uppercase tracking-[0.1em] text-slate-500">Authentication header</span>
              <input readOnly value={integration.connector.credentialHeader} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm dark:border-white/10 dark:bg-white/5" />
            </label>

            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-white/10">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">Environment example</span>
                <button onClick={() => void copy("config", connectorConfig)} className="text-xs font-bold text-violet-300 hover:text-white">{copied === "config" ? "Copied" : "Copy config"}</button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap text-xs leading-6">{connectorConfig}</pre>
            </div>
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900 md:p-7">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-600">Credential verification</p>
          <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">Test the key before configuring your ERP</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Paste the tenant ERP key once to verify it. The value stays only in this browser page state and is not saved by the portal.</p>

          <div className="mt-5 space-y-3">
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="erp_••••••••••••••••••••"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-mono text-sm outline-none ring-violet-500 focus:ring-2 dark:border-white/10 dark:bg-white/5"
            />
            <button
              type="button"
              disabled={!apiKey.trim() || testing}
              onClick={() => void verifyCredential()}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-violet-600"
            >
              {testing ? <RefreshCcw className="animate-spin" size={16} /> : <PlugZap size={16} />}
              {testing ? "Verifying…" : "Verify ERP credential"}
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">Command-line check</p>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-6 text-slate-700 dark:text-slate-200">{testCommand}</pre>
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900 md:p-7">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-600">Completion callback</p>
          <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">Where Signy should notify your ERP</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">When a signing job reaches Completed, Failed or Cancelled, Signy can POST the terminal status to this HTTPS endpoint.</p>
          <input
            value={callbackUrl}
            onChange={(event) => setCallbackUrl(event.target.value)}
            placeholder="https://erp.example.com/signy/callback"
            className="mt-5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-violet-500 focus:ring-2 dark:border-white/10 dark:bg-white/5"
          />
          <button disabled={saving} onClick={() => void saveCallback()} className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-violet-700 px-5 py-3 text-sm font-black text-white disabled:opacity-50">
            {saving ? <RefreshCcw className="animate-spin" size={16} /> : <Webhook size={16} />}
            {saving ? "Saving…" : "Save callback"}
          </button>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900 md:p-7">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-600">Available API flows</p>
          <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">What your ERP connector can call</h3>
          <div className="mt-5 space-y-3">
            {[
              ["Dynamic form signing", `POST ${integration.connector.formJobsPath}`],
              ["PDF document signing", `POST ${integration.connector.pdfJobsPath}`],
              ["Credential check", `GET ${integration.connector.connectionTestPath}`],
              ["Status and result retrieval", "GET the job-specific status/submission endpoints returned by the integration contract"],
            ].map(([title, value]) => (
              <div key={title} className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                <p className="text-sm font-black text-slate-900 dark:text-white">{title}</p>
                <p className="mt-1 break-all font-mono text-xs leading-5 text-slate-500 dark:text-slate-400">{value}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="rounded-[2rem] border border-violet-200 bg-violet-50 p-6 text-violet-950 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-100">
        <h3 className="font-black">About ERP plug-ins</h3>
        <p className="mt-2 max-w-5xl text-sm leading-6">
          Signy currently exposes a vendor-neutral REST integration contract. If an organisation uses a vendor-specific plug-in for SAP, Microsoft Dynamics, Odoo or another ERP, that adapter must be installed/configured in that ERP and pointed at the values above. This portal does not claim to install vendor-specific software remotely.
        </p>
      </section>
    </div>
  );
}
