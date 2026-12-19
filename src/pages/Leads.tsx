import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";

interface Lead {
  id: number;
  name: string;
  email: string;
  company: string;
  value: number;
  stage: string;
  converted: boolean;
}

const stages = ["New Lead", "Contacted", "Qualified", "Proposal Sent", "Won"] as const;

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [value, setValue] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    void loadLeads();
  }, []);

  async function getUserId() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadLeads() {
    setLoading(true);
    setErrorMsg("");
    try {
      const userId = await getUserId();
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("user_id", userId);
      if (error) throw error;
      setLeads((data as Lead[]) || []);
    } catch (error) {
      console.error(error);
      setErrorMsg("Unable to load leads. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function addLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = company.trim();
    const numericValue = Number(value);
    if (!trimmedName || !trimmedCompany || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("Enter a name, company and valid email address.");
      return;
    }
    if (!value.trim() || !Number.isFinite(numericValue) || numericValue < 0) {
      setErrorMsg("Enter a valid potential value of zero or more.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const userId = await getUserId();
      const { error } = await supabase.from("leads").insert([{
        name: trimmedName,
        email: trimmedEmail,
        company: trimmedCompany,
        value: numericValue,
        stage: "New Lead",
        converted: false,
        user_id: userId,
      }]);
      if (error) throw error;
      setName("");
      setEmail("");
      setCompany("");
      setValue("");
      setShowModal(false);
      await loadLeads();
    } catch (error) {
      console.error(error);
      setErrorMsg("Failed to add lead. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function moveLead(id: number, stage: string) {
    setBusyId(id);
    setErrorMsg("");
    try {
      const userId = await getUserId();
      const { error } = await supabase.from("leads")
        .update({ stage }).eq("id", id).eq("user_id", userId);
      if (error) throw error;
      await loadLeads();
    } catch (error) {
      console.error(error);
      setErrorMsg("Failed to update lead stage.");
    } finally {
      setBusyId(null);
    }
  }

  async function convertToCustomer(lead: Lead) {
    if (lead.converted) return;
    setBusyId(lead.id);
    setErrorMsg("");
    try {
      const userId = await getUserId();
      const { data: existingCustomer, error: lookupError } = await supabase
        .from("customers")
        .select("id")
        .eq("user_id", userId)
        .ilike("email", lead.email.trim())
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (existingCustomer) {
        setErrorMsg("A customer with this email already exists.");
        return;
      }
      // Keep the existing customers insert fields used by the original page.
      const { error: insertError } = await supabase.from("customers").insert([{
        name: lead.name,
        email: lead.email,
        status: "Active",
        user_id: userId,
      }]);
      if (insertError) throw insertError;
      const { error: updateError } = await supabase.from("leads")
        .update({ converted: true }).eq("id", lead.id).eq("user_id", userId);
      if (updateError) throw updateError;
      const { error: activityError } = await supabase.from("activities").insert([{
        action: `Lead converted: ${lead.name}`,
        user_id: userId,
      }]);
      if (activityError) console.warn("Activity logging failed", activityError);
      await loadLeads();
    } catch (error) {
      console.error(error);
      setErrorMsg("Conversion could not be completed. Check the customer list before retrying.");
    } finally {
      setBusyId(null);
    }
  }

  const wonCount = leads.filter((lead) => lead.stage === "Won").length;
  const pipelineValue = leads
    .filter((lead) => lead.stage !== "Won" && lead.stage !== "Lost")
    .reduce((sum, lead) => sum + Number(lead.value || 0), 0);

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-3xl">Leads Pipeline</h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">Track and convert prospects into customers.</p>
        </div>
        <button type="button" onClick={() => { setErrorMsg(""); setShowModal(true); }}
          className="w-full rounded-xl bg-blue-600 px-6 py-3 font-medium hover:bg-blue-700 sm:w-auto">
          + Add Lead
        </button>
      </header>

      {errorMsg && <div role="alert" className="mb-5 rounded-xl border border-red-700 bg-red-950/60 p-4 text-sm text-red-200">{errorMsg}</div>}

      <section aria-label="Lead statistics" className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Total Leads</p>
          <p className="mt-2 text-3xl font-bold">{leads.length}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Won Deals</p>
          <p className="mt-2 text-3xl font-bold text-green-400">{wonCount}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Active Pipeline Value</p>
          <p className="mt-2 break-words text-2xl font-bold text-cyan-400 sm:text-3xl">{formatCurrency(pipelineValue)}</p>
        </div>
      </section>

      {loading ? (
        <p role="status" className="py-10 text-center text-slate-400">Loading leads...</p>
      ) : (
        <section aria-label="Sales pipeline" className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-5">
          {stages.map((stage) => {
            const stageLeads = leads.filter((lead) => lead.stage === stage);
            return (
              <div key={stage} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="font-semibold">{stage}</h2>
                  <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">{stageLeads.length}</span>
                </div>
                {stageLeads.length === 0 && <p className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-sm text-slate-500">No leads</p>}
                <div className="space-y-3">
                  {stageLeads.map((lead) => (
                    <article key={lead.id} className="min-w-0 rounded-xl bg-slate-800 p-4">
                      <h3 className="break-words font-semibold">{lead.name}</h3>
                      <p className="mt-1 break-words text-sm text-slate-300">{lead.company}</p>
                      <p className="mt-1 break-all text-sm text-slate-400">{lead.email}</p>
                      <p className="mt-3 break-words font-semibold text-cyan-300">{formatCurrency(Number(lead.value || 0))}</p>
                      <label htmlFor={`stage-${lead.id}`} className="mt-3 block text-xs text-slate-400">Pipeline stage</label>
                      <select id={`stage-${lead.id}`} value={lead.stage} disabled={busyId === lead.id}
                        onChange={(event) => void moveLead(lead.id, event.target.value)}
                        className="mt-1 w-full min-w-0 rounded-lg border border-slate-600 bg-slate-900 p-2.5 text-sm text-white disabled:opacity-50">
                        {stages.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                      {lead.stage === "Won" && !lead.converted && (
                        <button type="button" disabled={busyId === lead.id} onClick={() => void convertToCustomer(lead)}
                          className="mt-3 w-full rounded-lg bg-green-600 px-3 py-2.5 text-sm font-medium hover:bg-green-700 disabled:opacity-50">
                          {busyId === lead.id ? "Working..." : "Convert to Customer"}
                        </button>
                      )}
                      {lead.converted && <p className="mt-3 rounded-lg bg-green-900/40 p-2 text-center text-sm text-green-300">✓ Converted</p>}
                    </article>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="add-lead-title" className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-white shadow-xl sm:p-6">
            <h2 id="add-lead-title" className="mb-4 text-xl font-bold">Add Lead</h2>
            <form onSubmit={(event) => void addLead(event)} className="space-y-3">
              <label className="block text-sm">Lead Name
                <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white" />
              </label>
              <label className="block text-sm">Email Address
                <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white" />
              </label>
              <label className="block text-sm">Company
                <input required value={company} onChange={(event) => setCompany(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white" />
              </label>
              <label className="block text-sm">Potential Value
                <input required type="number" min="0" step="0.01" value={value} onChange={(event) => setValue(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white" />
              </label>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" disabled={saving} onClick={() => { setShowModal(false); setErrorMsg(""); }} className="rounded-lg bg-slate-700 px-5 py-3 hover:bg-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-700 disabled:opacity-50">{saving ? "Saving..." : "Save Lead"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
