'use strict';
const grid = (() => {
  const col = n => {
    let result = '';
    for (let i=n; i; i=Math.floor((i-1)/26)) result=String.fromCharCode(65+(i-1)%26)+result;
    return result;
  };
  const point = address => {
    const [,letters,row] = address.match(/^([A-Z]+)(\d+)$/);
    return [Array.from(letters).reduce((n,c)=>n*26+c.charCodeAt(0)-64,0), Number(row)];
  };
  function bounds(range) {
    const [start,end=start]=range.split(':');
    return [...point(start),...point(end)];
  }
  return {col,point,bounds};
})();
const isFollowupKey=key=>/^4:[B-IK]1[234]$/.test(key);
class RiskModel {
  constructor(book, changes={}) {
    this.book=book;
    this.overrides=Object.create(null);
    this.cache=new Map();
    this.rangeCells=new Map();
    for(const [key,value] of Object.entries(changes)) if(this.accepts(key,value)) this.overrides[key]=value;
  }
  accepts(key,value) {
    if(isFollowupKey(key)){
      if(key.startsWith('4:K'))return value===0||value===1;
      if(!Number.isSafeInteger(value)||value<0)return false;
      return !key.startsWith('4:B')||(value>=1&&value<=2958465);
    }
    const rule=this.book.editable[key];
    if(!rule || !Number.isFinite(value)) return false;
    const [lo,hi,step]=rule;
    return value>=lo&&value<=hi&&Math.abs(value/step-Math.round(value/step))<1e-6;
  }
  set(key,value) {
    if(!this.accepts(key,value)) throw Error('입력 범위를 확인해 주세요.');
    if(value===this.book.cells[key]) delete this.overrides[key]; else this.overrides[key]=value;
    this.cache.clear();
  }
  get(key) {
    if(Object.hasOwn(this.overrides,key)) return this.overrides[key];
    const f=this.book.expressions[key];
    if(!f) return this.book.cells[key]??null;
    if(this.cache.has(key)) return this.cache.get(key);
    const result=this.eval(f,key)??0;
    this.cache.set(key,result);
    return result;
  }
  range(key) {
    if(!this.rangeCells.has(key)) {
      const split=key.indexOf(':'), sheet=key.slice(0,split);
      const [l,t,r,b]=grid.bounds(key.slice(split+1)), refs=[];
      for(let row=t;row<=b;row++) for(let c=l;c<=r;c++) refs.push(sheet+':'+grid.col(c)+row);
      this.rangeCells.set(key,refs);
    }
    return this.rangeCells.get(key).map(addr=>this.get(addr));
  }
  eval(expr,here) {
    if(!Array.isArray(expr)) return expr;
    const [op,...args]=expr, run=a=>this.eval(a,here);
    if(op==='ref') return this.get(args[0]);
    if(op==='range') return this.range(args[0]);
    if(op==='IF') return run(args[0])?run(args[1]):run(args[2]);
    if(op==='IFERROR') {try{return run(args[0]);}catch{return run(args[1]);}}
    const vals=args.map(run),[a,b,c]=vals;
    const list=v=>Array.isArray(v)?v:[v];
    const number=v=>{const n=Number(v);if(!Number.isFinite(n))throw Error('수치 없음');return n;};
    const isnum=v=>typeof v==='number' && Number.isFinite(v);
    const text=v=>v==null?'':String(v);
    const sum=a=>a.reduce((s,n)=>s+(isnum(n)?n:0),0);
    const cmp=(x,y)=>{
      if(x==null)x=typeof y==='string'?'':0;
      if(y==null)y=typeof x==='string'?'':0;
      if(x===y)return 0;
      if(typeof x!==typeof y) return typeof x==='string'?1:-1;
      return x<y?-1:1;
    };
    const binary=(x,y,f)=>Array.isArray(x)?x.map((v,i)=>f(v,Array.isArray(y)?y[i]:y)):Array.isArray(y)?y.map(v=>f(x,v)):f(x,y);
    const criteria=(v,test)=>{
      const match=typeof test==='string'&&test.match(/^(>=|<=|<>|>|<|=)(.*)$/);
      if(!match)return cmp(v,test)===0;
      const rhs=match[2].trim()!==''&&Number.isFinite(Number(match[2]))?Number(match[2]):match[2];
      if(typeof rhs==='number'&&!(isnum(v)||v==null))return false;
      const rel=cmp(v,rhs);
      return {'>':rel>0,'<':rel<0,'=':rel===0,'<>':rel!==0,'>=':rel>=0,'<=':rel<=0}[match[1]];
    };
    const comparisons=['=','<>','<','>','<=','>='];
    if(comparisons.includes(op))return binary(a,b,(x,y)=>{const z=cmp(x,y);return [z===0,z!==0,z<0,z>0,z<=0,z>=0][comparisons.indexOf(op)];});
    if(['+','-','*','/','MOD'].includes(op))return binary(a,b,(x,y)=>{
      x=number(x);y=number(y);
      if(y===0&&(op==='/'||op==='MOD'))throw Error('0으로 나눌 수 없습니다.');
      return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:op==='/'?x/y:x-y*Math.floor(x/y);
    });
    const nums=()=>vals.flat().filter(isnum);
    switch(op) {
      case 'NEG':return binary(a,0,x=>-number(x));
      case '&':return text(a)+text(b);
      case 'ARR':return vals;
      case 'SUM':return sum(nums());
      case 'COUNT':return nums().length;
      case 'COUNTA':return vals.flat().filter(v=>v!==null&&v!==undefined).length;
      case 'AVERAGE':{const n=nums();if(!n.length)throw Error('표본 없음');return sum(n)/n.length;}
      case 'MIN':return Math.min(...(nums().length?nums():[0]));
      case 'MAX':return Math.max(...(nums().length?nums():[0]));
      case 'ISNUMBER':return isnum(a);
      case 'AND':return vals.flat().every(Boolean);
      case 'OR':return vals.flat().some(Boolean);
      case 'ROW':return Number(here.match(/\d+$/)[0]);
      case 'ROUND':{const factor=10**b;return Math.sign(a)*Math.round(Math.abs(a)*factor+1e-10)/factor;}
      case 'LARGE':return [...a].filter(isnum).sort((x,y)=>y-x)[b-1];
      case 'INDEX':{if(!a||b<1||b>a.length)throw Error('범위 초과');return a[b-1]??0;}
      case 'MATCH':{const idx=b.findIndex(x=>cmp(x,a)===0);if(idx<0)throw Error('찾을 수 없음');return idx+1;}
      case 'COUNTIF':return list(a).filter(v=>criteria(v,b)).length;
      case 'SUMIF':return sum(list(c??a).filter((v,i)=>criteria(list(a)[i],b)));
      case 'COUNTIFS':case 'SUMIFS':{
        const start=op==='SUMIFS'?1:0, tests=vals.slice(start);
        const matching=list(tests[0]).map((_,i)=>{for(let j=0;j<tests.length;j+=2)if(!criteria(list(tests[j])[i],tests[j+1]))return false;return true;});
        return start?sum(list(a).filter((_,i)=>matching[i])):matching.filter(Boolean).length;
      }
      case 'SUMPRODUCT':return sum(list(a).map((_,i)=>vals.reduce((p,v)=>p*Number(list(v)[i]??0),1)));
      case 'TEXT':{const pct=b.includes('%'),digits=(b.split('.')[1]||'').replace(/[^0]/g,'').length;return (number(a)*(pct?100:1)).toLocaleString('en-US',{useGrouping:b.includes(','),minimumFractionDigits:digits,maximumFractionDigits:digits})+(pct?'%':'');}
      case 'VALUE':return number(a);
      case 'FIND':{const i=text(b).indexOf(text(a),(c??1)-1);if(i<0)throw Error('문자 없음');return i+1;}
      case 'LEFT':return text(a).slice(0,b??1);
      case 'MID':return text(a).slice(b-1,b-1+c);
      case 'SLOPE':case 'INTERCEPT':case 'CORREL':case 'RSQ':{
        const x=[],y=[];for(let i=0;i<a.length;i++)if(isnum(a[i])&&isnum(b[i])){x.push(b[i]);y.push(a[i]);}
        const xm=sum(x)/x.length,ym=sum(y)/y.length;let xx=0,yy=0,xy=0;
        x.forEach((v,i)=>{xx+=(v-xm)**2;yy+=(y[i]-ym)**2;xy+=(v-xm)*(y[i]-ym);});
        if(!xx||(!yy&&(op==='CORREL'||op==='RSQ')))throw Error('분산 없음');
        if(op==='SLOPE')return xy/xx;if(op==='INTERCEPT')return ym-xy/xx*xm;
        const corr=xy/Math.sqrt(xx*yy);return op==='RSQ'?corr*corr:corr;
      }
      default:throw Error('지원되지 않는 수식 '+op);
    }
  }
}
