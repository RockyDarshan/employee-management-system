"use client";

import { useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function ProfilePage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await api.patch("/auth/change-password", { currentPassword, newPassword });
      setMessage("Password updated.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: unknown) {
      const responseMessage = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(responseMessage || "Could not update the password.");
    } finally {
      setSaving(false);
    }
  };

  const box = { background: "var(--color-surface)", border: "1px solid var(--color-border)" };

  return (
    <div className="space-y-6 animate-fade-in max-w-xl">
      <h1 className="text-xl font-semibold">My profile</h1>

      <div className="rounded-xl p-5 space-y-1 text-sm" style={box}>
        <p><b>{user?.name}</b></p>
        <p>{user?.email}</p>
        <p>{user?.role} · {user?.department} · {user?.designation}</p>
      </div>

      <form onSubmit={submit} className="rounded-xl p-5 space-y-3" style={box}>
        <h2 className="text-sm font-medium">Change password</h2>
        <input type="password" required placeholder="Current password" value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm" />
        <input type="password" required minLength={8} placeholder="New password (8+ characters)" value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
        <button type="submit" disabled={saving}
          className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          style={{ background: "var(--color-primary)" }}>
          {saving ? "Saving..." : "Update password"}
        </button>
      </form>
    </div>
  );
}