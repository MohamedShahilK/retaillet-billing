"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { signUp } from "@/lib/firebase/auth";
import {
  getTestUsers,
  updateUserDoc,
  deleteUserDoc,
  type UserDoc,
} from "@/lib/services/userService";
import {
  Lock,
  Mail,
  AlertCircle,
  CheckCircle2,
  Store,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Receipt,
  BarChart3,
  User,
  FlaskConical,
  Trash2,
  Pencil,
  Check,
  X,
  Loader2,
} from "lucide-react";

type AuthMode = "login" | "signup" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const { login, signup, sendPasswordReset, isConfigured } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Test user management state
  const [testUsers, setTestUsers] = useState<UserDoc[]>([]);
  const [loadingTestUsers, setLoadingTestUsers] = useState(false);
  const [testName, setTestName] = useState("Test Cashier");
  const [testEmail, setTestEmail] = useState("");
  const [testPassword, setTestPassword] = useState("Test@1234");
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<"owner" | "staff" | "test">("test");

  const loadTestUsers = async () => {
    if (!isConfigured) return;
    setLoadingTestUsers(true);
    try {
      const list = await getTestUsers();
      setTestUsers(list);
    } catch (err: unknown) {
      console.warn("Unable to load test users:", err);
    } finally {
      setLoadingTestUsers(false);
    }
  };

  useEffect(() => {
    if (mode === "signup") {
      loadTestUsers();
    }
  }, [mode]);

  const handleCreateTestUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const generatedEmail =
        testEmail.trim() || `test.${Date.now()}@retaillet.test`;
      await signUp(generatedEmail, testPassword, testName, true);
      setMessage(`Test user ${generatedEmail} created & saved to Firestore.`);
      setTestEmail("");
      await loadTestUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create test user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (uid: string) => {
    await updateUserDoc(uid, { displayName: editName, role: editRole });
    setEditingUid(null);
    await loadTestUsers();
  };

  const handleDeleteTestUser = async (uid: string) => {
    await deleteUserDoc(uid);
    await loadTestUsers();
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      if (mode === "reset") {
        await sendPasswordReset(email);
        setMessage("Password reset email sent. Check your inbox.");
      } else if (mode === "signup") {
        await signup(email, password, fullName);
        router.push("/");
      } else {
        await login(email, password, rememberMe);
        router.push("/");
      }
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      const errorMap: Record<string, string> = {
        "auth/invalid-credential": "Invalid email or password. Please try again.",
        "auth/user-not-found": "No account found with this email address.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/email-already-in-use": "An account with this email already exists.",
        "auth/weak-password": "Password should be at least 6 characters.",
        "auth/too-many-requests":
          "Too many failed attempts. Please wait a few minutes or reset your password.",
        "auth/network-request-failed":
          "Network error. Please check your internet connection.",
      };
      const msg =
        errorMap[code] ||
        (err instanceof Error ? err.message : "Authentication failed");
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-500 to-orange-500 flex items-center justify-center shadow-lg">
            <Store className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">Retaillet</span>
            <span className="ml-2 text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-indigo-200 font-semibold">
              Cloud POS
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Run your retail store with speed, clarity, and GST precision.
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Manage billing, stock movements, customers, suppliers, and
              financial analytics in real time — powered by Firebase.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <Receipt className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">GST-Ready Invoicing</p>
                <p className="text-xs text-slate-400">
                  Automatic CGST, SGST, and IGST calculations with atomic invoice numbering.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <BarChart3 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Live Inventory & Ledger</p>
                <p className="text-xs text-slate-400">
                  Every sale, purchase, and adjustment updates stock atomically.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Protected Store Access</p>
                <p className="text-xs text-slate-400">
                  Secured by Firebase Authentication and Firestore Security Rules.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} Retaillet Enterprise. All rights reserved.
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/40 relative">
        <div className="w-full max-w-md space-y-6 bg-white p-8 sm:p-9 rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/90 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500" />
          <div className="flex items-center gap-3 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-orange-500 flex items-center justify-center text-white">
              <Store className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-slate-900">Retaillet</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {mode === "reset"
                ? "Reset password"
                : mode === "signup"
                ? "Create your account"
                : "Welcome back"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {mode === "reset"
                ? "Enter your email and we'll send you a reset link."
                : mode === "signup"
                ? "Set up your Retaillet store owner account."
                : "Sign in to access your store dashboard and POS."}
            </p>
          </div>

          {!isConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              Firebase is not configured yet. Add your{" "}
              <code className="font-mono font-semibold">NEXT_PUBLIC_FIREBASE_*</code>{" "}
              variables to <code className="font-mono font-semibold">.env.local</code>.
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@retaillet.com"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            {mode !== "reset" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {mode === "login" && (
                  <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Remember me on this device</span>
                  </label>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-600/20"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? "Please wait..."
                  : mode === "reset"
                  ? "Send Reset Link"
                  : mode === "signup"
                  ? "Create Account"
                  : "Sign In"}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="text-center pt-1 text-xs text-slate-500">
            {mode === "login" && (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Sign up
                </button>
              </>
            )}
            {mode === "signup" && (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Sign in
                </button>
              </>
            )}
            {mode === "reset" && (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                ← Back to Sign In
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secured with Firebase Authentication</span>
          </div>

          {mode === "signup" && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <FlaskConical className="w-4 h-4 text-indigo-600" />
                <span>Test User Management</span>
              </div>

              <form onSubmit={handleCreateTestUser} className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    placeholder="Test Name"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                  <input
                    type="password"
                    value={testPassword}
                    onChange={(e) => setTestPassword(e.target.value)}
                    placeholder="Password"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Email (optional, auto-generated)"
                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !isConfigured}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-lg"
                  >
                    + Create
                  </button>
                </div>
              </form>

              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {loadingTestUsers ? (
                  <p className="text-xs text-slate-400">Loading test users...</p>
                ) : testUsers.length === 0 ? (
                  <p className="text-xs text-slate-400">No test users found.</p>
                ) : (
                  testUsers.map((u) => (
                    <div
                      key={u.uid}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      {editingUid === u.uid ? (
                        <div className="flex-1 flex items-center gap-1.5">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                          />
                          <select
                            value={editRole}
                            onChange={(e) =>
                              setEditRole(e.target.value as "owner" | "staff" | "test")
                            }
                            className="px-1.5 py-1 bg-white border border-slate-300 rounded text-xs"
                          >
                            <option value="test">test</option>
                            <option value="staff">staff</option>
                            <option value="owner">owner</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(u.uid)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUid(null)}
                            className="p-1 text-slate-400 hover:bg-slate-100 rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 truncate">
                              {u.displayName}{" "}
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600">
                                {u.role}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {u.email}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUid(u.uid);
                                setEditName(u.displayName);
                                setEditRole(u.role);
                              }}
                              className="p-1 text-slate-500 hover:text-indigo-600 rounded"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTestUser(u.uid)}
                              className="p-1 text-slate-500 hover:text-red-600 rounded"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
