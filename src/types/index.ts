export interface CustomerSession {
  id: string;
  name: string;
  createdAt: Date;
  modelImages: File[];
  sareeImages: File[];
  results: VirtualTryOnResult[];
  isActive: boolean;
}

export interface VirtualTryOnResult {
  id: string;
  modelImage: File;
  sareeImage: File;
  resultImage: string; // URL or base64
  createdAt: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  createdAt: Date;
  requestsToday: number;
  totalRequests: number;
}

export interface PresetPrompt {
  id: string;
  userId: string;
  name: string;
  prompt: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UsageAnalytics {
  userId: string;
  date: Date;
  requestsCount: number;
  hourlyBreakdown: Record<number, number>; // hour -> count
}
