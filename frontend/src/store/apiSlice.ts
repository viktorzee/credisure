import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  User, AuthToken, AssessmentResult, AssessmentInput, Document,
} from "@/types";

export interface LoginRequest { email: string; password: string }
export interface RegisterRequest {
  email: string;
  full_name: string;
  password: string;
  phone_number?: string;
}
export interface DocumentUploadResponse {
  id: number;
  filename: string;
  original_filename: string;
  file_size: number;
  document_type: string;
  processing_status: string;
  message: string;
  created_at: string;
}

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
    prepareHeaders: (headers) => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("credisure_token");
        if (token) headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Assessment", "Documents"],
  endpoints: (builder) => ({
    // ── Auth ──────────────────────────────────────────────
    register: builder.mutation<User, RegisterRequest>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),
    login: builder.mutation<AuthToken, LoginRequest>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),

    // ── Assessment ────────────────────────────────────────
    createAssessment: builder.mutation<AssessmentResult, AssessmentInput>({
      query: (body) => ({ url: "/assessment", method: "POST", body }),
      invalidatesTags: ["Assessment"],
    }),
    getLatestAssessment: builder.query<AssessmentResult, void>({
      query: () => "/assessment/latest",
      providesTags: ["Assessment"],
    }),
    getAssessmentHistory: builder.query<AssessmentResult[], void>({
      query: () => "/assessment/history",
      providesTags: ["Assessment"],
    }),

    // ── Upload ────────────────────────────────────────────
    uploadStatement: builder.mutation<DocumentUploadResponse, FormData>({
      query: (body) => ({
        url: "/upload/statement",
        method: "POST",
        body,
        // Let the browser set Content-Type with boundary for multipart
        formData: true,
      }),
      invalidatesTags: ["Documents"],
    }),
    getDocuments: builder.query<Document[], void>({
      query: () => "/upload/documents",
      providesTags: ["Documents"],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useCreateAssessmentMutation,
  useGetLatestAssessmentQuery,
  useGetAssessmentHistoryQuery,
  useUploadStatementMutation,
  useGetDocumentsQuery,
} = api;
