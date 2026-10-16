<!-- @editedBy SherrySherry 2026-11-05 -->
<!-- @editedBy SherrySherry 2026-10-17 -->
# 해마.ai 토큰 사용량 계약 v2

해마.ai가 실행한 AI 호출의 토큰 사용량을 제공자 응답에서 수집하고 서버에 보존한다. `tokenUsage`는 이번 처리의 증가량이며 `conversationUsage`는 같은 저장소·사용자·대화의 누적량이다. 프론트엔드는 두 수치로 발화별 증가량과 하나의 대화 누적 막대를 표시한다.

기획팀이 정한 표시는 **이번 증가량 / 대화 누적량**이다. 예를 들어 이번 처리에서 13토큰을 사용했고 누적량이 150토큰이면 `+13 / 150`을 표시한다. 막대는 입력·출력을 색으로 구분하고 이번 증가 부분을 진하게 표현한다. 합계만 알려진 미분류 사용량은 별도 중립 표시를 사용한다. 화면·벡터 구현은 프론트엔드가 담당한다.

## 식별 범위와 처리 상태

처리별 `tokenUsage` 보고서는 `schemaVersion: 2`, `scope: 'haema'`, `unit: 'tokens'`를 명시한다. 누적을 구별하는 신원은 `ownerId`, `storageId`, `conversationId`의 조합이다. 서로 다른 사용자나 저장소의 대화 ID가 같아도 합치지 않는다. 제공자·모델을 바꾸어도 동일한 대화의 이전 사용량은 기록된 값으로 보존하며 재환산하거나 삭제하지 않는다.

한 번의 처리마다 새 `usageId`, 각각의 실제 AI 호출마다 새 `callId`를 사용한다. `utteranceIds`는 그 처리에 포함된 발화 식별자를 나타낸다. 한 발화의 처리는 `single`, 여러 발화를 함께 처리하면 `shared`로 귀속을 구분한다. 공동 호출의 소비량을 발화 수만큼 복제하거나 글자 수 비율로 나누지 않는다.

`phase: 'pending'`은 진행 중, `phase: 'complete'`는 처리 종료를 나타낸다. 처리 종료는 사용량이 모두 알려졌다는 뜻이 아니며 성공 응답만을 뜻하지도 않는다. 실패한 호출이나 사용량을 제공하지 않는 모델이 있어도 처리는 종료될 수 있다.

## 합계와 입력·출력 구성은 별도로 판단

`totalStatus`와 `breakdownStatus`는 각각 `complete`, `partial`, `unreported` 중 하나다. 합계 확인 여부와 입력·출력 구분 여부를 같은 상태로 취급하지 않는다. `status`는 호환용으로 제공하는 `totalStatus`의 별칭이다.

| 받은 사용량 | 전체 합계 | 합계 상태 | 표시 원칙 |
| --- | --- | --- | --- |
| 입력 5, 출력 8, 합계 13 | 13 | `complete` | 입력 5와 출력 8을 구분 |
| 합계 13만 제공 | 13 | `complete` | 13을 미분류로 표시; 입력·출력은 만들지 않음 |
| 입력 5만 제공 | `null` | `partial` | 확인된 부분 5를 사용해 `5 이상` 표시 |
| 모두 미제공 | `null` | `unreported` | 미제공으로 표시; 0으로 대체하지 않음 |
| AI 호출 없음 | 0 | `complete` | 실제 0으로 표시 |

`totalTokens`는 완전한 전체 합계이며 일부 호출의 합계가 확인되지 않으면 `null`이다. `reportedTotalTokens`는 확인된 부분의 합계다. 호출별 전체 합계가 있으면 그 값을 사용하고, 전체를 모르면 확인된 입력·출력 부분만 더한다. 부분 합계를 완전한 전체 수치처럼 표시하지 않는다.

막대의 구성은 알려진 입력, 알려진 출력, 미분류 토큰으로 구별한다. 합계만 제공된 13토큰은 합계가 확실하므로 전체량 13을 유지하고 미분류 부분에 놓는다. 입력 5만 제공된 경우에는 전체량을 알 수 없으므로 5를 하한으로 표시한다. `null`은 미제공이고 0은 확인된 값이다.

| 필드 | 의미 |
| --- | --- |
| `inputTokens`, `outputTokens` | 각각의 전체 합계. 해당 구분에 누락된 사용량이 있으면 `null` |
| `unclassifiedTokens` | 전체 합계에서 알려진 입력·출력을 제외한 양. 전체를 확정할 수 없으면 `null` |
| `segments.input`, `segments.output`, `segments.unclassified` | 막대에 놓을 수 있는 확인된 각 구간의 합계 |
| `callCount` | 관측한 AI 호출 수 |
| `unreportedCallCount` | 입력·출력·합계가 모두 미제공인 호출 수 |
| `incompleteCallCount` | 입력·출력·합계 중 하나라도 미제공인 호출 수 |
| `calls` | 호출별 출처와 사용량 기록 |
| `byTask`, `byModel` | 작업별 및 모델 출처별 집계 배열 |

`segments`의 0은 그 구간에서 확인된 소비가 없다는 뜻이며 미확인 소비까지 0이라고 확정하는 값이 아니다. 미제공 상태를 먼저 확인하고 막대를 표시한다. 합계 13만 제공된 완료 처리의 일부 필드는 다음과 같다.

```json
{
  "schemaVersion": 2,
  "scope": "haema",
  "unit": "tokens",
  "phase": "complete",
  "coverage": "complete",
  "status": "complete",
  "totalStatus": "complete",
  "breakdownStatus": "unreported",
  "inputTokens": null,
  "outputTokens": null,
  "totalTokens": 13,
  "reportedTotalTokens": 13,
  "unclassifiedTokens": 13,
  "segments": { "input": 0, "output": 0, "unclassified": 13 }
}
```

이는 필드 설명용 발췌이며 실제 보고서는 신원·발화 식별자·호출 내역도 함께 제공한다. `sections`는 작업별 진단에 남기는 보조 집계다. 프론트엔드의 주 계량기는 `segments`를 사용하는 하나의 누적 막대다.

처리 보고서의 `coverage`는 `totalStatus: 'complete'`이며 `phase: 'complete'`일 때만 `complete`다. 합계가 완전하고 입력·출력 구성만 모르는 보고서를 전체 미제공으로 낮추지 않는다. 반대로 진행 중에 알려진 수치가 있다고 최종 합계로 확정하지 않는다.

제공자별 캐시·추론 세부값은 입력·출력에 포함되는 방식을 확인하여 정규화하며 이미 포함된 값을 다시 더하지 않는다. 잘못되거나 서로 모순되는 값은 전체 사용량으로 인증하지 않는다. 안전한 정수 범위를 넘은 누적값은 정확한 숫자로 표시하지 않는다.

## HTTP 응답과 재접속 복원

`GET /api/storage/status`는 현재 선택한 저장소의 `storageId`를 제공한다. 연결되어 있으면 사용량 보고서와 같은 불투명 식별자이며, 미연결이면 `connected: false`, `storageId: null`이다. `POST /api/storage/init`도 실제 연결을 마친 `connected: true` 응답에 같은 식별자를 제공한다. 기존 저장소의 존재만 알리는 `exists: true` 응답은 연결 완료가 아니므로 신원을 바꾸는 근거로 사용하지 않는다.

식별자는 기존 장부와 동일하게 실제 경로를 해석한 뒤 계산한다. 같은 저장소를 심볼릭 링크로 연결해도 같고, 다른 실제 저장소로 전환하면 달라진다. 원래 저장소 재연결과 서버 재시작은 식별자를 바꾸지 않는다. 식별자를 조회하기 위해 사용량 장부나 새 저장소를 만들지 않는다. 프론트엔드는 조회·처리 요청을 시작할 때의 `storageId`를 보존하여 첫 사용량 응답부터 대조하고, 저장소 전환 이후 도착한 이전 요청을 현재 선택에 적용하지 않아야 한다. 기존 `storageRoot`는 경로 표시·호환용이며 사용량 신원 대조에는 `storageId`를 사용한다.

`POST /api/conversation`의 사용량 측정이 시작된 처리에는 다음 두 보고서를 연결한다. 실패 응답도 이미 소비한 토큰을 포함할 수 있으므로 오류 처리 전에 사용량을 읽는다. 입력 검증·설정 확인 등 실행 전 실패에는 측정 보고서가 없을 수 있다.

| 응답 필드 | 용도 |
| --- | --- |
| `tokenUsage` | 이번 처리 한 번의 증가량. `usageId`로 같은 처리의 재수신을 구별 |
| `conversationUsage` | 서버에 보존된 같은 저장소·사용자·대화의 전체 누적량 |
| `usagePersistence.status` | `saved`이면 누적 저장·읽기 확인 완료, `failed`이면 보존 확인 실패 |

프론트엔드는 새 누적 응답을 기존 누적량에 다시 더하지 않는다. `tokenUsage`로 이번 증가량을 표시하고, 전체량은 `conversationUsage`를 기준으로 갱신한다. POST 응답을 반복 수신하거나 다시 그려도 동일한 소비가 중복 증가하지 않아야 한다.

누적 보고서 `conversationUsage`도 `schemaVersion: 2`, `scope: 'haema'`, `unit: 'tokens'`와 세 신원 필드를 제공하며, 사용량 집계 외에 다음 필드를 포함한다. 처리별 `phase`·`coverage`는 누적 객체 자체에 복제하지 않는다. 누적의 진행 상태는 `pendingUsageIds`와 `totalStatus`로 판단한다.

| 누적 필드 | 의미 |
| --- | --- |
| `found` | 해당 대화의 서버 기록이 존재하는지 여부 |
| `revision` | 서버 기록이 변경될 때 증가하는 버전. 동일 결과의 재저장은 증가하지 않음 |
| `reports` | 보존된 처리별 보고서 배열 |
| `usageIds`, `reportCount` | 포함된 처리 식별자와 수 |
| `pendingUsageIds` | 아직 완료되지 않은 처리 식별자 |

같은 신원의 늦은 응답이 도착하면 `revision`을 확인하여 더 오래된 누적으로 화면을 되돌리지 않는다. `usagePersistence.status: 'failed'`일 때 `conversationUsage`는 `null`이다. 이번 측정값을 잃지 않도록 유지하되, 실패한 저장을 서버 누적에 반영된 것으로 표시하지 않는다.

재접속 후에는 다음 읽기 전용 경로로 누적량을 복원한다.

```http
GET /api/conversation/usage?ownerId=synthetic-owner&conversationId=synthetic-conversation
```

조회는 요청을 시작할 때 선택된 저장소 범위에 고정한다. 실제 ID는 쿼리 문자열에 넣기 전에 URL 인코딩한다. 프론트엔드는 현재 선택한 저장소·사용자·대화와 반환된 식별자가 일치하는 결과만 표시한다. 다른 화면의 늦은 응답으로 현재 막대를 바꾸지 않는다.

GET 성공 응답은 `{ success: true, conversationUsage }`다. 기록이 없으면 `found: false`, `revision: 0`, 빈 `reports`와 집계의 초기값을 반환한다. 이는 과거 실제 소비가 0이었다는 인증이 아니라 보관된 계량 기록이 없다는 뜻이다. 읽기·검증 실패는 HTTP 503과 `{ success: false, code: 'TOKEN_USAGE_STORAGE', conversationUsage: null }`로 알리며, 기존 기록을 0으로 바꾸지 않는다. 잘못된 조회 신원은 400 `INVALID_USAGE_SCOPE`, 선택된 저장소가 없으면 409 `STORAGE_REQUIRED`다. 이 읽기 경로는 AI 설정이나 모델 실행을 요구하지 않는다.

서버 영구 기록을 대화 누적의 기준으로 사용한다. 브라우저의 임시 보관만으로 누적을 유지하거나 새로고침 때 0부터 시작하는 방식으로 대체하지 않는다. 기존 `receipt`는 발화 식별과 재시도에 사용하는 계약이며 사용량 ID를 대체하지 않는다.

## 프론트엔드 수신부 수정·검증 기준

기존 수신기의 단독 검증 통과는 이 v2 계약의 연결 완료를 뜻하지 않는다. 아래 항목은 수신부가 실제 POST 응답과 재접속 GET 응답을 처리할 때 확인할 인수 기준이다. 문서 작성이나 백엔드 검증만으로 화면 연결이 완료됐다고 표시하지 않는다.

| 입력·상황 | 기대 결과 |
| --- | --- |
| 완료 호출이 입력 5만 제공 | `totalTokens: null`, `reportedTotalTokens: 5`, `totalStatus: 'partial'`, `segments.input: 5`를 보존하고 `5 이상` 표시. 합계 미제공이라는 이유로 알려진 입력을 버리지 않음 |
| 완료 호출이 합계 13만 제공 | `totalTokens: 13`, `totalStatus: 'complete'`, `coverage: 'complete'`, `breakdownStatus: 'unreported'`, 미분류 13. 구성 미제공을 전체량 미확정으로 취급하지 않음 |
| 완료된 `usageId`에 합계 7을 받은 뒤 같은 ID로 다른 호출 목록·합계 11 수신 | 변경 결과를 충돌로 거부하고 기존 7 유지. 두 목록을 합쳐 18로 만들지 않음 |
| 같은 완료 보고서를 반복 수신 | 증가량·누적량을 다시 더하지 않음 |
| 처리 실패 응답이 완전한 사용량 7을 제공 | 처리 오류는 표시하되 사용량은 7의 `complete` 유지. HTTP 실패만으로 `partial`로 바꾸지 않음 |
| 위 실패 뒤 실제 재시도가 새 `usageId`·새 `callId`로 완전한 사용량 11을 제공 | 보존된 두 처리의 누적량은 18. 두 보고서가 완료됐고 모든 소비량이 알려졌다면 누적도 `complete` |
| 위 재시도 중 어느 호출이 사용량 미제공 | 알려진 부분은 보존하되 전체량은 `null`. 재시도 성공으로 앞선 미제공 소비까지 확정하지 않음 |
| 다른 `usageId`가 이전 `callId` 재사용 | 충돌로 거부. 같은 실제 호출을 새 처리로 중복 등록하지 않음 |
| 진행 중 보고서가 같은 ID의 정상 완료 보고서로 갱신 | 동일 처리의 상태 갱신으로 반영. 완료 전후의 중간 합계를 각각 추가하지 않음 |
| POST 응답이 이번 13·서버 누적 150 제공 | 이번 증가량은 `+13`, 전체는 150. 기존 누적에 150을 다시 더하지 않음 |
| 새로고침·브라우저 재접속·서버 재시작 | 같은 신원으로 GET하여 서버 기록 복원. `sessionStorage`에 기록이 없어도 서버 누적은 유지 |
| 기록 없는 조회 또는 저장·조회 오류 | `found: false`와 오류를 구별하고 기존 소비를 실제 0으로 초기화하지 않음 |
| 다른 저장소·사용자·대화 응답 또는 낮은 `revision`의 늦은 응답 | 현재 신원의 더 최신 누적을 덮어쓰지 않음 |

수신부 연결은 다음 순서로 확인한다.

1. 응답의 `schemaVersion`, `scope`, `unit`과 저장소·사용자·대화 신원을 검증한다. 여러 발화의 공동 처리는 같은 사용량을 복제하지 않는다.
2. 성공·실패 응답 모두에서 `tokenUsage`와 `conversationUsage`를 읽는다. 처리 오류를 던지거나 실패 상태로 전환하기 전에 알려진 사용량을 보존한다.
3. 처리 성공 여부, `phase`, `totalStatus`, `breakdownStatus`, `usagePersistence.status`를 각각 사용한다. 하나의 성공·실패 플래그로 사용량 상태를 덮어쓰지 않는다.
4. 완료된 `usageId`의 원본과 호출 목록을 보존하고 같은 ID의 변경 결과를 거부한다. 진행 중에서 완료로의 정상 갱신과 새 ID의 실제 재시도를 구분한다.
5. 증가량은 처리 보고서에서, 대화 전체량은 서버 누적에서 읽는다. 재접속 때 GET으로 복원하며 브라우저 저장은 임시 보관으로만 사용한다.
