# 22. API 명세 — 서버와 화면이 주고받을 약속

> Phase 2 산출물 ③. "어떤 주소로 무엇을 보내면 무엇이 돌아오는지"를 미리 정합니다.
> 이 문서가 있으면 Phase 4~7에서 **화면과 서버를 따로 만들어도 서로 맞습니다.**
> 작성일: 2026-11-26 / 기준: `docs/21_DB설계.md`

## 1. 설계 원칙 (REST)

| 원칙 | 예 |
|---|---|
| URL은 **명사**(자원 이름), 동사는 쓰지 않는다 | ⭕ `/items`  ❌ `/getItems`, `/createItem` |
| **무엇을 할지는 HTTP 메서드로** 구분한다 | `GET` 조회 · `POST` 생성 · `PATCH` 일부 수정 · `DELETE` 삭제 |
| 목록은 복수형, 하나는 `/목록/{id}` | `GET /items` · `GET /items/12` |
| 결과는 **상태 코드**로 먼저 말한다 | 200 성공 · 201 생성됨 · 400 잘못된 요청 · 401 로그인 필요 · 403 권한 없음 · 404 없음 · 409 충돌 · 500 서버 오류 |

> 💡 **PATCH vs PUT**: `PUT`은 "통째로 바꿔치기", `PATCH`는 "보낸 항목만 수정". 우리는 보낸 것만 고치는 `PATCH`를 씁니다.

## 2. 공통 규칙

- **클라이언트가 아는 주소는 게이트웨이 하나뿐**: `http://localhost:8000` (운영에서는 도메인)
- 모든 요청/응답 본문은 **JSON** (`Content-Type: application/json`)
- 로그인이 필요한 요청은 `Authorization: Bearer <토큰>` 헤더 (세션+쿠키 방식은 Phase 5에서 비교)

### 2-1. 게이트웨이 경로 매핑

| 클라이언트가 부르는 주소 | 게이트웨이가 넘기는 곳 |
|---|---|
| `/api/auth/**` | auth-service `:8001` |
| `/api/items/**`, `/api/transactions/**` | erp-service `:8002` |

> 아래 표의 경로는 **게이트웨이 기준**입니다. (`/api/items` → erp-service 안에서는 `/items`)

### 2-2. 에러 응답 형식 (전 서비스 공통)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "품목코드 형식이 올바르지 않습니다."
  }
}
```

| code | 상태 | 언제 |
|---|---|---|
| `VALIDATION_ERROR` | 400 | 입력값 형식·범위가 틀림 |
| `UNAUTHORIZED` | 401 | 토큰 없음·만료·위조 |
| `FORBIDDEN` | 403 | 로그인은 했지만 권한 없음 |
| `NOT_FOUND` | 404 | 그런 자원 없음 |
| `DUPLICATE` | 409 | 이미 있는 품목코드·아이디 |
| `STOCK_SHORTAGE` | 409 | 재고보다 많이 출고하려 함 |
| `INTERNAL_ERROR` | 500 | 서버 오류 |

> 🛡️ **message에는 내부 정보를 절대 넣지 않습니다.** SQL문, 테이블 이름, 스택 트레이스, 파일 경로는 **서버 로그에만** 남깁니다.
> 공격자는 에러 메시지를 읽으며 DB 구조를 알아냅니다.

### 2-3. 🛡️ 입력 검증 규칙 (서버에서 검사)

| 항목 | 규칙 | 정규식 |
|---|---|---|
| 품목코드 | 영대문자 2 + 숫자 4 | `^[A-Z]{2}\d{4}$` |
| 품목명 | 1~100자 | 길이만 검사 |
| 단위 | 정해진 값만 | `^(EA\|BOX\|KG\|M)$` |
| 수량 | 1 이상 정수, 최대 1,000,000 | `^[1-9]\d{0,6}$` |
| 메모 | 0~200자 | 길이만 검사 |
| 아이디 | 영문·숫자 4~20자 | `^[a-zA-Z0-9]{4,20}$` |
| 비밀번호 | 8~64자, 영문+숫자+특수문자 | Phase 5에서 작성 |
| 역할 | 둘 중 하나 | `^(admin\|staff)$` |

> 🛡️ **길이를 먼저 검사한 뒤 정규식을 돌립니다.** 아주 긴 문자열에 복잡한 정규식을 돌리면 서버가 멈출 수 있습니다(**ReDoS**).
> 🛡️ **화이트리스트 방식**: "나쁜 값을 걸러내기"가 아니라 **"허용된 형태만 통과"**시킵니다. 빠뜨림이 없습니다.

## 3. auth-service API

| 메서드 | 경로 | 설명 | 권한 |
|---|---|---|---|
| POST | `/api/auth/login` | 로그인, 토큰 발급 | 누구나 |
| POST | `/api/auth/logout` | 로그아웃 (세션 방식일 때 서버에서 세션 삭제) | 로그인 |
| GET | `/api/auth/me` | 내 정보 조회 | 로그인 |
| PATCH | `/api/auth/me/password` | 내 비밀번호 변경 | 로그인 |
| GET | `/api/auth/users` | 사용자 목록 | **admin** |
| POST | `/api/auth/users` | 계정 생성 | **admin** |
| PATCH | `/api/auth/users/:id` | 역할 변경 · 활성/비활성 | **admin** |

### 3-1. `POST /api/auth/login`

```json
// 요청
{ "username": "kmg", "password": "P@ssw0rd!" }

// 200 응답
{
  "token": "eyJhbGciOi...(JWT)",
  "user": { "id": 1, "username": "kmg", "name": "김과장", "role": "admin" }
}

// 401 응답 — 🛡️ 아이디가 없든 비밀번호가 틀리든 "똑같은" 메시지
{ "error": { "code": "UNAUTHORIZED", "message": "아이디 또는 비밀번호가 틀렸습니다." } }
```

> 🛡️ 응답에 `password_hash`는 **절대 포함하지 않습니다.** 조회 SQL에서 아예 컬럼을 빼는 습관을 들입니다.

### 3-2. `POST /api/auth/users` (admin만)

```json
// 요청
{ "username": "staff01", "password": "Temp#1234", "name": "이사원", "role": "staff" }

// 201 응답
{ "id": 2, "username": "staff01", "name": "이사원", "role": "staff", "is_active": true }

// 409 응답
{ "error": { "code": "DUPLICATE", "message": "이미 사용 중인 아이디입니다." } }
```

## 4. erp-service API

| 메서드 | 경로 | 설명 | 권한 |
|---|---|---|---|
| GET | `/api/items` | 품목 목록 (검색·페이지) | 로그인 |
| POST | `/api/items` | 품목 등록 | 로그인 |
| GET | `/api/items/:id` | 품목 1건 | 로그인 |
| PATCH | `/api/items/:id` | 품목 수정 (품목코드는 변경 불가) | 로그인 |
| PATCH | `/api/items/:id/deactivate` | 품목 사용중지 (소프트 삭제) | **admin** |
| GET | `/api/transactions` | 입출고 이력 (필터·페이지) | 로그인 |
| POST | `/api/transactions` | 입고/출고 등록 → 재고 증감 | 로그인 |

### 4-1. `GET /api/items?q=볼펜&page=1&size=20`

```json
// 200 응답 — 목록은 항상 { items, page, size, total } 형태로 통일
{
  "items": [
    { "id": 1, "item_code": "AB1001", "name": "검정 볼펜", "unit": "EA",
      "current_qty": 120, "safety_qty": 50, "is_active": true }
  ],
  "page": 1, "size": 20, "total": 1
}
```

> 💡 **페이지네이션**: 1,000건을 한 번에 주면 화면이 느려집니다. `page`·`size`로 **끊어서** 보냅니다.
> `total`을 함께 주어야 화면에서 "1/50 페이지"를 그릴 수 있습니다.

### 4-2. `POST /api/items`

```json
// 요청
{ "item_code": "AB1002", "name": "A4 복사지", "unit": "BOX", "safety_qty": 20 }

// 201 응답
{ "id": 2, "item_code": "AB1002", "name": "A4 복사지", "unit": "BOX",
  "current_qty": 0, "safety_qty": 20, "is_active": true }

// 400 응답
{ "error": { "code": "VALIDATION_ERROR", "message": "품목코드 형식이 올바르지 않습니다." } }
```

> 등록 직후 재고는 **항상 0**입니다. 재고는 오직 입출고(`/api/transactions`)로만 바뀝니다.
> 등록할 때 초기 수량을 받으면 "이력 없는 재고"가 생겨 숫자가 안 맞게 됩니다.

### 4-3. `POST /api/transactions` — 이 프로젝트에서 가장 중요한 API

```json
// 요청
{ "item_id": 1, "tx_type": "OUT", "qty": 30, "memo": "본사 요청분" }

// 201 응답 — 바뀐 뒤의 재고를 함께 돌려준다
{ "id": 101, "item_id": 1, "tx_type": "OUT", "qty": 30,
  "memo": "본사 요청분", "created_by": 1, "created_at": "2026-11-26T10:12:00+09:00",
  "current_qty": 90 }

// 409 응답
{ "error": { "code": "STOCK_SHORTAGE", "message": "재고가 부족합니다. (현재고 20)" } }
```

**서버가 해야 할 일 (Phase 4 핵심)**

```
BEGIN                                        -- 트랜잭션 시작
  SELECT current_qty FROM items
   WHERE id = $1 FOR UPDATE                  -- 🔒 이 행을 잠가 동시 출고를 막는다
  (OUT인데 current_qty < qty 이면) ROLLBACK → 409
  INSERT INTO stock_transactions ...         -- 이력 남기기
  UPDATE items SET current_qty = current_qty ± $2, updated_at = now()
COMMIT                                       -- 둘 다 성공해야 확정
```

> 💡 **`FOR UPDATE`(행 잠금)**: 두 사람이 **동시에** 재고 100에서 80씩 출고하면, 둘 다 "100 있으니 가능"이라고 판단해 재고가 -60이 될 수 있습니다. 먼저 온 요청이 행을 잠가 두면 뒤의 요청은 기다렸다가 정확한 값을 봅니다.
> 이런 문제를 **경쟁 상태(race condition)** 라고 합니다. DB의 `CHECK (current_qty >= 0)`는 혹시 모를 마지막 방어선입니다.

### 4-4. `GET /api/transactions?item_id=1&from=2026-11-01&to=2026-11-30&page=1`

```json
{
  "items": [
    { "id": 101, "item_id": 1, "item_code": "AB1001", "item_name": "검정 볼펜",
      "tx_type": "OUT", "qty": 30, "memo": "본사 요청분",
      "created_by": 1, "created_at": "2026-11-26T10:12:00+09:00" }
  ],
  "page": 1, "size": 20, "total": 1
}
```

> `item_code`·`item_name`은 같은 DB 안이라 **JOIN으로** 채울 수 있습니다.
> 하지만 `created_by`(사람 이름)는 `auth_db`에 있어 JOIN이 **불가능**합니다 → 숫자 id만 주고, 이름은 화면에서 `/api/auth/users`로 받아 합칩니다. (DB를 나눈 대가)

## 5. 권한 요약표

| API | staff | admin |
|---|---|---|
| 품목 조회·등록·수정 | ⭕ | ⭕ |
| 입출고 등록·이력 조회 | ⭕ | ⭕ |
| 품목 사용중지 | ❌ 403 | ⭕ |
| 사용자 목록·계정 생성·역할 변경 | ❌ 403 | ⭕ |

> 🛡️ 화면에서 버튼을 숨기는 것은 **보안이 아닙니다.** 브라우저 도구로 요청을 직접 보내면 그만입니다.
> 권한 검사는 **반드시 서버에서** 합니다. (Phase 8에서 직접 공격해보고 막습니다.)

## 6. 이 문서에서 나온 용어

| 용어 | 설명 |
|---|---|
| 엔드포인트 | API의 **주소 하나**. 예: `POST /api/items` |
| REST API | URL(자원) + HTTP 메서드(동작)로 설계하는 방식 |
| PATCH | 보낸 항목만 **부분 수정** (PUT은 통째로 교체) |
| 페이지네이션 | 목록을 `page`·`size`로 **끊어서** 주는 것 |
| 화이트리스트 검증 | 나쁜 값을 거르는 게 아니라 **허용된 형태만** 통과시키는 방식 |
| ReDoS | 복잡한 정규식 + 아주 긴 입력으로 **서버를 멈추게** 하는 공격 |
| 경쟁 상태 (race condition) | 동시에 들어온 요청이 서로 엉켜 **잘못된 결과**가 나오는 현상 |
| 행 잠금 (FOR UPDATE) | 트랜잭션이 끝날 때까지 그 행을 **다른 요청이 못 건드리게** 잠그는 것 |
