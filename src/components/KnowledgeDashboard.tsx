import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Film,
  Music,
  FileCode,
  Layers,
  ExternalLink,
  BookOpen,
  Filter,
} from 'lucide-react';
import {
  IngestedDocument,
  KnowledgeCategory,
  KnowledgeSearchResult,
} from '../types/knowledge';
import { knowledgeService } from '../services/knowledgeService';

interface KnowledgeDashboardProps {
  onClose: () => void;
}

export const KnowledgeDashboard: React.FC<KnowledgeDashboardProps> = ({ onClose }) => {
  const [documents, setDocuments] = useState<IngestedDocument[]>(() =>
    knowledgeService.getAllDocuments()
  );
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<KnowledgeSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Upload Form State
  const [uploadCategory, setUploadCategory] = useState<KnowledgeCategory>('OPERATIONAL_PROCEDURES');
  const [sourceAttribution, setSourceAttribution] = useState('');
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  // Review Modal State
  const [selectedDocForReview, setSelectedDocForReview] = useState<IngestedDocument | null>(null);
  const [reviewerName, setReviewerName] = useState('Gov Registry Officer');
  const [reviewerNotes, setReviewerNotes] = useState('');

  const refreshDocs = () => {
    setDocuments(knowledgeService.getAllDocuments());
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    try {
      const doc = await knowledgeService.ingestFile({
        file,
        category: uploadCategory,
        sourceAttribution: sourceAttribution || 'Public Administration Repository',
      });

      refreshDocs();
      setUploadMessage(
        `File "${file.name}" ingested successfully into ${doc.category}. Status: ${doc.status}.`
      );
      setTimeout(() => setUploadMessage(null), 4000);
    } catch (err: any) {
      console.error('Ingestion error:', err);
    }
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    const results = knowledgeService.searchKnowledge({
      query: searchQuery.trim(),
      targetCategory: selectedCategory === 'ALL' ? undefined : selectedCategory,
      includeUnreviewed: false, // Strict SWI Rule: unreviewed cannot influence assistance
    });
    setSearchResults(results);
    setIsSearching(false);
  };

  const handleReviewDecision = (decision: 'APPROVED' | 'REJECTED' | 'REVOKED') => {
    if (!selectedDocForReview) return;
    knowledgeService.reviewDocument(
      selectedDocForReview.id,
      decision,
      reviewerName,
      reviewerNotes || `Administrative decision: ${decision}`
    );
    setSelectedDocForReview(null);
    setReviewerNotes('');
    refreshDocs();
  };

  const filteredDocs =
    selectedCategory === 'ALL'
      ? documents
      : documents.filter((d) => d.category === selectedCategory);

  const getStatusBadge = (status: IngestedDocument['status']) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-600 rounded text-[10px] font-bold">
            APPROVED & INDEXED
          </span>
        );
      case 'REVIEW_PENDING':
        return (
          <span className="px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-600 rounded text-[10px] font-semibold animate-pulse">
            REVIEW PENDING
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2 py-0.5 bg-rose-950 text-rose-300 border border-rose-600 rounded text-[10px] font-bold">
            REJECTED
          </span>
        );
      case 'REVOKED':
        return (
          <span className="px-2 py-0.5 bg-slate-900 text-slate-400 border border-slate-700 rounded text-[10px] font-bold">
            REVOKED
          </span>
        );
      default:
        return <span className="text-[10px] text-slate-400">{status}</span>;
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-6 max-w-6xl mx-auto shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            Multimodal Knowledge Ingestion & Governance Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Governing PDF, audio, video, vocabulary, and sign language dataset ingestion with strict administrative review and prompt-injection defense.
          </p>
        </div>
        <button
          onClick={onClose}
          className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer font-medium"
        >
          Close
        </button>
      </div>

      {/* SWI Core Separation Banner */}
      <div className="p-3 bg-cyan-950/40 border border-cyan-800/60 rounded-xl text-xs text-cyan-300 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <strong>SWI Knowledge Boundary:</strong>{' '}
          <span className="font-mono text-[11px] text-cyan-200">
            KNOWLEDGE INGESTION ≠ MODEL TRAINING ≠ SIGN-LANGUAGE VALIDATION ≠ SWI AUTHORIZATION.
          </span>{' '}
          Uploaded documents can provide context for assistance, but unapproved documents CANNOT alter SWI rules, grant administrative authority, or bypass citizen confirmation.
        </div>
      </div>

      {/* Upload and Ingestion Panel */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Upload className="w-4 h-4 text-cyan-400" />
          Ingest New Multimodal Document
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1 font-medium">Knowledge Category:</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as KnowledgeCategory)}
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none"
            >
              <option value="OPERATIONAL_PROCEDURES">Operational Procedures</option>
              <option value="LANGUAGE_RESOURCES">Language Resources (BSL Lexicon)</option>
              <option value="SIGN_LANGUAGE_DATASET">Sign-Language Dataset (Video / Annotation)</option>
              <option value="GENERAL_REFERENCE">General Public Reference</option>
              <option value="UNREVIEWED_MATERIAL">Unreviewed Material (Awaiting triage)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Source Attribution:</label>
            <input
              type="text"
              value={sourceAttribution}
              onChange={(e) => setSourceAttribution(e.target.value)}
              placeholder="e.g. Ministry of Labour & Home Affairs"
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-medium">Choose File (PDF, Audio, Video, JSON):</label>
            <input
              type="file"
              onChange={handleFileUpload}
              className="w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-cyan-600 file:text-white hover:file:bg-cyan-500 cursor-pointer"
            />
          </div>
        </div>

        {uploadMessage && (
          <div className="p-2 bg-emerald-950/60 border border-emerald-700 rounded text-xs text-emerald-300">
            {uploadMessage}
          </div>
        )}
      </div>

      {/* Provenance-Grounded Knowledge Search */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Search className="w-4 h-4 text-cyan-400" />
            Provenance-Grounded Knowledge Search (Approved Documents Only)
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">
            Grounding assistance without retraining model
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search approved knowledge (e.g., 'Omang replacement', 'Chest pain', 'Sworn declaration')..."
            className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-cyan-500"
          />
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold cursor-pointer shadow"
          >
            Search
          </button>
        </div>

        {/* Search Results with Clear Citation Provenance */}
        {searchResults.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-850">
            <span className="text-[11px] font-mono text-cyan-400">
              {searchResults.length} authoritative results found:
            </span>
            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto">
              {searchResults.map((res, i) => (
                <div
                  key={i}
                  className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      {res.filename}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {res.category}
                    </span>
                  </div>
                  <p className="text-slate-300 italic">{res.snippet}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 font-mono">
                    <span>
                      Provenance: {res.sourceAttribution}
                      {res.pageNumber ? ` • Page ${res.pageNumber}` : ''}
                      {res.timestampMs ? ` • Timestamp ${res.timestampMs}ms` : ''}
                    </span>
                    <span className="text-emerald-400 font-bold">STATUS: {res.approvalStatus}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ingested Documents Queue Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Knowledge Repository Documents ({filteredDocs.length})
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Filter Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as any)}
              className="bg-slate-950 border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs"
            >
              <option value="ALL">All Categories</option>
              <option value="OPERATIONAL_PROCEDURES">Operational Procedures</option>
              <option value="LANGUAGE_RESOURCES">Language Resources</option>
              <option value="SIGN_LANGUAGE_DATASET">Sign-Language Dataset</option>
              <option value="GENERAL_REFERENCE">General Reference</option>
              <option value="SWI_GOVERNANCE">SWI Governance</option>
              <option value="UNREVIEWED_MATERIAL">Unreviewed Material</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-slate-400 bg-slate-900 uppercase font-mono">
              <tr>
                <th className="px-3.5 py-2.5">Document</th>
                <th className="px-3.5 py-2.5">Category</th>
                <th className="px-3.5 py-2.5">Type & Size</th>
                <th className="px-3.5 py-2.5">Security Check</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 font-sans">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-900/50 transition-colors">
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-slate-200">{doc.filename}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {doc.sourceAttribution} • {doc.contentHash.slice(0, 16)}...
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-400 font-mono text-[11px]">
                    {doc.category}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-400 font-mono text-[11px]">
                    {doc.fileType} ({Math.round(doc.fileSizeBytes / 1024)} KB)
                  </td>
                  <td className="px-3.5 py-2.5">
                    {doc.securityCheck.promptInjectionDetected ? (
                      <span className="text-rose-400 flex items-center gap-1 font-bold text-[10px]">
                        <AlertTriangle className="w-3.5 h-3.5" /> INJECTION DETECTED
                      </span>
                    ) : (
                      <span className="text-emerald-400 flex items-center gap-1 text-[10px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Clean
                      </span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5">{getStatusBadge(doc.status)}</td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      onClick={() => setSelectedDocForReview(doc)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded text-xs font-medium cursor-pointer"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review & Approval Modal */}
      {selectedDocForReview && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Administrative Review: {selectedDocForReview.filename}
            </h3>
            <div className="text-xs text-slate-300 space-y-2 bg-slate-950 p-3 rounded-lg border border-slate-800">
              <p>
                <strong>Category: </strong>
                {selectedDocForReview.category}
              </p>
              <p>
                <strong>Source: </strong>
                {selectedDocForReview.sourceAttribution}
              </p>
              <p>
                <strong>Summary: </strong>
                {selectedDocForReview.extractedContent.summary || 'Content extracted.'}
              </p>
              {selectedDocForReview.securityCheck.promptInjectionDetected && (
                <div className="text-rose-400 p-2 bg-rose-950/40 rounded border border-rose-800">
                  ⚠ Security Warning: Document contains potential prompt injection triggers.
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Reviewer Authority Name:</label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Reviewer Notes & Justification:</label>
                <textarea
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  rows={2}
                  placeholder="Record administrative justification..."
                  className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedDocForReview(null)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer"
              >
                Cancel
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => handleReviewDecision('REJECTED')}
                  className="px-3 py-1.5 bg-rose-700 hover:bg-rose-600 text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Reject Document
                </button>
                <button
                  onClick={() => handleReviewDecision('APPROVED')}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold cursor-pointer shadow"
                >
                  Approve & Index
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
