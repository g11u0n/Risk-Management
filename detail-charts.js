'use strict';
// One horizontal scale per figure. Values are also printed for keyboard and mobile readers.
function measureBars(title,items,{unit='',max=0,digits=0}={}){
 const valid=items.filter(([,value])=>Number.isFinite(value));
 const limit=Math.max(1,max,...valid.map(([,value])=>value));
 const bars=valid.map(([label,value])=>`<li><span>${esc(label)}</span><i aria-hidden="true"><b style="width:${100*value/limit}%"></b></i><strong>${value.toLocaleString('ko-KR',{maximumFractionDigits:digits})}${unit}</strong></li>`).join('');
 return `<figure class="detail-visual"><figcaption>${esc(title)}</figcaption>${bars?`<ul class="measure-bars">${bars}</ul>`:'<p class="sub">집계할 기록이 없습니다.</p>'}</figure>`;
}
function detailFigure(title,chart){
 return `<figure class="detail-visual"><figcaption>${esc(title)}</figcaption>${chart}</figure>`;
}
function assetMatrix(){
 const assetRows=seq(0,11).map(i=>54+i*3);
 const body=assetRows.map(r=>`<tr><th>${esc(g(5,'D'+r))}</th>${seq(r,r+2).map(n=>{
   const score=g(5,'H'+n);
   return `<td class="${Number.isFinite(score)&&score>=6?'strong-asset':''}">${Number.isFinite(score)?score:'—'}</td>`;
 }).join('')}</tr>`).join('');
 return detailFigure('12개 자산의 특성별 가치 · 6점 이상 강조',`<table class="risk-evidence asset-matrix"><thead><tr><th>자산</th><th>신체</th><th>심리</th><th>환경</th></tr></thead><tbody>${body}</tbody></table>`);
}
function archiveChart(sheet,start){
 const source=(r,c)=>g(sheet,c+r);
 const pairs=(rows,label,col)=>rows.map(r=>[source(r,label),source(r,col)]);
 const percentages=(rows,label,col)=>pairs(rows,label,col).map(([k,v])=>[k,Number.isFinite(v)?100*v:null]);
 if(sheet===0 && start===1) return measureBars('대응 기준 이상인 시나리오',[['통제 전',g(0,'E6')],['팀 선택안 후',g(0,'H6')],['보완안 후',g(0,'K6')]],{unit:'건'});
 if(sheet===1){
   if(start===140)return detailFigure('최고 위험점수별 시나리오 분포',distribution());
   const rows=riskRows();
   if(start===51)return detailFigure('대응 대상 건수 변화',barPlot(['통제 전','선택안 후','보완안 후'],[{label:'대응 대상',values:['before','after','extra'].map(k=>rows.filter(v=>v[k]>=g(6,'C11')).length)}],{unit:'건'}));
   const before=start===1,key=before?'before':'after';
   const top=[...rows].sort((a,b)=>b[key]-a[key]||a.id.localeCompare(b.id)).slice(0,6);
   return measureBars((before?'통제 전':'선택안 후')+' 위험점수 상위 6건',top.map(v=>[v.id+' · '+v.threat,v[key]]),{unit:'점',max:15});
 }
 if(sheet===2){
   if(start===45||start===71)return detailFigure(start===45?'영역별 통제 후보와 채택':'ISMS 도메인별 적용 현황',domainChart());
   if(start===113){
     const chosen=controlRows.filter(r=>g(2,'E'+r));
     return measureBars('선택한 통제의 예상 비용', [['시간 비용','S'],['직접비','L']].map(([label,col])=>[label,chosen.reduce((total,r)=>total+g(2,col+r),0)]),{unit:'원'});
   }
   return measureBars('후보별 예상 비용 상위 5개',pairs(controlRows,'B','F').sort((a,b)=>b[1]-a[1]).slice(0,5),{unit:'원'});
 }
 if(sheet===3){
   if(start===1||start===51)return detailFigure('기준 7경기 · 초구 스트라이크율과 기록상 사사구율',scatterChart()+'<p class="sub">가로축 초구 스트라이크율(%) · 세로축 기록상 사사구율(%)</p>');
   if(start===29)return measureBars('구속과 훈련 지표의 상관계수 (r)',pairs(seq(44,48),'B','C'),{max:1,digits:3});
   if(start===68)return measureBars('볼카운트별 볼 비율',percentages(seq(70,81),'B','E'),{unit:'%',max:100,digits:1});
   if(start===86)return measureBars('현재 평가에 적용한 취약성 등급',pairs([96,97],'B','G'),{unit:'점',max:3});
   if(start===111)return measureBars('경기별 투구 수',seq(53,59).map(r=>[gameDate(g(3,'B'+r)),g(3,'G'+r)]),{unit:'구'});
   if(start===148)return measureBars('주간 측정 구속',seq(189,203).map(r=>[g(3,'C'+r),g(3,'E'+r)]),{unit:' km/h'});
   if(start===168)return detailFigure('주차별 구속 · 측정 기록과 비교용 가정',speedChart(true));
 }
 if(sheet===4){
   if(start===1)return measureBars('후속 3경기 합산 결과율', [['볼넷률',g(4,'C17')],['사사구율',g(4,'E17')]].map(([k,v])=>[k,Number.isFinite(v)?100*v:null]),{max:100,unit:'%',digits:1})+(followupCount()<3?'<p class="sub">세 경기를 모두 입력하면 결과율을 표시합니다.</p>':'');
   return measureBars('월별 통제 실제 비용',seq(23,46).filter(r=>Number.isFinite(g(4,'H'+r))).map(r=>[g(4,'B'+r),g(4,'H'+r)]),{unit:'원'});
 }
 if(sheet===5){
   if(start===50)return assetMatrix();
   if(start===101)return measureBars('자산별 위험 시나리오 수',seq(105,116).map(r=>[g(5,'D'+r),String(g(5,'I'+r)).split(',').length]),{unit:'건'});
   return measureBars('취약성 등급별 시나리오 수',[1,2,3].map(v=>['V = '+v,seq(13,43).filter(r=>g(5,'J'+r)===v).length]),{unit:'건'});
 }
 if(sheet===6){
   if(start===1)return measureBars('취약성 평가에 적용하는 비율 기준',percentages(seq(40,43),'B','C'),{unit:'%',max:100,digits:1});
   if(start===123)return detailFigure('도메인별 현재 수준과 목표',barPlot(seq(135,139).map(r=>String(g(6,'B'+r)).split(' ')[0]),['현재','개막 전','시즌 종료'].map((label,i)=>({label,values:seq(135,139).map(r=>g(6,'CDE'[i]+r))})),{max:5,unit:'단계'}));
   const diagram={56:['debut','선발 데뷔까지의 5단계'],91:['process','위험관리 절차'],148:['relations','위험 데이터 관계도']}[start];
   if(diagram)return detailFigure(diagram[1],`<div class="figure"><img loading="lazy" src="${assetPath(diagram[0]+'.png')}" alt="${diagram[1]}"></div>`);
 }
 return '';
}
