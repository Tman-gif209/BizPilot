import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  expense_date?: string;
}

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Software");
  const [expenseDate, setExpenseDate] = useState("");

  const [showModal, setShowModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState("All");

  useEffect(() => {
    loadExpenses();
  }, []);

  async function loadExpenses() {
    setLoading(true);
    setErrorMsg("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", user?.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(error);
      setErrorMsg(
        "Failed to load expenses"
      );
      setLoading(false);
      return;
    }

    setExpenses((data as Expense[]) || []);
    setLoading(false);
  }

  async function addExpense() {
    if (
      !description ||
      !amount ||
      !category ||
      !expenseDate
    ) {
      alert("Please complete all fields");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("expenses")
      .insert([
        {
          description,
          amount: Number(amount),
          category,
          expense_date: expenseDate,
          user_id: user?.id,
        },
      ]);

    if (error) {
      console.error(error);
      alert("Failed to add expense");
      return;
    }

    await supabase
      .from("activities")
      .insert([
        {
          action: `Expense added: ${description}`,
          user_id: user?.id,
        },
      ]);

    setDescription("");
    setAmount("");
    setCategory("Software");
    setExpenseDate("");

    setShowModal(false);

    loadExpenses();
  }

  async function deleteExpense(
    id: string
  ) {
    const confirmed = window.confirm(
      "Delete this expense?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      alert("Failed to delete expense");
      return;
    }

    loadExpenses();
  }

  const filteredExpenses = expenses.filter(
    (expense) => {
      const matchesSearch =
        expense.description
          .toLowerCase()
          .includes(
            searchTerm.toLowerCase()
          );

      const matchesCategory =
        categoryFilter === "All"
          ? true
          : expense.category ===
            categoryFilter;

      return (
        matchesSearch &&
        matchesCategory
      );
    }
  );

  const totalExpenses =
    filteredExpenses.reduce(
      (sum, expense) =>
        sum + Number(expense.amount),
      0
    );

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">
            Expenses
          </h1>

          <p className="text-slate-400 mt-2">
            Track and manage business spending.
          </p>
        </div>

          <button
            onClick={() =>
            setShowModal(true)
          }
          className="bg-red-600 text-white px-6 py-3 rounded-xl hover:bg-red-700"
        >
          + Add Expense
        </button>

      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-8">
        <h2 className="font-semibold">
          Total Expenses
        </h2>

        <p className="text-4xl font-bold text-red-400">
          R {totalExpenses.toFixed(2)}
        </p>
      </div>

      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Search expense..."
          value={searchTerm}
          onChange={(e) =>
            setSearchTerm(
              e.target.value
            )
          }
          className="
          flex-1
          bg-slate-900
          border
          border-slate-800
          rounded-xl
          px-4
          py-3
          text-white
          "
        />

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(
              e.target.value
            )
          }
          className="
          bg-slate-900
          border
          border-slate-800
          rounded-xl
          px-4
          py-3
          text-white
          "
        >
          <option>All</option>
          <option>Marketing</option>
          <option>Software</option>
          <option>Travel</option>
          <option>Utilities</option>
          <option>Operations</option>
          <option>Salaries</option>
        </select>
      </div>

      {loading && (
        <div className="text-center py-10">
          Loading expenses...
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-4">
          {errorMsg}
        </div>
      )}

      {!loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="
border-b
border-slate-800
hover:bg-slate-800
">
                <th className="text-left py-3">
                  Description
                </th>

                <th className="text-left py-3">
                  Category
                </th>

                <th className="text-left py-3">
                  Date
                </th>

                <th className="text-left py-3">
                  Amount
                </th>

                <th className="text-left py-3">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredExpenses.map(
                (expense) => (
                  <tr
                    key={expense.id}
                    className="
                    border-b
                    border-slate-800
                    hover:bg-slate-800
                    "
                  >
                    <td className="py-3">
                      {
                        expense.description
                      }
                    </td>

                    <td>
                      {expense.category}
                    </td>

                    <td>
                      {expense.expense_date ||
                        "-"}
                    </td>

                    <td>
                      {formatCurrency(Number(expense.amount))}
                    </td>

                    <td>
                      <button
                        onClick={() =>
                          deleteExpense(
                            expense.id
                          )
                        }
                        className="bg-red-500 text-white px-3 py-2 rounded"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              )}

              {filteredExpenses.length ===
                0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center py-6 text-gray-500"
                  >
                    No expenses found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center">
          <div className="bg-slate-900 border border-slate-800 text-white p-6 rounded-3xl w-96">
            <h2 className="text-2xl font-bold mb-4">
              Add Expense
            </h2>

            <input
              type="text"
              placeholder="Description"
              value={description}
              onChange={(e) =>
                setDescription(
                  e.target.value
                )
              }
              className="
              w-full
              bg-slate-800
              border
              border-slate-700
              rounded-xl
              px-4
              py-3
              text-white
              "
            />

            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value
                )
              }
              className="
              w-full
              bg-slate-800
              border
              border-slate-700
              rounded-xl
              px-4
              py-3
              text-white
              "
            >
              <option>
                Marketing
              </option>
              <option>
                Software
              </option>
              <option>Travel</option>
              <option>
                Utilities
              </option>
              <option>
                Operations
              </option>
              <option>
                Salaries
              </option>
            </select>

            <input
              type="date"
              value={expenseDate}
              onChange={(e) =>
                setExpenseDate(
                  e.target.value
                )
              }
              className="
              w-full
              bg-slate-800
              border
              border-slate-700
              rounded-xl
              px-4
              py-3
            text-white
              "
            />

            <input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) =>
                setAmount(
                  e.target.value
                )
              }
              className="w-full border rounded-lg px-4 py-2 mb-4"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setShowModal(false)
                }
                className="bg-gray-400 text-white px-4 py-2 rounded"
              >
                Cancel
              </button>

              <button
                onClick={addExpense}
                className="bg-red-600 text-white px-4 py-2 rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}