# Phase 4 — erp-service (업무 API + DB) · 1부

> **목표**: Express 서버를 만들고 PostgreSQL에 연결해서, **품목 목록 조회 API**가 진짜 DB의 데이터를 돌려주게 한다.
> **아직 안 하는 것**: 로그인(Phase 5), 화면(Phase 7)
> **1부 범위**: Step 1~7 (프로젝트 생성 → DB 연결 → 조회 API)
> **2부 예고**: 등록·수정 API, 입출고 트랜잭션, SQL 인젝션 실습, 정규식 입력 검증

Phase 3의 `warmup/`은 **연습장**이었습니다. 여기서부터가 **진짜 서비스 코드**입니다.
설계 문서 `docs/21_DB설계.md`·`docs/22_API명세.md`에 적어둔 내용이 그대로 코드가 됩니다.

---

## Step 1. REST Client 확장 설치

VS Code 왼쪽 **확장(Extensions)** 아이콘(네모 4개) → 검색창에 `REST Client` → 만든이가 **Huachao Mao**인 것을 설치합니다.

브라우저 주소창으로는 **GET 요청만** 보낼 수 있습니다. 품목 등록(`POST`)이나 수정(`PATCH`)은 브라우저로 시험할 방법이 없어서 도구가 필요합니다.

REST Client는 요청을 **`.http` 파일에 글로 적어두고** 클릭 한 번으로 보내는 확장입니다. 글이라서 Git에 같이 올라가고, 나중에 "이 API 어떻게 불렀더라?" 할 때 그 파일만 열면 됩니다.

> 💡 **확장(Extension)**: VS Code에 기능을 추가하는 플러그인. VS Code 안에서만 동작하므로 따로 프로그램을 설치하거나 가입할 필요가 없습니다.

- [ ] Step 1 완료: 확장 목록에 REST Client가 보인다

---

## Step 2. 프로젝트 만들기

프로젝트 **맨 위 폴더**에서 실행합니다.

```powershell
mkdir services\erp-service\src
```

```powershell
cd services\erp-service
```

```powershell
npm init -y
```

```powershell
npm install express pg
```

이제 `services/erp-service/package.json`을 열어 **두 군데**를 고칩니다.

```json
{
  "name": "erp-service",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --env-file=.env --watch src/server.js"
  },
  "dependencies": {
    "express": "^5.3.0",
    "pg": "^8.16.3"
  }
}
```

`"type"`과 `"scripts"`만 바꾸면 됩니다. 나머지(`name`, `version`, `dependencies`)는 이미 들어 있는 값을 그대로 두세요. 버전 숫자는 설치 시점에 따라 다를 수 있으니 **고치지 마세요**.

### 🔍 설명

**① 폴더를 왜 이렇게 나누나**

`services/erp-service/`는 로드맵의 최종 폴더 구조에 정해둔 자리입니다. 나중에 `auth-service`, `gateway`가 옆에 나란히 생깁니다. `src/`(source, 소스코드)는 **실제 코드만** 담는 칸으로, 설정 파일(`package.json`, `.env`)과 섞이지 않게 분리합니다.

**② `npm install express pg`**

- `express` : Phase 3에서 써본 그 서버 도구
- `pg` : Node에서 **PostgreSQL에 접속하는 도구**. 이름 그대로 postgres의 줄임말입니다.

Phase 3에서는 `warmup/`에 설치했지만, 이번엔 `services/erp-service/`에 설치합니다. **서비스마다 자기 도구를 따로 갖는 것**이 마이크로서비스의 기본입니다.

**③ `"type": "module"`**

Phase 3 Step 1에서 한 것과 같습니다. `import` 문법을 쓰겠다는 선언입니다. `npm init -y`가 `"type": "commonjs"`를 넣어뒀다면 **그 줄을 고치세요**. 두 줄을 다 두면 뒤의 값이 이겨서 오류가 납니다.

**④ `"scripts"`의 `dev`**

```json
"dev": "node --env-file=.env --watch src/server.js"
```

이제 서버를 켤 때 긴 명령 대신 `npm run dev` 한 줄이면 됩니다. 옵션 두 개가 붙어 있습니다.

- `--env-file=.env` : `.env` 파일에 적어둔 값을 프로그램 안으로 넣어줍니다 (Step 5에서 사용)
- `--watch` : **코드를 저장하면 서버를 자동으로 다시 켜줍니다.** Phase 3에서 매번 `Ctrl + C` → 다시 실행했던 수고가 없어집니다

> 💡 **`--env-file`**: Node 20.6부터 생긴 **기본 기능**입니다. 인터넷 예제에는 `dotenv`라는 패키지를 설치해 쓰는 코드가 훨씬 많은데, 요즘 Node에서는 설치 없이 이 옵션 하나면 됩니다. 남의 코드에서 `import "dotenv/config"`를 보면 "같은 일을 하는 옛 방식"이라고 읽으시면 됩니다.

- [ ] Step 2 완료: `services/erp-service/node_modules` 폴더가 생겼고 `package.json`에 `"type": "module"`이 있다

---

## Step 3. 서버 뼈대 만들기

`services/erp-service/src/server.js` 파일을 만듭니다.

```js
import expressTool from "express";

const app = expressTool();

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "erp-service" });
});

app.use((req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "없는 주소입니다." } });
});

app.listen(8002, () => {
  console.log("erp-service: http://localhost:8002");
});
```

실행합니다.

```powershell
npm run dev
```

브라우저에서 http://localhost:8002/health 로 들어가 `{"status":"ok","service":"erp-service"}` 가 보이면 성공입니다.

### 🔍 설명

**① Phase 3의 `04_express_server.js`와 거의 같습니다**

달라진 건 **포트 번호 8002** 하나뿐입니다. 설계 문서에서 erp-service의 자리로 정해둔 번호입니다 (gateway 8000 / auth 8001 / erp 8002).

**② `/health`는 왜 만드나**

```js
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "erp-service" });
});
```

**헬스 체크(health check)** 라고 부르는 관례입니다. "이 서버 살아있니?"를 물어보는 전용 주소입니다. 서비스가 3개가 되면 "지금 몇 번이 죽은 거지?"를 확인할 일이 많아지는데, 그때 이 주소 하나만 찔러보면 됩니다. Phase 11에서 서버를 나눌 때 실제로 요긴하게 씁니다.

**③ 꼭 이해할 것 / 대충 알 것**

| 꼭 이해할 것 | 대충 알아도 되는 것 |
|---|---|
| 포트 8002는 설계에서 erp-service에 배정한 번호 | `app.use`가 미들웨어라고 불리는 것 |
| `app.use(...)`를 **맨 아래** 두면 "나머지 전부 404" | `--watch`의 내부 동작 |

> 🧰 코드를 고치고 저장하면 터미널에 `Restarting...`이 찍힙니다. `--watch` 덕분이며, 정상입니다.

- [ ] Step 3 완료: `/health`가 JSON으로 응답한다

**나온 용어**: 헬스 체크

---

## Step 4. 데이터베이스와 전용 계정 만들기

여기서는 Node가 아니라 **PostgreSQL에 직접** 명령을 내립니다. 새 터미널을 하나 열어 실행하세요 (서버가 돌고 있는 터미널은 그대로 둡니다).

```powershell
& "C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres
```

설치할 때 정한 `postgres` 비밀번호를 입력하면 `postgres=#` 프롬프트가 나옵니다. 여기에 아래를 **한 줄씩** 붙여넣으세요.

```sql
CREATE DATABASE erp_db;
```

```sql
CREATE USER erp_app WITH PASSWORD '직접_정한_비밀번호';
```

```sql
\c erp_db
```

```sql
CREATE TABLE items (
    id          SERIAL        PRIMARY KEY,
    item_code   VARCHAR(10)   NOT NULL UNIQUE,
    name        VARCHAR(100)  NOT NULL,
    unit        VARCHAR(10)   NOT NULL DEFAULT 'EA',
    safety_qty  INTEGER       NOT NULL DEFAULT 0  CHECK (safety_qty  >= 0),
    current_qty INTEGER       NOT NULL DEFAULT 0  CHECK (current_qty >= 0),
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);
```

```sql
CREATE TABLE stock_transactions (
    id         BIGSERIAL    PRIMARY KEY,
    item_id    INTEGER      NOT NULL REFERENCES items(id),
    tx_type    VARCHAR(10)  NOT NULL CHECK (tx_type IN ('IN', 'OUT')),
    qty        INTEGER      NOT NULL CHECK (qty > 0),
    memo       VARCHAR(200),
    created_by INTEGER,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

```sql
CREATE INDEX idx_tx_item_time ON stock_transactions (item_id, created_at DESC);
```

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO erp_app;
```

```sql
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO erp_app;
```

연습용 데이터도 두 줄 넣어둡니다.

```sql
INSERT INTO items (item_code, name, unit, safety_qty, current_qty)
VALUES ('AB1001', '검정 볼펜', 'EA', 50, 120), ('AB1002', 'A4 복사지', 'BOX', 10, 30);
```

```sql
\q
```

### 🔍 설명

**① `postgres` 계정과 `erp_app` 계정을 나누는 이유** 🛡️

`postgres`는 **모든 걸 할 수 있는 계정**입니다. 테이블을 통째로 지우는 것도, DB를 날리는 것도 됩니다. 만약 우리 서버 코드에 구멍이 하나 생겨서 공격자가 임의의 SQL을 실행할 수 있게 되면, `postgres`로 접속해 있었을 경우 **DB 전체가 날아갑니다.**

그래서 앱이 쓸 계정은 따로 만들고, **딱 필요한 권한만** 줍니다.

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO erp_app;
```

이 네 가지는 "데이터를 읽고/넣고/고치고/지우기"입니다. 여기에 **테이블을 만들거나 지우는 권한(`CREATE`, `DROP`)은 없습니다.** 앱이 운영 중에 테이블을 만들 일은 없으니까요. 사고가 나도 피해 범위가 데이터 안쪽으로 제한됩니다.

이것을 **최소 권한 원칙(Principle of Least Privilege)** 이라고 합니다. 앞으로 계속 나옵니다.

**② 두 번째 GRANT는 왜 필요한가**

```sql
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO erp_app;
```

`id SERIAL`은 "번호를 자동으로 1, 2, 3… 매겨줘"라는 뜻인데, PostgreSQL은 이 번호를 **시퀀스(sequence)** 라는 별도 장치로 관리합니다. 테이블 권한만 주면 INSERT할 때 "다음 번호 좀 줘"를 못 해서 오류가 납니다.

**③ `CHECK`는 DB가 지키는 마지막 방어선** 🛡️

```sql
current_qty INTEGER NOT NULL DEFAULT 0 CHECK (current_qty >= 0)
```

"재고 수량은 0보다 작을 수 없다"를 **DB 자체에 새겨두는 것**입니다. 나중에 우리가 코드에서도 검사하겠지만, 코드에 실수가 있어도 DB가 거부해 줍니다. **검사는 여러 겹으로 두는 것이 정석**입니다.

**④ 꼭 이해할 것 / 대충 알 것**

| 꼭 이해할 것 | 대충 알아도 되는 것 |
|---|---|
| 앱은 `postgres`가 아닌 **전용 계정**으로 접속한다 | `TIMESTAMPTZ`와 `TIMESTAMP`의 차이 |
| `GRANT`로 권한을 **필요한 만큼만** 준다 | `BIGSERIAL`과 `SERIAL`의 크기 차이 |
| `CHECK`는 DB가 거부해주는 안전장치 | 인덱스가 내부적으로 어떻게 동작하는지 |

- [ ] Step 4 완료: `\dt` 명령에 `items`, `stock_transactions` 두 테이블이 보인다

**나온 용어**: 최소 권한 원칙, 시퀀스, 제약조건(CHECK), 인덱스

---

## Step 5. 접속 정보 분리 + DB 연결

`services/erp-service/.env` 파일을 만듭니다.

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=erp_db
DB_USER=erp_app
DB_PASSWORD=Step4에서_정한_비밀번호
PORT=8002
```

그리고 `services/erp-service/.env.example` 파일도 만듭니다.

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=erp_db
DB_USER=erp_app
DB_PASSWORD=
PORT=8002
```

`services/erp-service/src/db.js` 파일을 만듭니다.

```js
import pgTool from "pg";

export const pool = new pgTool.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});
```

`src/server.js`의 `/health`를 DB까지 확인하도록 고칩니다.

```js
import expressTool from "express";
import { pool } from "./db.js";

const app = expressTool();

app.get("/health", async (req, res) => {
  const result = await pool.query("SELECT count(*) AS cnt FROM items");
  res.json({ status: "ok", items: Number(result.rows[0].cnt) });
});

app.use((req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "없는 주소입니다." } });
});

app.listen(Number(process.env.PORT), () => {
  console.log(`erp-service: http://localhost:${process.env.PORT}`);
});
```

http://localhost:8002/health 에서 `{"status":"ok","items":2}` 가 나오면 **DB 연결 성공**입니다.

### 🔍 설명

**① `.env`와 `.env.example`을 둘 다 만드는 이유** 🛡️

| 파일 | 내용 | Git에 올라가나 |
|---|---|---|
| `.env` | **진짜 비밀번호** | ❌ 절대 안 됨 (`.gitignore`에 이미 등록됨) |
| `.env.example` | **빈 껍데기** (항목 이름만) | ✅ 올라감 |

비밀번호를 코드에 직접 적으면 Git에 그대로 올라가고, **한 번 올라간 비밀은 나중에 지워도 기록에 남습니다.** 그래서 비밀값은 `.env`에만 두고, 저장소에는 "이런 항목들이 필요하다"는 목록(`.env.example`)만 남깁니다.

다른 PC에서 받아 쓸 때는 `.env.example`을 복사해 `.env`로 이름을 바꾸고 값만 채우면 됩니다.

**② `process.env`**

```js
host: process.env.DB_HOST,
```

`process.env`는 **프로그램 밖에서 들어온 값들이 담긴 상자**입니다. `npm run dev`에 붙여둔 `--env-file=.env` 덕분에 `.env` 파일의 값이 여기로 들어옵니다. 그래서 코드에는 `localhost`나 비밀번호가 **한 글자도 없습니다.**

이게 중요한 이유는 Phase 11입니다. 운영 서버로 옮길 때 `DB_HOST`만 사설 IP로 바꾸면 **코드는 한 줄도 안 고쳐도** 됩니다.

**③ `Number(...)`를 씌우는 이유**

`.env` 파일의 값은 **전부 글자**로 들어옵니다. `5432`가 아니라 `"5432"`입니다. 포트 번호는 숫자여야 하므로 `Number()`로 바꿔줍니다.

**④ `Pool`(풀)**

```js
export const pool = new pgTool.Pool({ ... });
```

DB 접속은 **여는 데 시간이 걸리는 비싼 작업**입니다. 요청이 올 때마다 새로 열면 느립니다. 그래서 접속을 **미리 몇 개 열어두고 돌려쓰는** 방식을 씁니다. 이 보관함이 **커넥션 풀(connection pool)** 입니다.

`export`는 "이 값을 다른 파일에서 가져다 쓸 수 있게 내보낸다"는 뜻입니다. `server.js`의 `import { pool } from "./db.js"`가 그걸 받는 쪽입니다.

> 중괄호가 붙은 `import { pool }`은 Phase 3의 `import expressTool from "express"`와 다릅니다. 중괄호가 있으면 **내보낸 쪽의 이름을 그대로** 써야 합니다(`pool`). 중괄호가 없으면 내가 이름을 지을 수 있습니다. 직접 만든 파일은 보통 중괄호 쪽을 씁니다.

**⑤ `async` / `await`**

```js
app.get("/health", async (req, res) => {
  const result = await pool.query("SELECT count(*) AS cnt FROM items");
```

Phase 3 Step 3에서 본 그것입니다. DB에 물어보고 **답이 올 때까지 기다려야** 하므로 `await`를 붙이고, `await`를 쓰려면 함수 앞에 `async`가 있어야 합니다.

`pool.query(...)`의 결과는 객체이고, 실제 데이터는 `result.rows`라는 **배열** 안에 들어 있습니다. 한 줄만 필요하면 `result.rows[0]`입니다.

**⑥ 꼭 이해할 것 / 대충 알 것**

| 꼭 이해할 것 | 대충 알아도 되는 것 |
|---|---|
| 비밀값은 `.env`에만, Git에는 `.env.example`만 | 풀이 접속을 몇 개 여는지 |
| `process.env`로 코드와 설정을 분리한다 | `BIGSERIAL` count가 글자로 오는 이유 |
| 결과는 `result.rows` 배열에 담긴다 | `pg`의 내부 구현 |

- [ ] Step 5 완료: `/health`가 `{"status":"ok","items":2}`를 돌려준다

**나온 용어**: 환경변수, 커넥션 풀, `export` / `import`

---

## Step 6. 품목 목록 조회 API

`services/erp-service/src/server.js`에 `/health` 아래로 추가합니다. (`app.use(...)` **위**에 넣어야 합니다)

```js
app.get("/api/items", async (req, res) => {
  const q = req.query.q ?? "";
  const page = Number(req.query.page ?? 1);
  const size = Number(req.query.size ?? 20);
  const offset = (page - 1) * size;

  const result = await pool.query(
    `SELECT id, item_code, name, unit, current_qty, safety_qty, is_active
       FROM items
      WHERE is_active = TRUE AND name LIKE $1
      ORDER BY id
      LIMIT $2 OFFSET $3`,
    [`%${q}%`, size, offset]
  );

  const counted = await pool.query(
    "SELECT count(*) AS cnt FROM items WHERE is_active = TRUE AND name LIKE $1",
    [`%${q}%`]
  );

  res.json({
    items: result.rows,
    page,
    size,
    total: Number(counted.rows[0].cnt),
  });
});
```

### 🔍 설명

**① 값을 SQL에 직접 넣지 않는다 — 파라미터 바인딩** 🛡️ **(이 Phase에서 가장 중요)**

```js
"... WHERE name LIKE $1", [`%${q}%`]
```

SQL 안에는 `$1`, `$2`, `$3`이라는 **빈칸**만 두고, 실제 값은 **뒤의 배열로 따로** 넘깁니다.

이렇게 하면 사용자가 `q`에 무슨 글자를 넣든 그것은 **"찾을 단어"로만 취급**되고, 절대 SQL 명령으로 해석되지 않습니다. 만약 아래처럼 글자를 이어붙였다면 어떻게 되는지는 2부에서 **직접 공격해 봅니다.**

```js
"... WHERE name LIKE '%" + q + "%'"
```

이 줄이 바로 **SQL 인젝션**이 터지는 자리입니다. 지금은 "값은 절대 이어붙이지 않는다"만 기억하면 됩니다.

> 💡 **파라미터 바인딩**: SQL의 뼈대와 값을 **따로** DB에 보내는 방식. DB가 뼈대를 먼저 해석한 뒤 값을 끼워 넣으므로, 값 안에 SQL 명령이 들어 있어도 명령으로 실행되지 않습니다.

**② `??` (널 병합 연산자)**

```js
const page = Number(req.query.page ?? 1);
```

`req.query.page`는 주소에 `?page=2`가 있으면 `"2"`, 없으면 `undefined`입니다. `?? 1`은 **"왼쪽이 없으면 1을 써라"** 는 뜻입니다. 목록 API는 아무 조건 없이 불러도 동작해야 하므로 기본값을 정해둡니다.

**③ `LIMIT` / `OFFSET` — 페이지네이션**

```js
const offset = (page - 1) * size;
```

- `LIMIT 20` : 20개만 가져와라
- `OFFSET 20` : 앞의 20개는 건너뛰어라

2페이지는 "앞의 20개를 건너뛰고 20개"입니다. 품목이 1,000개가 되어도 한 번에 20개만 주고받으므로 화면이 느려지지 않습니다.

**④ 왜 count 쿼리를 따로 한 번 더 날리나**

화면에 "1/50 페이지"를 그리려면 **전체가 몇 건인지** 알아야 하는데, `LIMIT 20`으로 가져온 결과만 봐서는 알 수 없습니다. 그래서 조건은 같고 개수만 세는 쿼리를 한 번 더 보냅니다. 설계 문서에서 목록 응답을 `{ items, page, size, total }`로 통일해둔 이유입니다.

**⑤ `is_active = TRUE`**

설계에서 정한 **소프트 삭제**입니다. 품목을 지울 때 행을 실제로 지우지 않고 `is_active`를 `false`로 바꿉니다. 과거 입출고 이력이 가리키는 품목이 사라지면 이력이 깨지기 때문입니다. 대신 **조회할 때마다** 살아있는 것만 거릅니다.

**⑥ 꼭 이해할 것 / 대충 알 것**

| 꼭 이해할 것 | 대충 알아도 되는 것 |
|---|---|
| 🛡️ 값은 `$1`로 넘긴다, 절대 이어붙이지 않는다 | `??`와 `||`의 미세한 차이 |
| `LIMIT`/`OFFSET`으로 끊어서 보낸다 | 대용량에서 OFFSET이 느려지는 문제 |
| 소프트 삭제 = 지우지 않고 깃발만 내린다 | `LIKE`와 `ILIKE`의 차이 |

- [ ] Step 6 완료: 브라우저에서 http://localhost:8002/api/items 에 품목 2건이 보인다

**나온 용어**: 파라미터 바인딩, SQL 인젝션, 페이지네이션, 소프트 삭제, 쿼리스트링

---

## Step 7. `.http` 파일로 호출해보기

`services/erp-service/api.http` 파일을 만듭니다.

```
@base = http://localhost:8002

### 서버 살아있는지
GET {{base}}/health

### 품목 전체
GET {{base}}/api/items

### 이름으로 검색
GET {{base}}/api/items?q=볼펜

### 페이지 크기 1로 2페이지
GET {{base}}/api/items?page=2&size=1

### 없는 주소 (404 확인)
GET {{base}}/api/items/없는주소
```

각 요청 줄 **위에 작은 글씨로 `Send Request`** 가 나타납니다. 그걸 클릭하면 오른쪽에 응답이 열립니다.

### 🔍 설명

**① `###` 와 `@base`**

- `###` : 요청과 요청을 나누는 **구분선**. 이 줄에 쓴 글은 설명으로 보입니다
- `@base = ...` : 반복되는 주소를 변수로 빼둔 것. 아래에서 `{{base}}`로 불러 씁니다. Phase 6에서 게이트웨이를 통해 부르게 되면 이 **한 줄만** 바꾸면 됩니다

**② 응답에서 확인할 것**

| 요청 | 기대 결과 |
|---|---|
| `/health` | `200` + `items` 개수 |
| `/api/items` | `200` + 품목 2건, `total: 2` |
| `?q=볼펜` | `200` + 1건만 |
| `?page=2&size=1` | `200` + 2번째 품목 1건 |
| `/api/items/없는주소` | **`404`** + `{ error: { code: "NOT_FOUND" } }` |

맨 위에 `HTTP/1.1 200 OK` 또는 `HTTP/1.1 404 Not Found`가 보입니다. Phase 3에서 F12 Network 탭으로 본 **상태 코드**가 여기서도 똑같이 보입니다.

**③ 이 파일을 Git에 올리는 이유**

`.http` 파일은 **살아있는 API 문서**가 됩니다. 설계 문서(`docs/22_API명세.md`)는 "이렇게 만들 것이다"이고, 이 파일은 "실제로 이렇게 부르면 된다"입니다. 나중에 Phase 7에서 화면을 만들 때 여기 적힌 요청을 그대로 React 코드로 옮기면 됩니다.

- [ ] Step 7 완료: 5개 요청이 모두 기대한 상태 코드를 돌려준다

**나온 용어**: 쿼리스트링, 상태 코드

---

## ✅ 1부 완료 조건

- [ ] `npm run dev`로 erp-service가 8002 포트에 뜬다
- [ ] `/health`가 DB의 품목 개수를 돌려준다 (= DB 연결 성공)
- [ ] `/api/items`가 **진짜 DB 데이터**를 `{ items, page, size, total }` 형태로 돌려준다
- [ ] 검색(`?q=`)과 페이지(`?page=&size=`)가 동작한다
- [ ] `.env`가 Git에 올라가지 않는다 (`git status`에 안 보임)
- [ ] 앱이 `postgres`가 아닌 `erp_app` 계정으로 접속한다

## 🧰 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| `Cannot find module 'express'` | `services/erp-service` 폴더에서 `npm install`을 하지 않음 |
| `password authentication failed for user "erp_app"` | `.env`의 `DB_PASSWORD`가 Step 4에서 정한 비밀번호와 다름 |
| `database "erp_db" does not exist` | Step 4의 `CREATE DATABASE`를 하지 않았거나 다른 DB에 접속 중 |
| `permission denied for table items` | `GRANT`를 하지 않았거나, `\c erp_db`로 **DB를 바꾸기 전에** 테이블을 만듦 |
| `permission denied for sequence items_id_seq` | 두 번째 `GRANT ... ON ALL SEQUENCES`를 빠뜨림 |
| `process.env.DB_HOST`가 `undefined` | `npm run dev` 대신 `node src/server.js`로 실행함 → `--env-file`이 빠짐 |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL 서비스가 꺼져 있음 → 서비스 앱에서 `postgresql-x64-19` 시작 |
| `relation "items" does not exist` | 테이블을 `postgres` DB에 만들었음 → `\c erp_db` 후 다시 생성 |
| `EADDRINUSE :::8002` | 서버가 이미 떠 있음 (Phase 3과 동일) |

## ➡️ 2부 예고

1. `POST /api/items` — 품목 등록
2. 🛡️ **정규식 입력 검증** — 품목코드 `^[A-Z]{2}\d{4}$`, 길이 제한, ReDoS 주의
3. 🛡️ **SQL 인젝션 직접 실습** — 취약한 코드로 공격 성공 확인 → 파라미터 바인딩으로 차단 확인
4. 입출고 API + **트랜잭션** (`BEGIN` → `SELECT ... FOR UPDATE` → `COMMIT`)
5. 에러 응답 형식 통일 + 에러 처리 미들웨어
6. 코드를 `routes/` 폴더로 정리 (지금은 `server.js` 한 파일에 몰아둠)
