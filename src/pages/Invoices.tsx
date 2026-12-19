import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";
import { generateInvoicePdf } from "../utils/generateInvoicePDF";

type Status = "Draft" | "Sent" | "Paid" | "Overdue";
interface Invoice {
  id: string;
  invoice_number?: string;
  customer_name: string;
  amount: number;
  subtotal?: number;
  vat_rate?: number;
  vat_amount?: number;
  total_amount?: number;
  status: string;
  due_date?: string;
}
interface CompanySettings {
  company_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  vat_number?: string;
  logo_url?: string;
  invoice_prefix?: string;
}
const statuses: Status[] = ["Draft", "Sent", "Paid", "Overdue"];
const money = (value: unknown) => formatCurrency(Number(value) || 0);
const invoiceTotal = (invoice: Invoice) => Number(invoice.total_amount ?? invoice.amount ?? 0);
// Compare calendar dates rather than UTC timestamps to avoid marking invoices overdue early.
function effectiveStatus(invoice: Invoice): Status {
  if (invoice.status === "Paid") return "Paid";
  if (invoice.due_date && invoice.due_date.slice(0, 10) < new Date().toLocaleDateString("en-CA")) return "Overdue";
  return statuses.includes(invoice.status as Status) ? invoice.status as Status : "Draft";
}

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [modalError, setModalError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => { void loadInvoices(); }, []);

  async function userId() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadInvoices() {
    setLoading(true);
    try {
      const id = await userId();
      const [invoiceResult, settingsResult] = await Promise.all([
        supabase.from("invoices").select("*").eq("user_id", id).order("created_at", { ascending: false }),
        supabase.from("company_settings").select("*").eq("user_id", id).maybeSingle(),
      ]);
      if (invoiceResult.error) throw invoiceResult.error;
      setInvoices((invoiceResult.data as Invoice[]) || []);
      if (settingsResult.error) console.warn("Company settings unavailable", settingsResult.error);
      setCompanySettings((settingsResult.data as CompanySettings) || null);
      setErrorMsg("");
    } catch (error) {
      console.error(error);
      setErrorMsg("Unable to load invoices. Please refresh and try again.");
    } finally { setLoading(false); }
  }

  async function addInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subtotal = Number(amount);
    if (!customerName.trim() || !dueDate || !amount.trim() || !Number.isFinite(subtotal) || subtotal <= 0) {
      setModalError("Enter a customer, positive amount and due date.");
      return;
    }
    setSaving(true);
    setModalError("");
    try {
      const id = await userId();
      const vatRate = 15; // Preserves the original app's VAT behavior.
      const vatAmount = Math.round(subtotal * (vatRate / 100) * 100) / 100;
      const totalAmount = Math.round((subtotal + vatAmount) * 100) / 100;
      const prefix = companySettings?.invoice_prefix || "INV";
      const invoiceNumber = `${prefix}-${Date.now()}`;
      const { error } = await supabase.from("invoices").insert([{
        invoice_number: invoiceNumber,
        customer_name: customerName.trim(),
        subtotal,
        vat_rate: vatRate,
        vat_amount: vatAmount,
        total_amount: totalAmount,
        amount: totalAmount,
        status: "Draft",
        due_date: dueDate,
        user_id: id,
      }]);
      if (error) throw error;
      const activity = await supabase.from("activities").insert([{
        action: `Invoice created for ${customerName.trim()}`,
        user_id: id,
      }]);
      if (activity.error) console.warn("Activity log failed", activity.error);
      setCustomerName(""); setAmount(""); setDueDate(""); setShowModal(false);
      await loadInvoices();
    } catch (error) {
      console.error(error);
      setModalError("Failed to create invoice. Please try again.");
    } finally { setSaving(false); }
  }

  async function updateStatus(invoice: Invoice, status: Status) {
    setBusyId(invoice.id);
    try {
      const id = await userId();
      const { error } = await supabase.from("invoices").update({ status })
        .eq("id", invoice.id).eq("user_id", id);
      if (error) throw error;
      await loadInvoices();
    } catch (error) {
      console.error(error);
      setErrorMsg("Could not update invoice status.");
    } finally { setBusyId(null); }
  }

  async function deleteInvoice(invoice: Invoice) {
    if (!window.confirm(`Delete invoice ${invoice.invoice_number || invoice.id}? This cannot be undone.`)) return;
    setBusyId(invoice.id);
    try {
      const id = await userId();
      const { error } = await supabase.from("invoices").delete()
        .eq("id", invoice.id).eq("user_id", id);
      if (error) throw error;
      await loadInvoices();
    } catch (error) {
      console.error(error);
      setErrorMsg("Could not delete invoice.");
    } finally { setBusyId(null); }
  }

  async function downloadPdf(invoice: Invoice) {
    setBusyId(invoice.id);
    try {
      await generateInvoicePdf({
        invoiceNumber: invoice.invoice_number || invoice.id,
        customerName: invoice.customer_name,
        amount: Number(invoice.amount),
        subtotal: Number(invoice.subtotal ?? invoice.amount ?? 0),
        vatAmount: Number(invoice.vat_amount ?? 0),
        status: effectiveStatus(invoice),
        createdAt: invoice.due_date || new Date().toISOString(),
        companyName: companySettings?.company_name,
        companyEmail: companySettings?.email,
        companyPhone: companySettings?.phone,
        companyAddress: companySettings?.address,
        vatNumber: companySettings?.vat_number,
        logoUrl: companySettings?.logo_url,
      });
    } catch (error) {
      console.error(error);
      setErrorMsg("PDF generation failed. Please try again.");
    } finally { setBusyId(null); }
  }

  const filtered = invoices.filter((invoice) => {
    const search = searchTerm.trim().toLowerCase();
    return (invoice.customer_name.toLowerCase().includes(search) ||
      (invoice.invoice_number || "").toLowerCase().includes(search)) &&
      (statusFilter === "All" || effectiveStatus(invoice) === statusFilter);
  });
  const paidRevenue = invoices.filter((i) => i.status === "Paid")
    .reduce((sum, i) => sum + invoiceTotal(i), 0);
  const pending = invoices.filter((i) => i.status !== "Paid").length;

  function actionControls(invoice: Invoice) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busyId === invoice.id} onClick={() => void downloadPdf(invoice)}
          className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50">PDF</button>
        {invoice.status !== "Paid" && (
          <button type="button" disabled={busyId === invoice.id} onClick={() => void updateStatus(invoice, "Paid")}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50">Mark Paid</button>
        )}
        <button type="button" disabled={busyId === invoice.id} onClick={() => void deleteInvoice(invoice)}
          className="rounded-lg bg-red-700 px-3 py-2 text-sm font-medium hover:bg-red-800 disabled:opacity-50">Delete</button>
      </div>
    );
  }

  function statusSelect(invoice: Invoice) {
    return (
      <select aria-label={`Status for invoice ${invoice.invoice_number || invoice.id}`}
        value={invoice.status} disabled={busyId === invoice.id}
        onChange={(event) => void updateStatus(invoice, event.target.value as Status)}
        className="w-full min-w-0 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-white disabled:opacity-50">
        {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-4xl">Invoices</h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">Create, manage and track customer invoices.</p>
        </div>
        <button type="button" onClick={() => { setModalError(""); setShowModal(true); }}
          className="w-full rounded-xl bg-blue-600 px-6 py-3 font-medium hover:bg-blue-700 sm:w-auto">+ New Invoice</button>
      </header>

      <section aria-label="Invoice statistics" className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { title: "Paid Revenue", value: money(paidRevenue), color: "text-green-400" },
          { title: "Unpaid Invoices", value: String(pending), color: "text-orange-400" },
          { title: "Total Invoices", value: String(invoices.length), color: "text-cyan-400" },
        ].map((stat) => (
          <div key={stat.title} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">{stat.title}</p>
            <p className={`mt-2 break-words text-2xl font-bold sm:text-3xl ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </section>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input aria-label="Search invoices" type="search" placeholder="Search customer or invoice number..."
          value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white placeholder:text-slate-500" />
        <select aria-label="Filter invoices by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white sm:w-44">
          <option value="All">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      </div>

      {errorMsg && <p role="alert" className="mb-5 rounded-xl border border-red-700 bg-red-950/60 p-4 text-red-200">{errorMsg}</p>}
      {loading ? <p role="status" className="py-10 text-center text-slate-400">Loading invoices...</p> : (
        <>
          {/* Phone/tablet: touch-friendly cards */}
          <section aria-label="Invoice cards" className="space-y-4 lg:hidden">
            {filtered.map((invoice) => (
              <article key={invoice.id} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-all font-bold">{invoice.invoice_number || invoice.id}</h2>
                    <p className="mt-1 break-words text-slate-300">{invoice.customer_name}</p>
                  </div>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-cyan-300">{effectiveStatus(invoice)}</span>
                </div>
                <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-slate-400">Subtotal</dt><dd className="break-words">{money(invoice.subtotal ?? invoice.amount)}</dd></div>
                  <div><dt className="text-slate-400">VAT</dt><dd className="break-words">{money(invoice.vat_amount)}</dd></div>
                  <div><dt className="text-slate-400">Total</dt><dd className="break-words font-bold text-green-400">{money(invoiceTotal(invoice))}</dd></div>
                  <div><dt className="text-slate-400">Due date</dt><dd>{invoice.due_date?.slice(0, 10) || "Not set"}</dd></div>
                </dl>
                <label className="mb-2 block text-xs text-slate-400">Change status</label>
                <div className="mb-4">{statusSelect(invoice)}</div>
                {actionControls(invoice)}
              </article>
            ))}
            {filtered.length === 0 && <p className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">No invoices found.</p>}
          </section>
          {/* Laptop/desktop: aligned table */}
          <section aria-label="Invoice table" className="hidden min-w-0 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 p-4 lg:block">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b border-slate-700 text-slate-400">
                <tr>{["Invoice #", "Customer", "Subtotal", "VAT", "Total", "Due date", "Status", "Actions"].map((title) =>
                  <th key={title} scope="col" className="px-3 py-4 font-medium">{title}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-slate-800 align-middle last:border-0">
                    <td className="max-w-36 break-all px-3 py-4">{invoice.invoice_number || invoice.id}</td>
                    <td className="max-w-40 break-words px-3 py-4">{invoice.customer_name}</td>
                    <td className="whitespace-nowrap px-3 py-4">{money(invoice.subtotal ?? invoice.amount)}</td>
                    <td className="whitespace-nowrap px-3 py-4">{money(invoice.vat_amount)}</td>
                    <td className="whitespace-nowrap px-3 py-4 font-semibold">{money(invoiceTotal(invoice))}</td>
                    <td className="whitespace-nowrap px-3 py-4">{invoice.due_date?.slice(0, 10) || "-"}</td>
                    <td className="min-w-36 px-3 py-4">{statusSelect(invoice)}</td>
                    <td className="min-w-56 px-3 py-4">{actionControls(invoice)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-slate-400">No invoices found.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="new-invoice-title" className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-xl sm:p-6">
            <h2 id="new-invoice-title" className="mb-4 text-xl font-bold">New Invoice</h2>
            <form onSubmit={(event) => void addInvoice(event)} className="space-y-4">
              <label className="block text-sm">Customer Name
                <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
              </label>
              <label className="block text-sm">Subtotal (before VAT)
                <input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
              </label>
              <p className="text-xs text-slate-400">VAT is calculated at 15%, as in your existing invoice code.</p>
              <label className="block text-sm">Due Date
                <input required type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
              </label>
              {modalError && <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">{modalError}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" disabled={saving} onClick={() => setShowModal(false)}
                  className="rounded-xl bg-slate-700 px-5 py-3 hover:bg-slate-600">Cancel</button>
                <button type="submit" disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-3 font-medium hover:bg-blue-700 disabled:opacity-50">{saving ? "Saving..." : "Save Invoice"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
           