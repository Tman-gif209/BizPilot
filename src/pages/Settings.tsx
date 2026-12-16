import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

export default function Settings() {
  const navigate = useNavigate();

  const [loading, setLoading] =
    useState(false);

  const [uploadingLogo, setUploadingLogo] =
    useState(false);

  const [form, setForm] = useState({
    company_name: "",
    registration_number: "",
    vat_number: "",
    email: "",
    phone: "",
    address: "",
    invoice_prefix: "INV",
    logo_url: "",
  });

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { data, error } =
      await supabase
        .from("company_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

    if (!error && data) {
      setForm({
        company_name:
          data.company_name || "",
        registration_number:
          data.registration_number || "",
        vat_number:
          data.vat_number || "",
        email: data.email || "",
        phone: data.phone || "",
        address: data.address || "",
        invoice_prefix:
          data.invoice_prefix || "INV",
        logo_url:
          data.logo_url || "",
      });
    }
  }

  async function uploadLogo(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      e.target.files?.[0];

    if (!file) return;

    try {
      setUploadingLogo(true);

      const {
        data: { user },
      } =
        await supabase.auth.getUser();

      if (!user) return;

      const fileExt =
        file.name
          .split(".")
          .pop();

      const fileName =
        `${user.id}-${Date.now()}.${fileExt}`;

      const { error } =
        await supabase.storage
          .from("company-logos")
          .upload(
            fileName,
            file,
            {
              upsert: true,
            }
          );

      if (error) {
        throw error;
      }

      const { data } =
        supabase.storage
          .from("company-logos")
          .getPublicUrl(
            fileName
          );

      setForm((prev) => ({
        ...prev,
        logo_url:
          data.publicUrl,
      }));

      alert(
        "Logo uploaded successfully."
      );
    } catch (error: any) {
      alert(
        error.message ||
          "Upload failed."
      );
    } finally {
      setUploadingLogo(false);
    }
  }

  async function saveSettings() {
    setLoading(true);

    try {
      const {
        data: { user },
      } =
        await supabase.auth.getUser();

      if (!user) {
        throw new Error(
          "User not found"
        );
      }

      const { error } =
        await supabase
          .from(
            "company_settings"
          )
          .upsert(
            {
              user_id: user.id,
              ...form,
            },
            {
              onConflict:
                "user_id",
            }
          );

      if (error) {
        throw error;
      }

      alert(
        "Settings saved successfully."
      );
    } catch (error: any) {
      alert(
        error.message ||
          "Failed to save settings."
      );
      navigate("/dashboard");

    } finally {
      setLoading(false);
      if (
  !form.company_name ||
  !form.email ||
  !form.phone
) {
  alert(
    "Please complete Company Name, Email and Phone Number."
  );
  setLoading(false);
  return;
}
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">

      <div className="mb-8">
        <h1 className="text-4xl font-bold">
          Company Settings
        </h1>

        <p className="text-slate-400 mt-2">
          Configure company
          information, branding,
          invoices and business
          details.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 grid gap-4">

        <input
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="Company Name"
          value={
            form.company_name
          }
          onChange={(e) =>
            setForm({
              ...form,
              company_name:
                e.target.value,
            })
          }
        />

        <input
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="Registration Number"
          value={
            form.registration_number
          }
          onChange={(e) =>
            setForm({
              ...form,
              registration_number:
                e.target.value,
            })
          }
        />

        <input
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="VAT Number"
          value={
            form.vat_number
          }
          onChange={(e) =>
            setForm({
              ...form,
              vat_number:
                e.target.value,
            })
          }
        />

        <input
          type="email"
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="Email Address"
          value={
            form.email
          }
          onChange={(e) =>
            setForm({
              ...form,
              email:
                e.target.value,
            })
          }
        />

        <input
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="Phone Number"
          value={
            form.phone
          }
          onChange={(e) =>
            setForm({
              ...form,
              phone:
                e.target.value,
            })
          }
        />

        <textarea
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white min-h-[120px]"
          placeholder="Company Address"
          value={
            form.address
          }
          onChange={(e) =>
            setForm({
              ...form,
              address:
                e.target.value,
            })
          }
        />

        <input
          className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-white"
          placeholder="Invoice Prefix"
          value={
            form.invoice_prefix
          }
          onChange={(e) =>
            setForm({
              ...form,
              invoice_prefix:
                e.target.value,
            })
          }
        />

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">

          <label className="block text-sm text-slate-400 mb-3">
            Company Logo
          </label>

          <input
            type="file"
            accept="image/*"
            onChange={
              uploadLogo
            }
            className="text-white"
          />

          {uploadingLogo && (
            <p className="text-cyan-400 mt-3">
              Uploading logo...
            </p>
          )}

        </div>

        {form.logo_url && (
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4">

            <p className="text-slate-400 text-sm mb-3">
              Logo Preview
            </p>

            <img
              src={
                form.logo_url
              }
              alt="Company Logo"
              className="h-24 object-contain"
            />

          </div>
        )}

        <button
          onClick={
            saveSettings
          }
          disabled={
            loading
          }
          className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl text-white font-medium"
        >
          {loading
            ? "Saving..."
            : "Save Settings"}
        </button>

      </div>

    </div>
  );
}