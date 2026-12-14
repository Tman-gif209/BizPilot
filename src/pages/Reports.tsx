import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { generateReportPdf } from "../utils/generateReportPDF";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";

interface MonthlyData {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

interface CustomerGrowthData {
  month: string;
  customers: number;
}

interface PipelineStageData {
  stage: string;
  value: number;
}

export default function Reports() {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [customerGrowthData, setCustomerGrowthData] = useState<
    CustomerGrowthData[]
  >([]);

  const [pipelineStageData, setPipelineStageData] = useState<
    PipelineStageData[]
  >([]);

  const [monthlyRevenue, setMonthlyRevenue] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [netProfit, setNetProfit] = useState(0);

  const [pipelineValue, setPipelineValue] = useState(0);
  const [leadConversion, setLeadConversion] = useState(0);
  const [openLeads, setOpenLeads] = useState(0);
  const [customerGrowth, setCustomerGrowth] = useState(0);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    await Promise.all([
      loadRevenueExpenses(),
      loadLeadMetrics(),
      loadCustomers(),
    ]);
  }

  async function loadRevenueExpenses() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: invoices, error: invoicesError } =
      await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", user?.id);

    const { data: expenses, error: expensesError } =
      await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user?.id);

    if (invoicesError || expensesError) {
      console.error(
        invoicesError || expensesError
      );
      return;
    }

    const monthlyMap: Record<
      string,
      {
        revenue: number;
        expenses: number;
      }
    > = {};

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    let currentMonthRevenue = 0;
    let currentMonthExpenses = 0;

    invoices?.forEach((invoice: any) => {
      const date = new Date(
        invoice.created_at
      );

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = {
          revenue: 0,
          expenses: 0,
        };
      }

      const amount = Number(
        invoice.amount || 0
      );

      monthlyMap[monthKey].revenue += amount;

      if (
        date.getMonth() === currentMonth &&
        date.getFullYear() === currentYear
      ) {
        currentMonthRevenue += amount;
      }
    });

    expenses?.forEach((expense: any) => {
      const date = new Date(
        expense.created_at
      );

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = {
          revenue: 0,
          expenses: 0,
        };
      }

      const amount = Number(
        expense.amount || 0
      );

      monthlyMap[monthKey].expenses += amount;

      if (
        date.getMonth() === currentMonth &&
        date.getFullYear() === currentYear
      ) {
        currentMonthExpenses += amount;
      }
    });

    const chartData = Object.entries(
      monthlyMap
    )
      .map(([monthKey, values]) => ({
        month: new Date(
          `${monthKey}-01`
        ).toLocaleDateString("en-US", {
          month: "short",
          year: "2-digit",
        }),
        sortDate: new Date(
          `${monthKey}-01`
        ).getTime(),
        revenue: values.revenue,
        expenses: values.expenses,
        profit:
          values.revenue - values.expenses,
      }))
      .sort(
        (a, b) =>
          a.sortDate - b.sortDate
      )
      .map(
        ({
          sortDate,
          ...item
        }) => item
      );

    setMonthlyData(chartData);

    setMonthlyRevenue(
      currentMonthRevenue
    );

    setMonthlyExpenses(
      currentMonthExpenses
    );

    setNetProfit(
      currentMonthRevenue -
        currentMonthExpenses
    );
  }

  async function loadLeadMetrics() {

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: leads, error } =
      await supabase
        .from("leads")
        .select("*")
        .eq("user_id", user?.id);

    if (error || !leads) {
      console.error(error);
      return;
    }

    const wonLeads = leads.filter(
      (lead) => lead.status === "Won"
    ).length;

    const openLeadsCount = leads.filter(
      (lead) =>
        lead.status !== "Won" &&
        lead.status !== "Lost"
    ).length;

    const conversionRate =
      leads.length > 0
        ? (wonLeads / leads.length) * 100
        : 0;

    const pipeline = leads
      .filter(
        (lead) =>
          lead.status !== "Won" &&
          lead.status !== "Lost"
      )
      .reduce(
        (sum, lead) =>
          sum +
          Number(
            lead.value || 0
          ),
        0
      );

    setLeadConversion(
      conversionRate
    );

    setPipelineValue(pipeline);

    setOpenLeads(
      openLeadsCount
    );

    const stages = [
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ];

    const stageData =
      stages.map((stage) => ({
        stage,
        value: leads
          .filter(
            (lead) =>
              lead.status === stage
          )
          .reduce(
            (total, lead) =>
              total +
              Number(
                lead.value || 0
              ),
            0
          ),
      }));

    setPipelineStageData(
      stageData
    );
  }

  async function loadCustomers() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: customers, error } =
      await supabase
        .from("customers")
        .select("*")
        .eq("user_id", user?.id);

    if (error || !customers) {
      console.error(error);
      return;
    }

    const currentMonth =
      new Date().getMonth();

    const currentYear =
      new Date().getFullYear();

    const newCustomersThisMonth =
      customers.filter(
        (customer) => {
          const createdDate =
            new Date(
              customer.created_at
            );

          return (
            createdDate.getMonth() ===
              currentMonth &&
            createdDate.getFullYear() ===
              currentYear
          );
        }
      ).length;

    setCustomerGrowth(
      newCustomersThisMonth
    );

    const growthMap: Record<
      string,
      number
    > = {};

    customers.forEach(
      (customer: any) => {
        const date = new Date(
          customer.created_at
        );

        const key = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}`;

        growthMap[key] =
          (growthMap[key] || 0) + 1;
      }
    );

    const growthData =
      Object.entries(growthMap)
        .map(
          ([monthKey, count]) => ({
            month: new Date(
              `${monthKey}-01`
            ).toLocaleDateString(
              "en-US",
              {
                month: "short",
                year: "2-digit",
              }
            ),
            sortDate: new Date(
              `${monthKey}-01`
            ).getTime(),
            customers: count,
          })
        )
        .sort(
          (a, b) =>
            a.sortDate -
            b.sortDate
        )
        .map(
          ({
            sortDate,
            ...item
          }) => item
        );

    setCustomerGrowthData(
      growthData
    );
  }

  async function exportReportPdf() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: company } = await supabase
    .from("company_settings")
    .select("*")
    .eq("user_id", user?.id)
    .single();

  await generateReportPdf({
    revenue: monthlyRevenue,
    expenses: monthlyExpenses,
    profit: netProfit,
    conversion: leadConversion,
    pipelineValue,
    openLeads,
    customerGrowth,

    companyName: company?.company_name,
    companyEmail: company?.email,
    companyPhone: company?.phone,
    companyAddress: company?.address,
    vatNumber: company?.vat_number,
    logoUrl: company?.logo_url,

    startDate: "Current Period",
    endDate: new Date().toLocaleDateString(),
  });
}

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10 space-y-6">
      <div className="flex justify-between items-center">
  <div>
    <h1 className="text-4xl font-bold">
      Reports & Analytics
    </h1>

    <p className="text-slate-400 mt-2">
      Executive overview of business performance.
    </p>
  </div>

  <button
    onClick={exportReportPdf}
    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
  >
    Export PDF
  </button>
  </div>

      {/* FINANCIAL KPI CARDS */}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Monthly Revenue
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold text-green-400">
              R
              {monthlyRevenue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Monthly Expenses
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold text-red-400">
              R
              {monthlyExpenses.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Net Profit
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold text-cyan-400">
              R
              {netProfit.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Lead Conversion
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold">
              {leadConversion.toFixed(
                1
              )}
              %
            </p>
          </div>
        </div>
      </div>

      {/* OPERATIONS KPI */}

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Pipeline Value
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold">
              R
              {pipelineValue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Open Leads
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold">
              {openLeads}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              New Customers
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold">
              {customerGrowth}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-xl font-bold">
              Pipeline Health
            </h2>
          </div>

          <div>
            <p className="text-3xl font-bold text-purple-400">
              {
                pipelineStageData.filter(
                  (s) =>
                    s.value > 0
                ).length
              }
            </p>
          </div>
        </div>
      </div>

      {/* EXECUTIVE SUMMARY */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Executive Summary
          </h2>
        </div>

        <div>
          <div className="grid gap-3 md:grid-cols-5">
  <div>
    Revenue:
    <strong>
      {" "}
      R{monthlyRevenue.toLocaleString()}
    </strong>
  </div>

  <div>
    Expenses:
    <strong>
      {" "}
      R{monthlyExpenses.toLocaleString()}
    </strong>
  </div>

  <div>
    Profit:
    <strong>
      {" "}
      R{netProfit.toLocaleString()}
    </strong>
  </div>

  <div>
    Conversion:
    <strong>
      {" "}
      {leadConversion.toFixed(1)}%
    </strong>
  </div>

  <div>
    Pipeline:
    <strong>
      {" "}
      R{pipelineValue.toLocaleString()}
    </strong>
  </div>
</div>
        </div>
      </div>

      {/* REVENUE TREND */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Revenue Trend
          </h2>
        </div>

        <div className="h-[350px]">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={monthlyData}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />

              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#10b981"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* EXPENSE TREND */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Expense Trend
          </h2>
        </div>

        <div className="h-[350px]">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={monthlyData}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />

              <Line
                type="monotone"
                dataKey="expenses"
                stroke="#ef4444"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PROFIT TREND */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Profit Trend
          </h2>
        </div>

        <div className="h-[350px]">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={monthlyData}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />

              <Bar
                dataKey="profit"
                fill="#3b82f6"
                radius={[
                  6,
                  6,
                  0,
                  0,
                ]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PIPELINE BREAKDOWN */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Pipeline Breakdown
          </h2>
        </div>

        <div className="h-[350px]">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={
                pipelineStageData
              }
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="stage" />
              <YAxis />
              <Tooltip />

              <Bar
                dataKey="value"
                fill="#8b5cf6"
                radius={[
                  6,
                  6,
                  0,
                  0,
                ]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* CUSTOMER GROWTH */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            Customer Growth
          </h2>
        </div>

        <div className="h-[350px]">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={
                customerGrowthData
              }
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />

              <Line
                type="monotone"
                dataKey="customers"
                stroke="#8b5cf6"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}