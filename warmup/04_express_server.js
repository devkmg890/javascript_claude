import express1 from "express";

const app = express1();

app.get("/", (req, res) => {
    res.send("안녕하세요, Express 서버입니다.");
});

app.get("/items", (req, res) => {
    res.json([{code:"AAA", name:"검정볼펜", qty : 10}, {code:"BBB", name:"빨간볼펜", qty:230}])
});

app.use((req, res) =>{
    res.status(404).json({error : {code:"NOT FOUND", message:"없는 주소!!"}});
})  ;  

app.listen(30001, () => {
    console.log("30001 포트 실행중... ")
});



