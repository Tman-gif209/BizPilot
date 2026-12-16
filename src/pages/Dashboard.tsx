import { useEffect, useState } from "react";
import {
  Users,
  FileText,
  Target,
  Plus,
  TrendingUp,
} from "lucide-react";

import StatCard from "../components/StatCard";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";
import { Link } from "react-router-dom";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

interface Activity {
  id: number;
  action: string;
  created_at: string;
}

interface RecentCustomer {
  id: string;
  customer_name: string;
}

interface RecentInvoice {
  id: string;
  invoice_number: string;
  customer_name: string;
  status: string;
  amount: number;
}

export default function Dashboard() {
  const [fullName, setFullName] = useState("");
  const [customers, setCustomers] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [expenses, setExpenses] = useState(0);
  const [profit, setProfit] = useState(0);
  const [pipelineValue, setPipelineValue] =
    useState(0);

  const [paidRevenue, setPaidRevenue] =
    useState(0);

  const [outstandingRevenue, setOutstandingRevenue] =
    useState(0);

  const [overdueRevenue, setOverdueRevenue] =
  useState(0);

  const [activities, setActivities] = useState<
    Activity[]
  >([]);

  const [
  recentCustomers,
  setRecentCustomers,
] = useState<RecentCustomer[]>([]);

const [
  recentInvoices,
  setRecentInvoices,
] = useState<RecentInvoice[]>([]);

const [monthlyData, setMonthlyData] = useState<
  {
    month: string;
    revenue: number;
    expenses: number;
    profit: number;
  }[]
>([]);

const [expenseChartData, setExpenseChartData] = useState<
  {
    name: string;
    value: number;
  }[]
>([]);

const invoiceStatusData = [
  {
    name: "Paid",
    value: paidRevenue,
  },
  {
    name: "Outstanding",
    value: outstandingRevenue,
  },
  {
    name: "Overdue",
    value: overdueRevenue,
  },
];

const [profitMargin, setProfitMargin] =
  useState("0");


const revenueTrendData =
  monthlyData;

const chartColours = [
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#3b82f6",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];


  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      setFullName(
      user?.user_metadata?.full_name || "User"
      );

      const { data: customersData } =
        await supabase
          .from("customers")
          .select("*")
          .eq("user_id", user?.id);

      const { data: recentCustomersData,
      } = await supabase
        .from("customers")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", {
          ascending: false,
      })
      .limit(5);

      const { data: invoicesData } =
        await supabase
          .from("invoices")
          .select("*")
          .eq("user_id", user?.id);

      const {
        data: recentInvoicesData,
      } = await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", user?.id)
       .order("created_at", {
        ascending: false,
        })
      .limit(5);

      const { data: expensesData } =
        await supabase
          .from("expenses")
          .select("*")
          .eq("user_id", user?.id);

      const expenseCategoryData =
        Object.values(
          expensesData?.reduce(
        (acc: any, expense: any) => {
        const category =
          expense.category || "Other";

        if (!acc[category]) {
          acc[category] = {
            name: category,
            value: 0,
          };
        }

        acc[category].value += Number(
          expense.amount || 0
        );

        return acc;
      },
      {}
    ) || {}
  );

      const { data: leadsData } =
        await supabase
          .from("leads")
          .select("*")
          .eq("user_id", user?.id);

      const { data: activitiesData } =
        await supabase
          .from("activities")
          .select("*")
          .eq("user_id", user?.id)
          .order("created_at", {
            ascending: false,
          })
          .limit(10);

      const totalRevenue =
        invoicesData?.reduce(
          (sum, invoice) =>
            sum + Number(invoice.amount),
          0
        ) || 0;

      const totalExpenses =
        expensesData?.reduce(
          (sum, expense) =>
            sum + Number(expense.amount),
          0
        ) || 0;

      const profitMargin =
        totalRevenue > 0
          ? (
              ((totalRevenue -
              totalExpenses) /
              totalRevenue) *
              100
          ).toFixed(1)
        : "0";

      const paidRevenueTotal =
        invoicesData
          ?.filter(
            (item) => item.status === "Paid"
          )
          .reduce(
            (sum, invoice) =>
              sum + Number(invoice.amount),
            0
          ) || 0;

      const outstandingRevenueTotal =
        invoicesData
          ?.filter(
            (item) => item.status !== "Paid"
          )
          .reduce(
            (sum, invoice) =>
              sum + Number(invoice.amount),
            0
          ) || 0;

      const overdueRevenueTotal =
        invoicesData
          ?.filter(
            (item) =>
               item.status ===
              "Overdue"
          )
          .reduce(
            (sum, invoice) =>
              sum +
              Number(invoice.amount),
            0
        ) || 0;

      const pipelineTotal =
        leadsData
          ?.filter(
            (lead) =>
              lead.stage !== "Won" &&
              lead.stage !== "Lost"
          )
          .reduce(
            (sum, lead) =>
              sum + Number(lead.value),
            0
          ) || 0;

const monthMap: Record<
  string,
  {
    revenue: number;
    expenses: number;
  }
> = {};

invoicesData?.forEach((invoice) => {
  const month = new Date(
    invoice.created_at
  ).toLocaleDateString("en-ZA", {
    month: "short",
  });

  if (!monthMap[month]) {
    monthMap[month] = {
      revenue: 0,
      expenses: 0,
    };
  }

  monthMap[month].revenue += Number(
    invoice.amount || 0
  );
});

expensesData?.forEach((expense) => {
  const month = new Date(
    expense.created_at
  ).toLocaleDateString("en-ZA", {
    month: "short",
  });

  if (!monthMap[month]) {
    monthMap[month] = {
      revenue: 0,
      expenses: 0,
    };
  }

  monthMap[month].expenses += Number(
    expense.amount || 0
  );
});

const chartData = Object.entries(
  monthMap
).map(([month, values]) => ({
  month,
  revenue: values.revenue,
  expenses: values.expenses,
  profit:
    values.revenue -
    values.expenses,
}));

  
      setMonthlyData(chartData);
      setExpenseChartData(
        expenseCategoryData as {
          name: string;
          value: number;
        }[]
      );
      setProfitMargin(profitMargin); 
      setCustomers(customersData?.length || 0);
      setRevenue(totalRevenue);
      setExpenses(totalExpenses);
      setProfit(totalRevenue - totalExpenses);

      setPipelineValue(pipelineTotal);

      setPaidRevenue(paidRevenueTotal);

      setOutstandingRevenue(
        outstandingRevenueTotal
      );

      setOverdueRevenue(
        overdueRevenueTotal
      );

      setActivities(
        (activitiesData as Activity[]) || []
      );

      setRecentCustomers(
        (recentCustomersData as RecentCustomer[]) ||
      []
      );

      setRecentInvoices(
        (recentInvoicesData as RecentInvoice[]) ||
        []
      );
    } catch (err) {
      console.error(err);
      setError(
        "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <h1 className="text-3xl font-bold">
          Loading Dashboard...
        </h1>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-w-0 bg-slate-950 text-white p-4 sm:p-6 lg:p-10">

      {/* HERO */}

      <div className="mb-10">
        <div
          className="
          rounded-2xl
          sm:rounded-3xl
          border
          border-slate-800
          bg-gradient-to-r
          from-slate-900
          via-slate-900
          to-blue-950
          p-5 sm:p-8
        "
        >
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 break-words">
            Welcome back, {fullName} 👋
          </h1>

          <p className="text-slate-400 text-lg">
            Live performance, revenue,
            expenses, customer activity and
            business insights in one place.
          </p>

          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              to="/invoices"
              className="
              bg-blue-600
              hover:bg-blue-700
              px-5
              py-3
              rounded-xl
              font-medium
              "
            >
              Create Invoice
            </Link>

            <Link
              to="/customers"
              className="
              bg-slate-800
              hover:bg-slate-700
              px-5
              py-3
              rounded-xl
              font-medium
              "
            >
            Add Customer
            </Link>
          </div>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-8">
          {error}
        </div>
      )}

      {/* STATS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6 mb-10">
        <Link to="/invoices">
          <StatCard
            title="Revenue"
            value={formatCurrency(revenue)}
            color="from-emerald-500 to-green-400"
          />
        </Link>

        <Link to="/reports">
          <StatCard
            title="Profit"
            value={formatCurrency(profit)}
            color="from-blue-500 to-cyan-400"
          />
        </Link>

        <Link to="/invoices">
          <StatCard
            title="Paid Revenue"
            value={formatCurrency(paidRevenue)}
            color="from-purple-500 to-indigo-500"
          />
        </Link>

        <Link to="/invoices">
          <StatCard
            title="Outstanding"
            value={formatCurrency(outstandingRevenue)}
            color="from-orange-500 to-red-500"
          />
        </Link>

        <Link to="/invoices">
          <StatCard
            title="Overdue"
            value={formatCurrency(
              overdueRevenue
            )}
            color="from-red-500 to-red-700"
          />
        </Link>
      </div>

      {/* OPERATIONS */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <p className="text-slate-400 text-sm">
            Business Health
          </p>

          <h3 className="text-4xl font-bold mt-2 text-cyan-400">
            {profit > 0 ? "85" : "60"}/100
          </h3>

          <p className="text-slate-400 mt-2">
            Based on profitability and cash flow.
          </p>
        </div>
        <Link to="/customers">
          <StatCard
            title="Customers"
            value={customers.toString()}
            color="from-cyan-500 to-blue-500"
          />
        </Link>

        <Link to="/leads">
          <StatCard
            title="Sales Pipeline"
            value={formatCurrency(pipelineValue)}
            color="from-pink-500 to-purple-500"
          />
        </Link>

        <Link to="/expenses">
          <StatCard
            title="Expenses"
            value={formatCurrency(expenses)}
            color="from-red-500 to-rose-500"
          />
        </Link>
      </div>

      {/* QUICK ACTIONS */}

      <div className="grid lg:grid-cols-2 gap-6 mb-10">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-6">
            Quick Actions
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <Link
              to="/customers"
              className="bg-slate-800 rounded-2xl p-4 hover:bg-slate-700 text-left"
            >
              <Users className="mb-2" />
              👥 Customer
            </Link>

            <Link
              to="/invoices"
              className="bg-slate-800 rounded-2xl p-4 hover:bg-slate-700 text-left"
            >
            <FileText className="mb-2" />
              📄 Invoice
            </Link>

            <Link
              to="/leads"
              className="bg-slate-800 rounded-2xl p-4 hover:bg-slate-700 text-left"
            >
            <Target className="mb-2" />
               🎯 Lead
            </Link>

            <Link
              to="/tasks"
              className="bg-slate-800 rounded-2xl p-4 hover:bg-slate-700 text-left"
            >
            <Plus className="mb-2" />
              ✅ Task
            </Link>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-6">
            Business Snapshot
          </h2>

          <div className="space-y-5">
            <div className="flex justify-between">
              <span className="text-slate-400">
                Customers
              </span>

              <span>{customers}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-400">
                Active Pipeline
              </span>

              <span>
                {formatCurrency(
                  pipelineValue
                )}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-400">
                Revenue
              </span>

              <span>
                {formatCurrency(revenue)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-400">
                Expenses
              </span>

              <span>
                {formatCurrency(expenses)}
              </span>
            </div>

            <div className="border-t border-slate-800 pt-4 flex justify-between font-bold text-cyan-400">
              <span>Net Profit</span>

              <span>
                {formatCurrency(profit)}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">

  <div className="bg-slate-900 rounded-3xl p-5">
    <p className="text-slate-400">
      Profit Margin
    </p>
    <p className="text-3xl font-bold text-green-400">
      {profitMargin}%
    </p>
  </div>

  <div className="bg-slate-900 rounded-3xl p-5">
    <p className="text-slate-400">
      Active Leads
    </p>
    <p className="text-3xl font-bold text-cyan-400">
      {pipelineValue > 0 ? "✓" : "0"}
    </p>
  </div>

  <div className="bg-slate-900 rounded-3xl p-5">
    <p className="text-slate-400">
      Paid Revenue
    </p>
    <p className="text-3xl font-bold text-green-400">
      {formatCurrency(paidRevenue)}
    </p>
  </div>

  <div className="bg-slate-900 rounded-3xl p-5">
    <p className="text-slate-400">
      Outstanding
    </p>
    <p className="text-3xl font-bold text-orange-400">
      {formatCurrency(outstandingRevenue)}
    </p>
  </div>

</div>
      <div className="grid lg:grid-cols-3 gap-6 mb-10">

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <h2 className="text-xl font-bold mb-6">
      Business Performance
    </h2>

    <div style={{ width: "100%", height: 320 }}>
      <ResponsiveContainer>
        <LineChart data={revenueTrendData}>
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#22c55e"
            strokeWidth={3}
          />
          <Line
            type="monotone"
            dataKey="expenses"
            stroke="#ef4444"
            strokeWidth={3}
          />
          <Line
            type="monotone"
            dataKey="profit"
            stroke="#06b6d4"
            strokeWidth={3}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <h2 className="text-xl font-bold mb-6">
      Invoice Status
    </h2>

    <div style={{ width: "100%", height: 320 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={invoiceStatusData}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={110}
            paddingAngle={5}
            dataKey="value"
            >
            {invoiceStatusData.map(
              (_, index) => (
                <Cell
                  key={index}
                  fill={
                    chartColours[index]
                  }
                />
              )
            )}
          </Pie>

          <Legend />
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>

  </div>
  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
  <h2 className="text-xl font-bold mb-6">
    Expense Categories
  </h2>

  <div
    style={{
      width: "100%",
      height: 320,
    }}
  >
    <ResponsiveContainer>
      <PieChart>
        <Pie
  data={expenseChartData}
  cx="50%"
  cy="50%"
  outerRadius={110}
  dataKey="value"
  label={({ name, value }) =>
    `${name}: ${formatCurrency(
      Number(value)
    )}`
  }
>
          {expenseChartData.map(
            (_, index) => (
              <Cell
                key={index}
                fill={
                  chartColours[
                    index %
                      chartColours.length
                  ]
                }
              />
            )
          )}
        </Pie>

        <Tooltip
          formatter={(value) =>
            formatCurrency(Number(value || 0))
          }
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
</div>

</div>

      {/* RECENT ACTIVITY */}

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp />
          <h2 className="text-2xl font-bold">
            Recent Activity
          </h2>
        </div>

        {activities.length === 0 ? (
          <div className="text-slate-500 py-12 text-center">
            No recent activity yet.
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="
                  flex
                  items-start
                  gap-4
                  p-4
                  rounded-2xl
                  bg-slate-800
                "
              >
                <div className="mt-1 text-lg">
                  {activity.action.includes("Customer")
                  ? "👥"
                  : activity.action.includes("Invoice")
                  ? "📄"
                  : activity.action.includes("Expense")
                  ? "💸"
                  : activity.action.includes("Lead")
                  ? "🎯"
                  : activity.action.includes("Task")
                  ? "✅"
                  : "📌"}
                </div>
                <div>
                  <p className="font-medium">
                    {activity.action}
                  </p>

                  <p className="text-sm text-slate-400">
                    {new Date(
                      activity.created_at
                    ).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="grid lg:grid-cols-2 gap-6 mt-8">

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-4">
            Recent Customers
          </h2>

          <div className="space-y-3">
  {recentCustomers.length === 0 ? (
    <div className="text-slate-400">
      👥 No customers yet.
    Start by adding your first customer.
    </div>
  ) : (
    recentCustomers.map(
      (customer) => (
        <div
          key={customer.id}
          className="
            flex
            justify-between
            border-b
            border-slate-800
            pb-2
          "
        >
          <span>
            {customer.customer_name}
          </span>
        </div>
      )
    )
  )}
</div>

        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
         <h2 className="text-xl font-bold mb-4">
          Recent Invoices
        </h2>

        <div className="space-y-3">

          {recentInvoices.length === 0 ? (
            <div className="text-slate-400">
            📄 No invoices yet.
            Create your first invoice to track revenue.
          </div>
          ) : (
    recentInvoices.map(
      (invoice) => (
        <div
          key={invoice.id}
          className="
            flex
            justify-between
            items-center
            border-b
            border-slate-800
            pb-2
          "
        >
          <div>
            <div className="font-medium">
              {invoice.invoice_number}
            </div>

            <div className="text-sm text-slate-400">
              {invoice.customer_name}
            </div>
          </div>

          <div
            className={`text-sm font-medium ${
              invoice.status === "Paid"
                ? "text-green-400"
                : invoice.status ===
                  "Overdue"
                ? "text-red-400"
                : "text-orange-400"
            }`}
          >
            {invoice.status}
          </div>
        </div>
      )
    )
  )}

</div>

        </div>

      </div>
      <div className="text-center text-slate-500 text-sm py-10">
        BizPilot • Empowering Small Businesses
      </div>
    </div>
  );
}