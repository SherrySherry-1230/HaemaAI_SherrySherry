// @editedBy SherrySherry 2026-10-20
/**
 * Haema AI 어댑터 인터페이스 — Haema가 AI를 직접 호출하는 경계면.
 * (1단계: 인터페이스 정의만. 레퍼런스 구현 3종 + 커스텀 주입은 2단계)
 *
 * 역할은 "쩜(JJum)를 만드는 것"까지다.
 * - 하는 일: 대화에서 쩜(JJum) 추출 / summary·관계 요약 생성 / 병합 후보 판정 / 회상 후보 점수화
 * - 안 하는 일: 유저에게 말하기(말투·연출·꺼낼지 침묵할지는 호스트 챗봇 몫) / 기억 지어내기
 *
 * 키 정책: apiKey는 호출 시 메모리에서만 쓴다. **Haema는 키를 저장하거나 로깅하지 않는다.**
 * 프롬프트 정책: Haema의 프롬프트는 범용이다. 서비스 특화 지시는 호스트가 `hint` 문자열로
 * 넘기며, Haema는 hint를 해석하지 않는다 — 프롬프트에 그대로 전달할 뿐 (도메인 무지).
 */

import type { JJum, JJumTimestamp, JJumId, MentionKind } from '../types/jjum.ts';
import type { AIUsageEvent } from './aiUsage.ts';

export type AIProvider = 'anthropic' | 'openai' | 'google' | 'upstage' | 'groq' | 'ollama' | 'lmstudio' | 'custom';

/** 작업 종류 — 작업별로 모델을 분리 지정할 수 있다 (예: 추출은 경량, 판정은 상위) */
export type AITask = 'extract' | 'summarize' | 'judgeMerge' | 'scoreRecall' | 'selectDisplayName';

/** provider='custom'일 때 개발자가 주입하는 호출 함수. 응답은 텍스트(파싱은 Haema 몫). */
export type CustomAICall = (req: {
  task: AITask;
  model: string;
  system: string;
  user: string;
}) => Promise<string>;

export interface AIAdapterConfig {
  provider: AIProvider;
  /** 기본 모델 (작업별 지정이 없을 때 사용) */
  model: string;
  /** 메모리에서만 사용 — 저장·로깅 금지. custom·ollama·lmstudio는 생략 가능 */
  apiKey?: string;
  /** OpenAI 호환/Anthropic 엔드포인트를 덮어쓸 때 사용 */
  baseUrl?: string;
  /** 작업별 모델 분리 — 예: { extract: 경량 모델, judgeMerge: 상위 모델 } */
  taskModels?: Partial<Record<AITask, string>>;
  /** provider='custom'일 때 필수 */
  customCall?: CustomAICall;
  /** 현재 작업의 SDK 요청을 취소한다. 취소해도 제공자 측 실행·사용량 취소는 보장하지 않는다. */
  signal?: AbortSignal;
  /** 해마.ai SDK 호출 시작. 사용량은 아직 미제공이며 완료 이벤트와 callId가 같다. */
  onUsageStart?: (event: AIUsageEvent) => void;
  /** 제공자 응답으로 확인한 요청 전체 사용량. 호출별로 한 번 전달한다. */
  onUsage?: (event: AIUsageEvent) => void;
}

/** 호스트가 넘기는 대화 조각 — Haema는 내용을 해석하지 않고 AI에 전달만 한다 */
export interface ConversationTurn {
  /** 발화 식별자. 재전송할 때 같은 값을 유지한다. */
  utteranceId?: string;
  role: 'user' | 'assistant';
  text: string;
  /** 호스트가 기록한 원래 발화 시각. 없으면 임의로 만들지 않는다. */
  at?: JJumTimestamp;
  /** 최초 요청 준비 시각. 재전송할 때 같은 값을 유지한다. */
  receivedAt?: JJumTimestamp;
  /** 미지정 시 true. false인 발화는 문맥에만 쓰고 저장·집계 근거로 쓰지 않는다. */
  final?: boolean;
}

/** AI가 제시한 발화 근거. 실제 ID·역할·확정 여부는 저장 전에 코어가 검증한다. */
export interface DraftMention {
  utteranceId: string;
  kind: MentionKind;
}

/** 대화에서 추출된 쩜(JJum) 초안 — 저장 전 단계 (병합·저장은 코어/호스트가 결정) */
export interface ExtractedDraft {
  /** Evidence identifies the subject as a current participant. This is separate from the speaker's role. */
  referentRole?: 'user' | 'assistant';
  jjumName: string;
  type: string;
  aliases: string[];
  tags: string[];
  /** 대화에서 건진 사실 조각 텍스트 */
  factTexts: string[];
  /** 이번 대화가 하나의 사건이면 그 요약 */
  eventSummary?: string;
  /** 함께 등장한 다른 이름들 — 쩜선 후보 */
  relatedNames?: string[];
  /** 발화별 언급 근거. 저장 파이프라인에는 유효한 확정 발화 근거가 필요하다. */
  mentions?: DraftMention[];
  /** 새 확정 발화에 근거한 실제 내용 변경의 짧은 설명. */
  updateMemo?: string;
  /** 실제 내용 변경 뒤 Laya 재검토가 필요함을 제안한다. 단독 반복 검토는 만들지 않는다. */
  requestLayaReview?: boolean;
}

export interface ExtractRequest {
  ownerId: string;
  /** 같은 대화의 재전송에서 유지하는 식별자. */
  conversationId?: string;
  turns: ConversationTurn[];
  /** 이미 아는 이름들(canonical+별칭) — 중복 생성 억제용 참고 정보 */
  knownNames?: string[];
  /** 코어가 같은 소유자의 저장소에서 실제 회상한 쩜. 기존 검토와 수정 근거 참고용. */
  recalledJJums?: JJum[];
  /** 호스트의 서비스 특화 지시 — 해석 없이 프롬프트에 그대로 전달 */
  hint?: string;
  now?: JJumTimestamp;
}

/** 병합 후보 판정 결과 — 자동 병합/되묻기의 연출은 호스트 몫 */
export interface MergeJudgement {
  /** 0(다른 대상)~1(같은 대상) */
  confidence: number;
  reason?: string;
}

/** 회상 후보 점수 — 꺼낼지·침묵할지의 최종 결정은 호스트 몫 */
export interface RecallScore {
  jjumId: JJumId;
  /** 0(무관)~1(지금 꺼낼 가치 높음) */
  score: number;
  reason?: string;
}

export interface AIAdapter {
  readonly config: AIAdapterConfig;

  /** 자기소개를 저장할 때 호칭 한 가지를 정한다. 조회에서는 호출하지 않는다. */
  selectDisplayName?(text: string): Promise<{ displayName: string | null }>;

  /** 대화에서 쩜(JJum) 초안을 추출한다. 근거 없는 내용은 만들지 않는다(기억 지어내기 금지). */
  extractJJums(req: ExtractRequest): Promise<ExtractedDraft[]>;

  /** 쩜(JJum)의 summary(관계 요약 포함)를 생성·갱신한다. */
  summarizeJJum(jjum: JJum, hint?: string): Promise<{ summary: string }>;

  /** 두 쩜(JJum)가 같은 대상인지 판정한다(점수화까지 — 병합 실행은 코어, 연출은 호스트). */
  judgeMergeCandidate(a: JJum, b: JJum, hint?: string): Promise<MergeJudgement>;

  /** 현재 맥락에서 회상 후보들을 점수화한다(점수까지 — 꺼낼지/침묵할지는 호스트). */
  scoreRecallCandidates(
    context: ConversationTurn[],
    candidates: JJum[],
    hint?: string,
  ): Promise<RecallScore[]>;
}
