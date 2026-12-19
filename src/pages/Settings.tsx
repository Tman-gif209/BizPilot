import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { supabase } from "../services/supabase";

type CompanyForm = {
  company_name: string;
  registration_number: string;
  vat_number: string;
  email: string;
  phone: string;
  address: string;
  invoice_prefix: string;
  logo_url: string;
};

const emptyForm: CompanyForm = {
  company_name: "", registration_number: "", vat_number: "", email: "",
  phone: "", address: "", invoice_prefix: "INV", logo_url: "",
};

type FieldName = Exclude<keyof CompanyForm, "logo_url" | "address">;
const fields: { key: FieldName; label: string; type?: string; required?: boolean }[] = [
  { key: "company_name", label: "Company Name", required: true },
  { key: "registration_number", label: "Registration Number" },
  { key: "vat_number", label: "VAT Number" },
  { key: "email", label: "Company Email", type: "email", required: true },
  { key: "phone", label: "Phone Number", type: "tel", required: true },
  { key: "invoice_prefix", label: "Invoice Prefix", required: true },
];

export default function Settings() {
  const [form, setForm] = useState<CompanyForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { void loadSettings(); }, []);

  async function getUserId() {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadSettings() {
    setLoading(true);
    setError("");
    try {
      const userId = await getUserId();
      const { data, error: queryError } = await supabase
        .from("company_settings").select("*").eq("user_id", userId).maybeSingle();
      if (queryError) throw queryError;
      if (data) {
        setForm({
          company_name: data.company_name || "",
          registration_number: data.registration_number || "",
          vat_number: data.vat_number || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          invoice_prefix: data.invoice_prefix || "INV",
          logo_url: data.logo_url || "",
        });
      }
    } catch (err) {
      console.error("Unable to load company settings", err);
      setError("Unable to load company settings. Please try again.");
    } finally { setLoading(false); }
  }

  function changeField(key: keyof CompanyForm, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setNotice("");
  }

  async function uploadLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setNotice("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPG or WebP logo.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("The logo must be smaller than 2 MB.");
      event.target.value = "";
      return;
    }
    setUploadingLogo(true);
    try {
      const userId = await getUserId();
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${userId}/${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("company-logos").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("company-logos").getPublicUrl(path);
      setForm((previous) => ({ ...previous, logo_url: data.publicUrl }));
      setNotice("Logo uploaded. Select Save Settings to store it in your company profile.");
    } catch (err) {
      console.error("Logo upload failed", err);
      setError("Logo upload failed. Check that the company-logos storage bucket and its policies allow your account to upload images.");
    } finally {
      setUploadingLogo(false);
      event.target.value = "";
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const cleaned: CompanyForm = {
      ...form,
      company_name: form.company_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      invoice_prefix: form.invoice_prefix.trim().toUpperCase(),
      registration_number: form.registration_number.trim(),
      vat_number: form.vat_number.trim(),
      address: form.address.trim(),
    };
    if (!cleaned.company_name || !cleaned.email || !cleaned.phone || !cleaned.invoice_prefix) {
      setError("Complete the company name, email, phone number and invoice prefix.");
      return;
    }
    if (!/^[A-Z0-9-]{1,12}$/.test(cleaned.invoice_prefix)) {
      setError("Invoice prefix must be 1–12 letters, numbers or hyphens.");
      return;
    }
    setSaving(true);
    try {
      const userId = await getUserId();
      const { error: saveError } = await supabase.from("company_settings")
        .upsert({ user_id: userId, ...cleaned }, { onConflict: "user_id" });
      if (saveError) throw saveError;
      setForm(cleaned);
      setNotice("Company settings saved successfully.");
    } catch (err) {
      console.error("Settings save failed", err);
      setError("Unable to save company settings. Check the console and your Supabase permissions.");
    } finally { setSaving(false); }
  }

  const inputClass = "mt-1 block w-full min-w-0 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30";
  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7">
        <h1 className="break-words text-2xl font-bold sm:text-4xl">Company Settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Manage your company information, invoice branding and contact details.
        </p>
      </header>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-700 bg-red-950/60 p-4 text-sm text-red-200">
        {error} {loading === false && <button type="button" onClick={() => void loadSettings()} className="ml-2 underline">Reload</button>}
      </div>}
      {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-700 bg-emerald-950/40 p-4 text-sm text-emerald-200">{notice}</p>}

      {loading ? <p role="status" className="py-12 text-center text-slate-400">Loading settings...</p> : (
        <form onSubmit={(event) => void saveSettings(event)} className="mx-auto max-w-5xl space-y-5">
          <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6" aria-labelledby="company-details-title">
            <h2 id="company-details-title" className="mb-5 text-xl font-semibold">Company Details</h2>
            <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map(({ key, label, type, required }) => (
                <label key={key} className="block min-w-0 text-sm font-medium text-slate-200">
                  {label}{required && <span className="ml-1 text-cyan-400" aria-hidden="true">*</span>}
                  <input type={type || "text"} required={required} value={form[key]}
                    maxLength={key === "invoice_prefix" ? 12 : undefined}
                    onChange={(event) => changeField(key, event.target.value)}
                    className={inputClass} />
                </label>
              ))}
              <label className="block min-w-0 text-sm font-medium text-slate-200 md:col-span-2">
                Company Address
                <textarea rows={4} value={form.address} onChange={(event) => changeField("address", event.target.value)}
                  className={`${inputClass} resize-y`} />
              </label>
            </div>
            <p className="mt-4 text-xs text-slate-400">Invoice prefix example: INV. Changes affect newly created invoice numbers.</p>
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6" aria-labelledby="branding-title">
            <h2 id="branding-title" className="mb-3 text-xl font-semibold">Company Branding</h2>
            <p className="mb-4 text-sm text-slate-400">Upload a PNG, JPG or WebP logo, up to 2 MB. Your logo may appear on exported documents.</p>
            <label className="block text-sm font-medium text-slate-200" htmlFor="company-logo">Company Logo</label>
            <input id="company-logo" type="file" accept="image/png,image/jpeg,image/webp"
              disabled={uploadingLogo || saving} onChange={(event) => void uploadLogo(event)}
              className="mt-2 block w-full min-w-0 rounded-xl border border-slate-700 bg-slate-800 p-3 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-white" />
            {uploadingLogo && <p role="status" className="mt-3 text-sm text-cyan-300">Uploading logo...</p>}
            {form.logo_url && <div className="mt-5 rounded-xl border border-slate-700 bg-slate-800 p-4">
              <p className="mb-3 text-sm text-slate-400">Logo Preview</p>
              <img src={form.logo_url} alt="Company logo preview" className="max-h-28 max-w-full object-contain" />
            </div>}
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="submit" disabled={saving || uploadingLogo}
              className="w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
