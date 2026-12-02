// @editedBy SherrySherry 2026-11-30
/** In-memory progress only. The selected store's .jj files remain the durable result. */
export interface MemoryProgressScope {
  storageId: string;
  ownerId: string;
  conversationId: string;
  hostId?: string;
  sessionId?: string;
}
export interface MemoryChange {
  jjumId: string;
  jjumName: string;
  change: 'create' | 'update';
  state: 'candidate' | 'committed' | 'failed';
  R?: number;
}
export interface TurnMemoryProgress {
  turnId: string;
  revision: number;
  phase: 'processing' | 'complete' | 'failed';
  items: MemoryChange[];
  needsInformationCount?: number;
}

const conversations = new Map<string, TurnMemoryProgress[]>();
let revision = 0;
function scopeKey(scope: MemoryProgressScope): string {
  return JSON.stringify([scope.storageId, scope.ownerId, scope.hostId ?? null, scope.conversationId, scope.sessionId ?? null]);
}

export function readMemoryProgress(scope: MemoryProgressScope, currentTurnId?: string): TurnMemoryProgress[] {
  const turns = structuredClone(conversations.get(scopeKey(scope)) ?? []);
  const latest = currentTurnId ?? turns.at(-1)?.turnId;
  for (const turn of turns) if (turn.turnId !== latest) {
    for (const item of turn.items) delete item.R;
  }
  return turns;
}

export async function trackMemoryProgress<Result>(
  scope: MemoryProgressScope, turnId: string,
  work: (report: (change: MemoryChange) => void, reportMissing: (count: number) => void) => Promise<Result>,
): Promise<Result> {
  const key = scopeKey(scope);
  const previous = conversations.get(key) ?? [];
  const turns = previous.filter(turn => turn.turnId !== turnId);
  // Retrying after a partial write must keep the entries that already reached disk.
  const committed = previous.find(turn => turn.turnId === turnId)?.items.filter(item => item.state === 'committed') ?? [];
  const current: TurnMemoryProgress = { turnId, revision: ++revision, phase: 'processing', items: structuredClone(committed) };
  turns.push(current);
  // Reconnects receive current snapshots. Long-running tabs never retain unbounded conversation history.
  conversations.delete(key);
  conversations.set(key, turns.slice(-12));
  if (conversations.size > 128) conversations.delete(conversations.keys().next().value!);
  function report(change: MemoryChange) {
    const item = current.items.find(entry => entry.jjumId === change.jjumId);
    if (item) {
      if (item.state === change.state || (item.state === 'committed' && change.state === 'candidate')) return;
      item.state = change.state;
      if (change.state === 'committed' && change.R !== undefined) item.R = change.R;
    } else {
      // Large batches are still saved in full. Limit only the transient preview.
      if (current.items.length >= 128) return;
      current.items.push({...change});
    }
    current.revision = ++revision;
  }
  try {
    const result = await work(report, count => {
      if (count > 0) {
        current.needsInformationCount = count;
        current.revision = ++revision;
      }
    });
    current.phase = 'complete';
    return result;
  } catch (error) {
    current.phase = 'failed';
    for (const item of current.items) if (item.state === 'candidate') item.state = 'failed';
    throw error;
  } finally {
    current.revision = ++revision;
  }
}
