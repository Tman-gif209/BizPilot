import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../services/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] =
    useState(false);

  const [loginError, setLoginError] =
    useState("");

  const navigate = useNavigate();

  async function handleLogin(
    e: React.FormEvent
  ) {
    e.preventDefault();

    setLoading(true);
    setLoginError("");

    const { error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    setLoading(false);

    if (error) {
      setLoginError(
        "Incorrect email address or password. Please try again."
      );
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: settings } = await supabase
      .from("company_settings")
      .select("*")
      .eq("user_id", user?.id)
      .maybeSingle();

    const profileComplete =
      settings?.company_name &&
      settings?.email &&
      settings?.phone;

    if (!profileComplete) {
      navigate("/settings");
    } else {
      navigate("/dashboard");
  }
}

  async function handleForgotPassword() {
    if (!email) {
      alert(
        "Please enter your email address first."
      );
      return;
    }

    const { error } =
      await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo:
            window.location.origin +
            "/reset-password",
        }
      );

    if (error) {
      if (
        error.message
          .toLowerCase()
          .includes("rate")
      ) {
        alert(
          "You have requested too many password reset emails. Please wait a few minutes and try again."
        );
      } else {
        alert(error.message);
      }

      return;
    }

    alert(
      "Password reset email sent successfully. Please check your inbox."
    );
  }

  return (
    <div className="min-h-dvh w-full bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center px-4 py-6 sm:p-6">      <div className="w-full max-w-md">
        <div className="w-full min-w-0 bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8">

          <div className="text-center mb-8">
            <img
              src="/logo.png"
              alt="BizPilot"
              className="h-16 mx-auto mb-4"
            />

            <h1 className="text-3xl sm:text-5xl font-bold text-white">
              BizPilot
            </h1>

            <p className="text-slate-400 mt-3">
              Business Operating System
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="space-y-4"
          >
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
                text-base
                min-h-12
              "
            />

            <div className="relative">
              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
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
                  pr-16
                  text-white
                  text-base
                  min-h-12
                "
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                className="
                  absolute
                  right-3
                  top-1/2
                  -translate-y-1/2
                  text-sm
                  text-cyan-400
                "
              >
                {showPassword
                  ? "Hide"
                  : "Show"}
              </button>
            </div>

            {loginError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
                {loginError}
              </div>
            )}

            <div className="text-right">
              <button
                type="button"
                onClick={
                  handleForgotPassword
                }
                className="
                  text-cyan-400
                  text-sm
                  hover:text-cyan-300
                "
              >
                Forgot Password?
              </button>
            </div>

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
                ? "Signing In..."
                : "Sign In"}
            </button>
          </form>

          <p className="text-center mt-6 text-slate-400">
            Don't have an account?

            <Link
              to="/register"
              className="text-cyan-400 ml-2"
            >
              Register
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
  }