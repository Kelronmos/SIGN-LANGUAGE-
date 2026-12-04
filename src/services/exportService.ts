import { jsPDF } from 'jspdf';
import {
  ConversationMessage,
  ConsequentialActionRequest,
  InterpreterEscalation,
} from '../types/swi';

export interface ExportTransactionParams {
  sessionId: string;
  messages: ConversationMessage[];
  executedActions?: ConsequentialActionRequest[];
  signLanguageName?: string;
  activeEscalation?: InterpreterEscalation | null;
  activeCandidate?: {
    candidateId: string;
    proposedText: string;
    state: string;
    timestamp: string;
  } | null;
}

/**
 * Neutralize CSV formula injection (DDE/spreadsheet formula prefixes) and apply RFC 4180 quoting.
 */
function sanitizeCsvCell(value: string | number | boolean | undefined | null): string {
  if (value === undefined || value === null) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function getSenderLabel(sender: ConversationMessage['sender']): string {
  switch (sender) {
    case 'DEAF_CITIZEN':
      return 'CITIZEN (Sign Language / Confirmed)';
    case 'PUBLIC_SERVANT':
      return 'PUBLIC SERVANT (Spoken / Typed)';
    case 'HUMAN_INTERPRETER':
      return 'ACCREDITED HUMAN INTERPRETER';
    case 'SYSTEM_ESCALATION':
      return 'SYSTEM ESCALATION';
    default:
      return sender;
  }
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatFilenameTimestamp(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

/**
 * Export verified conversation history and any authorized actions as an Excel-compatible UTF-8 CSV.
 */
export function exportConversationToCsv(params: ExportTransactionParams): string {
  const {
    sessionId,
    messages,
    executedActions = [],
    signLanguageName = 'Botswana Sign Language',
    activeEscalation,
  } = params;

  const exportedAt = new Date();
  const rows: string[] = [];

  // Metadata Header Rows
  rows.push(
    [
      'SWI Accessibility Bridge - Official Citizen Transaction Record',
      `Session: ${sessionId}`,
      `Exported: ${exportedAt.toISOString()}`,
      `Sign Language: ${signLanguageName}`,
      `Human Interpreter: ${
        activeEscalation?.assignedInterpreter
          ? `${activeEscalation.assignedInterpreter.name} (${activeEscalation.assignedInterpreter.accreditation})`
          : 'None'
      }`,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  rows.push('');

  // Conversation Table Headers
  rows.push(
    [
      'Entry #',
      'Record Type',
      'Timestamp (ISO)',
      'Local Time',
      'Participant / Actor',
      'Original Modality',
      'Verification Status',
      'Sign Language / Dialect',
      'Message / Action Details',
      'Citizen Correction Applied',
      'Reference ID',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  messages.forEach((msg, index) => {
    const verificationStatus = msg.isOfficiallyConfirmed
      ? msg.candidateRef?.state || 'OFFICALLY_CONFIRMED'
      : msg.candidateRef?.state || 'UNCONFIRMED';

    const correctionNote = msg.candidateRef?.userCorrectionText
      ? `Yes: "${msg.candidateRef.userCorrectionText}"`
      : 'No';

    rows.push(
      [
        index + 1,
        'CONVERSATION_MESSAGE',
        msg.timestamp,
        new Date(msg.timestamp).toLocaleString(),
        getSenderLabel(msg.sender),
        msg.originalModality,
        verificationStatus,
        msg.candidateRef?.declaredSignLanguage || signLanguageName,
        msg.verifiedText,
        correctionNote,
        msg.id,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  });

  // Authorized Administrative Actions Section
  executedActions.forEach((act, idx) => {
    rows.push(
      [
        messages.length + idx + 1,
        'AUTHORIZED_ACTION',
        act.governanceEvaluation?.evaluatedAt || exportedAt.toISOString(),
        act.governanceEvaluation?.evaluatedAt
          ? new Date(act.governanceEvaluation.evaluatedAt).toLocaleString()
          : exportedAt.toLocaleString(),
        act.requestedBy,
        'SWI_PERMISSION_GATE',
        act.status,
        signLanguageName,
        `${act.actionType} | Citizen: ${act.citizenName} | ID: ${act.nationalIdNumber || 'N/A'} | Score: ${act.governanceEvaluation?.evidenceSufficiencyScore ?? 'N/A'}/100 | Rule: ${act.governanceEvaluation?.swiRuleMatched || ''}`,
        'N/A',
        act.id,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  });

  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = `swi_transaction_${sessionId}_${formatFilenameTimestamp(exportedAt)}.csv`;
  triggerFileDownload(blob, filename);
  return filename;
}

/**
 * Export verified conversation history and transaction metadata as a downloadable PDF receipt.
 */
export function exportConversationToPdf(params: ExportTransactionParams): string {
  const {
    sessionId,
    messages,
    executedActions = [],
    signLanguageName = 'Botswana Sign Language',
    activeEscalation,
  } = params;

  const exportedAt = new Date();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  // Top Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(34, 211, 238); // cyan-400
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('REPUBLIC OF BOTSWANA • SWI ACCESSIBILITY BRIDGE', margin, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('Citizen Transaction & Conversation Record', margin, 19);

  doc.setTextColor(148, 163, 184); // slate-400
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Structured Workflow Intelligence (SWI) • Citizen-Confirmed Communication Receipt`,
    margin,
    26
  );

  y = 42;

  // Session Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SESSION DETAILS', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Session ID: ${sessionId}`, margin + 4, y + 12);
  doc.text(`Exported: ${exportedAt.toLocaleString()}`, margin + 92, y + 12);
  doc.text(`Sign Language: ${signLanguageName}`, margin + 4, y + 17.5);
  doc.text(`Verified Messages: ${messages.length}`, margin + 92, y + 17.5);

  const interpreterText = activeEscalation?.assignedInterpreter
    ? `${activeEscalation.assignedInterpreter.name} (${activeEscalation.assignedInterpreter.accreditation})`
    : 'Not escalated / Standard SWI Dual-Screen Session';
  doc.text(`Human Interpreter: ${interpreterText}`, margin + 4, y + 23);

  y += 33;

  // Conversation Transcript Section Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Verified Two-Way Conversation Transcript', margin, y);
  y += 3;
  doc.setDrawColor(14, 116, 144);
  doc.setLineWidth(0.5);
  doc.line(margin, y, margin + contentWidth, y);
  y += 6;

  if (messages.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'No verified messages were recorded in this session at the time of export.',
      margin,
      y
    );
    y += 8;
  } else {
    messages.forEach((msg, idx) => {
      const isCitizen = msg.sender === 'DEAF_CITIZEN';
      const senderTitle = `${idx + 1}. ${getSenderLabel(msg.sender)}`;
      const timeStr = new Date(msg.timestamp).toLocaleTimeString();
      const metaLine = `Time: ${timeStr}  |  Modality: ${msg.originalModality}  |  Status: ${
        msg.isOfficiallyConfirmed
          ? msg.candidateRef?.state || 'CONFIRMED'
          : 'UNCONFIRMED'
      }`;

      const wrappedText = doc.splitTextToSize(`"${msg.verifiedText}"`, contentWidth - 10);
      const correctionLines = msg.candidateRef?.userCorrectionText
        ? doc.splitTextToSize(
            `Citizen Correction Applied: "${msg.candidateRef.userCorrectionText}"`,
            contentWidth - 10
          )
        : [];

      const boxHeight =
        14 + wrappedText.length * 4.6 + (correctionLines.length > 0 ? correctionLines.length * 4.2 + 2 : 0);

      ensureSpace(boxHeight + 4);

      if (isCitizen) {
        doc.setFillColor(236, 254, 255); // light cyan tint
        doc.setDrawColor(103, 232, 249);
      } else {
        doc.setFillColor(240, 249, 255); // light sky tint
        doc.setDrawColor(125, 211, 252);
      }

      doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, contentWidth, boxHeight, 1.5, 1.5, 'FD');

      // Sender + ID line
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      if (isCitizen) {
        doc.setTextColor(14, 116, 144);
      } else {
        doc.setTextColor(3, 105, 161);
      }
      doc.text(senderTitle, margin + 4, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(metaLine, margin + 4, y + 10);

      // Message Text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(wrappedText, margin + 4, y + 15.5);

      if (correctionLines.length > 0) {
        const corrY = y + 15.5 + wrappedText.length * 4.6;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(8, 145, 178);
        doc.text(correctionLines, margin + 4, corrY);
      }

      y += boxHeight + 3.5;
    });
  }

  // Authorized Administrative Actions Section (if any executed)
  if (executedActions.length > 0) {
    ensureSpace(22);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Authorized Public Service Actions (SWI Gate)', margin, y);
    y += 3;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + contentWidth, y);
    y += 6;

    executedActions.forEach((act, idx) => {
      const ruleLines = doc.splitTextToSize(
        `Rule: ${act.governanceEvaluation?.swiRuleMatched || 'PERMITTED'}`,
        contentWidth - 8
      );
      const actHeight = 19 + ruleLines.length * 4.2;
      ensureSpace(actHeight + 4);

      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(110, 231, 183);
      doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, contentWidth, actHeight, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(4, 120, 87);
      doc.text(`${idx + 1}. ${act.actionType} (${act.status})`, margin + 4, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(
        `Citizen: ${act.citizenName}  |  ID: ${act.nationalIdNumber || 'N/A'}  |  Evidence Score: ${
          act.governanceEvaluation?.evidenceSufficiencyScore ?? 'N/A'
        }/100`,
        margin + 4,
        y + 10.5
      );
      doc.text(
        `Action Ref: ${act.id}  |  Evaluated: ${
          act.governanceEvaluation?.evaluatedAt
            ? new Date(act.governanceEvaluation.evaluatedAt).toLocaleString()
            : exportedAt.toLocaleString()
        }`,
        margin + 4,
        y + 15
      );
      doc.setTextColor(71, 85, 105);
      doc.text(ruleLines, margin + 4, y + 19.5);

      y += actHeight + 4;
    });
  }

  // SWI Governance Notice
  ensureSpace(20);
  y += 2;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(252, 211, 77);
  doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(146, 64, 14);
  doc.text('SWI GOVERNANCE ATTESTATION & PROTOTYPE NOTICE', margin + 4, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const noticeLines = doc.splitTextToSize(
    'This receipt contains only statements explicitly confirmed by the Deaf citizen (USER_CONFIRMED) and official responses entered by the presiding public servant. Observation != Authority; Data != Evidence.',
    contentWidth - 8
  );
  doc.text(noticeLines, margin + 4, y + 9.5);

  // Page footers across all pages
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `SWI Accessibility Bridge • Session ${sessionId} • Page ${p} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const filename = `swi_transaction_${sessionId}_${formatFilenameTimestamp(exportedAt)}.pdf`;
  doc.save(filename);
  return filename;
}
