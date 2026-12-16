import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";

interface Customer {
  id: number;
  name: string;
  email: string;
  status: string;
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editingCustomer, setEditingCustomer] =
  useState<Customer | null>(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("user_id", user?.id)
      .order("id");

    if (error) {
      console.error(error);
    } else {
      setCustomers((data as Customer[]) || []);
    }

    setLoading(false);
  }

  async function saveCustomer() {
  if (!name || !email) {
    alert("Please fill in all fields");
    return;
  }

  if (editingCustomer) {
    const { error } = await supabase
      .from("customers")
      .update({
        name,
        email,
      })
      .eq("id", editingCustomer.id);

    if (error) {
      console.error(error);
      alert("Failed to update customer");
      return;
    }

  } else {

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("customers")
      .insert([
        {
          name,
          email,
          status: "Active",
          user_id: user?.id,
        },
      ]);

      await supabase
        .from("activities")
        .insert([
          {
            action: `Customer created: ${name}`,
            user_id: user?.id,
          },
      ]);

    if (error) {
      console.error(error);
      alert("Failed to add customer");
      return;
    }
  }

  setName("");
  setEmail("");
  setEditingCustomer(null);
  setShowModal(false);

  loadCustomers();
}

  async function deleteCustomer(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      alert("Failed to delete customer");
      return;
    }

    loadCustomers();
  }

  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(search.toLowerCase()) ||
      customer.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold">
            Customers
          </h1>

          <p className="text-slate-400 mt-2">
            Manage and grow your customer relationships.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
        >
          + Add Customer
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <input
          type="text"
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="
          w-full
          bg-slate-800
          border
          border-slate-700
          rounded-xl
          px-4
          py-3
          mb-6
          text-white
          placeholder:text-slate-500
          "
        />

        <div className="grid md:grid-cols-3 gap-6 mb-8">

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-slate-400 text-sm">
                  Total Customers
                </p>

                <h3 className="text-4xl font-bold mt-2">
                  {customers.length}
                </h3>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-slate-400 text-sm">
                  Active Customers
                </p>

                <h3 className="text-4xl font-bold mt-2 text-cyan-400">
                  {
                    customers.filter(
                      customer => customer.status === "Active"
                    ).length
                  }
                </h3>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <p className="text-slate-400 text-sm">
                  Search Results
                </p>

                <h3 className="text-4xl font-bold mt-2 text-purple-400">
                  {filteredCustomers.length}
                </h3>
             </div>

            </div>


        {loading ? (
          <div className="text-center py-10">
            Loading customers...
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3">Name</th>
                <th className="text-left py-3">Email</th>
                <th className="text-left py-3">Status</th>
                <th className="text-left py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr
                  key={customer.id}
                  className="border-b border-slate-800 hover:bg-slate-800 transition-colors"
                >
                  <td className="py-4">{customer.name}</td>

                  <td>{customer.email}</td>

                  <td>
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${
                        customer.status === "Active"
                          ? "bg-green-500/20 text-green-400"
                          : "bg-yellow-500/20 text-yellow-400"
                      }`}
                    >
                      {customer.status}
                    </span>
                  </td>

                  <td>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setEditingCustomer(customer);
                          setName(customer.name);
                          setEmail(customer.email);
                          setShowModal(true);
                        }}
                        className="bg-blue-500 text-white px-3 py-2 rounded"
                        >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteCustomer(customer.id)}
                        className="bg-red-500 text-white px-3 py-2 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="text-center py-6 text-gray-500"
                  >
                    <div className="py-12 text-center">
                      <div className="text-4xl mb-3">
                        👥
                      </div>

                      <p className="text-white text-lg font-medium">
                        No customers found
                      </p>

                      <p className="text-slate-400 mt-2">
                        Add your first customer to start growing your business.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex justify-center items-center z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-96">
            <h2 className="text-2xl font-bold text-white mb-4">
              {editingCustomer ? "Edit Customer" : "Add Customer"}
            </h2>

            <input
              type="text"
              placeholder="Customer Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              type="email"
              placeholder="Customer Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="
              w-full
              bg-slate-800
              border
              border-slate-700
              rounded-xl
              px-4
              py-3
              mb-5
              text-white
              placeholder:text-slate-500
            "
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                setShowModal(false);
                setEditingCustomer(null);
                setName("");
                setEmail("");
              }}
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
              onClick={saveCustomer}
              className="
              bg-blue-600
              hover:bg-blue-700
              text-white
              px-4
              py-2
              rounded-xl
            "
          >
            {editingCustomer ? "Update" : "Save"}
          </button>
        </div>
      </div>
    </div>
  )}
    </div>
  );
}