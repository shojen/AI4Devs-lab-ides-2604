import { apiFetch } from './client';

const BASE = '/api/v1/candidates';

export interface CandidateView {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  linkedinUrl: string | null;
  notes: string | null;
  address: {
    street: string | null;
    city: string | null;
    postalCode: string | null;
    country: string | null;
  } | null;
  educations: Array<{
    id: string;
    institution: string;
    degree: string;
    startDate: string;
    endDate: string | null;
  }>;
  workExperiences: Array<{
    id: string;
    company: string;
    position: string;
    description: string | null;
    startDate: string;
    endDate: string | null;
  }>;
  cv: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedAt: string;
    downloadUrl: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  createdAt: string;
  cv: { originalName: string; downloadUrl: string } | null;
}

export interface CandidateListResponse {
  items: CandidateListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function createCandidate(data: unknown, cv: File) {
  const fd = new FormData();
  fd.append('candidate', JSON.stringify(data));
  fd.append('cv', cv);
  return apiFetch<{ candidate: CandidateView }>(BASE, { method: 'POST', body: fd });
}

export function listCandidates(params: { page: number; pageSize: number }) {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  return apiFetch<CandidateListResponse>(`${BASE}?${qs}`);
}

export function deleteCandidate(id: string) {
  return apiFetch<void>(`${BASE}/${id}`, { method: 'DELETE' });
}

export const cvDownloadUrl = (id: string) => `${BASE}/${id}/cv`;
