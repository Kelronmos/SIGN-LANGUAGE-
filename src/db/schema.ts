import { pgTable, serial, text, timestamp, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table with Firebase Auth UID
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').default('OFFICER'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Communication Sessions table
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  pairingCode: text('pairing_code').notNull(),
  status: text('status').notNull().default('ACTIVE'),
  selectedSignLanguage: text('selected_sign_language').default('bsl'),
  officerTranscript: text('officer_transcript'),
  activeCandidate: text('active_candidate'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Tamper-evident Audit Events table
export const auditEvents = pgTable('audit_events', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  eventType: text('event_type').notNull(),
  component: text('component').notNull(),
  fromState: text('from_state'),
  toState: text('to_state'),
  details: text('details'),
  previousHash: text('previous_hash').notNull(),
  hash: text('hash').notNull(),
  timestamp: timestamp('timestamp').defaultNow(),
});

// Consequential Administrative Actions table
export const consequentialActions = pgTable('consequential_actions', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  actionType: text('action_type').notNull(),
  citizenName: text('citizen_name').notNull(),
  nationalIdNumber: text('national_id_number'),
  description: text('description'),
  status: text('status').notNull(),
  evidenceSufficiencyScore: integer('evidence_sufficiency_score'),
  swiRuleMatched: text('swi_rule_matched'),
  officerUid: text('officer_uid'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Ingested Knowledge Documents table
export const knowledgeDocuments = pgTable('knowledge_documents', {
  id: text('id').primaryKey(),
  filename: text('filename').notNull(),
  category: text('category').notNull(),
  fileType: text('file_type').notNull(),
  status: text('status').notNull(),
  sourceAttribution: text('source_attribution'),
  contentHash: text('content_hash').notNull(),
  summary: text('summary'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  consequentialActions: many(consequentialActions),
}));

export const consequentialActionsRelations = relations(consequentialActions, ({ one }) => ({
  officer: one(users, {
    fields: [consequentialActions.officerUid],
    references: [users.uid],
  }),
}));
