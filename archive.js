'use strict';
// Boundaries follow the workbook's own sections. Cell addresses stay stable across views.
const sections = [
 [[1,24,'목표와 대응안 비교'],[25,34,'상세 보기와 검토 메모']],
 [[1,50,'시나리오별 위험점수'],[51,95,'통제 적용 전후 비교'],[96,139,'위험점수 분포와 순위'],[140,146,'점수 구간별 건수']],
 [[1,44,'통제 후보와 채택 근거'],[45,70,'영역별 후보와 채택 수'],[71,112,'ISMS 도메인과 통제 매핑'],[113,138,'시간 비용과 직접비']],
 [[1,28,'제구 지표 요약'],[29,50,'훈련 지표와 구속의 관계'],[51,67,'경기별 지표·상관·회귀'],[68,85,'볼카운트별 투구와 집계'],[86,110,'측정 지표와 취약성 등급'],[111,147,'기준 7경기 원자료'],[148,167,'주간 훈련 원자료'],[168,206,'팀플 전후 구속과 지연 가정']],
 [[1,19,'후속 평가 등판 기록과 결과율'],[20,46,'월별 통제 실적과 비용']],
 [[1,49,'위협·취약성과 점수 근거'],[50,100,'자산별 가치와 영향도'],[101,116,'자산별 위험 시나리오']],
 [[1,55,'위험점수·대응 기준·산정 근거'],[56,90,'적용 범위와 이해관계자'],[91,122,'위험관리 절차와 처리 전략'],[123,147,'도메인별 성숙도'],[148,188,'위험 데이터 모델'],[189,208,'검토 메모와 확인 사항']]
];
const rowIndex=BOOK.sheets.map(()=>new Map());
for(const key of Object.keys(BOOK.cells)){
 const [s,addr]=key.split(':'),[col,row]=grid.point(addr);
 if(!rowIndex[s].has(row))rowIndex[s].set(row,[]);
 rowIndex[s].get(row).push({col,addr,key});
}
for(const sheet of rowIndex)for(const cells of sheet.values())cells.sort((a,b)=>a.col-b.col);
const mergeIndex=BOOK.sheets.map((s,i)=>{
 const result=new Map();
 for(const ref of BOOK.merges[i]) {
  const [a,r,b,t]=grid.bounds(ref);
  for(let row=r;row<=t;row++)for(let col=a;col<=b;col++)result.set(grid.col(col)+row,{a,r,b,t});
 }
 return result;
});
function displayValue(key){
 const value=viewModel().get(key),format=BOOK.formats[key]||'General';
 if(value===null||value===undefined||value==='')return '';
 if(typeof value!=='number')return String(value);
 if(/^4:K1[234]$/.test(key))return value?'합의':'미합의';
 if(/^4:L1[234]$/.test(key))return value?'실시':'미실시';
 if(BOOK.fixedDates.includes(key)||format==='m/d'||/^4:B1[234]$/.test(key)) {
   const d=new Date(Date.UTC(1899,11,30)+Math.round(value)*86400000);
   return d.toISOString().slice(0,10);
 }
 if(format.includes('%'))return (value*100).toFixed(format.includes('.0')?1:0)+'%';
 const unit=format.match(/"([^"]+)"/)?.[1]||'';
 if(format==='General')return Number.isInteger(value)?value.toLocaleString('ko-KR'):Number(value.toFixed(4)).toLocaleString('ko-KR',{maximumFractionDigits:4});
 const digits=(format.match(/\.(0+)/)?.[1]||'').length;
 return value.toLocaleString('ko-KR',{useGrouping:format.includes(',')||unit.trim()==='원',minimumFractionDigits:digits,maximumFractionDigits:digits})+unit;
}
function cellText(sheet,addr) {
 const k=sheet+':'+addr,t=displayValue(k),s=esc(t);
 if(BOOK.editable[k])return `<button type="button" class="cellbtn" data-edit="${k}" aria-label="${esc(inputName(k))} 가정 변경">${s||'—'} <small aria-hidden="true">✎</small></button>`;
 const link=BOOK.links[k];
 if(link){
   const m=link.replace(/^#/,'').match(/^'?([^'!]+)'?!\$?([A-Z]+)\$?(\d+)$/);
   if(m){const i=BOOK.sheets.findIndex(b=>b.name===m[1]);if(i>=0) return `<a href="#${routes[i]}/${m[3]}">${s}</a>`;}
 }
 return s;
}
function rawSection(sheet,lo,hi){
 let segments=[],rows=[];
 const flush=()=>{if(rows.length)segments.push(rows);rows=[];};
 for(let r=lo;r<=hi;r++){
  const cells=rowIndex[sheet].get(r)||[];
  if(!cells.length){flush();continue;}
  if(cells.length===1&&!BOOK.formulas[cells[0].key]&&!BOOK.editable[cells[0].key]&&typeof BOOK.cells[cells[0].key]==='string'){flush();segments.push([r]);}
  else rows.push(r);
 }
 flush();
 return segments.map(rs=>{
   const relevant=rs.flatMap(r=>rowIndex[sheet].get(r));
   if(rs.length===1&&relevant.length===1){
     const k=relevant[0];return `<p class="archive-note" data-cellrow="${rs[0]}">${cellText(sheet,k.addr)}</p>`;
   }
   const left=Math.min(...relevant.map(c=>c.col)),right=Math.max(...relevant.map(c=>c.col));
   let html='';
   for(const r of rs) {
     let cells='';
     for(let j=left;j<=right;j++) {
       const addr=grid.col(j)+r,k=sheet+':'+addr,m=mergeIndex[sheet].get(addr);
       if(m && (m.a!==j||m.r!==r) && m.a>=left && m.r>=rs[0])continue;
       const isHead=BOOK.headings[k],tag=isHead?'th':'td',v=model.get(k),txt=displayValue(k);
       const span=m&&m.a===j&&m.r===r?' colspan="'+Math.max(1,Math.min(right,m.b)-j+1)+'" rowspan="'+Math.max(1,Math.min(rs[rs.length-1],m.t)-r+1)+'"':'';
       const title=esc((BOOK.formulas[k]?addr+'  '+BOOK.formulas[k]:addr));
       cells+=`<${tag}${span} class="${isHead?'th ':''}${typeof v==='number'?'num':''} ${txt.length>21?'long':''}" title="${title}">${cellText(sheet,addr)}</${tag}>`;
     }
     html+=' <tr data-cellrow="'+r+'">'+cells+'</tr>';
   }
   return '<div class="scroll rawblock"><table class="rawgrid" aria-label="'+esc(BOOK.sheets[sheet].name+' 원문 표')+'"><tbody>'+html+'</tbody></table></div>';
 }).join('');
}
function sourceTables(sheet) {
 return `<section class="tablesection"><div class="sectionhead"><h2>${sheet===4?'기록 원문':'엑셀 상세 자료'}</h2><small class="sub">${BOOK.sheets[sheet].name}</small></div>${sections[sheet].map(([lo,hi,label])=>`<details class="detailgroup" data-sheet="${sheet}" data-lo="${lo}" data-hi="${hi}"><summary>${esc(label)}</summary><div class="groupbody"></div></details>`).join('')}</section>`;
}
