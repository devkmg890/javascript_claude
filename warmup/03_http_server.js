import http from "node:http"

const serverrr = http.createServer((req, res) => {
    console.log(req.method, req.url);

    if(req.url === "/" && req.method === "GET" ){
        res.writeHead(200, {"content-type" : "text/plain; charset=utf-8" });
        res.end("안녕하세요, 직접 만든 서버입니다!");
    }else if (req.url === "/items" && req.method === "GET") {
        const items = [{ code: "AB1001", name: "검정 볼펜", qty: 120 }];
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify(items)); // 객체 → JSON 글자로 바꿔서 보낸다
    }else {
        res.writeHead(404, {"content-type" : "application/json; charset=utf-8"});
        res.end(JSON.stringify({Error : {code : "NOT_FOUND", message : "없는 주소입니다. "}}));
    }

    }
)

serverrr.listen(3000, () => {
  console.log("http://localhost:3000 에서 실행 중");
});
