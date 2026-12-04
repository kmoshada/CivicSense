import { apiClient } from './api';

export type IncidentCategory =
  | 'road_damage'
  | 'water_leak'
  | 'garbage'
  | 'streetlight'
  | 'drainage'
  | 'pollution'
  | 'infrastructure_damage'
  | 'other'
  | 'unknown';

export type CaseType = 'public' | 'personal' | 'uncertain';
export type ImageSeverity = 'low' | 'medium' | 'high' | 'uncertain';

export interface ImageAnalysisData {
  description: string;
  incident_category: IncidentCategory;
  case_type: CaseType;
  severity: ImageSeverity;
  visible_evidence: string[];
  recommended_next_step: string;
  confidence: number;
  requires_location_confirmation: boolean;
  warnings: string[];
}

export interface ImageAnalysisResponse {
  success: boolean;
  analysis: ImageAnalysisData;
}

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

/**
 * Validates an image file before uploading to backend.
 * Returns null if valid, or an error string if invalid.
 */
export function validateImageFile(file: File): string | null {
  if (!file) {
    return 'No file selected.';
  }

  if (file.size === 0) {
    return 'Selected image file is empty.';
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File size (${sizeMb} MB) exceeds maximum allowed limit of 10 MB.`;
  }

  const fileType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  const hasValidType = ALLOWED_IMAGE_TYPES.includes(fileType);

  if (!hasValidType && !hasValidExt) {
    return 'Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }

  return null;
}

/**
 * Calls backend Gemini multimodal vision analysis endpoint.
 * Accepts JPG, JPEG, PNG, WEBP images up to 10MB.
 */
export async function analyzeIncidentImage(file: File): Promise<ImageAnalysisResponse> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();
  formData.append('image', file);

  try {
    const response = await apiClient.post<ImageAnalysisResponse>(
      '/v1/incidents/analyze-image',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 45000, // 45s for GenAI vision processing
      }
    );
    return response.data;
  } catch (err: any) {
    if (err.response?.data?.detail) {
      throw new Error(err.response.data.detail);
    }
    if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
      throw new Error('Analysis timed out. Please verify backend server and Gemini connectivity.');
    }
    if (err.message) {
      throw new Error(err.message);
    }
    throw new Error('Failed to analyze incident image. Please check your network connection.');
  }
}
