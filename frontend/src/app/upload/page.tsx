"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useGetDocumentsQuery,
  useUploadStatementMutation,
} from "@/store/apiSlice";
import ThemeToggle from "@/components/ThemeToggle";
import { formatFileSize } from "@/lib/utils";
import {
  Shield, ArrowLeft, Upload, FileText,
  CheckCircle, XCircle, Clock, AlertCircle,
} from "lucide-react";

export default function UploadPage() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // RTK Query hooks — skip until token confirmed
  const { data: documents = [], isLoading: loadingDocs } = useGetDocumentsQuery(undefined, { skip: !hydrated });
  const [uploadStatement, { isLoading: uploading }] = useUploadStatementMutation();

  useEffect(() => {
    if (!localStorage.getItem("credisure_token")) {
      router.push("/");
      return;
    }
    setHydrated(true);
  }, [router]);

  const handleFile = async (file: File) => {
    setError("");
    setSuccess("");

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const result = await uploadStatement(formData).unwrap();
      setSuccess(result.message || `"${file.name}" uploaded successfully.`);
      // RTK Query auto-refetches documents via tag invalidation
    } catch (e: unknown) {
      const err = e as { data?: { detail?: string } };
      setError(err.data?.detail || "Upload failed. Please try again.");
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "uploaded":  return <Clock className="w-4 h-4 text-yellow-500" />;
      case "processed": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":    return <XCircle className="w-4 h-4 text-red-500" />;
      default:          return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/dashboard")} className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-600" />
              <span className="font-bold text-brand-700 dark:text-brand-400">CrediSure</span>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Upload Bank Statement</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-8">
          Upload your PDF bank statement for AI-powered transaction analysis and credit scoring.
        </p>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-green-700 dark:text-green-400 text-sm">{success}</p>
          </div>
        )}

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer ${
            dragging
              ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
              : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400 dark:hover:border-brand-600"
          }`}
        >
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={onFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            disabled={uploading}
          />
          <div className="flex flex-col items-center gap-4 pointer-events-none">
            {uploading ? (
              <>
                <span className="w-14 h-14 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
                <div>
                  <p className="text-brand-600 dark:text-brand-400 font-semibold">Uploading...</p>
                  <p className="text-gray-400 text-sm mt-1">Please wait</p>
                </div>
              </>
            ) : (
              <>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${dragging ? "bg-brand-100 dark:bg-brand-800/40" : "bg-gray-100 dark:bg-gray-800"}`}>
                  <Upload className={`w-8 h-8 ${dragging ? "text-brand-600" : "text-gray-400"}`} />
                </div>
                <div>
                  <p className="text-gray-900 dark:text-white font-semibold">
                    {dragging ? "Drop your PDF here" : "Drag & drop your bank statement"}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                    or <span className="text-brand-600 dark:text-brand-400 font-medium">click to browse</span> — PDF only, max 10 MB
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Document list */}
        {loadingDocs && (
          <div className="mt-8 flex items-center justify-center gap-2 text-gray-400">
            <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
            <span className="text-sm">Loading documents...</span>
          </div>
        )}

        {!loadingDocs && documents.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Uploaded Statements</h2>
            <div className="space-y-3">
              {documents.map((doc) => (
                <div key={doc.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{doc.original_filename}</p>
                    <p className="text-gray-400 dark:text-gray-500 text-xs mt-0.5">
                      {formatFileSize(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                    {statusIcon(doc.processing_status)}
                    <span className="capitalize">{doc.processing_status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loadingDocs && documents.length === 0 && (
          <p className="mt-6 text-center text-sm text-gray-400 dark:text-gray-500">No statements uploaded yet.</p>
        )}
      </main>
    </div>
  );
}
