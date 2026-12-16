import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";


interface Lead {
  id: number;
  name: string;
  email: string;
  company: string;
  value: number;
  stage: string;
  converted: boolean;
}

const stages = [
  "New Lead",
  "Contacted",
  "Qualified",
  "Proposal Sent",
  "Won"
];

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [value, setValue] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    loadLeads();
  }, []);

  async function loadLeads() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("leads")
    .select("*")
    .eq("user_id", user?.id);

  setLeads((data as Lead[]) || []);
}

  async function addLead() {
    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      alert("Please enter a valid email address");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("leads")
      .insert([
        {
          name,
          email,
          company,
          value: Number(value),
          stage: "New Lead",
          converted: false,
          user_id: user?.id,
        },
      ]);

    if (error) {
      console.error(error);
      return;
    }

    setName("");
    setEmail("");
    setCompany("");
    setValue("");
    setShowModal(false);

    loadLeads();
  }

  async function moveLead(
    id: number,
    stage: string
  ) {
    await supabase
      .from("leads")
      .update({ stage })
      .eq("id", id);

    loadLeads();
  }

  async function convertToCustomer(
  lead: Lead
) {
  const { data: existingCustomer } =
    await supabase
      .from("customers")
      .select("*")
      .eq("email", lead.email)
      .maybeSingle();

  if (existingCustomer) {
    alert("Customer already exists");
    return;
  }

const {
  data: { user },
} = await supabase.auth.getUser();

await supabase
  .from("customers")
  .insert([
    {
      name: lead.name,
      email: lead.email,
      status: "Active",
      user_id: user?.id,
    },
  ]);

if (error) {
  console.error(error);
  alert("Failed to convert lead");
  return;
}

  await supabase
    .from("leads")
    .update({
      converted: true,
    })
    .eq("id", lead.id);

  alert(
    "Lead successfully converted to customer!"
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase
    .from("activities")
    .insert([
      {
        action: `Lead converted: ${lead.name}`,
        user_id: user?.id,
      },
  ] );

  loadLeads();
}


  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">
            Leads Pipeline
          </h1>

          <p className="text-slate-400 mt-2">
            Track and convert prospects into customers.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700
                px-6
                py-3
                rounded-xl
                text-white"
        >
          + Add Lead
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Total Leads
    </p>

    <h3 className="text-4xl font-bold mt-2">
      {leads.length}
    </h3>
  </div>

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Won Deals
    </p>

    <h3 className="text-4xl font-bold mt-2 text-green-400">
      {
        leads.filter(
          lead => lead.stage === "Won"
        ).length
      }
    </h3>
  </div>

  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
    <p className="text-slate-400 text-sm">
      Pipeline Value
    </p>

    <h3 className="text-4xl font-bold mt-2 text-cyan-400">
      R{" "}
      {leads
        .reduce(
          (sum, lead) =>
            sum + Number(lead.value),
          0
        )
        .toFixed(2)}
    </h3>
  </div>

</div>

      <div className="grid grid-cols-5 gap-4">
        {stages.map((stage) => (
          <div
            key={stage}
            className="
              bg-slate-900
              border
              border-slate-800
              rounded-3xl
              p-4
              "

          >
            <h2 className="font-bold mb-4">
              {stage}
            </h2>

            {leads
              .filter(
                (lead) => lead.stage === stage
              )
              .map((lead) => (
                <div
                  key={lead.id}
                  className="
                  bg-slate-800
                  hover:bg-slate-700
                  transition-all
                  p-4
                  rounded-2xl
                  mb-3
                  "
                >
                  <h3 className="font-semibold">
                    {lead.name}
                  </h3>

                  <p>{lead.company}</p>

                  <p className="text-sm text-gray-600">
                    {lead.email}
                  </p>

                  <p>
                    R{" "}
                    {Number(lead.value).toFixed(2)}
                  </p>

                  <select
                    value={lead.stage}
                    onChange={(e) =>
                      moveLead(
                        lead.id,
                        e.target.value
                      )
                    }
                    className="
                    w-full
                    mt-3
                      bg-slate-900
                    border
                    border-slate-700
                    rounded-xl
                    p-2
                    text-white
                    "
                  >
                    {stages.map((s) => (
                      <option
                        key={s}
                        value={s}
                      >
                        {s}
                      </option>
                    ))}
                  </select>
                  {lead.stage === "Won" && !lead.converted && (
                    <button
                      onClick={() => convertToCustomer(lead)}
                      className="w-full mt-2 bg-green-600 text-white py-2 rounded"
                    >
                      Convert to Customer
                    </button>
                  )}

                  {lead.converted && (
                    <div className="mt-2 bg-green-100 text-green-700 text-center py-2 rounded">
                      ✅ Converted
                    </div>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center">
          <div className="bg-slate-900 border border-slate-800 text-white w-96 p-6 rounded-3xl">
            <h2 className="text-2xl font-bold mb-4">
              Add Lead
            </h2>

            <input
              placeholder="Lead Name"
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              className="w-full border rounded p-2 mb-3"
            />

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              className="w-full border rounded p-2 mb-3"
            />

            <input
              placeholder="Company"
              value={company}
              onChange={(e) =>
                setCompany(e.target.value)
              }
              className="w-full border rounded p-2 mb-3"
            />

            <input
              placeholder="Potential Value"
              value={value}
              onChange={(e) =>
                setValue(e.target.value)
              }
              className="w-full border rounded p-2 mb-4"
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
                onClick={addLead}
                className="bg-green-600 text-white px-4 py-2 rounded"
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