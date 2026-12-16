import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabase";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [passwordUpdated, setPasswordUpdated] =
    useState(false);

  const [linkValid, setLinkValid] =
    useState<boolean | null>(null);

  useEffect(() => {
  const {
    data: authListener,
  } = supabase.auth.onAuthStateChange(
    (event, session) => {
      if (
        event === "PASSWORD_RECOVERY" ||
        session
      ) {
        setLinkValid(true);
      }
    }
  );

  const timeout = setTimeout(() => {
    setLinkValid((current) =>
      current === null ? false : current
    );
  }, 3000);

  return () => {
    clearTimeout(timeout);
    authListener.subscription.unsubscribe();
  };
}, []);

  const passwordChecks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special:
      /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  const passwordScore = [
    passwordChecks.length,
    passwordChecks.uppercase,
    passwordChecks.lowercase,
    passwordChecks.number,
    passwordChecks.special,
  ].filter(Boolean).length;

  const strengthConfig = {
    0: {
      label: "Very Weak",
      colour: "bg-red-500",
      width: "0%",
    },
    1: {
      label: "Weak",
      colour: "bg-red-500",
      width: "20%",
    },
    2: {
      label: "Fair",
      colour: "bg-orange-500",
      width: "40%",
    },
    3: {
      label: "Good",
      colour: "bg-yellow-500",
      width: "60%",
    },
    4: {
      label: "Strong",
      colour: "bg-green-500",
      width: "80%",
    },
    5: {
      label: "Very Strong",
      colour: "bg-emerald-500",
      width: "100%",
    },
  };

  const strength =
    strengthConfig[
      passwordScore as keyof typeof strengthConfig
    ];

  const passwordStrong =
    passwordChecks.length &&
    passwordChecks.uppercase &&
    passwordChecks.lowercase &&
    passwordChecks.number &&
    passwordChecks.special;

  async function handleResetPassword(
    e: React.FormEvent
  ) {
    e.preventDefault();

    if (!passwordStrong) {
      alert(
        "Please create a stronger password."
      );
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    console.log(
      "Attempting password update..."
    );

    const { error } =
      await supabase.auth.updateUser({
        password,
      });

    console.log(
      "Password update successful"
    );
    
    console.log("Update Error:", error);

    setLoading(false);

    if (error) {
      console.error(
        "PASSWORD UPDATE ERROR:",
        error
      );

    alert(error.message);

      return;
    }


    setPasswordUpdated(true);
  }
  if (linkValid === null) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        Checking reset link...
      </div>
    );
  }
  if (linkValid === false) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">

          <h1 className="text-3xl font-bold text-red-400 mb-4">
            Invalid Reset Link
          </h1>

          <p className="text-slate-400 mb-6">
            This password reset link is
            invalid or has expired.
          </p>

          <Link
            to="/"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl"
          >
            Return to Login
          </Link>

        </div>
      </div>
    );
  }

  if (passwordUpdated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">

          <h1 className="text-3xl font-bold text-green-400 mb-4">
            Password Updated
          </h1>

          <p className="text-slate-400 mb-6">
            Your password has been
            successfully updated.
          </p>

          <Link
            to="/"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl"
          >
            Login
          </Link>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">

          <div className="text-center mb-8">

            <img
              src="/logo.png"
              alt="BizPilot"
              className="h-16 mx-auto mb-4"
            />

            <h1 className="text-4xl font-bold text-white">
              Reset Password
            </h1>

            <p className="text-slate-400 mt-3">
              Create a secure password
            </p>

          </div>

          <form
            onSubmit={
              handleResetPassword
            }
            className="space-y-4"
          >
            <div className="relative">

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="New Password"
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
                  text-cyan-400
                  text-sm
                "
              >
                {showPassword
                  ? "Hide"
                  : "Show"}
              </button>
            </div>

            <input
              type={
                showPassword
                  ? "text"
                  : "password"
              }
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

            <div>
              <div className="flex justify-between mb-2 text-sm">

                <span className="text-slate-400">
                  Password Strength
                </span>

                <span
                  className={`font-medium ${
                    passwordScore <= 1
                      ? "text-red-400"
                      : passwordScore <= 2
                      ? "text-orange-400"
                      : passwordScore <= 3
                      ? "text-yellow-400"
                      : "text-green-400"
                  }`}
                >
                  {strength.label}
                </span>

              </div>

              <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">

                <div
                  className={`h-2 transition-all duration-300 ${strength.colour}`}
                  style={{
                    width: strength.width,
                  }}
                />

              </div>
            </div>

            <div className="bg-slate-800 rounded-xl p-4 text-sm space-y-1">

              <div
                className={
                  passwordChecks.length
                    ? "text-green-400"
                    : "text-slate-400"
                }
              >
                ✓ Minimum 8 characters
              </div>

              <div
                className={
                  passwordChecks.uppercase
                    ? "text-green-400"
                    : "text-slate-400"
                }
              >
                ✓ Uppercase letter
              </div>

              <div
                className={
                  passwordChecks.lowercase
                    ? "text-green-400"
                    : "text-slate-400"
                }
              >
                ✓ Lowercase letter
              </div>

              <div
                className={
                  passwordChecks.number
                    ? "text-green-400"
                    : "text-slate-400"
                }
              >
                ✓ Number
              </div>

              <div
                className={
                  passwordChecks.special
                    ? "text-green-400"
                    : "text-slate-400"
                }
              >
                ✓ Special character
              </div>

            </div>

            <button
              type="submit"
              disabled={
                loading ||
                !passwordStrong
              }
              className={`
                w-full
                rounded-xl
                py-3
                font-medium
                text-white
                ${
                  passwordStrong
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-slate-700 cursor-not-allowed"
                }
              `}
            >
              {loading
                ? "Updating..."
                : "Update Password"}
            </button>

            <div className="text-center">
              <Link
                to="/"
                className="text-cyan-400 hover:text-cyan-300 text-sm"
              >
                Back to Login
              </Link>
            </div>

          </form>

        </div>

      </div>
    </div>
  );
}