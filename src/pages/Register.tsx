import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

export default function Register() {
const [name, setName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [confirmPassword, setConfirmPassword] =
  useState("");

const [loading, setLoading] =
  useState(false);

  const navigate = useNavigate();

  async function handleRegister(
  e: React.FormEvent
) {
  e.preventDefault();

  if (password !== confirmPassword) {
    alert("Passwords do not match");
    return;
  }

  setLoading(true);

  const { error } =
    await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
        },
      },
    });

  setLoading(false);

  if (error) {
    alert(error.message);
    return;
  }

  alert(
    "Registration successful. You can now sign in."
  );

  navigate("/login");
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">

          <div className="text-center mb-8">

            <h1 className="text-5xl font-bold text-white">
              BizPilot
            </h1>

            <p className="text-slate-400 mt-3">
              Join BizPilot and manage
              your business smarter.
            </p>

          </div>

          <form
            onSubmit={handleRegister}
            className="space-y-4"
          >
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) =>
              setName(e.target.value)
            }
            className="
            w-full
            bg-slate-800
            border
            border-slate-700
            rounded-xl
            p-3
            text-white
            "
            />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              className="
                w-full
                bg-slate-800
                border
                border-slate-700
                rounded-xl
                p-3
                text-white
              "
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) =>
                setPassword(
                  e.target.value
                )
              }
              className="
                w-full
                bg-slate-800
                border
                border-slate-700
                rounded-xl
                p-3
                text-white
              "
            />

              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(
                    e.target.value
                  )
                }
                className="
                w-full
                bg-slate-800
                border
                border-slate-700
                rounded-xl
                p-3
                  text-white
                "
              />

            <button
              type="submit"
              disabled={loading}
              className="
                w-full
                bg-blue-600
                hover:bg-blue-700
                text-white
                rounded-xl
                py-3
                font-medium
              "
            >
              {loading
                ? "Creating Account..."
                : "Create Account"}
            </button>
          </form>

          <p className="text-center mt-6 text-slate-400">

            Already have an account?

            <Link
              to="/login"
              className="text-cyan-400 ml-2"
            >
              Sign In
            </Link>

          </p>

        </div>

      </div>

    </div>
  );
}