import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";
import { generateReportPdf } from "../utils/generateReportPDF";
import {
  ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis,
  Tooltip, BarChart, Bar, PieChart, Pie, Cell, Legend, LabelList,
} from "recharts";

type Invoice = { amount: number; status: string; created_at?: string };
type Expense = { amount: number; category?: string; expense_date?: string; created_at?: string };
type Lead = { stage?: string; status?: string; value?: number };
type Customer = { created_at?: string };
type Point = { month: string; revenue: number; expenses: number; profit: number };
type Slice = { name: string; value: number };
type StagePoint = { stage: string; value: number; count: number };
type GrowthPoint = { month: string; customers: number };
type ReportData = {
  monthly: Point[]; growth: GrowthPoint[]; stages: StagePoint[];
  statuses: Slice[]; categories: Slice[];
  monthlyRevenue: number; monthlyExpenses: number; profit: number;
  pipeline: number; openLeads: number; conversion: number; newCustomers: number;
};
const empty: ReportData = {
  monthly: [], growth: [], stages: [], statuses: [], categories: [],
  monthlyRevenue: 0, monthlyExpenses: 0, profit: 0,
  pipeline: 0, openLeads: 0, conversion: 0, newCustomers: 0,
};
const STAGES = ["New Lead", "Contacted", "Qualified", "Proposal Sent", "Won", "Lost"];
const COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#f472b6"];
const valueOf = (value: unknown) => Number(value) || 0;
const monthKey = (value?: string) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};
const currentMonthKey = () => monthKey(new Date().toISOString()) || "";
const shortMoney = (value: number) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}m` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(Math.round(value));
const pieCountLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, percent }: any) => {
  if (!value || !percent || percent < 0.055) return null;
  const angle = -Number(midAngle) * Math.PI / 180;
  const radius = (Number(innerRadius) + Number(outerRadius)) / 2;
  return <text x={Number(cx) + radius * Math.cos(angle)} y={Number(cy) + radius * Math.sin(angle)}
    fill="#ffffff" fontSize={13} fontWeight={700} textAnchor="middle" dominantBaseline="central">
    {value} ({Math.round(Number(percent) * 100)}%)
  </text>;
};
const pieMoneyLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, percent }: any) => {
  if (!value || !percent || percent < 0.055) return null;
  const angle = -Number(midAngle) * Math.PI / 180;
  const radius = (Number(innerRadius) + Number(outerRadius)) / 2;
  return <text x={Number(cx) + radius * Math.cos(angle)} y={Number(cy) + radius * Math.sin(angle)}
    fill="#ffffff" fontSize={12} fontWeight={700} textAnchor="middle" dominantBaseline="central">
    {shortMoney(Number(value))}
  </text>;
};
const panel = "min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6";

function ChartPanel({ title, hasData, children }: { title: string; hasData: boolean; children: ReactNode }) {
  return <section className={panel} aria-label={title}>
    <h2 className="mb-4 break-words text-lg font-semibold sm:text-xl">{title}</h2>
    {hasData ? <div className="h-64 min-w-0 w-full sm:h-80">{children}</div> :
      <p className="flex h-40 items-center justify-center text-center text-sm text-slate-400">No data available yet.</p>}
  </section>;
}

export default function Reports() {
  const [report, setReport] = useState<ReportData>(empty);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void loadReports(); }, []);

  async function getUserId() {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadReports() {
    setLoading(true);
    setError("");
    try {
      const userId = await getUserId();
      const [invoiceResult, expenseResult, leadResult, customerResult] = await Promise.all([
        supabase.from("invoices").select("*").eq("user_id", userId),
        supabase.from("expenses").select("*").eq("user_id", userId),
        supabase.from("leads").select("*").eq("user_id", userId),
        supabase.from("customers").select("*").eq("user_id", userId),
      ]);
      for (const result of [invoiceResult, expenseResult, leadResult, customerResult]) {
        if (result.error) throw result.error;
      }
      const invoices = (invoiceResult.data || []) as Invoice[];
      const expenses = (expenseResult.data || []) as Expense[];
      const leads = (leadResult.data || []) as Lead[];
      const customers = (customerResult.data || []) as Customer[];
      const now = currentMonthKey();
      const months: Record<string, { revenue: number; expenses: number }> = {};
      const invoiceStatuses: Record<string, number> = {};
      const expenseCategories: Record<string, number> = {};
      const customerMonths: Record<string, number> = {};
      for (const invoice of invoices) {
        const key = monthKey(invoice.created_at);
        if (key) {
          months[key] ||= { revenue: 0, expenses: 0 };
          months[key].revenue += valueOf(invoice.amount);
        }
        const status = invoice.status || "Draft";
        invoiceStatuses[status] = (invoiceStatuses[status] || 0) + 1;
      }
      for (const expense of expenses) {
        const key = monthKey(expense.expense_date || expense.created_at);
        if (key) {
          months[key] ||= { revenue: 0, expenses: 0 };
          months[key].expenses += valueOf(expense.amount);
        }
        const category = expense.category || "Other";
        expenseCategories[category] = (expenseCategories[category] || 0) + valueOf(expense.amount);
      }
      for (const customer of customers) {
        const key = monthKey(customer.created_at);
        if (key) customerMonths[key] = (customerMonths[key] || 0) + 1;
      }
      const stageFor = (lead: Lead) => lead.stage || lead.status || "New Lead";
      const stages = STAGES.map((stage) => {
        const matching = leads.filter((lead) => stageFor(lead) === stage);
        return { stage, count: matching.length, value: matching.reduce((sum, lead) => sum + valueOf(lead.value), 0) };
      });
      const won = leads.filter((lead) => stageFor(lead) === "Won").length;
      const open = leads.filter((lead) => !["Won", "Lost"].includes(stageFor(lead)));
      const monthly = Object.entries(months).sort(([a], [b]) => a.localeCompare(b)).map(([key, values]) => ({
        month: key, revenue: values.revenue, expenses: values.expenses,
        profit: values.revenue - values.expenses,
      }));
      const monthlyRevenue = months[now]?.revenue || 0;
      const monthlyExpenses = months[now]?.expenses || 0;
      setReport({
        monthly, monthlyRevenue, monthlyExpenses, profit: monthlyRevenue - monthlyExpenses,
        statuses: Object.entries(invoiceStatuses).map(([name, value]) => ({ name, value })),
        categories: Object.entries(expenseCategories).filter(([, value]) => value > 0).map(([name, value]) => ({ name, value })),
        stages, pipeline: open.reduce((sum, lead) => sum + valueOf(lead.value), 0),
        openLeads: open.length, conversion: leads.length ? won / leads.length * 100 : 0,
        newCustomers: customerMonths[now] || 0,
        growth: Object.entries(customerMonths).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, customers: count })),
      });
    } catch (err) {
      console.error("Reports loading error", err);
      setError("Unable to load reports. Check the browser console for the failing Supabase query.");
    } finally { setLoading(false); }
  }

  async function exportPdf() {
    setExporting(true);
    setError("");
    try {
      const userId = await getUserId();
      const { data: company, error: settingsError } = await supabase.from("company_settings")
        .select("*").eq("user_id", userId).maybeSingle();
      if (settingsError) console.warn("Company settings unavailable", settingsError);
      await generateReportPdf({
        revenue: report.monthlyRevenue, expenses: report.monthlyExpenses,
        profit: report.profit, conversion: report.conversion,
        pipelineValue: report.pipeline, openLeads: report.openLeads,
        customerGrowth: report.newCustomers,
        companyName: company?.company_name, companyEmail: company?.email,
        companyPhone: company?.phone, companyAddress: company?.address,
        vatNumber: company?.vat_number, logoUrl: company?.logo_url,
        startDate: "Current Month", endDate: new Date().toLocaleDateString(),
      });
    } catch (err) {
      console.error("Report PDF error", err);
      setError("Could not export the PDF. Please try again.");
    } finally { setExporting(false); }
  }

  const kpis = [
    { label: "Monthly Invoiced Revenue", value: formatCurrency(report.monthlyRevenue), color: "text-green-400" },
    { label: "Monthly Expenses", value: formatCurrency(report.monthlyExpenses), color: "text-red-400" },
    { label: "Monthly Profit Estimate", value: formatCurrency(report.profit), color: "text-cyan-400" },
    { label: "Lead Conversion", value: `${report.conversion.toFixed(1)}%`, color: "text-purple-400" },
    { label: "Active Pipeline", value: formatCurrency(report.pipeline), color: "text-cyan-300" },
    { label: "Open Leads", value: String(report.openLeads), color: "text-white" },
    { label: "New Customers This Month", value: String(report.newCustomers), color: "text-white" },
  ];
  const tooltipStyle = { backgroundColor: "#0f172a", border: "1px solid #475569", borderRadius: 10, color: "#fff" };
  const axisStyle = { fill: "#cbd5e1", fontSize: 11 };

  return <main className="min-h-screen min-w-0 space-y-6 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words text-2xl font-bold sm:text-4xl">Reports &amp; Analytics</h1>
        <p className="mt-2 text-sm text-slate-400 sm:text-base">Business performance across invoices, expenses, leads and customers.</p>
      </div>
      <button type="button" disabled={loading || exporting || !!error} onClick={() => void exportPdf()}
        className="w-full rounded-xl bg-blue-600 px-5 py-3 font-medium hover:bg-blue-700 disabled:opacity-50 sm:w-auto">
        {exporting ? "Exporting..." : "Export PDF"}
      </button>
    </header>
    {error && <div role="alert" className="rounded-xl border border-red-700 bg-red-950/60 p-4 text-red-200">
      {error} <button type="button" className="ml-2 underline" onClick={() => void loadReports()}>Retry</button>
    </div>}
    {loading ? <p role="status" className="py-12 text-center text-slate-400">Loading reports...</p> : <>
      <section aria-label="Business metrics" className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => <div key={kpi.label} className={panel}>
          <h2 className="text-sm font-medium text-slate-400">{kpi.label}</h2>
          <p className={`mt-3 break-words text-2xl font-bold sm:text-3xl ${kpi.color}`}>{kpi.value}</p>
        </div>)}
      </section>
      <p className="text-xs leading-relaxed text-slate-400">Revenue is based on invoice creation dates, not payments received. Expenses use the recorded expense date when available. Profit is an estimate (invoiced revenue minus recorded expenses), not an accounting or cash-flow figure.</p>
      <ChartPanel title="Business Performance" hasData={report.monthly.length > 0}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={report.monthly} margin={{ top: 8, right: 8, left: -25, bottom: 4 }}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
            <XAxis dataKey="month" tick={axisStyle} minTickGap={14} />
            <YAxis tick={axisStyle} tickFormatter={shortMoney} width={55} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(Number(value))} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="revenue" stroke="#34d399" name="Revenue" strokeWidth={2} dot={{ r: 3 }}><LabelList dataKey="revenue" position="top" formatter={(v: unknown) => shortMoney(Number(v))} fill="#6ee7b7" fontSize={10} /></Line>
            <Line type="monotone" dataKey="expenses" stroke="#fb7185" name="Expenses" strokeWidth={2} dot={{ r: 3 }}><LabelList dataKey="expenses" position="bottom" formatter={(v: unknown) => shortMoney(Number(v))} fill="#fda4af" fontSize={10} /></Line>
            <Line type="monotone" dataKey="profit" stroke="#38bdf8" name="Profit" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartPanel>
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartPanel title="Invoice Status" hasData={report.statuses.length > 0}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart>
              <Pie data={report.statuses} dataKey="value" nameKey="name" cx="50%" cy="43%" innerRadius="35%" outerRadius="65%" label={pieCountLabel} labelLine={false}>
                {report.statuses.map((slice, index) => <Cell key={slice.name} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="Expense Categories" hasData={report.categories.length > 0}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart>
              <Pie data={report.categories} dataKey="value" nameKey="name" cx="50%" cy="43%" innerRadius="35%" outerRadius="65%" label={pieMoneyLabel} labelLine={false}>
                {report.categories.map((slice, index) => <Cell key={slice.name} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(Number(value))} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>
      <ChartPanel title="Pipeline Value by Stage" hasData={report.stages.some((stage) => stage.value > 0)}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={report.stages} layout="vertical" margin={{ top: 0, right: 42, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
            <XAxis type="number" tick={axisStyle} tickFormatter={shortMoney} />
            <YAxis type="category" dataKey="stage" width={105} tick={{ ...axisStyle, fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(Number(value))} />
            <Bar dataKey="value" fill="#a78bfa" radius={[0, 5, 5, 0]}><LabelList dataKey="value" position="right" formatter={(v: unknown) => shortMoney(Number(v))} fill="#e2e8f0" fontSize={11} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartPanel title="Customer Growth" hasData={report.growth.length > 0}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={report.growth} margin={{ top: 8, right: 8, left: -25, bottom: 4 }}>
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={axisStyle} minTickGap={12} />
              <YAxis allowDecimals={false} tick={axisStyle} width={55} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="customers" name="New customers" stroke="#a78bfa" strokeWidth={2}><LabelList dataKey="customers" position="top" fill="#ddd6fe" fontSize={11} /></Line>
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="Sales Funnel" hasData={report.stages.some((stage) => stage.count > 0)}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={report.stages.filter((stage) => stage.stage !== "Lost")} layout="vertical" margin={{ top: 0, right: 42, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} tick={axisStyle} />
              <YAxis type="category" dataKey="stage" width={105} tick={{ ...axisStyle, fontSize: 10 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill="#f472b6" radius={[0, 5, 5, 0]}><LabelList dataKey="count" position="right" fill="#e2e8f0" fontSize={12} /></Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>
    </>}
  </main>;
}
