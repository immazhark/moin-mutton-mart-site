import { doc, getDocFromServer, runTransaction, serverTimestamp, Timestamp, type Firestore } from 'firebase/firestore';
import { NO_CAMPAIGNS, normalizeSpecials, parseCampaigns, sameSpecials, type Campaigns, type Special } from './campaigns';
import type { Product } from '../order/order';

/** Owner/SDK side of campaigns. Kept out of the customer bundle, which reads campaigns over REST. */
export interface CampaignIntent { expectedRevision: number; operationId: string; specials: Special[] }
export type CampaignSaveResult = { kind: 'saved' | 'unchanged' | 'already_committed' | 'conflict'; revision: number };

function decode(data: unknown, products: readonly Product[]): Campaigns {
  if (typeof data !== 'object' || data === null) throw Error('Invalid Firestore campaigns');
  const { updatedAt, ...rest } = data as Record<string, unknown>;
  if (!(updatedAt instanceof Timestamp) || updatedAt.seconds < 0) throw Error('Invalid Firestore timestamp');
  return parseCampaigns(rest, products);
}
export async function getCampaignsFromServer(db: Firestore, products: readonly Product[]): Promise<Campaigns> {
  const snapshot = await getDocFromServer(doc(db, 'public', 'campaigns'));
  if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) throw Error('Fresh server data unavailable');
  return snapshot.exists() ? decode(snapshot.data(), products) : NO_CAMPAIGNS;
}
/** Online transaction. Retry the same intent (same operation ID) when the outcome is uncertain. */
export async function saveCampaigns(db: Firestore, uid: string, intent: CampaignIntent, products: readonly Product[]): Promise<CampaignSaveResult> {
  if (typeof uid !== 'string' || !uid || uid.length > 128 || uid.includes('/')) throw Error('Invalid administrator identity');
  if (typeof intent.operationId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(intent.operationId)) throw Error('Invalid operation ID');
  if (!Number.isSafeInteger(intent.expectedRevision) || intent.expectedRevision < 0) throw Error('Invalid expected revision');
  const specials = normalizeSpecials(intent.specials, products);
  const operationId = intent.operationId, expected = intent.expectedRevision;
  const memberRef = doc(db, 'admins', uid), ref = doc(db, 'public', 'campaigns'), auditRef = doc(db, 'campaignAudit', operationId);
  return runTransaction(db, async (transaction): Promise<CampaignSaveResult> => {
    const member = await transaction.get(memberRef);
    if (!member.exists() || (member.data() as { active?: unknown }).active !== true) throw Error('Administrator access required');
    const current = await transaction.get(ref);
    const previous = await transaction.get(auditRef);
    const state = current.exists() ? decode(current.data(), products) : NO_CAMPAIGNS;
    if (previous.exists()) {
      if (state.operationId === operationId) return { kind: 'already_committed', revision: state.revision };
      throw Error('Operation ID was already used');
    }
    if (state.revision !== expected) return { kind: 'conflict', revision: state.revision };
    if (state.revision > 0 && sameSpecials(state.specials, specials)) return { kind: 'unchanged', revision: state.revision };
    const now = serverTimestamp();
    const next = { schemaVersion: 1, revision: state.revision + 1, updatedAt: now, operationId, specials };
    transaction.set(ref, next);
    transaction.set(auditRef, { actorUid: uid, previousRevision: state.revision, createdAt: now, snapshot: next });
    return { kind: 'saved', revision: next.revision };
  }, { maxAttempts: 3 });
}
