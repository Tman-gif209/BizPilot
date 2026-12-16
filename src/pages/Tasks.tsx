import { useEffect, useState } from "react";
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

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", user?.id)
      .order("id");

    setTasks((data as Task[]) || []);
  }

  async function addTask() {
  if (!title) {
    alert("Please enter a task");
    return;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase.from("tasks").insert([
    {
      title,
      status: "Pending",
      user_id: user?.id,
    },
  ]);

  await supabase
    .from("activities")
    .insert([
      {
        action: `Task created: ${title}`,
        user_id: user?.id,
      },
    ]);

  setTitle("");
  setShowModal(false);
  loadTasks();
}

  async function toggleTask(task: Task) {
    const newStatus =
      task.status === "Completed"
        ? "Pending"
        : "Completed";

    await supabase
      .from("tasks")
      .update({
        status: newStatus,
      })
      .eq("id", task.id);

    loadTasks();
  }

  async function deleteTask(id: number) {
    await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    loadTasks();
  }

  const completedTasks =
    tasks.filter(
      (task) => task.status === "Completed"
    ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold">
            Tasks
          </h1>

          <p className="text-slate-400 mt-2">
            Manage work and track progress.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl"
        >
          + Add Task
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-8">
        <p className="text-slate-400 text-sm">
          Task Progress
        </p>

        <h2 className="text-4xl font-bold text-cyan-400 mt-2">
          {completedTasks} / {tasks.length}
        </h2>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        {tasks.length === 0 ? (
          <div className="text-center py-12">
            No tasks yet.
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="flex justify-between items-center py-4 border-b border-slate-800 hover:bg-slate-800 px-3 rounded-xl transition-colors"
            >
              <div>
                <h3 className="font-medium">
                  {task.title}
                </h3>

                <span
                  className={
                    task.status === "Completed"
                      ? "text-green-400"
                      : "text-yellow-400"
                  }
                >
                  {task.status}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() =>
                    toggleTask(task)
                  }
                  className="bg-green-600 hover:bg-green-700 px-3 py-2 rounded-xl"
                >
                  ✓
                </button>

                <button
                  onClick={() =>
                    deleteTask(task.id)
                  }
                  className="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-xl"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex justify-center items-center">

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-96">

            <h2 className="text-2xl font-bold mb-4">
              Add Task
            </h2>

            <input
              type="text"
              value={title}
              placeholder="Task title"
              onChange={(e) =>
                setTitle(e.target.value)
              }
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 mb-4 text-white"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setShowModal(false)
                }
                className="bg-slate-700 px-4 py-2 rounded-xl"
              >
                Cancel
              </button>

              <button
                onClick={addTask}
                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl"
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