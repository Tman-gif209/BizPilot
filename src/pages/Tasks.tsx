import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../services/supabase";

interface Task {
  id: number;
  title: string;
  status: string;
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => { void loadTasks(); }, []);

  async function getUserId() {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Please sign in again.");
    return user.id;
  }

  async function loadTasks() {
    setLoading(true);
    try {
      const userId = await getUserId();
      const { data, error: queryError } = await supabase.from("tasks")
        .select("*").eq("user_id", userId).order("id");
      if (queryError) throw queryError;
      setTasks((data as Task[]) || []);
      setError("");
    } catch (err) {
      console.error("Unable to load tasks", err);
      setError("Unable to load tasks. Please try again.");
    } finally { setLoading(false); }
  }

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError("Please enter a task title.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const userId = await getUserId();
      const { error: insertError } = await supabase.from("tasks").insert([{
        title: trimmed, status: "Pending", user_id: userId,
      }]);
      if (insertError) throw insertError;
      const { error: activityError } = await supabase.from("activities").insert([{
        action: `Task created: ${trimmed}`, user_id: userId,
      }]);
      if (activityError) console.warn("Task saved but activity log failed", activityError);
      setTitle("");
      setShowModal(false);
      await loadTasks();
    } catch (err) {
      console.error("Unable to add task", err);
      setFormError("Unable to save task. Please try again.");
    } finally { setSaving(false); }
  }

  async function toggleTask(task: Task) {
    setBusyId(task.id);
    try {
      const userId = await getUserId();
      const status = task.status === "Completed" ? "Pending" : "Completed";
      const { error: updateError } = await supabase.from("tasks")
        .update({ status }).eq("id", task.id).eq("user_id", userId);
      if (updateError) throw updateError;
      await loadTasks();
    } catch (err) {
      console.error("Unable to update task", err);
      setError("Unable to change task status. Please try again.");
    } finally { setBusyId(null); }
  }

  async function deleteTask(task: Task) {
    if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;
    setBusyId(task.id);
    try {
      const userId = await getUserId();
      const { error: deleteError } = await supabase.from("tasks")
        .delete().eq("id", task.id).eq("user_id", userId);
      if (deleteError) throw deleteError;
      await loadTasks();
    } catch (err) {
      console.error("Unable to delete task", err);
      setError("Unable to delete task. Please try again.");
    } finally { setBusyId(null); }
  }

  const completed = tasks.filter((task) => task.status === "Completed").length;
  const pending = tasks.length - completed;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const visibleTasks = tasks.filter((task) => filter === "All" ||
    (filter === "Completed" ? task.status === "Completed" : task.status !== "Completed"));

  return (
    <main className="min-h-screen min-w-0 bg-slate-950 px-4 py-6 text-white sm:px-6 lg:p-10">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-4xl">Tasks</h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">Manage work and track progress.</p>
        </div>
        <button type="button" onClick={() => { setFormError(""); setShowModal(true); }}
          className="w-full rounded-xl bg-blue-600 px-6 py-3 font-medium hover:bg-blue-700 sm:w-auto">+ Add Task</button>
      </header>

      <section aria-label="Task progress" className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Completed</p>
          <p className="mt-2 text-3xl font-bold text-green-400">{completed}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Pending</p>
          <p className="mt-2 text-3xl font-bold text-amber-400">{pending}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Progress</p>
          <p className="mt-2 text-3xl font-bold text-cyan-400">{progress}%</p>
          <div role="progressbar" aria-label="Task completion" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-cyan-400" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">Your Tasks</h2>
        <select aria-label="Filter tasks" value={filter} onChange={(event) => setFilter(event.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white sm:w-48">
          <option value="All">All tasks</option>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-4 text-red-200">
        {error} <button type="button" className="ml-2 underline" onClick={() => void loadTasks()}>Retry</button>
      </div>}
      <section aria-label="Task list" className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-5">
        {loading ? <p role="status" className="py-10 text-center text-slate-400">Loading tasks...</p> :
          visibleTasks.length === 0 ? <p className="py-10 text-center text-slate-400">No tasks found.</p> :
          <ul className="space-y-3">
            {visibleTasks.map((task) => (
              <li key={task.id} className="flex min-w-0 flex-col gap-4 rounded-xl bg-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className={`break-words font-medium ${task.status === "Completed" ? "text-slate-400 line-through" : "text-white"}`}>{task.title}</p>
                  <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${task.status === "Completed" ? "bg-green-900/50 text-green-300" : "bg-amber-900/50 text-amber-300"}`}>
                    {task.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                  <button type="button" disabled={busyId === task.id} onClick={() => void toggleTask(task)}
                    className="rounded-xl bg-green-700 px-4 py-3 text-sm font-medium hover:bg-green-800 disabled:opacity-50">
                    {task.status === "Completed" ? "Reopen" : "Complete"}
                  </button>
                  <button type="button" disabled={busyId === task.id} onClick={() => void deleteTask(task)}
                    className="rounded-xl bg-red-700 px-4 py-3 text-sm font-medium hover:bg-red-800 disabled:opacity-50">Delete</button>
                </div>
              </li>
            ))}
          </ul>}
      </section>

      {showModal && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4">
        <div role="dialog" aria-modal="true" aria-labelledby="add-task-title"
          className="my-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-xl sm:p-6">
          <h2 id="add-task-title" className="mb-4 text-xl font-bold">Add Task</h2>
          <form onSubmit={(event) => void addTask(event)} className="space-y-4">
            <label className="block text-sm">Task title
              <input autoFocus required maxLength={250} value={title} onChange={(event) => setTitle(event.target.value)}
                placeholder="What needs to be done?"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-500" />
            </label>
            {formError && <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">{formError}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" disabled={saving} onClick={() => setShowModal(false)}
                className="rounded-xl bg-slate-700 px-5 py-3 hover:bg-slate-600">Cancel</button>
              <button type="submit" disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 font-medium hover:bg-blue-700 disabled:opacity-50">
                {saving ? "Saving..." : "Save Task"}
              </button>
            </div>
          </form>
        </div>
      </div>}
    </main>
  );
}
