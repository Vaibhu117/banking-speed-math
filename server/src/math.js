export const TOPICS = [
  "Simplification", "Approximation", "Multiplication", "Division", "Squares",
  "Cubes", "Square Roots", "Cube Roots", "Percentage",
  "Fraction to Percentage", "Tables", "Missing Number"
];

const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = a => a[rand(0,a.length-1)];
const gcd = (a,b) => b ? gcd(b,a%b) : Math.abs(a);
const fmt = n => Number.isInteger(n) ? String(n) : Number(n.toFixed(2)).toString();

function build(topic, difficulty) {
  const level = {Easy:0, Medium:1, Hard:2}[difficulty] ?? 0;
  let q, answer, explanation;
  if (topic === "Simplification") {
    const a=rand(12+level*15,35+level*30), b=rand(2,12+level*4), c=rand(2,9);
    q=`${a} + ${b} × ${c}`;
    answer=a+b*c; explanation=`Apply multiplication first: ${b} × ${c} = ${b*c}; then add ${a}.`;
  } else if (topic === "Approximation") {
    const a=rand(100+level*100,899+level*300), b=rand(11,99), c=rand(2,9);
    q=`Approximately, ${a} ÷ ${b} × ${c} = ? (round the final result to the nearest whole number)`;
    answer=Math.round(a/b*c); explanation=`${a} ÷ ${b} × ${c} = ${fmt(a/b*c)}, which rounds to ${answer}.`;
  } else if (topic === "Multiplication") {
    const a=rand(12+level*10,49+level*50), b=rand(11+level*5,29+level*30);
    q=`${a} × ${b} = ?`; answer=a*b; explanation=`${a} × ${b} = ${answer}.`;
  } else if (topic === "Division") {
    const b=rand(3,18+level*8), ans=rand(12,60+level*40), a=b*ans;
    q=`${a} ÷ ${b} = ?`; answer=ans; explanation=`${b} × ${ans} = ${a}.`;
  } else if (topic === "Squares") {
    const a=rand(11+level*10,35+level*30); q=`${a}² = ?`; answer=a*a; explanation=`${a} × ${a} = ${answer}.`;
  } else if (topic === "Cubes") {
    const a=rand(2+level,12+level*5); q=`${a}³ = ?`; answer=a**3; explanation=`${a} × ${a} × ${a} = ${answer}.`;
  } else if (topic === "Square Roots") {
    const a=rand(12+level*8,35+level*25); q=`√${a*a} = ?`; answer=a; explanation=`${a} × ${a} = ${a*a}, so the square root is ${a}.`;
  } else if (topic === "Cube Roots") {
    const a=rand(3+level,12+level*4); q=`∛${a**3} = ?`; answer=a; explanation=`${a}³ = ${a**3}, so the cube root is ${a}.`;
  } else if (topic === "Percentage") {
    const p=pick([5,10,12,15,20,25,30,40,50,60,75]), base=rand(2,20)*(level?100:20);
    q=`${p}% of ${base} = ?`; answer=base*p/100; explanation=`${p}/100 × ${base} = ${fmt(answer)}.`;
  } else if (topic === "Fraction to Percentage") {
    const pairs=[[1,2,50],[1,4,25],[3,4,75],[1,5,20],[2,5,40],[3,5,60],[1,8,12.5],[3,8,37.5],[1,10,10],[7,10,70],[5,8,62.5]];
    const [n,d,v]=pick(pairs); q=`Convert ${n}/${d} into a percentage.`; answer=v; explanation=`(${n} ÷ ${d}) × 100 = ${v}%.`;
  } else if (topic === "Tables") {
    const a=rand(2,20+level*15), b=rand(2,12+level*8); q=`${a} × ${b} = ?`; answer=a*b; explanation=`${a} times ${b} equals ${answer}.`;
  } else {
    const a=rand(3,15+level*10), b=rand(2,12), c=rand(2,10);
    q=`Find the missing number: ${a} × ${b} = ${a} × ${c} + □`;
    answer=a*(b-c); explanation=`${a*b} − ${a*c} = ${answer}.`;
  }
  const distractors = new Set();
  while (distractors.size < 3) {
    let d = answer + pick([-1,1,-2,2,-5,5,-10,10, -Math.max(2,Math.round(Math.abs(answer)*.1)), Math.max(2,Math.round(Math.abs(answer)*.1))]);
    if (d !== answer && Number.isFinite(d)) distractors.add(Number(fmt(d)));
  }
  const options = [...distractors, answer].sort(()=>Math.random()-.5).map((v,i)=>({id:["A","B","C","D"][i], value:fmt(v)}));
  return { id: crypto.randomUUID(), topic, question:q, options, answer:fmt(answer), explanation };
}

export function generateQuestions({topic, difficulty="Easy", count=10}) {
  const safeTopic = TOPICS.includes(topic) ? topic : "Simplification";
  const n = Math.min(50, Math.max(1, Number(count)||10));
  return Array.from({length:n},()=>build(safeTopic,difficulty));
}