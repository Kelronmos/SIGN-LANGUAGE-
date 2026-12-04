import { db } from './index.ts';
import { users, sessions, auditEvents, consequentialActions, knowledgeDocuments } from './schema.ts';
import { eq, desc } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string, displayName?: string, role: string = 'OFFICER') {
  try {
    const result = await db.insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("Database user upsert failed", { cause: error });
  }
}

export async function upsertSessionRecord(sessionData: {
  id: string;
  pairingCode: string;
  status: string;
  selectedSignLanguage?: string;
  officerTranscript?: string;
  activeCandidate?: string;
}) {
  try {
    const result = await db.insert(sessions)
      .values({
        id: sessionData.id,
        pairingCode: sessionData.pairingCode,
        status: sessionData.status || 'ACTIVE',
        selectedSignLanguage: sessionData.selectedSignLanguage || 'bsl',
        officerTranscript: sessionData.officerTranscript || null,
        activeCandidate: sessionData.activeCandidate || null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: sessions.id,
        set: {
          status: sessionData.status || 'ACTIVE',
          selectedSignLanguage: sessionData.selectedSignLanguage || 'bsl',
          officerTranscript: sessionData.officerTranscript || null,
          activeCandidate: sessionData.activeCandidate || null,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Database session upsert failed:", error);
    throw new Error("Database session upsert failed", { cause: error });
  }
}

export async function saveAuditEventRecord(eventData: {
  id: string;
  sessionId: string;
  eventType: string;
  component: string;
  fromState?: string;
  toState?: string;
  details?: string;
  previousHash: string;
  hash: string;
}) {
  try {
    const result = await db.insert(auditEvents)
      .values({
        id: eventData.id,
        sessionId: eventData.sessionId,
        eventType: eventData.eventType,
        component: eventData.component,
        fromState: eventData.fromState || null,
        toState: eventData.toState || null,
        details: eventData.details || null,
        previousHash: eventData.previousHash,
        hash: eventData.hash,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Database audit event write failed:", error);
    throw new Error("Database audit event write failed", { cause: error });
  }
}

export async function saveConsequentialActionRecord(actionData: {
  id: string;
  sessionId: string;
  actionType: string;
  citizenName: string;
  nationalIdNumber?: string;
  description?: string;
  status: string;
  evidenceSufficiencyScore?: number;
  swiRuleMatched?: string;
  officerUid?: string;
}) {
  try {
    const result = await db.insert(consequentialActions)
      .values({
        id: actionData.id,
        sessionId: actionData.sessionId,
        actionType: actionData.actionType,
        citizenName: actionData.citizenName,
        nationalIdNumber: actionData.nationalIdNumber || null,
        description: actionData.description || null,
        status: actionData.status,
        evidenceSufficiencyScore: actionData.evidenceSufficiencyScore || 0,
        swiRuleMatched: actionData.swiRuleMatched || null,
        officerUid: actionData.officerUid || null,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Database action record failed:", error);
    throw new Error("Database action record failed", { cause: error });
  }
}

export async function getRecentAuditEvents(sessionId?: string) {
  try {
    if (sessionId) {
      return await db.select().from(auditEvents).where(eq(auditEvents.sessionId, sessionId)).orderBy(desc(auditEvents.timestamp)).limit(50);
    }
    return await db.select().from(auditEvents).orderBy(desc(auditEvents.timestamp)).limit(50);
  } catch (error) {
    console.error("Failed to query audit events:", error);
    throw new Error("Failed to query audit events", { cause: error });
  }
}
