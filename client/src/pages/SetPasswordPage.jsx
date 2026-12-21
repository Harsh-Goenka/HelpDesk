import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../context/AuthContext";

const API_URL = `${import.meta.env.VITE_API_URL}/api/auth/set-password`;

function SetPasswordPage() {
  // The token is after the # so browsers never send it to a server in the address.
  const [token] = useState(() => window.location.hash.slice(1));
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    token ? "" : "This link is incomplete. Open it again from your email."
  );
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.post(
        API_URL,
        { token, password },
        { withCredentials: true }
      );
      login(data);
      navigate("/", { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message || "Could not save the password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 p-8 mt-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Set your password</h1>
      <p className="text-slate-600 mb-6">Choose a password to start using HelpDesk.</p>
      {error && (
        <p role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-6">
          {error}
        </p>
      )}
      <form onSubmit={onSubmit} className="space-y-6">
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
            New password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
          />
          <p className="mt-1.5 text-xs text-slate-500">At least 6 characters</p>
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
          {loading ? "Saving..." : "Save password"}
        </button>
      </form>
    </div>
  );
}

export default SetPasswordPage;
