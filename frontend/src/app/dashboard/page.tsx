"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useGetLatestAssessmentQuery,
  useCreateAssessmentMutation,
} from "@/store/apiSlice";
import { User } from "@/types";
import ThemeToggle from "@/components/ThemeToggle";
import ScoreGauge from "@/components/ScoreGauge";
import { cn } from "@/lib/utils";
import {
  Shield, LogOut, Upload, TrendingUp, FileText,
  CheckCircle, AlertTriangle, XCircle, ChevronRight, RefreshCw,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [income, setIncome] = useState("");
  const [expense, setExpense] = useState("");
  const [loans, setLoans] = useState("");
  const [formError, setFormError] = useState("");

  // RTK Query — skip fetch until we know user is authenticated
  const {
    data: assessment,
    isLoading: assessmentLoading,
  } = useGetLatestAssessmentQuery(undefined, { skip: !hydrated });

  const [createAssessment, { isLoading: assessing }] = useCreateAssessmentMutation();

  useEffect(() => {
    const token = localStorage.getItem("credisure_token");
    const userData = localStorage.getItem("credisure_user");
    if (!token || !userData) {
      router.push("/");
      return;
    }
    setUser(JSON.parse(userData));
    setHydrated(true);
  }, [router]);

  const logout = () => {
    localStorage.removeItem("credisure_token");
    localStorage.removeItem("credisure_user");
    router.push("/");
  };

  const runAssessment = async () => {
    setFormError("");
    const incomeN = parseFloat(income);
    const expenseN = parseFloat(expense);
    const loansN = parseFloat(loans) || 0;

    if (!income || !expense) { setFormError("Monthly income and expenses are required"); return; }
    if (isNaN(incomeN) || incomeN <= 0) { setFormError("Income must be a positive number"); return; }
    if (isNaN(expenseN) || expenseN < 0) { setFormError("Expenses must be non-negative"); return; }

    try {
      await createAssessment({
        monthly_income: incomeN,
        monthly_expense: expenseN,
        existing_loans: loansN,
      }).unwrap();
      // RTK Query auto-invalidates the "Assessment" tag and refetches latest
    } catch (e: unknown) {
      const err = e as { data?: { detail?: string } };
      setFormError(err.data?.detail || "Assessment failed. Please try again.");
    }
  };

  const riskStyle = (risk: string) => {
    if (risk === "Low Risk") return "text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20";
    if (risk === "Medium Risk") return "text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20";
    return "text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20";
  };

  const riskIcon = (risk: string) => {
    if (risk === "Low Risk") return <CheckCircle className="w-4 h-4" />;
    if (risk === "Medium Risk") return <AlertTriangle className="w-4 h-4" />;
    return <XCircle className="w-4 h-4" />;
  };

  const fundingStyle = (status: string) => {
    if (status === "Ready") return "text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-700";
    if (status === "Conditionally Ready") return "text-yellow-700 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-700";
    return "text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-700";
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <span className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Navbar */}
      <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-brand-600" />
            <span className="font-bold text-xl text-brand-700 dark:text-brand-400">CrediSure</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => router.push("/upload")}
              className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-medium text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-700 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-900/20 transition"
            >
              <Upload className="w-4 h-4" /> Upload Statement
            </button>
            <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Welcome, {user?.full_name?.split(" ")[0]}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Your credit intelligence dashboard</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Score Card */}
          <div className="lg:col-span-1 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp className="w-5 h-5 text-brand-500" />
              <h2 className="font-semibold text-gray-700 dark:text-gray-300 text-sm">Credit Score</h2>
            </div>

            {assessmentLoading ? (
              <div className="flex flex-col items-center py-10 gap-3">
                <span className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
                <p className="text-xs text-gray-400">Loading score...</p>
              </div>
            ) : assessment ? (
              <div className="flex flex-col items-center">
                <ScoreGauge score={assessment.credit_score} />
                <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{assessment.rating}</p>
                <div className={cn("mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold", riskStyle(assessment.risk_level))}>
                  {riskIcon(assessment.risk_level)}
                  {assessment.risk_level}
                </div>
                <div className={cn("mt-3 w-full text-center text-sm font-semibold py-2 px-4 rounded-xl border", fundingStyle(assessment.funding_readiness))}>
                  Funding: {assessment.funding_readiness}
                </div>
                <div className="mt-4 w-full grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">DTI Ratio</p>
                    <p className="font-bold text-gray-900 dark:text-white text-sm">{(assessment.debt_to_income_ratio * 100).toFixed(1)}%</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 text-center">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Savings Rate</p>
                    <p className="font-bold text-gray-900 dark:text-white text-sm">{(assessment.savings_rate * 100).toFixed(1)}%</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                  <TrendingUp className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">No score yet</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Enter your financials to get started</p>
              </div>
            )}
          </div>

          {/* Assessment Form */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
            <div className="flex items-center gap-2 mb-6">
              <RefreshCw className="w-5 h-5 text-brand-500" />
              <h2 className="font-semibold text-gray-700 dark:text-gray-300 text-sm">Run Credit Assessment</h2>
            </div>

            {formError && (
              <div className="mb-5 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { label: "Monthly Income (₦)", value: income, setter: setIncome, placeholder: "500,000" },
                { label: "Monthly Expenses (₦)", value: expense, setter: setExpense, placeholder: "250,000" },
                { label: "Existing Loans (₦)", value: loans, setter: setLoans, placeholder: "50,000" },
              ].map(({ label, value, setter, placeholder }) => (
                <div key={label}>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={placeholder}
                    min="0"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition text-sm"
                  />
                </div>
              ))}
            </div>

            <button
              onClick={runAssessment}
              disabled={assessing}
              className="flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors text-sm"
            >
              {assessing ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Calculating...</>
              ) : (
                <><TrendingUp className="w-4 h-4" />Calculate Score</>
              )}
            </button>

            <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { Icon: Upload, title: "Upload Bank Statement", desc: "Let AI parse your transactions", href: "/upload" },
                { Icon: FileText, title: "View Documents", desc: "Manage uploaded statements", href: "/upload" },
              ].map(({ Icon, title, desc, href }) => (
                <button
                  key={title}
                  onClick={() => router.push(href)}
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition text-left group"
                >
                  <div className="w-10 h-10 bg-brand-50 dark:bg-brand-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white text-sm">{title}</p>
                    <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">{desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 transition flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
