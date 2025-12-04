// Data model types based on PRD section 3

export type ResourceSource = 'BCause' | 'DR' | 'PolisORBIS' | 'uploaded';

export type ResourceType =
  | 'discussion'
  | 'event'
  | 'poll'
  | 'image'
  | 'graphic'
  | 'analysis';

export interface Resource {
  id: string;
  projectId: string;
  source: ResourceSource;
  sourceId: string | number;
  type: ResourceType;
  title: string;
  description?: string;
  tags: string[];
  metadata: {
    fetchedAt: string;
    [key: string]: any;
  };
  raw: any;
  analysis?: any;
  storagePath?: string;
  thumbnailUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type TransitionType = 'none' | 'fade' | 'slide-left' | 'slide-right' | 'zoom';

export interface SlideElement {
  id: string;
  type: 'text' | 'resource' | 'image' | 'video' | 'shape' | 'analysis-widget';
  content?: string;
  resourceId?: string;
  mode?: 'embed' | 'overlay';
  position: {
    x: number;
    y: number;
  };
  size?: {
    width: number;
    height: number;
  };
  style?: {
    fontSize?: number;
    fontWeight?: string;
    color?: string;
    backgroundColor?: string;
    [key: string]: any;
  };
}

export interface Slide {
  id: string;
  durationMs: number;
  transition: TransitionType;
  elements: SlideElement[];
}

export interface Story {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  slides: Slide[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

// API request/response types

export interface ImportResourceRequest {
  projectId: string;
  source: ResourceSource;
  sourceIds: (string | number)[];
}

export interface ImportResourceResponse {
  created: string[];
  errors: Array<{
    sourceId: string | number;
    error: string;
  }>;
}

export interface FetchAnalysisRequest {
  projectId: string;
  resourceIds: string[];
  scope: 'per-item' | 'group' | 'all';
}

export interface FetchAnalysisResponse {
  updated: string[];
  errors: Array<{
    resourceId: string;
    error: string;
  }>;
}

export interface ExportStoryRequest {
  storyId: string;
  format: 'html' | 'hosted';
  includeMetadata: boolean;
}

export interface ExportStoryResponse {
  downloadUrl?: string;
  hostedUrl?: string;
  bundlePath?: string;
}

// External API adapter interface (section 5)

export interface RawData {
  [key: string]: any;
}

export interface AnalysisResult {
  summary?: string;
  sentiment?: any;
  [key: string]: any;
}

export interface ExternalAdapter {
  fetchRaw(sourceId: string | number): Promise<RawData>;
  fetchAnalysis(sourceId: string | number, options?: any): Promise<AnalysisResult>;
  fetchBulk?(sourceIds: (string | number)[]): Promise<RawData[]>;
}
