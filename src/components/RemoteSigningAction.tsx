import { useState } from "react";
import { CheckCircle2, ClipboardCopy, Link2, Mail, X } from "lucide-react";
import { createRemoteSigningInvitation } from "../api/remoteSigningClient";
import type { CreateRemoteSigningInvitationResponse } from "../api/remoteSigningTypes";
import { useAuth } from "../auth/AuthContext";

export default function RemoteSigningAction({
  jobId,
  isTerminal,
}: {
  jobId: string;
  isTerminal: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [expiresInMinutes, setExpiresInMinutes] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [invitation, setInvitation] = useState<CreateRemoteSigningInvitationResponse | null>(null);

  if (user?.role !== "Admin" || isTerminal) return null;

  function reset() {
    setOpen(false);
    setRecipientEmail("");
    setExpiresInMinutes(60);
    setBusy(false);
    setError("");
    setCopied(false);
    setInvitation(null);
  }

  async function createInvitation() {
    const email = recipientEmail.trim();
    if (!email) {
      setError("Enter the customer's email address.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      setCopied(false);
      const created = await createRemoteSigningInvitation(jobId, email, expiresInMinutes);
      if (!created.signingUrl) {
        throw new Error("The server created the invitation but did not return a customer signing link.");
      }
      setInvitation(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the remote signing invitation.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!invitation?.signingUrl) return;
    try {
      await navigator.clipboard.writeText(invitation.signingUrl);
      setCopied(true);
      setError("");
    } catch {
      setError("The browser could not copy the link. Try again from a browser that allows clipboard access.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (open) reset();
          else setOpen(true);
        }}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-white px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 disabled:opacity-50"
      >
        {open ? <X size={16} /> : <Mail size={16} />}
        {open ? "Close Remote Signing" : "Remote Signing"}
      </button>

      {open && (
        <div className="basis-full rounded-3xl border border-slate-300 bg-slate-50 p-5 text-slate-900">
          {!invitation ? (
            <>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm">
                  <Link2 size={19} />
                </div>
                <div>
                  <h3 className="font-black text-slate-950">Create a customer signing link</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    The invitation is bound to this email address. The customer must enter the same address before an OTP can be sent.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-[1fr_220px]">
                <div>
                  <label htmlFor="remote-recipient-email" className="mb-2 block text-sm font-bold text-slate-800">
                    Customer email
                  </label>
                  <input
                    id="remote-recipient-email"
                    type="email"
                    value={recipientEmail}
                    onChange={(event) => setRecipientEmail(event.target.value)}
                    disabled={busy}
                    autoComplete="off"
                    placeholder="customer@example.com"
                    className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none ring-emerald-200 transition focus:border-emerald-400 focus:ring-4 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label htmlFor="remote-expiry" className="mb-2 block text-sm font-bold text-slate-800">
                    Link expires after
                  </label>
                  <select
                    id="remote-expiry"
                    value={expiresInMinutes}
                    onChange={(event) => setExpiresInMinutes(Number(event.target.value))}
                    disabled={busy}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none ring-emerald-200 transition focus:border-emerald-400 focus:ring-4 disabled:opacity-50"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={240}>4 hours</option>
                    <option value={1440}>1 day</option>
                    <option value={10080}>7 days</option>
                  </select>
                </div>
              </div>

              {error && <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">{error}</p>}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={createInvitation}
                  disabled={busy || !recipientEmail.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-black text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mail size={16} />
                  {busy ? "Creating..." : "Create Remote Link"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={22} />
                <div>
                  <h3 className="font-black text-slate-950">Remote signing link created</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Recipient: <strong>{invitation.recipientHint}</strong> · Expires {new Date(invitation.expiresAtUtc).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                This is a one-time customer link. Send it only to the intended customer. The full token is intentionally not displayed on this page.
              </div>

              {error && <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">{error}</p>}

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:bg-slate-800"
                >
                  {copied ? <CheckCircle2 size={16} /> : <ClipboardCopy size={16} />}
                  {copied ? "Link Copied" : "Copy Customer Link"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvitation(null);
                    setRecipientEmail("");
                    setCopied(false);
                    setError("");
                  }}
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  Create Another Invitation
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
