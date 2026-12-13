const warehouse = "본사 창고";
let qty = 100;
qty = qty - 30
console.log(warehouse, qty);

const item = {code:"AB1001", name:"검정볼펜", qty:120};
console.log(item);
console.log(item["name"]);

const items = [
   item
    ,{code:"AB1002", name:"복사지", qty:8}
]
console.log(item.code);
console.log(items[1].code);

function add(a,b){
    return a+b;
}
const sub = (a,b) => a-b;
console.log(add(10,20), sub(10,4));

const names = items.map((x) => x.name);
console.log(names);
const low = items.filter((x) => x.qty < 100);
console.log(low);
const total = items.reduce((sum, x) => sum + x.qty, 0);
console.log(total);

console.log(names, low, total);

const a1 = items.map((x) => x.name) ;
const a2 = items.map((y) => y.name);
console.log(a1)

const {code, qty : itemQty} = item;
console.log(code, itemQty);

