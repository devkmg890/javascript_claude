function findItem(code){
    return new Promise((결과) => {
        setTimeout(() => {
            결과({code, name : "검정볼펜", qty:120})
        }, 2000);
    });
}

console.log("1. 조회시작");

const item=await findItem("Aaabbbb", "aaaaaaaa");
console.log("2. 받은 값:", item)

console.log("3. 조회 끝");