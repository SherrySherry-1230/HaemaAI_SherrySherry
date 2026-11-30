// @editedBy SherrySherry 2026-11-06
/**
 * FileAdapter — 파일 시스템 저장 어댑터 (StorageAdapter 구현체).
 *
 * 사람이 파인더에서 직접 열어 보고 고칠 수 있는 저장소:
 * - 새 구조: {storageRoot}/🧠장기기억저장소_feat.해마🧠/🪣쩜통🪣/{jjumName}.jj
 * - 기존 구조 호환: {storageRoot}/{ownerId}/{jjumName}.jj
 * - 인덱스: {storageRoot}/🧠장기기억저장소_feat.해마🧠/🪣쩜통🪣/_index.jj
 *
 * 내성 정책:
 * - 손으로 고친 파일도 스키마 v4 검증(validateJJum) 후 로드. 깨진 파일은 건너뛰고
 *   getLoadErrors()에 리포트 — 전체는 계속 동작한다.
 * - 인덱스가 유실·불일치하면 파일 스캔으로 찾아내고 인덱스를 자가 복구한다.
 *
 * 동시성: withOwnerLock에 참여하는 대화 처리만 같은 프로세스·저장 경로·소유자별로 직렬화한다.
 * 직접 쓰기와 다른 프로세스의 파일 잠금, 여러 쩜의 일괄 트랜잭션은 제공하지 않는다.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { JJum, JJumId, JJumStatus, LayaTag } from '../types/jjum.ts';
import { validateJJum } from '../types/validateJJum.ts';
import { validateJJumV5 } from '../types/validateJJumV5.ts';
import { preserveStoredV4Extensions } from './preserveV4Extensions.ts';
import { validateDisplayName, type Introduction } from '../introduction.ts';
import { withIntroductionEvidence } from '../userIntroductionEvidence.ts';
import { invalidateLayaReview, isLayaTag, layaContentSnapshot, pendingLayaTag } from '../layaReview.ts';
import type { JJumQuery, JJumSortKey, StorageAdapter } from './storageAdapter.ts';

const LONG_TERM_FOLDER = '🧠장기기억저장소_feat.해마🧠';
const JJUM_BUCKET_FOLDER = '🪣쩜통🪣';

export interface FileAdapterOptions {
  /** 장기기억저장소 폴더 자체. 접미사가 붙은 선택 폴더도 그대로 사용한다. */
  memoryRoot?: string;
  /** 저장 루트. 기본값: <cwd>/local-server/haema */
  storageRoot?: string;
  /** 구 호출자의 저장 루트 별칭 */
  baseDir?: string;
  /** 기존 구조 사용 여부 (하위 호환성용) */
  useLegacyStructure?: boolean;
  /** 같은 쩜통의 검증된 v5 파일은 전용 저장소가 관리한다. */
  separateV5Records?: boolean;
}

export interface LoadError {
  file: string;
  reason: string;
}

export class UnsupportedJJumSchemaError extends Error {
  constructor(jjumId: string) {
    super(`Unsupported stored schema version for JJum ${jjumId}: explicit reconciliation is required`);
    this.name = 'UnsupportedJJumSchemaError';
  }
}

interface OwnerIndex {
  /** 정규화된 이름/별칭 → jjumId 목록 */
  names: Record<string, JJumId[]>;
  /** jjumId → 파일명 */
  files: Record<JJumId, string>;
}

interface IndexFile {
  version: 1;
  owners: Record<string, OwnerIndex>;
}

interface DeletedJJumsRecord {
  ownerId: string;
  jjumIds: JJumId[];
  [key: string]: unknown;
}

const normName = (s: string): string => s.trim().toLowerCase();

/** 파일명에 못 쓰는 문자·공백만 치환 — 한글 등은 그대로 살려 사람이 읽게 한다 */
const sanitize = (s: string): string =>
  (s.trim().replace(/[/\\:*?"<>|\u0000-\u001f\s]/g, '_') || 'jjum').slice(0, 80);

function atomicWrite(filePath: string, content: string): void {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, content, 'utf-8');
  fs.renameSync(tmp, filePath);
}

/** 대화 밖의 수정에 예전 대화의 검토 근거가 재사용되지 않도록 기존 이력 뒤에 남긴다. */
function recordDirectReviewRequest(jjum: JJum, now: number): void {
  jjum.editHistory = [...jjum.editHistory, {
    date: now, action: 'laya_review_invalidated', by: 'batch',
    memo: '대화 검토 요청과 별도로 내용이 수정되어 새 검토가 필요합니다.',
    reviewRequested: true,
  }];
}

const SORT_KEYS: JJumSortKey[] = ['mentionCount', 'lastMentioned', 'firstSeen', 'recallCount'];
const ownerQueues = new Map<string, Promise<void>>();
const coordinationScopes = new Map<string, object>();

/** 아직 없는 저장 폴더도 기존 상위 폴더의 실제 경로를 기준으로 같은 큐를 사용한다. */
function physicalDirectory(directory: string): string {
  let existing = path.resolve(directory);
  const pending: string[] = [];
  for (;;) {
    try {
      return path.join(fs.realpathSync(existing), ...pending.reverse());
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      const parent = path.dirname(existing);
      if (parent === existing) throw error;
      pending.push(path.basename(existing));
      existing = parent;
    }
  }
}

export class FileAdapter implements StorageAdapter {
  readonly storageRoot: string;
  readonly memoryRoot?: string;
  readonly useLegacyStructure: boolean;
  private readonly separateV5Records: boolean;
  private loadErrors: LoadError[] = [];

  constructor(options?: FileAdapterOptions) {
    this.storageRoot = options?.storageRoot ?? options?.baseDir ?? path.join(process.cwd(), 'local-server', 'haema');
    this.memoryRoot = options?.memoryRoot;
    this.useLegacyStructure = options?.useLegacyStructure ?? false;
    this.separateV5Records = options?.separateV5Records === true;
  }

  /** 같은 실제 저장 경로의 인스턴스가 검토 중복 방지와 무효화 상태를 공유한다. */
  get coordinationScope(): object {
    const key = physicalDirectory(this.baseDir);
    let scope = coordinationScopes.get(key);
    if (!scope) {
      scope = {};
      coordinationScopes.set(key, scope);
    }
    return scope;
  }

  async withOwnerLock<T>(ownerId: string, run: () => Promise<T>): Promise<T> {
    const key = JSON.stringify([physicalDirectory(this.baseDir), ownerId]);
    const previous = ownerQueues.get(key) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const queued = previous.then(() => gate);
    ownerQueues.set(key, queued);
    await previous;
    try {
      return await run();
    } finally {
      release();
      if (ownerQueues.get(key) === queued) ownerQueues.delete(key);
    }
  }

  /** 기존 구조 호환성을 위한 baseDir getter */
  get baseDir(): string {
    if (this.useLegacyStructure) {
      return this.storageRoot;
    }
    // 새 구조: {storageRoot}/🧠장기기억저장소_feat.해마🧠/🪣쩜통🪣
    return path.join(this.memoryRoot ?? path.join(this.storageRoot, LONG_TERM_FOLDER), JJUM_BUCKET_FOLDER);
  }

  /** 마지막 스캔에서 건너뛴 파일들 — 콘솔 reindex 리포트용 */
  getLoadErrors(): LoadError[] {
    return [...this.loadErrors];
  }

  /** 점이 실제로 저장된 파일 경로 (인덱스 기준). 없으면 null */
  getFilePath(ownerId: string, jjumId: JJumId): string | null {
    return this.jjumPath(ownerId, jjumId);
  }

  // ── 경로 ──────────────────────────────────────────────

  private ownerDir(ownerId: string): string {
    if (this.useLegacyStructure) {
      return path.join(this.baseDir, sanitize(ownerId));
    }
    // 새 구조: ownerId 폴더 없이 🪣쩜통🪣에 직접 저장
    return this.baseDir;
  }

  private jjumPath(ownerId: string, jjumId: JJumId): string | null {
    const index = this.loadIndex();
    const filename = index.owners[ownerId]?.files[jjumId];
    if (!this.separateV5Records && typeof filename === 'string' && path.basename(filename) === filename && filename.endsWith('.jj') && !filename.startsWith('_')) {
      const candidate = path.join(this.ownerDir(ownerId), filename);
      const { jjum } = this.readJJumFile(candidate);
      if (jjum?.ownerId === ownerId && jjum.jjumId === jjumId) return candidate;
    }
    // 인덱스에 없으면 스캔으로 찾기 (fallback)
    const { files } = this.scanOwner(ownerId, jjumId);
    const fileName = files[jjumId];
    if (fileName) {
      return path.join(this.ownerDir(ownerId), fileName);
    }
    return null;
  }

  private indexPath(): string {
    return path.join(this.baseDir, '_index.jj');
  }

  /** 재색인과 별도로 보존하는 소유자별 명시 삭제 기록. 원문·이름은 넣지 않는다. */
  private deletedJJumsPath(ownerId: string): string {
    const ownerKey = createHash('sha256').update(ownerId).digest('hex');
    return path.join(this.ownerDir(ownerId), `_deleted-${ownerKey}.jj`);
  }

  private loadDeletedJJums(ownerId: string): DeletedJJumsRecord {
    let data: unknown;
    try {
      data = JSON.parse(fs.readFileSync(this.deletedJJumsPath(ownerId), 'utf-8'));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { ownerId, jjumIds: [] };
      throw new Error('Cannot read JJum deletion record', { cause: error });
    }
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      throw new Error('Invalid JJum deletion record');
    }
    const record = data as Record<string, unknown>;
    if (record.ownerId !== ownerId || !Array.isArray(record.jjumIds)
      || !record.jjumIds.every((id) => typeof id === 'string' && id.trim() !== '')
      || new Set(record.jjumIds).size !== record.jjumIds.length) {
      throw new Error('Invalid JJum deletion record');
    }
    return record as DeletedJJumsRecord;
  }

  private recordDeletedJJum(ownerId: string, jjumId: JJumId): void {
    const record = this.loadDeletedJJums(ownerId);
    if (record.jjumIds.includes(jjumId)) return;
    atomicWrite(this.deletedJJumsPath(ownerId), JSON.stringify({
      ...record, jjumIds: [...record.jjumIds, jjumId],
    }, null, 2));
  }

  // ── 인덱스 ────────────────────────────────────────────

  private loadIndex(): IndexFile {
    try {
      const raw = fs.readFileSync(this.indexPath(), 'utf-8');
      const parsed = JSON.parse(raw) as Partial<IndexFile>;
      if (parsed && typeof parsed.owners === 'object' && parsed.owners !== null && !Array.isArray(parsed.owners)) {
        const owners: Record<string, OwnerIndex> = Object.create(null);
        for (const [ownerId, value] of Object.entries(parsed.owners)) {
          if (!value || typeof value !== 'object') continue;
          const names: Record<string, JJumId[]> = Object.create(null);
          const files: Record<JJumId, string> = Object.create(null);
          if (value.names && typeof value.names === 'object') {
            for (const [name, ids] of Object.entries(value.names)) {
              if (Array.isArray(ids)) names[name] = ids.filter((id): id is string => typeof id === 'string');
            }
          }
          if (value.files && typeof value.files === 'object') {
            for (const [id, filename] of Object.entries(value.files)) {
              if (typeof filename === 'string') files[id] = filename;
            }
          }
          owners[ownerId] = { names, files };
        }
        return { version: 1, owners };
      }
    } catch {
      // 없거나 깨짐 — 빈 인덱스에서 시작, 조회 시 스캔으로 자가 복구
    }
    return { version: 1, owners: Object.create(null) };
  }

  private saveIndex(index: IndexFile): void {
    fs.mkdirSync(this.baseDir, { recursive: true });
    atomicWrite(this.indexPath(), JSON.stringify(index, null, 2));
  }

  private ownerIndex(index: IndexFile, ownerId: string): OwnerIndex {
    if (!index.owners[ownerId]) index.owners[ownerId] = { names: Object.create(null), files: Object.create(null) };
    return index.owners[ownerId];
  }

  /** 인덱스에서 이 점의 이름 항목을 지우고 다시 등록한다 */
  private registerInIndex(index: IndexFile, jjum: JJum, filename: string): void {
    const oi = this.ownerIndex(index, jjum.ownerId);
    for (const key of Object.keys(oi.names)) {
      oi.names[key] = oi.names[key].filter((id) => id !== jjum.jjumId);
      if (oi.names[key].length === 0) delete oi.names[key];
    }
    for (const name of [jjum.jjumName, ...jjum.aliases]) {
      const key = normName(name);
      if (!key) continue;
      if (!oi.names[key]) oi.names[key] = [];
      if (!oi.names[key].includes(jjum.jjumId)) oi.names[key].push(jjum.jjumId);
    }
    oi.files[jjum.jjumId] = filename;
  }

  private removeFromIndex(index: IndexFile, ownerId: string, jjumId: JJumId): void {
    const oi = index.owners[ownerId];
    if (!oi) return;
    for (const key of Object.keys(oi.names)) {
      oi.names[key] = oi.names[key].filter((id) => id !== jjumId);
      if (oi.names[key].length === 0) delete oi.names[key];
    }
    delete oi.files[jjumId];
  }

  // ── 파일 입출력 ────────────────────────────────────────

  private readJJumFile(filePath: string, separateForOwner?: string): {
    jjum?: JJum;
    separateId?: string;
    scopedId?: string;
    error?: string;
    invalidMentionHistory?: { ownerId: string; jjumId: string };
    invalidLayaReview?: { ownerId: string; jjumId: string };
    unsupportedSchemaVersion?: { ownerId: string; jjumId: string };
  } {
    let raw: string;
    try {
      raw = fs.readFileSync(filePath, 'utf-8');
    } catch (e) {
      return { error: `읽기 실패: ${(e as Error).message}` };
    }
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return { error: `JSON 파싱 실패: ${(e as Error).message}` };
    }
    let scopedId: string | undefined;
    if (separateForOwner !== undefined && data && typeof data === 'object') {
      const record = data as Record<string, unknown>;
      const version = record.schemaVersion;
      if (record.ownerId === separateForOwner && typeof record.jjumId === 'string') scopedId = record.jjumId.trim();
      if (version !== undefined && (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1 || version > 4)) {
        if (typeof record.ownerId !== 'string' || !record.ownerId.trim()) throw new Error('Stored versioned JJum has no owner');
        if (record.ownerId.trim() !== separateForOwner) return {};
        if (record.ownerId !== separateForOwner) throw new Error('Invalid versioned JJum owner');
        if (version !== 5 || typeof record.jjumId !== 'string' || record.jjumId !== scopedId ||
            !validateJJumV5(record, { requireTypePolicies: false }).ok) {
          throw new Error('Invalid or unsupported stored JJum version');
        }
        return { separateId: record.jjumId as string, scopedId };
      }
    }
    const result = validateJJum(data);
    if (!result.ok || !result.jjum) {
      const identity = data as { ownerId: string; jjumId: string };
      return {
        scopedId, error: `스키마 검증 실패: ${result.errors.join(' / ')}`,
        ...(result.invalidMentionHistory ? {
          invalidMentionHistory: { ownerId: identity.ownerId.trim(), jjumId: identity.jjumId.trim() },
        } : {}),
        ...(result.invalidLayaReview ? {
          invalidLayaReview: { ownerId: identity.ownerId.trim(), jjumId: identity.jjumId.trim() },
        } : {}),
        ...(result.unsupportedSchemaVersion ? {
          unsupportedSchemaVersion: { ownerId: identity.ownerId.trim(), jjumId: identity.jjumId.trim() },
        } : {}),
      };
    }
    return { jjum: result.jjum, scopedId };
  }

  /** jjumName 기반 파일명 결정 — 다른 점과 충돌하면 jjumId 앞 8자리를 붙인다 */
  private filenameFor(jjum: JJum, oldFilename?: string): string {
    const sanitizedName = sanitize(jjum.jjumName);
    // '_'는 인덱스 등 내부 파일용이다. 쩜 이름은 유지하고 물리 파일명만 구분한다.
    const stem = sanitizedName.startsWith('_') ? `jjum${sanitizedName}` : sanitizedName;
    const base = `${stem}.jj`;
    const dir = this.ownerDir(jjum.ownerId);
    const available = (filename: string): boolean => {
      if (filename === oldFilename) return true;
      const target = path.join(dir, filename);
      if (!fs.existsSync(target)) return true;
      const { jjum: stored } = this.readJJumFile(target);
      return stored?.ownerId === jjum.ownerId && stored.jjumId === jjum.jjumId;
    };
    if (available(base)) return base;
    const prefix = `${stem}_${sanitize(jjum.jjumId.slice(0, 8))}`;
    let filename = `${prefix}.jj`;
    for (let suffix = 2; !available(filename); suffix++) filename = `${prefix}_${suffix}.jj`;
    return filename;
  }

  /** 소유자 폴더 전체 스캔 — 인덱스 자가 복구의 원천 */
  private scanOwner(ownerId: string, targetId?: string): { jjums: JJum[]; files: Record<JJumId, string> } {
    this.loadErrors = [];
    const dir = this.ownerDir(ownerId);
    const jjums: JJum[] = [];
    const files: Record<JJumId, string> = Object.create(null);
    const seen = new Set<string>();
    let entries: string[];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      return { jjums, files };
    }
    for (const entry of entries) {
      if (!entry.endsWith('.jj') || entry.startsWith('_')) continue;
      const filename = path.join(dir, entry);
      if (this.separateV5Records && !fs.lstatSync(filename).isFile()) throw new Error('JJum path must be a regular file');
      const { jjum, separateId, scopedId, error, invalidMentionHistory, invalidLayaReview, unsupportedSchemaVersion } =
        this.readJJumFile(filename, this.separateV5Records ? ownerId : undefined);
      if (this.separateV5Records) {
        const id = scopedId ?? (jjum?.ownerId === ownerId ? jjum.jjumId : undefined);
        if (id && seen.has(id)) throw new Error('Duplicate stored JJum identity requires review');
        if (id) seen.add(id);
        if (id && id === targetId && error) throw new Error('Stored JJum requires review before updating');
        if (separateId) {
          if (separateId === targetId) throw new UnsupportedJJumSchemaError(separateId);
          continue;
        }
      }
      if (error) {
        this.loadErrors.push({ file: path.join(dir, entry), reason: error });
        // 중복 방지 이력을 제외한 채 새 쩜을 만드는 것을 막는다. 다른 소유자의 처리는 계속한다.
        if (invalidMentionHistory?.ownerId === ownerId) {
          throw new Error(`Stored mentionHistory is invalid for JJum ${invalidMentionHistory.jjumId}: ${error}`);
        }
        if (invalidLayaReview?.ownerId === ownerId) {
          throw new Error(`Stored Laya review is invalid for JJum ${invalidLayaReview.jjumId}: ${error}`);
        }
        if (unsupportedSchemaVersion?.ownerId === ownerId) {
          throw new UnsupportedJJumSchemaError(unsupportedSchemaVersion.jjumId);
        }
        continue;
      }
      if (jjum) {
        if (jjum.ownerId !== ownerId) continue;
        jjums.push(jjum);
        files[jjum.jjumId] = entry;
      }
    }
    return { jjums, files };
  }

  /** 손으로 고친 파일 반영 — 소유자 폴더를 스캔해 인덱스를 재구축한다 */
  reindex(ownerId: string): { count: number; errors: LoadError[] } {
    const { jjums, files } = this.scanOwner(ownerId);
    const index = this.loadIndex();
    index.owners[ownerId] = { names: Object.create(null), files: Object.create(null) };
    for (const jjum of jjums) {
      this.registerInIndex(index, jjum, files[jjum.jjumId]);
    }
    this.saveIndex(index);
    return { count: jjums.length, errors: this.getLoadErrors() };
  }

  /** 실제 쩜 파일의 신원에서 소유자를 찾는다. 손상 이력도 빈 저장소로 오인하지 않게 소유자는 남긴다. */
  async listOwnerIds(): Promise<string[]> {
    const owners = new Set<string>();
    if (this.useLegacyStructure) {
      if (!fs.existsSync(this.baseDir)) return [];
      for (const entry of fs.readdirSync(this.baseDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        for (const filename of fs.readdirSync(path.join(this.baseDir, entry.name))) {
          if (!filename.endsWith('.jj') || filename.startsWith('_')) continue;
          const { jjum, invalidMentionHistory, invalidLayaReview } = this.readJJumFile(path.join(this.baseDir, entry.name, filename));
          const ownerId = jjum?.ownerId ?? invalidMentionHistory?.ownerId ?? invalidLayaReview?.ownerId;
          if (ownerId) owners.add(ownerId);
        }
      }
    } else if (fs.existsSync(this.baseDir)) {
      for (const filename of fs.readdirSync(this.baseDir)) {
        if (!filename.endsWith('.jj') || filename.startsWith('_')) continue;
        const { jjum, invalidMentionHistory, invalidLayaReview } = this.readJJumFile(path.join(this.baseDir, filename));
        const ownerId = jjum?.ownerId ?? invalidMentionHistory?.ownerId ?? invalidLayaReview?.ownerId;
        if (ownerId) owners.add(ownerId);
      }
    }
    return [...owners].sort();
  }

  // ── StorageAdapter 구현 ────────────────────────────────

  async getJJum(ownerId: string, jjumId: JJumId): Promise<JJum | null> {
    return this.getJJumSync(ownerId, jjumId);
  }

  private getJJumSync(ownerId: string, jjumId: JJumId): JJum | null {
    const index = this.loadIndex();
    const filename = index.owners[ownerId]?.files[jjumId];
    if (!this.separateV5Records && typeof filename === 'string' && path.basename(filename) === filename && filename.endsWith('.jj') && !filename.startsWith('_')) {
      const { jjum } = this.readJJumFile(path.join(this.ownerDir(ownerId), filename));
      if (jjum && jjum.jjumId === jjumId && jjum.ownerId === ownerId) return jjum;
    }
    // 인덱스 불일치 — 스캔으로 찾고 자가 복구
    const { jjums, files } = this.scanOwner(ownerId, jjumId);
    const found = jjums.find((n) => n.jjumId === jjumId) ?? null;
    if (found && (!this.separateV5Records || filename !== files[found.jjumId])) {
      this.registerInIndex(index, found, files[found.jjumId]);
      this.saveIndex(index);
    }
    return found;
  }

  async putJJum(ownerId: string, jjum: JJum): Promise<void> {
    this.putJJumSync(ownerId, jjum);
  }

  private putJJumSync(ownerId: string, jjum: JJum): void {
    let stored: JJum = { ...jjum, ownerId };
    if (this.separateV5Records && stored.schemaVersion !== undefined &&
        (!Number.isSafeInteger(stored.schemaVersion) || stored.schemaVersion < 1 || stored.schemaVersion > 4)) {
      throw new UnsupportedJJumSchemaError(stored.jjumId);
    }
    const validation = validateJJum(stored);
    if (validation.invalidMentionHistory) {
      throw new Error(`Cannot store invalid mentionHistory: ${validation.errors.join(' / ')}`);
    }
    if (validation.invalidLayaReview) {
      throw new Error(`Cannot store invalid Laya review: ${validation.errors.join(' / ')}`);
    }
    if (!validation.ok || !validation.jjum) {
      throw new Error(`Cannot store invalid JJum: ${validation.errors.join(' / ')}`);
    }
    const existing = this.getJJumSync(ownerId, stored.jjumId);
    if (!existing && this.loadDeletedJJums(ownerId).jjumIds.includes(stored.jjumId)) {
      throw new Error('Cannot recreate an explicitly deleted JJum');
    }
    // v4 읽기 투영에서 숨긴 확장은 저장 payload에만 복원한다. 모호하면 검토 무효화 전에 중단한다.
    const preservedFilename = existing?.schemaVersion === 4 ? this.jjumPath(ownerId, stored.jjumId) : null;
    if (preservedFilename) {
      stored = preserveStoredV4Extensions(JSON.parse(fs.readFileSync(preservedFilename, 'utf-8')), stored);
    }
    if (existing && validation.jjum && layaContentSnapshot(existing) !== layaContentSnapshot(validation.jjum)) {
      invalidateLayaReview(this, ownerId, stored.jjumId);
      const hasNewReviewRequest = validation.jjum.editHistory.length > existing.editHistory.length
        && isDeepStrictEqual(validation.jjum.editHistory.slice(0, existing.editHistory.length), existing.editHistory)
        && validation.jjum.editHistory.at(-1)?.reviewRequested === true;
      if (!hasNewReviewRequest) recordDirectReviewRequest(stored, Date.now());
      const { verdict: _previousVerdict, ...previousTag } = stored.layaTag ?? existing.layaTag ?? {};
      stored.layaTag = stored.layaTag?.state === 'pending'
        ? stored.layaTag : { ...previousTag, ...pendingLayaTag(Date.now()) };
    } else if (existing?.layaTag && stored.layaTag === undefined) {
      stored.layaTag = existing.layaTag;
    }
    const index = this.loadIndex();
    const dir = this.ownerDir(ownerId);
    fs.mkdirSync(dir, { recursive: true });

    const oldFilename = this.jjumPath(ownerId, stored.jjumId);
    const newFilename = this.filenameFor(stored, oldFilename ? path.basename(oldFilename) : undefined);
    const newPath = path.join(dir, newFilename);
    atomicWrite(newPath, JSON.stringify(stored, null, 2));
    if (oldFilename && path.basename(oldFilename) !== newFilename) {
      try {
        // 대소문자나 유니코드 표기만 다른 경로가 방금 저장한 같은 파일을 가리킬 수 있다.
        const oldFile = fs.lstatSync(oldFilename, { bigint: true });
        const newFile = fs.lstatSync(newPath, { bigint: true });
        if (oldFile.dev !== newFile.dev || oldFile.ino !== newFile.ino) fs.unlinkSync(oldFilename);
      } catch {
        /* 이전 파일을 확인하거나 정리할 수 없으면 그대로 둔다. */
      }
    }
    this.registerInIndex(index, stored, newFilename);
    this.saveIndex(index);
  }

  async putJJums(ownerId: string, jjums: JJum[]): Promise<void> {
    // 파일 단위 원자 쓰기(tmp→rename)의 순차 적용 — 단일 프로세스 전제의 최선
    for (const jjum of jjums) {
      await this.putJJum(ownerId, jjum);
    }
  }

  async patchJJum(ownerId: string, jjumId: JJumId, partial: Partial<JJum>): Promise<void> {
    const existing = this.getJJumSync(ownerId, jjumId);
    if (!existing) throw new Error(`patchJJum: 쩜 없음 — ${ownerId}/${jjumId}`);
    this.putJJumSync(ownerId, { ...existing, ...partial, jjumId: existing.jjumId, ownerId });
  }

  /** 최신 원문을 다시 읽고 이름·별칭·수정 기록만 바꾼다. 호출부가 소유자별 잠금을 조정한다. */
  async renameJJumPreservingContent(
    ownerId: string,
    jjumId: string,
    displayName: string,
    options?: { introductionRevision?: number; introduction?: Introduction },
  ): Promise<JJum> {
    validateDisplayName(displayName);
    const revision = options?.introductionRevision;
    if (revision !== undefined && (!Number.isSafeInteger(revision) || revision < 1)) {
      throw new Error('Nickname synchronization requires a positive introduction revision');
    }
    // 이 구간에는 await가 없다. 같은 프로세스의 다른 수정이 읽기와 저장 사이에 끼어들지 않는다.
    const filename = this.jjumPath(ownerId, jjumId);
    if (!filename) throw new Error('Nickname synchronization target does not exist');
    const raw: unknown = JSON.parse(fs.readFileSync(filename, 'utf-8'));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('Nickname synchronization requires a valid stored JJum');
    }
    const original = raw as Record<string, unknown>;
    const checked = validateJJum(original);
    if (original.ownerId !== ownerId || original.jjumId !== jjumId || original.schemaVersion !== 4
      || !checked.ok || !checked.jjum || checked.errors.length > 0 || checked.jjum.status === 'merged') {
      throw new Error('Nickname synchronization target has an incompatible identity, version, or contents');
    }
    // 이름 변경 과정에서 잘못된 기존 배열을 정규화하거나 이력을 버리지 않는다.
    if (original.aliases !== undefined && (!Array.isArray(original.aliases)
      || original.aliases.some(value => typeof value !== 'string' || !value.trim()))
      || original.editHistory !== undefined && (!Array.isArray(original.editHistory)
        || original.editHistory.some(value => !value || typeof value !== 'object' || Array.isArray(value)
          || typeof value.action !== 'string' || !value.action.trim()
          || typeof value.date !== 'number' || !Number.isFinite(value.date)
          || !['user', 'ai', 'batch'].includes(value.by)))) {
      throw new Error('Nickname synchronization cannot repair malformed aliases or edit history');
    }
    const source = original as unknown as JJum;
    const updated = options?.introduction ? withIntroductionEvidence(source, options.introduction) : source;
    const nameChanged = original.jjumName !== displayName;
    if (!nameChanged && updated === source) {
      // 앞선 파일 저장 후 인덱스 저장만 실패했다면 조회가 인덱스를 복구한다. 이력은 추가하지 않는다.
      return this.getJJumSync(ownerId, jjumId)!;
    }
    const now = Date.now();
    const seen = new Set([normName(displayName)]);
    const aliases = [...(original.aliases as string[] | undefined ?? []), original.jjumName as string]
      .filter(value => {
        const key = normName(value);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const { verdict: _oldVerdict, ...tagExtensions } = checked.jjum.layaTag ?? {};
    const renamed = {
      ...updated,
      ...(nameChanged ? { jjumName: displayName, aliases } : {}),
      editHistory: [...(original.editHistory as JJum['editHistory'] | undefined ?? []), {
        date: now,
        action: nameChanged ? 'user_display_name_changed' : 'user_introduction_updated',
        field: nameChanged ? 'jjumName' : 'facts',
        by: 'user' as const,
        reviewRequested: true,
        ...(revision !== undefined ? { introductionRevision: revision } : {}),
      }],
      layaTag: { ...tagExtensions, ...pendingLayaTag(now) },
    } as unknown as JJum;
    this.putJJumSync(ownerId, renamed);
    return renamed;
  }

  /** 같은 프로세스에서는 다시 읽기·비교·태그 저장 사이에 다른 작업을 실행하지 않는다. */
  async compareAndSetLayaTag(
    ownerId: string,
    jjumId: JJumId,
    expectedSnapshot: string,
    expectedTag: LayaTag,
    newTag: LayaTag,
  ): Promise<boolean> {
    if (!isLayaTag(newTag)) throw new Error('Cannot store invalid Laya review');
    const filePath = this.jjumPath(ownerId, jjumId);
    if (!filePath) return false;
    const data: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const validation = validateJJum(data);
    if (validation.invalidLayaReview || validation.invalidMentionHistory) {
      throw new Error(`Cannot review invalid stored JJum: ${validation.errors.join(' / ')}`);
    }
    const current = validation.jjum;
    if (!validation.ok || !current || current.ownerId !== ownerId || current.jjumId !== jjumId
      || current.layaTag?.state !== 'pending' || layaContentSnapshot(current) !== expectedSnapshot
      || !isDeepStrictEqual(current.layaTag, expectedTag)) return false;
    // 원본에서 태그만 바꾸므로 통계와 알 수 없는 확장 필드도 그대로 보존한다.
    atomicWrite(filePath, JSON.stringify({ ...(data as Record<string, unknown>), layaTag: newTag }, null, 2));
    return true;
  }

  async deleteJJum(ownerId: string, jjumId: JJumId): Promise<void> {
    const index = this.loadIndex();
    const filename = this.jjumPath(ownerId, jjumId);
    if (filename) {
      // 기록 실패 시 원본을 지우지 않는다. 삭제 뒤 인덱스 저장이 실패해도 이 기록은 남는다.
      this.recordDeletedJJum(ownerId, jjumId);
      invalidateLayaReview(this, ownerId, jjumId);
      fs.unlinkSync(filename);
    }
    this.removeFromIndex(index, ownerId, jjumId);
    this.saveIndex(index);
  }

  /** 파일명 검색은 하나의 소유자 스캔 결과로 처리한다. */
  listJJumFiles(ownerId: string): { jjum: JJum; filename: string }[] {
    const { jjums, files } = this.scanOwner(ownerId);
    return jjums.map(jjum => ({ jjum, filename: files[jjum.jjumId] }));
  }

  async listJJums(ownerId: string, query?: JJumQuery): Promise<JJum[]> {
    let { jjums } = this.scanOwner(ownerId);

    if (query?.status !== undefined) {
      const statuses: JJumStatus[] = Array.isArray(query.status) ? query.status : [query.status];
      jjums = jjums.filter((n) => statuses.includes(n.status));
    }
    if (query?.type !== undefined) jjums = jjums.filter((n) => n.type === query.type);
    if (query?.tag !== undefined) jjums = jjums.filter((n) => n.jjtags.includes(query.tag as string));
    if (query?.pinned !== undefined) jjums = jjums.filter((n) => n.pinned === query.pinned);

    if (query?.sortBy && SORT_KEYS.includes(query.sortBy)) {
      const key = query.sortBy;
      const dir = query.direction === 'asc' ? 1 : -1;
      jjums.sort((a, b) => (a[key] - b[key]) * dir);
    }
    if (query?.limit !== undefined && query.limit >= 0) jjums = jjums.slice(0, query.limit);
    return jjums;
  }

  async findByName(ownerId: string, name: string): Promise<JJum[]> {
    const key = normName(name);
    if (!key) return [];
    // 손으로 고친 파일이 기존 이름에 추가로 매칭될 수도 있으므로 전체 스캔한다.
    const { jjums, files } = this.scanOwner(ownerId);
    const found = jjums.filter((n) => [n.jjumName, ...n.aliases].some((x) => normName(x) === key));
    if (found.length > 0) {
      const index = this.loadIndex();
      for (const jjum of found) this.registerInIndex(index, jjum, files[jjum.jjumId]);
      this.saveIndex(index);
    }
    return found;
  }

  async countJJums(ownerId: string, status?: JJumStatus): Promise<number> {
    const { jjums } = this.scanOwner(ownerId);
    if (status === undefined) return jjums.length;
    return jjums.filter((n) => n.status === status).length;
  }

  /**
   * 쩜 언급(touch) — mentionCount 증가, lastMentioned 갱신.
   * 쩜선도 함께 갱신: 관련 쩜선의 weight 상승 + lastActivated 갱신.
   * M2: 파일 어댑터에서 쩜/쩜선 무게 실시간 감쇠/상승 확인을 위한 핵심 함수.
   */
  async touchJJum(
    ownerId: string,
    jjumId: JJumId,
    options?: { seons?: { targetId: JJumId; weight?: number; label?: string }[] },
  ): Promise<JJum | null> {
    const filePath = this.jjumPath(ownerId, jjumId);
    if (!filePath) return null;

    const raw = fs.readFileSync(filePath, 'utf-8');
    const result = validateJJum(JSON.parse(raw), Date.now());
    if (!result?.jjum || result.jjum.ownerId !== ownerId || result.jjum.jjumId !== jjumId) return null;

    const jjum = result.jjum;
    const beforeContent = layaContentSnapshot(jjum);
    const now = Date.now();

    // 쩜 자체 언급 카운트/시각 갱신
    const updated: JJum = {
      ...jjum,
      mentionCount: (jjum.mentionCount ?? 0) + 1,
      lastMentioned: now,
    };

    // 쩜선 갱신: 기존 선은 weight 상승 + lastActivated 갱신, 새 선은 추가
    if (options?.seons && options.seons.length > 0) {
      for (const input of options.seons) {
        const existing = updated.seons.find((seon) =>
          seon.targetId === input.targetId && (seon.label ?? '') === (input.label ?? ''),
        );
        if (existing) {
          existing.weight = Math.min(1, existing.weight + (input.weight ?? 0.1));
          existing.lastActivated = now;
        } else {
          updated.seons.push({
            targetId: input.targetId,
            weight: Math.min(1, input.weight ?? 0.1),
            ...(input.label ? { label: input.label } : {}),
            lastActivated: now,
          });
        }
      }
    }

    const persisted = preserveStoredV4Extensions(JSON.parse(raw), updated);
    if (layaContentSnapshot(updated) !== beforeContent) {
      invalidateLayaReview(this, ownerId, jjumId);
      recordDirectReviewRequest(updated, now);
      const { verdict: _previousVerdict, ...previousTag } = updated.layaTag ?? {};
      updated.layaTag = { ...previousTag, ...pendingLayaTag(now) };
    }
    atomicWrite(filePath, JSON.stringify({ ...persisted, editHistory: updated.editHistory, layaTag: updated.layaTag }, null, 2));
    return updated;
  }

  /**
   * 시간 기반 weight 감쇠 적용.
   * M2: 오래 언급되지 않은 쩜선의 weight를 서서히 감소.
   * - 기본 감쇠율: 하루(86400000ms)당 0.01
   * - 최소 weight: 0.1 (완전 소멸 방지)
   * - lastMentioned가 없으면 감쇠하지 않음 (신규 쩜 보호)
   */
  async decayWeights(ownerId: string, options?: { decayRate?: number; minWeight?: number; since?: number }): Promise<{ decayed: number; errors: string[] }> {
    const decayRate = options?.decayRate ?? 0.01; // 하루당 감쇠량
    const minWeight = options?.minWeight ?? 0.1;
    const since = options?.since ?? Date.now();
    const msPerDay = 86400000;
    const errors: string[] = [];

    const { jjums } = this.scanOwner(ownerId);
    let decayed = 0;

    for (const jjum of jjums) {
      try {
        const filePath = this.jjumPath(ownerId, jjum.jjumId);
        if (!filePath) continue;

        const raw = fs.readFileSync(filePath, 'utf-8');
        const result = validateJJum(JSON.parse(raw), Date.now());
        if (!result?.jjum) continue;

        const current = result.jjum;
        const lastMentioned = current.lastMentioned ?? current.firstSeen;
        if (!lastMentioned) continue;

        // 경과 일수 계산
        const daysSince = (since - lastMentioned) / msPerDay;
        if (daysSince <= 0.001) continue; // 0.001일(약 86초) 미만은 감쇠하지 않음

        // 쩜선 weight만 감쇠 (쩜 자체에는 weight 필드가 없음)
        const newSeons = (current.seons ?? []).map(function(seon) {
          const seonLastActivated = seon.lastActivated ?? lastMentioned;
          const seonDays = (since - seonLastActivated) / msPerDay;
          if (seonDays <= 0) return seon;
          const newSeonWeight = Math.max(minWeight, (seon.weight ?? 0.5) - decayRate * seonDays);
          return { ...seon, weight: newSeonWeight };
        });

        const updated: JJum = {
          ...current,
          seons: newSeons,
        };

        const persisted = preserveStoredV4Extensions(JSON.parse(raw), updated);
        atomicWrite(filePath, JSON.stringify(persisted, null, 2));

        // 인덱스 업데이트 — 파일명은 그대로, jjumId 등록 확인
        const index = this.loadIndex();
        if (!index.owners[ownerId]) {
          index.owners[ownerId] = { names: Object.create(null), files: Object.create(null) };
        }
        const oi = index.owners[ownerId];
        if (!oi.files[jjum.jjumId]) {
          // 인덱스에 없는 jjumId 등록 (파일명 기준)
          const fileName = path.basename(filePath);
          oi.files[jjum.jjumId] = fileName;
          // 이름 인덱스도 업데이트
          const norm = normName(updated.jjumName);
          if (norm && !oi.names[norm]) {
            oi.names[norm] = [];
          }
          if (norm && !oi.names[norm].includes(jjum.jjumId)) {
            oi.names[norm].push(jjum.jjumId);
          }
          this.saveIndex(index);
        }
        decayed++;
      } catch (e) {
        errors.push(`${jjum.jjumId}: ${String(e)}`);
      }
    }

    return { decayed, errors };
  }
}
