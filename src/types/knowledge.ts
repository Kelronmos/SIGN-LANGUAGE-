/**
 * Multimodal Knowledge Ingestion Contracts
 * Governs PDF, audio, video, vocabulary, and sign language dataset ingestion
 * under strict SWI segregation principles:
 * - KNOWLEDGE INGESTION != MODEL TRAINING
 * - KNOWLEDGE INGESTION != SIGN-LANGUAGE VALIDATION
 * - KNOWLEDGE INGESTION != SWI AUTHORIZATION
 * - UNREVIEWED MATERIAL CANNOT OVERRIDE SWI RULES OR GRANT PERMISSION
 */

export type KnowledgeCategory =
  | 'GENERAL_REFERENCE'
  | 'LANGUAGE_RESOURCES'
  | 'SIGN_LANGUAGE_DATASET'
  | 'OPERATIONAL_PROCEDURES'
  | 'SWI_GOVERNANCE'
  | 'UNREVIEWED_MATERIAL';

export type IngestionFileType =
  | 'PDF'
  | 'AUDIO'
  | 'VIDEO'
  | 'TEXT'
  | 'VOCABULARY_JSON'
  | 'IMAGE';

export type IngestionStatus =
  | 'UPLOADED'
  | 'VALIDATING'
  | 'PROCESSING'
  | 'REVIEW_PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVOKED';

export interface ExtractedPage {
  pageNumber: number;
  text: string;
  hasTable?: boolean;
  ocrUsed?: boolean;
}

export interface ExtractedTranscriptSegment {
  timestampMs: number;
  text: string;
  speakerTag?: string;
  confidence: number;
}

export interface VideoSignAnnotation {
  id: string;
  startTimeMs: number;
  endTimeMs: number;
  signGloss: string;
  signLanguageVariety: string;
  spokenTranslationEn: string;
  spokenTranslationTn: string;
  reviewerNotes?: string;
  signerConsentOnFile: boolean;
  handDominance: 'LEFT' | 'RIGHT' | 'AMBIDEXTROUS';
}

export interface IngestedDocument {
  id: string;
  filename: string;
  fileType: IngestionFileType;
  fileSizeBytes: number;
  category: KnowledgeCategory;
  uploadTimestamp: string;
  status: IngestionStatus;
  sourceAttribution: string;
  contentHash: string; // SHA-256 content verification hash
  version: number;
  extractedContent: {
    summary?: string;
    rawTextPreview?: string;
    pages?: ExtractedPage[];
    transcriptSegments?: ExtractedTranscriptSegment[];
    signAnnotations?: VideoSignAnnotation[];
    vocabularyEntries?: {
      signId: string;
      gloss: string;
      category: string;
      definition: string;
      culturalContext?: string;
    }[];
  };
  securityCheck: {
    malwareClean: boolean;
    promptInjectionDetected: boolean;
    injectionWarnings: string[];
    sanitized: boolean;
  };
  reviewDetails?: {
    reviewedBy: string;
    reviewedAt: string;
    reviewerNotes: string;
    approvalDecision: 'APPROVED' | 'REJECTED' | 'REVOKED';
  };
}

export interface KnowledgeSearchQuery {
  query: string;
  targetCategory?: KnowledgeCategory;
  signLanguageVariety?: string;
  includeUnreviewed?: boolean; // Defaults to false under SWI rules
}

export interface KnowledgeSearchResult {
  documentId: string;
  filename: string;
  category: KnowledgeCategory;
  snippet: string;
  pageNumber?: number;
  timestampMs?: number;
  signGloss?: string;
  relevanceScore: number;
  sourceAttribution: string;
  approvalStatus: IngestionStatus;
}
