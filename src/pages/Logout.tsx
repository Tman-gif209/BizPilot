import { Link } from "react-router-dom";

export default function Logout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-6">

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 w-full max-w-md text-center">

        <h1 className="text-5xl font-bold text-white mb-4">
          BizPilot
        </h1>

        <h2 className="text-2xl font-bold text-white mb-4">
          See You Soon 👋
        </h2>

        <p className="text-slate-400 mb-8">
          You have been securely signed out.
        </p>

        <Link
          to="/login"
          className="
          inline-block
          bg-blue-600
          hover:bg-blue-700
          px-6
          py-3
          rounded-xl
          text-white
          "
        >
          Sign In Again
        </Link>

      </div>

    </div>
  );
}