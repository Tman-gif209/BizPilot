import { useEffect, useState } from "react";
import { Users, FileText, Target, Plus, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";

type Activity = { id: number; action: string; created_at: string };
type Customer = { id: string; customer_name?: string; name?: string };
type Invoice = { id: string; invoice_number?: string; customer_name: string; status: string; amount: number; due_date?: string };
type Lead = { stage: string; value: number };
type Expense = { amount: number };
type DashboardData = {
  customers: number; revenue: number; expenses: number; profit: number;
  pipeline: number; paid: number; outstanding: number; overdue: number;
  activities: Activity[]; recentCustomers: Customer[]; recentInvoices: Invoice[];
};
const initial: DashboardData = { customers: 0, revenue: 0, expenses: 0, profit: 0, pipeline: 0, paid: 0, outstanding: 0, overdue: 0, activities: [], recentCustomers: [], recentInvoices: [] };
const sum = <T,>(items: T[], amount: (item: T) => number) => items.reduce((total, item) => total + (Number(amount(item)) || 0), 0);
const overdue = (invoice: Invoice) => invoice.status !== "Paid" && (invoice.status === "Overdue" || !!invoice.due_date && invoice.due_date.slice(0, 10) < new Date().toLocaleDateString("en-CA"));

export default function Dashboard() {
  const [fullName, setFullName] = useState("User");
  const [data, setData] = useState<DashboardData>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { void loadDashboard(); }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Please sign in again.");
      const id = auth.user.id;
      setFullName(String(auth.user.user_metadata?.full_name || "User"));
      const [customersResult, invoicesResult, expensesResult, leadsResult, activitiesResult, recentCustomersResult, recentInvoicesResult] = await Promise.all([
        supabase.from("customers").select("*").eq("user_id", id),
        supabase.from("invoices").select("*").eq("user_id", id),
        supabase.from("expenses").select("*").eq("user_id", id),
        supabase.from("leads").select("*").eq("user_id", id),
        supabase.from("activities").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(10),
        supabase.from("customers").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(5),
        supabase.from("invoices").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(5),
      ]);
      const results = [customersResult, invoicesResult, expensesResult, leadsResult, activitiesResult, recentCustomersResult, recentInvoicesResult];
      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
      const customers = (customersResult.data || []) as Customer[];
      const invoices = (invoicesResult.data || []) as Invoice[];
      const expenses = (expensesResult.data || []) as Expense[];
      const leads = (leadsResult.data || []) as Lead[];
      const revenue = sum(invoices, (invoice) => invoice.amount);
      const totalExpenses = sum(expenses, (expense) => expense.amount);
      setData({
        customers: customers.length, revenue, expenses: totalExpenses, profit: revenue - totalExpenses,
        pipeline: sum(leads.filter((lead) => lead.stage !== "Won" && lead.stage !== "Lost"), (lead) => lead.value),
        paid: sum(invoices.filter((invoice) => invoice.status === "Paid"), (invoice) => invoice.amount),
        outstanding: sum(invoices.filter((invoice) => invoice.status !== "Paid"), (invoice) => invoice.amount),
        overdue: sum(invoices.filter(overdue), (invoice) => invoice.amount),
        activities: (activitiesResult.data || []) as Activity[],
        recentCustomers: (recentCustomersResult.data || []) as Customer[],
        recentInvoices: (recentInvoicesResult.data || []) as Invoice[],
      });
    } catch (err) {
      console.error(err);
      setError("Unable to load dashboard data. Please try again.");
    } finally { setLoading(false); }
  }

  const stats = [
    { title: "Invoiced Revenue", value: formatCurrency(data.revenue), to: "/invoices", color: "text-emerald-400" },
    { title: "Profit Estimate", value: formatCurrency(data.profit), to: "/reports", color: "text-cyan-400" },
    { title: "Paid Revenue", value: formatCurrency(data.paid), to: "/invoices", color: "text-purple-400" },
    { title: "Outstanding", value: formatCurrency(data.outstanding), to: "/invoices", color: "text-orange-400" },
    { title: "Overdue", value: formatCurrency(data.overdue), to: "/invoices", color: "text-red-400" },
  ];
  const operations = [
    { title: "Customers", value: String(data.customers), to: "/customers" },
    { title: "Active Pipeline", value: formatCurrency(data.pipeline), to: "/leads" },
    { title: "Expenses", value: formatCurrency(data.expenses), to: "/expenses" },
  ];
  const quickActions = [
    { title: "Customers", to: "/customers", icon: Users },
    { title: "Invoices", to: "/invoices", icon: FileText },
    { title: "Leads", to: "/leads", icon: Target },
    { title: "Tasks", to: "/tasks", icon: Plus },
  ];
  const panel = "min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6";

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7 min-w-0 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-blue-950 p-5 sm:p-8">
        <h1 className="break-words text-2xl font-bold sm:text-3xl lg:text-4xl">Welcome back, {fullName} 👋</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Your customers, invoices, expenses and sales pipeline in one place.</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link to="/invoices" className="rounded-xl bg-blue-600 px-5 py-3 text-center font-medium hover:bg-blue-700">Create Invoice</Link>
          <Link to="/customers" className="rounded-xl bg-slate-800 px-5 py-3 text-center font-medium hover:bg-slate-700">Add Customer</Link>
        </div>
      </header>
      {error && <div role="alert" className="mb-6 rounded-xl border border-red-700 bg-red-950/60 p-4 text-red-200">{error} <button type="button" onClick={() => void loadDashboard()} className="ml-3 underline">Retry</button></div>}
      {loading ? <p role="status" className="py-12 text-center text-slate-400">Loading dashboard...</p> : (
        <>
          <section aria-label="Financial statistics" className="mb-7 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
            {stats.map((stat) => <Link key={stat.title} to={stat.to} className={`${panel} block transition-colors hover:border-slate-600`}>
              <p className="text-sm text-slate-400">{stat.title}</p>
              <p className={`mt-3 break-words text-2xl font-bold sm:text-3xl ${stat.color}`}>{stat.value}</p>
            </Link>)}
          </section>
          <section aria-label="Business operations" className="mb-7 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {operations.map((stat) => <Link key={stat.title} to={stat.to} className={`${panel} block hover:border-slate-600`}>
              <p className="text-sm text-slate-400">{stat.title}</p>
              <p className="mt-3 break-words text-2xl font-bold text-cyan-300">{stat.value}</p>
            </Link>)}
          </section>
          <div className="mb-7 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <section className={panel} aria-labelledby="quick-actions-title">
              <h2 id="quick-actions-title" className="mb-4 text-xl font-bold">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map(({ title, to, icon: Icon }) => <Link key={title} to={to} className="flex min-w-0 flex-col gap-3 rounded-xl bg-slate-800 p-4 hover:bg-slate-700">
                  <Icon aria-hidden="true" size={22} /><span className="break-words text-sm font-medium sm:text-base">{title}</span>
                </Link>)}
              </div>
            </section>
            <section className={panel} aria-labelledby="snapshot-title">
              <h2 id="snapshot-title" className="mb-4 text-xl font-bold">Business Snapshot</h2>
              <dl className="space-y-4">
                {[
                  ["Customers", String(data.customers)],
                  ["Active Pipeline", formatCurrency(data.pipeline)],
                  ["Invoiced Revenue", formatCurrency(data.revenue)],
                  ["Expenses", formatCurrency(data.expenses)],
                  ["Profit Estimate", formatCurrency(data.profit)],
                ].map(([label, value]) => <div key={label} className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3 last:border-0">
                  <dt className="text-sm text-slate-400">{label}</dt><dd className="max-w-full break-words text-right font-semibold">{value}</dd>
                </div>)}
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">Profit estimate = all invoiced amounts minus recorded expenses. It is not a cash-flow or accounting profit calculation.</p>
            </section>
          </div>
          <section className={`${panel} mb-7`} aria-labelledby="activity-title">
            <h2 id="activity-title" className="mb-4 flex items-center gap-2 text-xl font-bold"><TrendingUp aria-hidden="true" /> Recent Activity</h2>
            {data.activities.length === 0 ? <p className="py-8 text-center text-slate-400">No recent activity yet.</p> :
              <ul className="space-y-3">{data.activities.map((activity) => <li key={activity.id} className="min-w-0 rounded-xl bg-slate-800 p-4">
                <p className="break-words font-medium">{activity.action}</p>
                <time className="mt-1 block text-xs text-slate-400" dateTime={activity.created_at}>{new Date(activity.created_at).toLocaleString()}</time>
              </li>)}</ul>}
          </section>
          <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <section className={panel} aria-labelledby="recent-customers-title">
              <h2 id="recent-customers-title" className="mb-4 text-xl font-bold">Recent Customers</h2>
              {data.recentCustomers.length === 0 ? <p className="text-slate-400">No customers yet.</p> :
                <ul className="divide-y divide-slate-800">{data.recentCustomers.map((customer) => <li key={customer.id} className="break-words py-3">{customer.customer_name || customer.name || "Unnamed customer"}</li>)}</ul>}
            </section>
            <section className={panel} aria-labelledby="recent-invoices-title">
              <h2 id="recent-invoices-title" className="mb-4 text-xl font-bold">Recent Invoices</h2>
              {data.recentInvoices.length === 0 ? <p className="text-slate-400">No invoices yet.</p> :
                <ul className="divide-y divide-slate-800">{data.recentInvoices.map((invoice) => <li key={invoice.id} className="flex flex-wrap justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="break-all font-medium">{invoice.invoice_number || invoice.id}</p><p className="break-words text-sm text-slate-400">{invoice.customer_name}</p></div>
                  <span className={`text-sm font-medium ${invoice.status === "Paid" ? "text-green-400" : overdue(invoice) ? "text-red-400" : "text-orange-400"}`}>{invoice.status === "Paid" ? "Paid" : overdue(invoice) ? "Overdue" : invoice.status}</span>
                </li>)}</ul>}
            </section>
          </div>
          <footer className="py-8 text-center text-xs text-slate-500">BizPilot • Empowering Small Businesses</footer>
        </>
      )}
    </main>
  );
}
