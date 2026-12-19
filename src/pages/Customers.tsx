import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "../services/supabase";

type Customer = {
  id: number;
  name: string;
  email: string;
  status: string;
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const busyRef = useRef(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      setErrorMessage("Please sign in to view customers.");
      setCustomers([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("customers")
      .select("id, name, email, status")
      .eq("user_id", user.id)
      .order("id", { ascending: false });
    if (error) {
      setErrorMessage("Unable to load customers. Please refresh and try again.");
      console.error(error);
    } else {
      setCustomers((data ?? []) as Customer[]);
      setErrorMessage("");
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadCustomers(); }, [loadCustomers]);

  function closeEditor() {
    if (busyRef.current) return;
    setShowModal(false);
    setEditingCustomer(null);
    setName("");
    setEmail("");
    setErrorMessage("");
  }

  function openEditor(customer?: Customer) {
    setEditingCustomer(customer ?? null);
    setName(customer?.name ?? "");
    setEmail(customer?.email ?? "");
    setErrorMessage("");
    setShowModal(true);
  }

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Enter a customer name and valid email address.");
      return;
    }
    busyRef.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in again.");

      // Case-insensitive duplicate check, scoped to the signed-in user.
      const { data: matches, error: lookupError } = await supabase
        .from("customers")
        .select("id, email")
        .eq("user_id", user.id)
        .ilike("email", cleanEmail);
      if (lookupError) throw lookupError;
      const duplicate = (matches ?? []).some((row) => row.id !== editingCustomer?.id);
      if (duplicate) {
        setErrorMessage("A customer with this email already exists. Edit that customer instead.");
        return;
      }

      if (editingCustomer) {
        const { error } = await supabase.from("customers")
          .update({ name: cleanName, email: cleanEmail })
          .eq("id", editingCustomer.id).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("customers").insert({
          name: cleanName, email: cleanEmail, status: "Active", user_id: user.id,
        });
        if (error) throw error;
        // Activity logging is secondary: a log failure must not cause a second customer insert.
        const { error: activityError } = await supabase.from("activities").insert({
          action: `Customer created: ${cleanName}`, user_id: user.id,
        });
        if (activityError) console.error("Customer saved; activity log failed:", activityError);
      }
      setShowModal(false);
      setEditingCustomer(null);
      setName("");
      setEmail("");
      await loadCustomers();
    } catch (error) {
      console.error(error);
      setErrorMessage("Unable to save customer. Please try again.");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function deleteCustomer(id: number) {
    if (!window.confirm("Delete this customer? This cannot be undone.")) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setErrorMessage("Please sign in again."); return; }
    const { error } = await supabase.from("customers")
      .delete().eq("id", id).eq("user_id", user.id);
    if (error) { console.error(error); setErrorMessage("Could not delete customer."); return; }
    await loadCustomers();
  }

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.email}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const activeCount = customers.filter((customer) => customer.status === "Active").length;
  const statusClass = (status: string) => status === "Active"
    ? "bg-emerald-500/15 text-emerald-300"
    : "bg-amber-500/15 text-amber-300";

  function Actions({ customer }: { customer: Customer }) {
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setViewingCustomer(customer)} className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-medium hover:bg-slate-600">View</button>
        <button type="button" onClick={() => openEditor(customer)} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium hover:bg-blue-500">Edit</button>
        <button type="button" onClick={() => void deleteCustomer(customer.id)} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium hover:bg-red-500">Delete</button>
      </div>
    );
  }

  return (
    <main className="min-w-0 w-full max-w-full bg-slate-950 text-white px-3 py-5 sm:px-6 md:p-10">
      <header className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-4xl">Customers</h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">Manage and grow your customer relationships.</p>
        </div>
        <button type="button" onClick={() => openEditor()} className="w-full rounded-xl bg-green-600 px-5 py-3 font-semibold hover:bg-green-500 sm:w-auto">+ Add Customer</button>
      </header>

      <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:rounded-3xl sm:p-6">
        <label htmlFor="customer-search" className="mb-2 block text-sm text-slate-300">Search customers</label>
        <input id="customer-search" type="search" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)}
          className="mb-6 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base text-white outline-offset-2" />
        <div className="mb-7 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "Total Customers", value: customers.length, colour: "text-white" },
            { label: "Active Customers", value: activeCount, colour: "text-cyan-400" },
            { label: "Search Results", value: filteredCustomers.length, colour: "text-purple-400" },
          ].map((item) => (
            <div key={item.label} className="min-w-0 rounded-2xl border border-slate-700 p-4 sm:p-5">
              <p className="text-sm text-slate-400">{item.label}</p>
              <p className={`mt-2 text-3xl font-bold ${item.colour}`}>{item.value}</p>
            </div>
          ))}
        </div>
        {!showModal && errorMessage && <p role="alert" className="mb-4 rounded-lg bg-red-900/50 p-3 text-red-200">{errorMessage}</p>}
        {loading ? <p className="py-8 text-center">Loading customers...</p> : filteredCustomers.length === 0 ? (
          <p className="py-8 text-center text-slate-400">No customers found.</p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {filteredCustomers.map((customer) => (
                <article key={customer.id} className="min-w-0 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
                  <h2 className="break-words text-lg font-semibold">{customer.name}</h2>
                  <p className="mt-1 break-all text-sm text-slate-300">{customer.email}</p>
                  <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs ${statusClass(customer.status)}`}>{customer.status}</span>
                  <div className="mt-4"><Actions customer={customer} /></div>
                </article>
              ))}
            </div>
            <div className="hidden max-w-full overflow-x-auto md:block">
              <table className="w-full min-w-[650px] text-left">
                <thead><tr className="border-b border-slate-700 text-sm text-slate-300"><th scope="col" className="p-3">Name</th><th scope="col" className="p-3">Email</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Actions</th></tr></thead>
                <tbody>{filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-3 font-medium">{customer.name}</td><td className="max-w-64 break-all p-3">{customer.email}</td>
                    <td className="p-3"><span className={`rounded-full px-3 py-1 text-sm ${statusClass(customer.status)}`}>{customer.status}</span></td>
                    <td className="p-3"><Actions customer={customer} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {viewingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" onClick={() => setViewingCustomer(null)}>
          <section role="dialog" aria-modal="true" aria-label="Customer details" onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5">
            <h2 className="mb-4 text-2xl font-bold">Customer details</h2>
            <p className="break-words font-semibold">{viewingCustomer.name}</p>
            <p className="mt-2 break-all text-slate-300">{viewingCustomer.email}</p>
            <p className="mt-2 text-slate-300">Status: {viewingCustomer.status}</p>
            <button type="button" onClick={() => setViewingCustomer(null)} className="mt-6 w-full rounded-xl bg-slate-700 px-4 py-3">Close</button>
          </section>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
          <section role="dialog" aria-modal="true" aria-label={editingCustomer ? "Edit customer" : "Add customer"} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6">
            <h2 className="mb-5 text-2xl font-bold">{editingCustomer ? "Edit Customer" : "Add Customer"}</h2>
            <form onSubmit={(event) => void saveCustomer(event)}>
              <label htmlFor="customer-name" className="mb-1 block text-sm">Name</label>
              <input id="customer-name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="mb-4 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base" />
              <label htmlFor="customer-email" className="mb-1 block text-sm">Email</label>
              <input id="customer-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base" />
              {errorMessage && <p role="alert" className="mb-4 rounded-lg bg-red-900/50 p-3 text-sm text-red-200">{errorMessage}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" disabled={saving} onClick={closeEditor} className="rounded-xl bg-slate-700 px-4 py-3 disabled:opacity-60">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-4 py-3 font-semibold disabled:opacity-60">{saving ? "Saving..." : editingCustomer ? "Update" : "Save"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
