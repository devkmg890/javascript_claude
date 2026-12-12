# Phase 3. Node.js 기초 워밍업 — 실습 가이드

> **목표**: 프레임워크 없이 서버가 어떻게 동작하는지 감을 잡고, Express가 **무엇을 대신 해주는지** 비교한다.
> **예상 시간**: 1~2시간
> 각 Step을 끝내면 `[ ]`를 `[x]`로 바꿔 주세요. 막히면 터미널에 나온 메시지를 **그대로 복사해서** Claude에게 붙여넣으면 됩니다.

## 이번 Phase에서 쓰는 폴더

```
javascript_claude/
└─ warmup/          ← 연습장. Phase 3에서만 쓰고, 나중에 지워도 되는 폴더
```

> 실제 서비스 코드(`services/`, `web/`)는 Phase 4부터 만듭니다. 여기선 **마음껏 틀려도 되는 연습장**에서 놉니다.

## 📌 이번에 정한 것

- 모듈 방식은 **ESM(`import`)** 을 씁니다. React와 문법이 같아 나중에 헷갈리지 않습니다.
- 그래서 `warmup/package.json`에 `"type": "module"` 한 줄이 들어갑니다.

> 💡 **모듈(Module)**: 코드를 여러 파일로 나누고 서로 가져다 쓰는 방법.
> 내보낼 땐 `export`, 가져올 땐 `import`를 씁니다. (옛 방식은 `module.exports` / `require`)

---

## Step 1. 연습장 만들기

VS Code 터미널(`` Ctrl + ` ``)에서:

```powershell
cd C:\git\etcProject\javascript_claude
```

```powershell
mkdir warmup
```

```powershell
cd warmup
```

```powershell
npm init -y
```

> 💡 **`npm init -y`**: 이 폴더를 "Node 프로젝트"로 만드는 명령. `-y`는 질문을 전부 기본값으로 넘긴다는 뜻입니다.
> 결과로 **`package.json`** 이 생깁니다 — 프로젝트 이름·버전·설치한 패키지 목록이 적히는 **명세서**입니다.

만들어진 `warmup/package.json`을 열어 보면 **이미 `"type": "commonjs"` 줄이 들어 있습니다.**
새 줄을 추가하지 말고, **그 값을 `"module"`로 고치세요.**

```json
{
  "name": "warmup",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "module"
}
```

> ⚠️ **같은 키를 두 번 쓰면 안 됩니다.** JSON에 `"type"`이 두 개 있으면 **뒤에 나온 것이 이깁니다.**
> 위에 `"type": "module"`을 추가하고 아래 `"type": "commonjs"`를 그대로 두면, 실제로는 commonjs로 동작해
> Step 2부터 `Cannot use import statement outside a module` 오류가 납니다.
>
> 💡 `"scripts"`의 `test`는 `npm init`이 넣어준 **빈 껍데기**입니다. 일부러 오류를 내도록 되어 있으니 (`exit 1`)
> `npm run test`는 실행할 필요가 없습니다. 테스트 도구는 Phase 9에서 붙입니다.

- [ ] Step 1 완료: `warmup/package.json`이 있고 `"type": "module"`이 들어 있다

---

## Step 2. JS 문법 빠르게 복습

`warmup/01_basics.js` 파일을 만들고 아래를 **직접 타이핑**해 보세요. (복사-붙여넣기보다 손으로 치는 게 훨씬 오래 남습니다)

```js
// 1) 변수 — let은 바뀌는 값, const는 안 바뀌는 값. var는 쓰지 않습니다.
const warehouse = "본사 창고";
let qty = 100;
qty = qty - 30;
console.log(warehouse, qty); // 본사 창고 70

// 2) 객체 — 이름표가 붙은 값 묶음 (JSON과 모양이 같습니다)
const item = { code: "AB1001", name: "검정 볼펜", qty: 120 };
console.log(item.name); // 검정 볼펜
console.log(item["qty"]); // 120

// 3) 배열 — 순서가 있는 값 묶음
const items = [
  { code: "AB1001", name: "검정 볼펜", qty: 120 },
  { code: "AB1002", name: "A4 복사지", qty: 8 },
];
console.log(items.length); // 2
console.log(items[0].name); // 검정 볼펜

// 4) 함수 — 옛 방식과 화살표 방식
function add(a, b) {
  return a + b;
}
const sub = (a, b) => a - b; // 한 줄이면 return 생략 가능
console.log(add(3, 4), sub(10, 3)); // 7 7

// 5) 배열을 다루는 3대장 — Phase 4~7에서 계속 씁니다
//    괄호 안의 x는 "배열에서 하나씩 꺼낸 값"이고, 이름은 내가 정하는 것입니다.
const names = items.map((x) => x.name); // 변환
const low = items.filter((x) => x.qty < 20); // 걸러내기
const total = items.reduce((sum, x) => sum + x.qty, 0); // 합치기
console.log(names, low, total);

// 아래 세 줄은 전부 똑같이 동작합니다 — 이름만 다를 뿐입니다
const a1 = items.map((x) => x.name);
const a2 = items.map((y) => y.name);
const a3 = items.map((abcd) => abcd.name);
console.log(a1, a2, a3);

// 6) 구조 분해 — 객체에서 필요한 값만 꺼내기 (서버 코드에서 아주 자주 나옵니다)
const { code, qty: itemQty } = item;
console.log(code, itemQty); // AB1001 120
```

실행:

```powershell
node 01_basics.js
```

> 💡 **`console.log`**: 값을 터미널에 출력. 개발 중 "지금 값이 뭐지?"를 확인하는 **가장 많이 쓰는 도구**입니다.
> 💡 6번의 `qty: itemQty`는 "꺼내면서 이름 바꾸기"입니다. 위에 이미 `qty` 변수가 있어서 이름을 바꿔 꺼냈습니다.

> ⚠️ **헷갈리기 쉬운 것 — 화살표 함수 괄호 안의 이름은 "내가 짓는 이름"입니다.**
> `items.map((x) => x.name)`에서 `x`는 JavaScript의 약속된 단어가 **아닙니다.**
> "배열에서 하나씩 꺼낸 값을 앞으로 이 이름으로 부르겠다"고 **내가 정하는 것**이라, `x`든 `y`든 `banana`든 똑같이 동작합니다.
>
> | 이런 것은 **내가 짓는 이름** (바꿔도 됨) | 이런 것은 **JS가 정한 단어** (못 바꿈) |
> |---|---|
> | `x`, `item`, `sum` 같은 변수·매개변수 이름 | `const` `let` `function` `return` `import` |
> | 내가 만든 함수 이름 (`add`, `findItem`) | `map` `filter` `reduce` `length` (배열이 가진 기능) |
>
> 인터넷 예제에 `it`, `el`, `v`, `_` 같은 짧은 이름이 자주 보이는데 전부 **그냥 줄여 쓴 이름**입니다.
> 실제 업무 코드에서는 `item`, `user`처럼 **무엇인지 알 수 있는 이름**을 쓰는 게 좋습니다. 나중에 읽을 때 훨씬 편합니다.

- [ ] Step 2 완료: 6개 결과가 모두 출력된다

---

## Step 3. 비동기 — async / await

`warmup/02_async.js`:

```js
// 가짜 DB 조회 — 0.5초 걸리는 일이라고 가정
function findItem(code) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ code, name: "검정 볼펜", qty: 120 });
    }, 500);
  });
}

console.log("1. 조회 시작");

const item = await findItem("AB1001"); // 끝날 때까지 기다린다
console.log("2. 받은 값:", item);

console.log("3. 조회 끝");
```

```powershell
node 02_async.js
```

이번엔 `await`를 **지우고** 다시 실행해 보세요.

```js
const item = findItem("AB1001"); // await 없음
console.log("2. 받은 값:", item); // Promise { <pending> } 가 찍힙니다
```

> 💡 **비동기(Asynchronous)**: DB 조회·파일 읽기처럼 **시간이 걸리는 일**을 시켜놓고, 기다리는 동안 다른 일을 할 수 있게 하는 방식.
> 💡 **Promise**: "나중에 결과를 주겠다는 **약속 영수증**". 아직 결과가 아닙니다.
> 💡 **`await`**: 그 영수증을 **실제 결과로 바꿔줄 때까지 기다리는** 키워드. `await`를 빠뜨려서 `Promise { <pending> }`가 찍히는 건 **초보자가 가장 많이 겪는 실수**입니다. 지금 눈으로 봐두면 나중에 바로 알아챕니다.

- [ ] Step 3 완료: `await` 있을 때와 없을 때의 출력 차이를 확인했다

---

## Step 4. Node 기본 `http` 모듈로 서버 만들기

`warmup/03_http_server.js`:

```js
import http from "node:http";

const server = http.createServer((req, res) => {
  console.log(req.method, req.url); // 들어온 요청을 터미널에 기록

  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("안녕하세요, 직접 만든 서버입니다!");
  } else if (req.url === "/items" && req.method === "GET") {
    const items = [{ code: "AB1001", name: "검정 볼펜", qty: 120 }];
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(items)); // 객체 → JSON 글자로 바꿔서 보낸다
  } else {
    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: { code: "NOT_FOUND", message: "없는 주소입니다." } }));
  }
});

server.listen(3000, () => {
  console.log("http://localhost:3000 에서 실행 중");
});
```

```powershell
node 03_http_server.js
```

브라우저에서 확인:

- http://localhost:3000 → 인사말
- http://localhost:3000/items → JSON
- http://localhost:3000/hello → 404 JSON

> 💡 **포트 3000**: 내 PC 안에서 이 프로그램을 가리키는 **방 번호**. 실제 서비스는 8000·8001·8002를 씁니다(설계 문서 참고).
> 💡 **`res.end()`**: 응답을 **보내고 끝내는** 함수. 이걸 빠뜨리면 브라우저가 계속 빙글빙글 돕니다.
> ⚠️ 서버는 **끄기 전까지 계속 떠 있습니다.** 터미널에서 `Ctrl + C`로 멈춥니다. 안 끄고 또 실행하면 `EADDRINUSE`(포트가 이미 사용 중) 오류가 납니다.

- [ ] Step 4 완료: 3개 주소가 모두 의도대로 응답한다

---

## Step 5. 브라우저 개발자도구로 요청 들여다보기

서버를 켜둔 채로:

1. 브라우저에서 `F12` → **Network(네트워크)** 탭
2. http://localhost:3000/items 를 새로고침(`F5`)
3. 목록에서 `items`를 클릭

확인할 것:

| 보는 곳 | 무엇이 보이나 |
|---|---|
| Status | `200` — 설계 문서에서 정한 상태 코드 |
| Request Method | `GET` |
| Response Headers | `Content-Type: application/json` ← 우리가 코드에 쓴 그 값 |
| Response 탭 | 실제로 돌아온 JSON |

> 💡 앞으로 "화면에 데이터가 안 나와요" 문제의 **90%는 이 탭에서 원인이 보입니다.** 상태 코드가 401인지 404인지 500인지만 봐도 범위가 확 좁아집니다.

- [ ] Step 5 완료: Network 탭에서 상태 코드와 응답 본문을 확인했다

---

## Step 6. 같은 서버를 Express로 다시 만들기

`Ctrl + C`로 서버를 끄고:

```powershell
npm install express
```

> 💡 **`npm install`**: 남이 만든 패키지를 내려받아 `node_modules/` 폴더에 넣고, `package.json`에 목록을 적어둡니다.
> `node_modules/`는 용량이 크고 언제든 다시 받을 수 있어 **Git에 올리지 않습니다** (이미 `.gitignore`에 들어 있습니다 🛡️).

`warmup/04_express_server.js`:

```js
import express from "express";

const app = express();

app.get("/", (req, res) => {
  res.send("안녕하세요, Express 서버입니다!");
});

app.get("/items", (req, res) => {
  res.json([{ code: "AB1001", name: "검정 볼펜", qty: 120 }]);
});

app.use((req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "없는 주소입니다." } });
});

app.listen(3000, () => {
  console.log("http://localhost:3000 에서 실행 중 (Express)");
});
```

```powershell
node 04_express_server.js
```

- [ ] Step 6 완료: `http` 버전과 **똑같이 동작**하는 것을 확인했다

---

## Step 7. 비교 — Express가 대신 해주는 일

| 할 일 | `http` 모듈 | Express |
|---|---|---|
| 주소·메서드 구분 | `if (req.url === ... && req.method === ...)` 직접 | `app.get("/items", ...)` |
| JSON 응답 | 헤더 직접 지정 + `JSON.stringify()` | `res.json(...)` |
| 상태 코드 | `res.writeHead(404, {...})` | `res.status(404)` |
| 404 처리 | `else` 끝에 직접 | `app.use(...)` 맨 아래 |
| 요청 본문(POST) 읽기 | 데이터를 조각조각 모아 직접 합쳐야 함 😱 | `express.json()` 한 줄 |

> 💡 **프레임워크**: 자주 하는 뻔한 일을 **미리 만들어둔 뼈대**. Express는 "주소 구분 + 응답 만들기"를 대신해 줍니다.
> 💡 **미들웨어(Middleware)**: 요청이 최종 처리로 가기 **전에 거쳐가는 중간 함수**. `app.use(...)`로 등록합니다.
> Phase 4에서 **입력 검증**과 **에러 처리**를 전부 미들웨어로 만들게 됩니다. 지금은 "중간에 끼어드는 함수" 정도로만 알면 충분합니다.

**중요한 감각**: Express도 결국 내부에서 `http` 모듈을 씁니다. 마법이 아니라 **편의 포장지**입니다.
그래서 문제가 생기면 "Express가 이상하다"가 아니라 "요청과 응답이 어떻게 오갔나"를 보면 됩니다.

- [ ] Step 7 완료: 두 방식의 차이를 설명할 수 있다

---

## ✅ Phase 3 완료 조건

- [ ] `node 01_basics.js`, `02_async.js`가 의도대로 출력된다
- [ ] `http://localhost:3000` 접속 시 **직접 만든 응답**이 보인다
- [ ] 같은 서버를 Express로 다시 만들어 차이를 비교했다
- [ ] F12 Network 탭에서 상태 코드·응답 본문을 읽을 수 있다

## 🧰 막혔을 때

| 증상 | 원인 / 해결 |
|---|---|
| `EADDRINUSE` | 3000번 포트를 쓰는 서버가 이미 떠 있음 → 이전 터미널에서 `Ctrl + C` |
| `Cannot use import statement outside a module` | `package.json`에 `"type": "module"`이 없음 (Step 1) |
| 위와 같은데 `"type": "module"`을 분명히 넣었음 | `"type"`이 **두 번** 들어 있음. JSON은 **뒤의 값이 이김** → 아래쪽 `"type": "commonjs"` 줄을 삭제 |
| `Promise { <pending> }` | `await`를 빠뜨림 |
| `Cannot find module 'express'` | `warmup` 폴더에서 `npm install express`를 하지 않음 |
| 브라우저가 계속 로딩 중 | `res.end()` 또는 `res.send()`를 빠뜨림 |
| 한글이 깨짐 | 헤더에 `charset=utf-8`이 빠짐 |

## ➡️ 다음 (Phase 4 예고)

`services/erp-service`를 만들고, 여기서 연습한 Express로 **진짜 품목 API + PostgreSQL**을 붙입니다.
설계 문서 `docs/21_DB설계.md`·`docs/22_API명세.md`가 그대로 코드가 됩니다.
