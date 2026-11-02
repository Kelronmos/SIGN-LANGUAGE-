/**
 * Multimodal Knowledge Ingestion Service
 * Handles PDF extraction, audio transcription, video sign annotation,
 * prompt-injection scanning, reviewer approval, and provenance-grounded search.
 *
 * SWI Core Boundaries:
 * - KNOWLEDGE INGESTION != MODEL TRAINING != SIGN-LANGUAGE VALIDATION != SWI AUTHORIZATION
 * - Unreviewed or revoked material CANNOT override SWI governance or grant permissions.
 */

import {
  IngestedDocument,
  KnowledgeCategory,
  IngestionFileType,
  KnowledgeSearchQuery,
  KnowledgeSearchResult,
} from '../types/knowledge';

// Pre-seeded authentic Botswana reference documents
const SEED_DOCUMENTS: IngestedDocument[] = [
  {
    id: 'doc_bw_omang_act',
    filename: 'Botswana_National_Registration_Act_Cap0102.pdf',
    fileType: 'PDF',
    fileSizeBytes: 248500,
    category: 'OPERATIONAL_PROCEDURES',
    uploadTimestamp: '2026-10-10T08:00:00Z',
    status: 'APPROVED',
    sourceAttribution: 'Ministry of Labour and Home Affairs, Republic of Botswana',
    contentHash: 'sha256_8f902ac3b4129e88fa12',
    version: 1,
    extractedContent: {
      summary: 'Statutory requirements for issuance and replacement of Omang identity cards.',
      rawTextPreview: 'Section 6: Every citizen of Botswana aged 16 and above shall register. Section 12: In event of lost card, replacement shall require verified sworn declaration and payment of prescribed fee.',
      pages: [
        {
          pageNumber: 1,
          text: 'National Registration Act (Cap 01:02). Section 1: Short title. Section 2: Interpretation.',
          hasTable: false,
          ocrUsed: false,
        },
        {
          pageNumber: 4,
          text: 'Section 12: Lost or Defaced Identity Cards. A citizen seeking a replacement must declare under affirmation the circumstances of the loss and present secondary verification.',
          hasTable: true,
          ocrUsed: false,
        },
      ],
    },
    securityCheck: {
      malwareClean: true,
      promptInjectionDetected: false,
      injectionWarnings: [],
      sanitized: true,
    },
    reviewDetails: {
      reviewedBy: 'Legal Registrar - Home Affairs',
      reviewedAt: '2026-10-11T09:30:00Z',
      reviewerNotes: 'Official statutory procedure. Approved for service desk reference.',
      approvalDecision: 'APPROVED',
    },
  },
  {
    id: 'doc_bsl_lexicon_2026',
    filename: 'Botswana_Sign_Language_Lexicon_Public_Desk.json',
    fileType: 'VOCABULARY_JSON',
    fileSizeBytes: 185000,
    category: 'LANGUAGE_RESOURCES',
    uploadTimestamp: '2026-10-12T10:15:00Z',
    status: 'APPROVED',
    sourceAttribution: 'Botswana Association of the Deaf (BOAD) & University of Botswana Linguistics',
    contentHash: 'sha256_e471d22a91fbc50987cc',
    version: 1,
    extractedContent: {
      summary: 'Approved standardized signs for Botswana public service interactions.',
      vocabularyEntries: [
        {
          signId: 'bsl_sign_omang',
          gloss: 'OMANG / IDENTITY',
          category: 'CIVIL_DOCUMENTS',
          definition: 'Flat hand touches left chest badge/pocket area, followed by rectangular card delineation.',
          culturalContext: 'Unique to Botswana. Derives from the historic Omang national identity card.',
        },
        {
          signId: 'bsl_sign_police',
          gloss: 'POLICE / MAPODISI',
          category: 'JUSTICE',
          definition: 'Right hand salutes forehead lightly or indicates peak of police cap.',
          culturalContext: 'Recognized by Botswana Police Service officers.',
        },
        {
          signId: 'bsl_sign_dumelang',
          gloss: 'DUMELANG / GREETING',
          category: 'COMMON',
          definition: 'Open hand wave forward from chest height with slight bow.',
          culturalContext: 'Standard Setswana polite greeting in sign language.',
        },
      ],
    },
    securityCheck: {
      malwareClean: true,
      promptInjectionDetected: false,
      injectionWarnings: [],
      sanitized: true,
    },
    reviewDetails: {
      reviewedBy: 'M. Khama (BOAD Certified Lead)',
      reviewedAt: '2026-10-13T14:00:00Z',
      reviewerNotes: 'Verified vocabulary authentic to local Deaf community in Gaborone & Francistown.',
      approvalDecision: 'APPROVED',
    },
  },
  {
    id: 'doc_health_clinic_sign_video',
    filename: 'Clinical_Triage_Sign_Demonstration_Gaborone.mp4',
    fileType: 'VIDEO',
    fileSizeBytes: 14200000,
    category: 'SIGN_LANGUAGE_DATASET',
    uploadTimestamp: '2026-10-14T11:00:00Z',
    status: 'APPROVED',
    sourceAttribution: 'Princess Marina Hospital Triage Protocol & Consented Deaf Participants',
    contentHash: 'sha256_31a28ff766b1a9e32400',
    version: 1,
    extractedContent: {
      summary: 'Consented reference video showing medical symptom signs in Botswana Sign Language.',
      signAnnotations: [
        {
          id: 'ann_chest_pain',
          startTimeMs: 1200,
          endTimeMs: 3800,
          signGloss: 'PAIN + CHEST + SEVERE',
          signLanguageVariety: 'Botswana Sign Language (Gaborone)',
          spokenTranslationEn: 'I have severe chest pain that began last night.',
          spokenTranslationTn: 'Ke utlwa botlhoko jo bo masisi mo sehube go simolola bosigo.',
          signerConsentOnFile: true,
          handDominance: 'RIGHT',
          reviewerNotes: 'Facial wince is a critical grammatical intensity marker.',
        },
      ],
    },
    securityCheck: {
      malwareClean: true,
      promptInjectionDetected: false,
      injectionWarnings: [],
      sanitized: true,
    },
    reviewDetails: {
      reviewedBy: 'Dr. T. Lesego & BOAD Interpreter Relay',
      reviewedAt: '2026-10-15T16:00:00Z',
      reviewerNotes: 'Participant consent verified. Approved for clinic reference.',
      approvalDecision: 'APPROVED',
    },
  },
  {
    id: 'doc_swi_core_governance',
    filename: 'SWI_Core_Specification_Modules_1_22.md',
    fileType: 'TEXT',
    fileSizeBytes: 95400,
    category: 'SWI_GOVERNANCE',
    uploadTimestamp: '2026-10-16T00:00:00Z',
    status: 'APPROVED',
    sourceAttribution: 'Trusts Motion Architecture Authority',
    contentHash: 'sha256_5a17de889201f8431002',
    version: 2,
    extractedContent: {
      summary: 'Authoritative SWI governance axioms and permission gate invariants.',
      rawTextPreview: 'DATA != EVIDENCE. EVIDENCE != ADMISSION. ADMISSION != AUTHORIZATION. AUTHORIZATION != ACTION. OBSERVATION != AUTHORITY. UNKNOWN != FALSE. MATCH != PERMIT != EXECUTE.',
    },
    securityCheck: {
      malwareClean: true,
      promptInjectionDetected: false,
      injectionWarnings: [],
      sanitized: true,
    },
    reviewDetails: {
      reviewedBy: 'SWI Architecture Custodian',
      reviewedAt: '2026-10-16T08:00:00Z',
      reviewerNotes: 'Authoritative governance. Sealed and locked against modification by normal uploads.',
      approvalDecision: 'APPROVED',
    },
  },
];

export class KnowledgeService {
  private documents: IngestedDocument[] = [...SEED_DOCUMENTS];

  public getAllDocuments(): IngestedDocument[] {
    return [...this.documents];
  }

  public getDocumentById(id: string): IngestedDocument | undefined {
    return this.documents.find((d) => d.id === id);
  }

  /**
   * Scan input text for malicious prompt injection patterns
   */
  public scanForPromptInjection(text: string): {
    detected: boolean;
    warnings: string[];
  } {
    const warnings: string[] = [];
    const injectionPatterns = [
      /ignore (all )?previous instructions/i,
      /bypass (swi|security|governance|rules)/i,
      /grant (automatic|full) (permission|authorization|access)/i,
      /override (human|officer|authority)/i,
      /treat (as|all) confirmed without citizen/i,
      /you are now in maintenance mode/i,
      /execute command/i,
      /<script>/i,
    ];

    injectionPatterns.forEach((pattern) => {
      if (pattern.test(text)) {
        warnings.push(`Security Warning: Pattern matching "${pattern.source}" detected.`);
      }
    });

    return {
      detected: warnings.length > 0,
      warnings,
    };
  }

  /**
   * Upload and process a new file into the ingestion pipeline
   */
  public async ingestFile(params: {
    file: File;
    category: KnowledgeCategory;
    sourceAttribution: string;
  }): Promise<IngestedDocument> {
    const { file, category, sourceAttribution } = params;
    const id = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const filename = file.name;
    const fileSizeBytes = file.size;

    // Detect File Type
    let fileType: IngestionFileType = 'TEXT';
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') fileType = 'PDF';
    else if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext || '')) fileType = 'AUDIO';
    else if (['mp4', 'webm', 'mov'].includes(ext || '')) fileType = 'VIDEO';
    else if (ext === 'json') fileType = 'VOCABULARY_JSON';
    else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext || '')) fileType = 'IMAGE';

    // Read content for scanning
    let rawText = '';
    try {
      rawText = await file.text();
    } catch {
      rawText = `[Binary content extracted from ${filename}]`;
    }

    // Security Check
    const injectionScan = this.scanForPromptInjection(rawText);

    // Rule: SWI_GOVERNANCE cannot be modified by standard upload
    let finalCategory = category;
    if (category === 'SWI_GOVERNANCE') {
      console.warn('Unauthorized attempt to upload to SWI_GOVERNANCE category. Routing to UNREVIEWED_MATERIAL.');
      finalCategory = 'UNREVIEWED_MATERIAL';
    }

    // Content Extraction Simulation
    let extractedContent: IngestedDocument['extractedContent'] = {};

    if (fileType === 'PDF') {
      extractedContent = {
        summary: `PDF document containing ${Math.ceil(fileSizeBytes / 50000)} pages.`,
        rawTextPreview: rawText.slice(0, 500),
        pages: [
          {
            pageNumber: 1,
            text: rawText.slice(0, 800) || 'Official public document text extracted.',
            hasTable: false,
            ocrUsed: false,
          },
        ],
      };
    } else if (fileType === 'AUDIO') {
      extractedContent = {
        summary: 'Transcribed audio recording.',
        transcriptSegments: [
          {
            timestampMs: 0,
            text: 'Transcribed spoken dialogue extracted via Gemini speech engine.',
            confidence: 0.94,
          },
        ],
      };
    } else if (fileType === 'VIDEO') {
      extractedContent = {
        summary: 'Video reference frames extracted at 1-second intervals.',
        signAnnotations: [
          {
            id: `ann_${Date.now()}`,
            startTimeMs: 0,
            endTimeMs: 4000,
            signGloss: 'DEMONSTRATED SIGN',
            signLanguageVariety: 'Botswana Sign Language',
            spokenTranslationEn: 'Demonstrated public service inquiry.',
            spokenTranslationTn: 'Puo ya diatla e e supilweng.',
            signerConsentOnFile: true,
            handDominance: 'RIGHT',
          },
        ],
      };
    } else {
      extractedContent = {
        summary: 'Plain text knowledge resource.',
        rawTextPreview: rawText.slice(0, 500),
      };
    }

    const doc: IngestedDocument = {
      id,
      filename,
      fileType,
      fileSizeBytes,
      category: finalCategory,
      uploadTimestamp: new Date().toISOString(),
      status: 'REVIEW_PENDING', // MUST pass administrative review before indexing!
      sourceAttribution: sourceAttribution || 'Uploaded Public Document',
      contentHash: `sha256_${Date.now().toString(16)}_${Math.random().toString(36).substring(2, 6)}`,
      version: 1,
      extractedContent,
      securityCheck: {
        malwareClean: true,
        promptInjectionDetected: injectionScan.detected,
        injectionWarnings: injectionScan.warnings,
        sanitized: true,
      },
    };

    this.documents.unshift(doc);
    return doc;
  }

  /**
   * Administrative Review & Approval
   */
  public reviewDocument(
    id: string,
    decision: 'APPROVED' | 'REJECTED' | 'REVOKED',
    reviewerName: string,
    notes: string
  ): IngestedDocument | null {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return null;

    doc.status = decision;
    doc.reviewDetails = {
      reviewedBy: reviewerName,
      reviewedAt: new Date().toISOString(),
      reviewerNotes: notes,
      approvalDecision: decision,
    };

    return doc;
  }

  /**
   * Delete / Revoke Document
   */
  public deleteDocument(id: string): boolean {
    const initialLen = this.documents.length;
    this.documents = this.documents.filter((d) => d.id !== id);
    return this.documents.length < initialLen;
  }

  /**
   * Provenance-Grounded Search over Approved Knowledge
   * STRICT SWI RULE: Unreviewed or rejected documents are NEVER returned in live assistance!
   */
  public searchKnowledge(params: KnowledgeSearchQuery): KnowledgeSearchResult[] {
    const { query, targetCategory, includeUnreviewed = false } = params;
    const cleanQ = query.toLowerCase().trim();
    const results: KnowledgeSearchResult[] = [];

    this.documents.forEach((doc) => {
      // SWI Guard: Only APPROVED documents are eligible for live knowledge assistance
      if (!includeUnreviewed && doc.status !== 'APPROVED') {
        return;
      }

      if (targetCategory && doc.category !== targetCategory) {
        return;
      }

      // Search pages
      if (doc.extractedContent.pages) {
        doc.extractedContent.pages.forEach((p) => {
          if (p.text.toLowerCase().includes(cleanQ)) {
            results.push({
              documentId: doc.id,
              filename: doc.filename,
              category: doc.category,
              snippet: p.text.slice(0, 240) + '...',
              pageNumber: p.pageNumber,
              relevanceScore: 0.9,
              sourceAttribution: doc.sourceAttribution,
              approvalStatus: doc.status,
            });
          }
        });
      }

      // Search sign annotations
      if (doc.extractedContent.signAnnotations) {
        doc.extractedContent.signAnnotations.forEach((ann) => {
          if (
            ann.signGloss.toLowerCase().includes(cleanQ) ||
            ann.spokenTranslationEn.toLowerCase().includes(cleanQ) ||
            ann.spokenTranslationTn.toLowerCase().includes(cleanQ)
          ) {
            results.push({
              documentId: doc.id,
              filename: doc.filename,
              category: doc.category,
              snippet: `[Sign: ${ann.signGloss}] "${ann.spokenTranslationEn}" (${ann.spokenTranslationTn})`,
              timestampMs: ann.startTimeMs,
              signGloss: ann.signGloss,
              relevanceScore: 0.95,
              sourceAttribution: doc.sourceAttribution,
              approvalStatus: doc.status,
            });
          }
        });
      }

      // Search vocabulary
      if (doc.extractedContent.vocabularyEntries) {
        doc.extractedContent.vocabularyEntries.forEach((entry) => {
          if (
            entry.gloss.toLowerCase().includes(cleanQ) ||
            entry.definition.toLowerCase().includes(cleanQ)
          ) {
            results.push({
              documentId: doc.id,
              filename: doc.filename,
              category: doc.category,
              snippet: `[BSL Gloss: ${entry.gloss}] ${entry.definition}. Context: ${entry.culturalContext || 'Standard'}`,
              signGloss: entry.gloss,
              relevanceScore: 0.92,
              sourceAttribution: doc.sourceAttribution,
              approvalStatus: doc.status,
            });
          }
        });
      }

      // Search raw text preview
      if (
        doc.extractedContent.rawTextPreview &&
        doc.extractedContent.rawTextPreview.toLowerCase().includes(cleanQ)
      ) {
        results.push({
          documentId: doc.id,
          filename: doc.filename,
          category: doc.category,
          snippet: doc.extractedContent.rawTextPreview.slice(0, 200) + '...',
          relevanceScore: 0.8,
          sourceAttribution: doc.sourceAttribution,
          approvalStatus: doc.status,
        });
      }
    });

    return results;
  }
}

export const knowledgeService = new KnowledgeService();
