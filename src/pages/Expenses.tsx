import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  expense_date?: string;
}
const categories = ["Marketing", "Software", "Travel", "Utilities", "Operations", "Salaries"];

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Software");
  const [expenseDate, setExpenseDate] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [formError, setFormError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => { void loadExpenses(); }, []);

  async function getUserId() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadExpenses() {
    setLoading(true);
    try {
      const userId = await getUserId();
      const { data, error } = await supabase.from("expenses")
        .select("*").eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setExpenses((data as Expense[]) || []);
      setErrorMsg("");
    } catch (error) {
      console.error(error);
      setErrorMsg("Unable to load expenses. Please try again.");
    } finally { setLoading(false); }
  }

  async function addExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!description.trim() || !expenseDate || !categories.includes(category) ||
        !amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Enter a description, category, date and amount greater than zero.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const userId = await getUserId();
      const { error } = await supabase.from("expenses").insert([{
        description: description.trim(), amount: numericAmount,
        category, expense_date: expenseDate, user_id: userId,
      }]);
      if (error) throw error;
      const { error: activityError } = await supabase.from("activities").insert([{
        action: `Expense added: ${description.trim()}`, user_id: userId,
      }]);
      if (activityError) console.warn("Expense saved, but activity logging failed", activityError);
      setDescription(""); setAmount(""); setCategory("Software"); setExpenseDate("");
      setShowModal(false);
      await loadExpenses();
    } catch (error) {
      console.error(error);
      setFormError("Could not save the expense. Please try again.");
    } finally { setSaving(false); }
  }

  async function deleteExpense(expense: Expense) {
    if (!window.confirm(`Delete expense "${expense.description}"? This cannot be undone.`)) return;
    setDeletingId(expense.id);
    try {
      const userId = await getUserId();
      const { error } = await supabase.from("expenses").delete()
        .eq("id", expense.id).eq("user_id", userId);
      if (error) throw error;
      await loadExpenses();
    } catch (error) {
      console.error(error);
      setErrorMsg("Could not delete the expense. Please try again.");
    } finally { setDeletingId(null); }
  }

  const filteredExpenses = expenses.filter((expense) =>
    expense.description.toLowerCase().includes(searchTerm.trim().toLowerCase()) &&
    (categoryFilter === "All" || expense.category === categoryFilter)
  );
  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const filteredTotal = filteredExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const deleteButton = (expense: Expense) => (
    <button type="button" disabled={deletingId === expense.id}
      onClick={() => void deleteExpense(expense)}
      className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
      {deletingId === expense.id ? "Deleting..." : "Delete"}
    </button>
  );

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-4xl">Expenses</h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">Track and manage business spending.</p>
        </div>
        <button type="button" onClick={() => { setFormError(""); setShowModal(true); }}
          className="w-full rounded-xl bg-red-600 px-6 py-3 font-medium hover:bg-red-700 sm:w-auto">+ Add Expense</button>
      </header>

      <section aria-label="Expense summary" className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <p className="text-sm text-slate-400">Total Expenses (all records)</p>
          <p className="mt-2 break-words text-2xl font-bold text-red-400 sm:text-3xl">{formatCurrency(totalExpenses)}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <p className="text-sm text-slate-400">Filtered Expenses</p>
          <p className="mt-2 break-words text-2xl font-bold text-orange-300 sm:text-3xl">{formatCurrency(filteredTotal)}</p>
          <p className="mt-2 text-xs text-slate-400">{filteredExpenses.length} matching records</p>
        </div>
      </section>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input type="search" aria-label="Search expenses" placeholder="Search expenses..." value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white placeholder:text-slate-500" />
        <select aria-label="Filter expenses by category" value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white sm:w-52">
          <option value="All">All categories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      {errorMsg && <div role="alert" className="mb-5 rounded-xl border border-red-700 bg-red-950/60 p-4 text-red-200">
        {errorMsg} <button type="button" onClick={() => void loadExpenses()} className="ml-2 underline">Retry</button>
      </div>}
      {loading ? <p role="status" className="py-10 text-center text-slate-400">Loading expenses...</p> : (
        <>
          <section aria-label="Mobile expense cards" className="space-y-3 lg:hidden">
            {filteredExpenses.map((expense) => <article key={expense.id}
              className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
              <h2 className="break-words font-semibold">{expense.description}</h2>
              <dl className="my-4 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-400">Category</dt><dd className="break-words">{expense.category}</dd></div>
                <div><dt className="text-slate-400">Date</dt><dd>{expense.expense_date?.slice(0, 10) || "-"}</dd></div>
                <div className="col-span-2"><dt className="text-slate-400">Amount</dt>
                  <dd className="break-words text-xl font-bold text-red-300">{formatCurrency(Number(expense.amount))}</dd></div>
              </dl>
              {deleteButton(expense)}
            </article>)}
            {filteredExpenses.length === 0 && <p className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">No expenses found.</p>}
          </section>
          <section aria-label="Desktop expenses table" className="hidden min-w-0 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 p-4 lg:block">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-700 text-slate-400"><tr>
                { ["Description", "Category", "Date", "Amount", "Actions"].map((heading) =>
                  <th key={heading} scope="col" className="px-3 py-4 font-medium">{heading}</th>)}
              </tr></thead>
              <tbody>
                {filteredExpenses.map((expense) => <tr key={expense.id} className="border-b border-slate-800 last:border-0">
                  <td className="max-w-64 break-words px-3 py-4">{expense.description}</td>
                  <td className="px-3 py-4">{expense.category}</td>
                  <td className="whitespace-nowrap px-3 py-4">{expense.expense_date?.slice(0, 10) || "-"}</td>
                  <td className="whitespace-nowrap px-3 py-4">{formatCurrency(Number(expense.amount))}</td>
                  <td className="px-3 py-4">{deleteButton(expense)}</td>
                </tr>)}
                {filteredExpenses.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-400">No expenses found.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}

      {showModal && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="add-expense-title"
          className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-xl sm:p-6">
          <h2 id="add-expense-title" className="mb-4 text-xl font-bold">Add Expense</h2>
          <form onSubmit={(event) => void addExpense(event)} className="space-y-4">
            <label className="block text-sm">Description
              <input required value={description} onChange={(event) => setDescription(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
            </label>
            <label className="block text-sm">Category
              <select value={category} onChange={(event) => setCategory(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white">
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="block text-sm">Expense Date
              <input required type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
            </label>
            <label className="block text-sm">Amount
              <input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white" />
            </label>
            {formError && <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">{formError}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" disabled={saving} onClick={() => setShowModal(false)}
                className="rounded-xl bg-slate-700 px-5 py-3 hover:bg-slate-600">Cancel</button>
              <button type="submit" disabled={saving}
                className="rounded-xl bg-red-600 px-5 py-3 font-medium hover:bg-red-700 disabled:opacity-50">
                {saving ? "Saving..." : "Save Expense"}
              </button>
            </div>
          </form>
        </div>
      </div>}
    </main>
  );
}
