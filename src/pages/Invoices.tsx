import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { formatCurrency } from "../utils/currency";
import { generateInvoicePdf } from "../utils/generateInvoicePDF";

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


export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [companySettings, setCompanySettings] =
  useState<any>(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  async function loadInvoices() {
    setLoading(true);
    setErrorMsg("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: settings } =
  await supabase
    .from("company_settings")
    .select("*")
    .eq("user_id", user?.id)
    .single();

setCompanySettings(settings);

    const { data, error } = await supabase
      .from("invoices")
      .select("*")
    . eq("user_id", user?.id)

    if (error) {
      console.error(error);
      setErrorMsg("Failed to load invoices");
      setLoading(false);
      return;
    }

    setInvoices((data as Invoice[]) || []);
    setLoading(false);
  }

  async function addInvoice() {
    if (!customerName || !amount || !dueDate) {
      alert("Please complete all fields");
      return;
    }

    const subtotal = Number(amount);

    const vatRate = 15;

    const vatAmount =
    subtotal * (vatRate / 100);

    const totalAmount =
      subtotal + vatAmount;

    const {data: { user },
    } = await supabase.auth.getUser();

    const { data: company } = await supabase
      .from("company_settings")
      .select("invoice_prefix")
      .eq("user_id", user?.id)
      .single();

    const invoicePrefix =
      company?.invoice_prefix || "INV";

const invoiceNumber =
  `${invoicePrefix}-${Date.now()
    .toString()
    .slice(-6)}`;

    const { error } = await supabase
      .from("invoices")
      .insert([
        {
          invoice_number: invoiceNumber,
          customer_name: customerName,
          subtotal: subtotal,
          vat_rate: vatRate,
          vat_amount: vatAmount,
          total_amount: totalAmount,
          amount: totalAmount,
          status: "Draft",
          due_date: dueDate,
          user_id: user?.id,
        }
      ]);

    if (error) {
      console.error(error);
      alert("Failed to create invoice");
      return;
    }

    await supabase.from("activities").insert([
      {
        action: `Invoice created for ${customerName}`,
        user_id: user?.id,
      },
    ]);

    setCustomerName("");
    setAmount("");
    setDueDate("");
    setShowModal(false);

    loadInvoices();
  }

  async function deleteInvoice(id: string) {
    const confirmed = window.confirm(
      "Delete this invoice?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("invoices")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      alert("Failed to delete invoice");
      return;
    }

    loadInvoices();
  }

  async function updateStatus(
    id: string,
    status: string
  ) {
    const { error } = await supabase
      .from("invoices")
      .update({
        status,
      })
      .eq("id", id);

    if (error) {
      console.error(error);
      alert("Failed to update status");
      return;
    }

    loadInvoices();
  }

  const processedInvoices = invoices.map(
    (invoice) => {
      const isOverdue =
        invoice.due_date &&
        new Date(invoice.due_date) <
          new Date() &&
        invoice.status !== "Paid";

      return {
        ...invoice,
        status: isOverdue
          ? "Overdue"
          : invoice.status,
      };
    } 
  );


  const filteredInvoices = processedInvoices.filter(
    (invoice) => {
      const matchesSearch =
        invoice.customer_name
          .toLowerCase()
          .includes(
            searchTerm.toLowerCase()
          );

      const matchesStatus =
        statusFilter === "All"
          ? true
          : invoice.status === statusFilter;

      return (
        matchesSearch && matchesStatus
      );
    }
  );

  const totalRevenue = invoices
  .filter(
    (invoice) =>
      invoice.status === "Paid"
  )
  .reduce(
    (sum, invoice) =>
      sum + Number(invoice.amount),
    0
  );

  const pendingInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "Draft"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

  <div>
    <h1 className="text-4xl font-bold">
      Invoices
    </h1>

    <p className="text-slate-400 mt-2">
      Create, manage and track customer invoices.
    </p>
  </div>

  <button
    onClick={() => setShowModal(true)}
    className="
      bg-blue-600
      hover:bg-blue-700
      text-white
      px-6
      py-3
      rounded-xl
      font-medium
    "
  >
    + New Invoice
  </button>

</div>

       <div className="grid md:grid-cols-3 gap-6 mb-8">

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Paid Revenue
    </p>

    <h3 className="text-4xl font-bold text-green-400 mt-2">
      {formatCurrency(totalRevenue)}
    </h3>
  </div>

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Pending Invoices
    </p>

    <h3 className="text-4xl font-bold text-orange-400 mt-2">
      {pendingInvoices}
    </h3>
  </div>

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Total Invoices
    </p>

    <h3 className="text-4xl font-bold text-cyan-400 mt-2">
      {invoices.length}
    </h3>
  </div>

</div>
   

      <div className="
          flex-1
          bg-slate-900
          border
          border-slate-800
          rounded-xl
          px-4
          py-3
          text-white
          placeholder:text-slate-500
          ">
        <input
          type="text"
          placeholder="Search customer..."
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
          placeholder:text-slate-500
          "
          />

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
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
            <option>Draft</option>
            <option>Sent</option>
            <option>Paid</option>
            <option>Overdue</option>
          </select>
      </div>

      {loading && (
        <div className="text-center py-10">
          Loading invoices...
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
              <tr className="border-b">
                <th className="text-left py-3 text-slate-400">
                  Invoice #
                </th>
                <th className="text-left py-3 text-slate-400">
                  Customer
                </th>
                <th className="text-left py-3 text-slate-400">
                  Amount
                </th>
                <th className="text-left py-3 text-slate-400">
                  Due Date
                </th>
                <th className="text-left py-3 text-slate-400">
                  Status
                </th>
                <th className="text-left py-3 text-slate-400">
                  Actions
                </th>
                <th className="text-left py-3 text-slate-400">
                  Subtotal
                </th>

                  <th className="text-left py-3 text-slate-400">
                   VAT
                </th>

                <th className="text-left py-3 text-slate-400">
                  Total
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredInvoices.map(
                (invoice) => (
                  <tr
                    key={invoice.id}
                      className="
                    border-b
                    border-slate-800
                    hover:bg-slate-800
                    transition-colors
                    "
                  >
                    <td className="py-3">
                      {invoice.invoice_number}
                    </td>
                    <td className="py-3">
                      {
                        invoice.customer_name
                      }
                    </td>

                    <td>
                      {formatCurrency(
                        Number(invoice.subtotal || 0)
                      )}
                    </td>

                    <td>
                      {formatCurrency(
                        Number(invoice.vat_amount || 0)
                      )}
                    </td>

                    <td>
                      {formatCurrency(
                        Number(
                        invoice.total_amount ||
                        invoice.amount
                        )
                      )}
                    </td>

                    <td>
                      {invoice.due_date ||
                        "-"}
                    </td>

                    <td>
                      <select
                        value={invoice.status}
                        onChange={(e) =>
                          updateStatus(
                            invoice.id,
                            e.target.value
                          )
                        }
                          className="
                          bg-slate-800
                          border
                          border-slate-700
                          rounded-lg
                          px-2
                          py-1
                          text-white
                          "
                      >
                        <option>Draft</option>
                        <option>Sent</option>
                        <option>Paid</option>
                        <option>Overdue</option>
                      </select>
                    </td>

                    <td className="flex gap-2 py-3">
                      <button
  onClick={async () => {
    await generateInvoicePdf({
      invoiceNumber:
        invoice.invoice_number ||
        invoice.id,

      customerName:
        invoice.customer_name,

      amount:
        Number(invoice.amount),

      subtotal:
        Number(
      invoice.subtotal || 0
      ),

      vatAmount:
        Number(
        invoice.vat_amount || 0
      ),

      status:
        invoice.status,

      createdAt:
        invoice.due_date ||
        new Date().toISOString(),

      companyName:
        companySettings?.company_name,

      companyEmail:
        companySettings?.email,

      companyPhone:
        companySettings?.phone,

      companyAddress:
        companySettings?.address,

      vatNumber:
        companySettings?.vat_number,

      logoUrl:
        companySettings?.logo_url,
    });
  }}
  className="bg-purple-600 text-white px-3 py-2 rounded"
>
  PDF
</button>
                      <button
                        onClick={() =>
                          updateStatus(
                            invoice.id,
                            "Paid"
                          )
                        }
                        className="bg-blue-600 text-white px-3 py-2 rounded"
                      >
                        Paid
                      </button>

                      <button
                        onClick={() =>
                          deleteInvoice(
                            invoice.id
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

              {filteredInvoices.length ===
                0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center py-6 text-gray-500"
                  >
                    No invoices found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl w-96 text-white">
            <h2 className="text-2xl font-bold mb-4">
              New Invoice
            </h2>

            <input
              type="text"
              placeholder="Customer Name"
              value={customerName}
              onChange={(e) =>
                setCustomerName(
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
              mb-3
              text-white
              placeholder:text-slate-500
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
              className="w-full border rounded-lg px-4 py-2 mb-3"
            />

            <input
              type="date"
              value={dueDate}
              onChange={(e) =>
                setDueDate(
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
              mb-4
              text-white
              "
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setShowModal(false)
                }
                className="
                bg-slate-700
                hover:bg-slate-600
                text-white
                px-4
                py-2
                rounded-xl
                "
              >
                Cancel
              </button>

              <button
                onClick={addInvoice}
                className="
                bg-blue-600
                hover:bg-blue-700
                text-white
                px-4
                py-2
                rounded-xl
                "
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