'use strict';
const assetPath=name=>window.siteFiles?.[name]||'./assets/'+name+'?v='+(name==='relations.png'?'d1185aced108':'crimson');
const routes=['overview','risks','controls','analysis','appearances','assets','guide','trace'];
const titles=BOOK.sheets.map(s=>s.name).concat('위험별 조회');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const fmt=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2});
const storeKey='ku-first-start-risk-2026-v1';
let stored={};
try {stored=JSON.parse(localStorage.getItem(storeKey)||'{}')||{};}catch{}
const model=new RiskModel(BOOK,stored);
const teamModel=new RiskModel(BOOK);
const viewModel=()=>active===0?teamModel:model;
const g=(s,a)=>viewModel().get(s+':'+a);
const base=(s,a)=>BOOK.cells[s+':'+a];
let active=0,filter='all',query='',riskPage=1,msgTimer;
const controlRows=seq(14,33);
const presets=[['default','엑셀 선택안'],['enhanced','보완 통제 추가'],['clear','모두 해제']];
function selection(mode,r){
 if(mode==='enhanced')return [15,17].includes(r)?1:g(2,'E'+r);
 return mode==='clear'?0:base(2,'E'+r);
}
function currentPreset(){return presets.find(([mode])=>controlRows.every(r=>g(2,'E'+r)===selection(mode,r)))?.[0]||'custom';}
function notify(s){const el=$('#notice');el.textContent=s;clearTimeout(msgTimer);msgTimer=setTimeout(()=>el.textContent='',2600);}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(model.overrides));return true;}catch{return false;}}
function change(mutator){
 const expanded=[...document.querySelectorAll('details.detailgroup[open]')].map(d=>d.dataset.lo);
 const y=window.scrollY,focused=document.activeElement,focusKey=focused?.dataset.toggle||focused?.dataset.preset;
 mutator();const saved=persist();render(false);
 for(const lo of expanded){const det=document.querySelector('details[data-lo="'+lo+'"]');if(det)det.open=true;}
 if(focusKey){const e=[...document.querySelectorAll('[data-toggle],[data-preset]')].find(el=>el.dataset.toggle===focusKey||el.dataset.preset===focusKey);e?.focus({preventScroll:true});}
 window.scrollTo({top:y,behavior:'instant'});if(!saved)notify('현재 창에 적용했습니다. 브라우저 저장소를 사용할 수 없습니다.');
}
function inputName(k) {
 const [s,a]=k.split(':'),[col,row]=grid.point(a);
 if(s==='6')return g(6,'B'+row);
 if(s==='3')return '지연 가정의 주당 최대 상승폭 (km/h)';
 if(a==='D116')return '시간당 비용 (원)';
 if(row>=128)return g(2,'D'+row)+' · '+g(2,grid.col(col)+'127');
 return g(2,'B'+row)+' · '+g(2,grid.col(col)+'13');
}
const hint='이 브라우저에 저장';
function presetButtons(){const curr=currentPreset();return '<div class="presets" aria-label="통제 조합">'+presets.map(([k,label])=>`<button class="preset ${curr===k?'active':''}" data-preset="${k}" aria-pressed="${curr===k}">${label}</button>`).join('')+'</div>';}
function doaSlider(){
 const d=g(6,'C11');
 return `<div class="control-unit"><div class="row"><label for="doa">대응 기준 점수 <span class="minor">(DoA)</span></label><output for="doa" id="doaValue">${d}점</output></div><input id="doa" type="range" min="1" max="15" step="1" value="${d}" aria-valuetext="${d}점"><div class="row minor"><span>1점</span><span>최고점이 기준 이상이면 대응</span><span>15점</span></div></div>`;
}
function card(label,value,unit,note,feature=false){return `<article class="card ${feature?'featured':''}"><div class="label">${label}</div><div class="metric">${fmt(value)}<small>${unit}</small></div><p>${note}</p></article>`;}
function overview(){
 const threshold=g(6,'C11');
 const costDiff=g(0,'M15')-g(0,'K15');
 const timeDiff=g(0,'M14')-g(0,'K14');
 return `<div class="hero">
   <div>
     <div class="season">KU리그 · 2027년 1학기</div>
     <h1>김동훈의 선발 데뷔 <span>위험관리</span></h1>
     <p>지난 7경기 기록을 바탕으로 선발 등판을 위협하는 31개 시나리오를 평가했습니다.</p>
   </div>
 </div>
 <section class="team-result" aria-labelledby="result-title">
   <header>
     <h2 id="result-title">우리 팀의 분석 결과</h2>
     <span class="sub">위험점수 <strong>${threshold}점 이상</strong>이면 대응 대상</span>
   </header>
   <div class="metrics" aria-label="대응 대상 건수와 팀 선택안 비용">
     ${card('통제 전',g(0,'E6'),'건','전체 31개 시나리오 중')}
     ${card('팀 선택안',g(0,'H6'),'건','어깨 통증 · 팔꿈치 피로',true)}
     ${card('보완안',g(0,'K6'),'건','통제 '+g(0,'M13')+'개 적용')}
     ${card('팀 선택안 예상 비용',g(0,'K15'),'원','통제 '+g(0,'K13')+'개 · '+fmt(g(0,'K14'))+'분')}
   </div>
   <div class="team-invite">
     <div>
       <p>팀 선택안에서 어깨 통증과 팔꿈치 피로는 각각 <strong>${g(0,'K18')}점</strong>입니다.</p>
       <p>후속 투수 인계와 이닝별 피로 기록을 추가하면 두 점수 모두 <b>${g(0,'M18')}점</b>으로 내려갑니다. ${fmt(costDiff)}원과 ${fmt(timeDiff)}분이 더 듭니다.</p>
     </div>
     <div class="trace-actions"><a class="primary" href="#controls">직접 시뮬레이션 해보기 <span aria-hidden="true">→</span></a><a class="trace-link" href="#trace/R10">위험별 조회 · 풀카운트 사례 보기 →</a></div>
   </div>
 </section>
 <div class="split team-charts">
   <section class="panel score-distribution">
     <header><div><h2>통제 전후 위험점수 분포</h2><p class="sub">점수 구간별 시나리오 수(건)</p></div></header>
     ${distribution()}
   </section>
   ${riskScoreChart(riskRows(),threshold)}
 </div>${sourceTables(0)}`;
}
function riskRows(){return seq(57,87).map(r=>({r,id:g(1,'B'+r),threat:g(1,'C'+r),asset:g(1,'D'+(r-44)),before:g(1,'M'+r),after:g(1,'N'+r),extra:g(1,'Q'+r),count:g(1,'P'+r)})).sort((a,b)=>b.after-a.after||b.before-a.before||a.id.localeCompare(b.id));}
function badge(t,warning){return `<span class="badge ${warning?'warn':''}">${esc(t)}</span>`;}
function pagehead(t,sub){return `<div class="pagehead"><h1>${esc(t)}</h1><p>${esc(sub)}</p></div>`;}
function riskScoreChart(rows,threshold) {
 const top=rows.slice(0,4);
 const scaleMax=Math.max(15,threshold,...rows.flatMap(row=>[row.before,row.after]));
 const position=score=>(100*score/scaleMax)+'%';
 const marks=top.map(row=>`
   <li class="risk-plot-row">
     <div class="risk-plot-name"><span class="code">${row.id}</span><span>${esc(row.threat)}</span></div>
     <div class="risk-track" aria-hidden="true" style="--before:${position(row.before)};--after:${position(row.after)}">
       <i class="score-span"></i><i class="score-before"></i><i class="score-after"></i>
     </div>
     <div class="risk-score-pair" aria-label="통제 전 ${row.before}점, 선택안 후 ${row.after}점"><span>${row.before}</span><span aria-hidden="true">→</span><strong class="${row.after>=threshold?'over-limit':''}">${row.after}</strong></div>
   </li>`).join('');
 return `<section class="panel risk-plot" style="--threshold:${position(threshold)}">
   <header><div><h2>잔여 위험 상위 ${top.length}건</h2><p class="sub">선택안 적용 후 점수가 높은 순서</p></div>
     <div class="score-key"><span><i class="key-before"></i>통제 전</span><span><i class="key-after"></i>선택안 후</span><span><i class="key-limit"></i>대응 기준 ${threshold}점</span></div></header>
   <ul class="risk-plot-list">${marks}</ul>
   <div class="risk-axis" aria-hidden="true"><span>0점</span><span>${scaleMax}점</span></div>
 </section>`;
}
function riskRegister(rows,threshold) {
 const term=query.trim().toLowerCase();
 const matched=rows.filter(row=>{
   const needsAction=row.after>=threshold;
   return (filter==='all'||(filter==='risk')===needsAction)&&
     [row.id,row.threat,row.asset].some(value=>String(value).toLowerCase().includes(term));
 });
 if(!matched.length) return `<div class="risk-empty">${term?'검색어와 일치하는 시나리오가 없습니다.':filter==='risk'?'현재 선택안에서 대응 기준에 해당하는 시나리오가 없습니다.':'현재 선택안에서 기준 미만인 시나리오가 없습니다.'}</div>`;
 const pageSize=7, pages=Math.ceil(matched.length/pageSize);
 riskPage=Math.min(riskPage,pages);
 const start=(riskPage-1)*pageSize,visible=matched.slice(start,start+pageSize);
 const items=visible.map(row=>{
   const warning=row.after>=threshold;
   return `<tr><th scope="row" class="scenario-cell"><span class="code">${row.id}</span><div><button type="button" class="scenario-name" data-risk-detail="${row.id}" aria-label="${row.id} ${esc(row.threat)} 점수 근거">${esc(row.threat)} <span aria-hidden="true">↗</span></button><small>${esc(row.asset)}</small></div></th>
     <td data-stage="통제 전">${row.before}</td><td data-stage="선택안 후" class="current-score ${warning?'over-limit':''}">${row.after}</td><td data-stage="보완안 후">${row.extra}</td>
     <td class="decision">${badge(warning?'대응 필요':'기준 미만',warning)}</td></tr>`;
 }).join('');
 return `<table class="risk-register"><caption class="sr">시나리오별 최고 위험점수와 선택안 판정</caption><thead><tr><th scope="col">위험 시나리오 · 자산</th><th scope="col">통제 전</th><th scope="col">선택안 후</th><th scope="col">보완안 후</th><th scope="col">선택안 판정</th></tr></thead><tbody>${items}</tbody></table>
   <div class="risk-paging"><span>${matched.length}건 중 ${start+1}–${start+visible.length}건</span>${pages>1?`<nav aria-label="시나리오 목록 페이지"><button class="smallbtn" data-risk-page="${riskPage-1}" ${riskPage===1?'disabled':''}>이전</button><span>${riskPage} / ${pages}</span><button class="smallbtn" data-risk-page="${riskPage+1}" ${riskPage===pages?'disabled':''}>다음</button></nav>`:''}</div>`;
}
function showRiskDetail(id) {
 const row=riskRows().find(value=>value.id===id);
 if(!row)return;
 const origin=row.r-44,threshold=g(6,'C11');
 const dimensions=[['신체','F','K','J'],['심리','G','L','K'],['환경','H','M','L']];
 const lines=dimensions.map(([name,asset,before,after])=>`<tr><th scope="row">${name}</th><td>${g(1,asset+origin)}</td><td>${g(1,before+origin)}</td><td><strong>${g(1,after+row.r)}</strong></td></tr>`).join('');
 modal(row.id+' · '+row.threat,`<p class="sub">평가 자산 · ${esc(row.asset)}</p>
   <a class="trace-link" href="#trace/${row.id}">이 위험의 통제와 KPI 조회 →</a><div class="risk-detail-result"><div><span>선택안 후 최고점</span><strong>${row.after}<small>점</small></strong></div><div>${badge(row.after>=threshold?'대응 필요':'기준 미만',row.after>=threshold)}<small>대응 기준 ${threshold}점</small></div></div>
   <h3 class="risk-detail-title">특성별 위험점수</h3><p class="sub">각 특성의 자산 점수에 위협 빈도(T)와 취약성(V)을 더합니다.</p>
   <table class="risk-evidence"><thead><tr><th>특성</th><th>자산 점수</th><th>통제 전</th><th>선택안 후</th></tr></thead><tbody>${lines}</tbody></table>
   <div class="risk-factors"><span>위협 빈도(T) <strong>${g(1,'D'+row.r)} → ${g(1,'H'+row.r)}</strong></span><span>취약성(V) <strong>${g(1,'E'+row.r)} → ${g(1,'I'+row.r)}</strong></span></div>`);
}
function risks(){
 const rows=riskRows(),threshold=g(6,'C11');
 const count=key=>rows.filter(row=>row[key]>=threshold).length;
 const filters=[['all','전체',rows.length],['risk','대응 필요',count('after')],['below','기준 미만',rows.length-count('after')]];
 return pagehead('위험 평가',`신체·심리·환경 중 최고점이 ${threshold}점 이상이면 대응이 필요합니다.`)+
 `<div class="risk-overview">
     <section class="risk-summary"><h2>선택안 후 대응 필요</h2><div class="risk-count"><strong>${count('after')}</strong>건 <span>/ 전체 ${rows.length}건</span></div>
       <dl><div><dt>통제 전</dt><dd>${count('before')}건</dd></div><div><dt>보완안 후</dt><dd>${count('extra')}건</dd></div></dl><a href="#controls">통제 계획 보기 <span aria-hidden="true">→</span></a>
     </section>${riskScoreChart(rows,threshold)}
   </div>
   <section class="panel risk-list"><header><div><h2>시나리오별 평가</h2><p class="sub">시나리오명을 누르면 특성별 점수 근거를 볼 수 있습니다.</p></div></header>
     <div class="risk-tools"><div class="risk-filters" role="group" aria-label="선택안 판정 필터">${filters.map(([key,label,total])=>`<button type="button" class="chip" data-filter="${key}" aria-label="${label}" aria-pressed="${filter===key}">${label}<span>${total}</span></button>`).join('')}</div>
     <input id="riskSearch" class="searchbox" type="search" placeholder="위험 ID · 시나리오 · 자산 검색" aria-label="시나리오 검색" value="${esc(query)}"></div>
     <div id="riskResults">${riskRegister(rows,threshold)}</div><div class="report-actions"><button class="outline" data-action="export">결과표 다운로드 (.xlsx)</button></div></section>${sourceTables(1)}`;
}
function domainChart(){
 const rows=seq(47,51),cap=Math.max(1,...rows.map(r=>g(2,'I'+r)));
 return chartLegend(['후보 수','채택 수'])+rows.map(r=>{
   const a=g(2,'I'+r),b=g(2,'J'+r);
   return `<div class="domain"><span>${esc(g(2,'H'+r))}</span><div class="bars"><i class="bar" style="width:${100*a/cap}%;background:${chartColors[0]}"></i><i class="bar" style="width:${100*b/cap}%;background:${chartColors[1]}"></i></div><small>${a} / ${b}개</small></div>`;
 }).join('');
}
function controls(){
 return pagehead('내 통제 시뮬레이션','20개 후보 중 적용할 통제를 선택하세요. 변경 사항은 이 브라우저에 저장됩니다.')+
 `<div class="metrics">${card('내 선택안 후 대응 대상',g(0,'K17'),'건','팀 선택안 '+teamModel.get('0:K17')+'건',true)}${card('예상 총비용',g(0,'K15'),'원','팀 선택안 '+fmt(teamModel.get('0:K15'))+'원')}${card('투입 시간',g(0,'K14'),'분','팀 선택안 '+teamModel.get('0:K14')+'분')}${card('채택한 통제',g(0,'K13'),'개','전체 후보 20개')}</div><div class="report-actions"><button class="primary" data-action="export">결과표 다운로드 (.xlsx)</button><a href="#risks" class="textbtn">31개 위험점수 보기 →</a><button class="textbtn" data-action="reset">가정 초기화</button></div>`+
 `<div class="split"><article class="panel"><header><h2>통제 조합과 대응 기준</h2><span class="meta">${hint}</span></header>${presetButtons()}${doaSlider()}<a href="#appearances" class="textbtn">후속 등판 입력·재평가 →</a></article><article class="panel"><header><h2>영역별 통제 후보와 채택</h2></header>${domainChart()}</article></div>
 <div class="sectionhead control-totals">
   <h2>통제 후보</h2>
   <div aria-live="polite" aria-atomic="true">
     <span>채택 <strong>${g(0,'K13')}개</strong></span>
     <span>${fmt(g(0,'K14'))}분</span>
     <span>${fmt(g(0,'K15'))}원</span>
     <a href="#risks">대응 대상 ${g(0,'K17')}건 <span aria-hidden="true">→</span></a>
   </div>
 </div>
 <div class="panel scroll control-list"><table aria-label="통제 후보별 채택 여부와 예상 비용" class="tidy wide"><thead><tr><th>채택</th><th>통제 코드</th><th>조치와 측정 지표</th><th class="num">시간</th><th class="num">예상 비용</th><th>가정</th></tr></thead><tbody>${controlRows.map(r=>{
  const on=Boolean(g(2,'E'+r)),id=g(2,'B'+r);
  return `<tr><td><button role="switch" aria-label="${esc(id)} 채택" aria-checked="${on}" class="toggle" data-toggle="${r}"><i></i></button></td><td class="code">${id}</td><td><strong>${esc(g(2,'D'+r))}</strong><span class="minor">${esc(g(2,'G'+r))}</span></td><td class="num">${fmt(g(2,'K'+r))}분</td><td class="num">${fmt(g(2,'F'+r))}원</td><td><button class="smallbtn" data-control="${r}" aria-label="${esc(id)} 가정 조정">조정</button></td></tr>`;
 }).join('')}</tbody></table></div>${sourceTables(2)}`;
}
function analysis(){
 const pct=n=>(100*n).toFixed(1)+'%';
 return pagehead('경기·훈련 분석','기준 7경기의 제구 지표와 주간 훈련 기록으로 위험 근거를 확인합니다. 상관관계는 훈련 점검에 참고하고 초구와 풀카운트 기록으로 취약성을 정합니다.')+
 `<div class="split"><article class="panel"><header><div><h2>초구 스트라이크율과 사사구율</h2><p class="sub">가로축 초구 스트라이크율(%) · 세로축 기록상 사사구율(%)</p></div></header>${scatterChart()}<div class="row minor"><span>상관계수 r = ${g(3,'C23').toFixed(3)}</span><span>R² = ${g(3,'D23').toFixed(3)} · 기준 7경기</span></div></article>
 <article class="panel"><header><div><h2>볼카운트별 볼 비율</h2><p class="sub">해당 카운트에서 던진 공 중 볼이 차지한 비율</p></div></header>${barPlot(seq(23,25).map(r=>g(3,'G'+r)),[{label:'기준 7경기',values:seq(23,25).map(r=>g(3,'H'+r))}],{max:1,perc:true})}</article></div>
 <div class="split"><article class="panel"><header><div><h2>주차별 평균 구속</h2><p class="sub">단위 km/h · 9월부터 개인 훈련을 계속했고 8주차에 팀 프로젝트를 시작했습니다.</p></div></header>${speedChart()}<p class="sub">1~7주 평균 ${g(3,'J192').toFixed(1)} → 8~15주 평균 ${g(3,'J193').toFixed(1)} km/h. 시기별 차이로 통제 효과를 단정할 수 없습니다.</p><button class="textbtn" data-edit="3:J189">상세 표의 지연 가정 상승폭 ${g(3,'J189')} km/h 조정 →</button></article><article class="panel"><header><h2>측정값과 위험 등급</h2></header><table class="tidy"><thead><tr><th>시나리오</th><th>평가 비율</th><th>취약성 V</th></tr></thead><tbody>${[96,97].map(r=>`<tr><td>${esc(g(3,'B'+r))}</td><td>${pct(g(3,'E'+r))}</td><td>${g(3,'G'+r)}점</td></tr>`).join('')}</tbody></table><p class="sub compactgap">초구율을 7경기 회귀식에 넣은 예상 BB%는 <b>${pct(g(3,'F96'))}</b>입니다. R10은 3볼 전체 중 풀카운트에서 던진 공만으로 평가합니다.</p></article></div>${sourceTables(3)}`;
}
function appearances(){
 const rows=seq(53,59);
 return pagehead('등판 기록','기준 7경기는 팀이 분석한 과거 기록입니다. 후속 경기 입력은 개인 시뮬레이션에 반영됩니다.')+followupPanel()+
 `<article class="panel"><header><h2>기준 7경기 투구 기록</h2>${badge('읽기 전용',false)}</header><div class="scroll"><table class="tidy wide"><thead><tr><th>경기일</th><th class="num">투구 수</th><th class="num">스트라이크율</th><th class="num">초구 스트라이크율</th><th class="num">기록상 사사구율</th><th class="num">탈삼진율</th><th class="num">직구 구속</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${displayValue('3:B'+r)}</td><td class="num">${g(3,'G'+r)}구</td><td class="num">${g(3,'C'+r).toFixed(1)}%</td><td class="num">${g(3,'E'+r).toFixed(1)}%</td><td class="num">${g(3,'D'+r).toFixed(1)}%</td><td class="num">${g(3,grid.col(r-50)+'119')}%</td><td class="num">${g(3,'F'+r)} km/h</td></tr>`).join('')}</tbody></table></div></article>
 ${sourceTables(4)}`;
}
function assets(){return pagehead('자산과 위협','선발 데뷔에 필요한 자산 12개와 이를 위협하는 시나리오 31개의 평가 근거입니다.')+`<article class="panel"><header><h2>자산별 위험 시나리오</h2></header><div class="scroll"><table class="tidy wide"><thead><tr><th>자산</th><th>위험 시나리오</th><th>위험 ID</th></tr></thead><tbody>${seq(105,116).map(r=>`<tr><td><strong>${esc(g(5,'D'+r))}</strong></td><td>${esc(g(5,'E'+r))}</td><td class="code">${esc(g(5,'I'+r))}</td></tr>`).join('')}</tbody></table></div></article>${sourceTables(5)}`;}
function guide(){
 const images=[['process','위험관리 절차','대응 기준과 통제 적용 후 잔여 위험에 따라 처리 전략을 재검토합니다.'],['debut','선발 데뷔까지의 5단계','겨울 투구 준비부터 경기 당일 첫 타자를 상대하기까지입니다.'],['relations','위험 데이터 관계도 · 팀 기본안','R10은 12점으로 대응 대상입니다. 모의훈련을 선택하면 예상 잔여 위험은 11점으로 수용 범위에 들어옵니다. 후속 3경기의 기록으로 다시 평가합니다.']];
 return pagehead('운영 기준','대응 기준과 취약성 등급, 적용 범위, 위험관리 절차, 도메인별 성숙도와 데이터 모델을 확인하세요.')+
 `<a class="trace-link" href="#trace/R10">위험별 DoA 판정과 통제·KPI 조회 →</a><article class="panel"><h2>시뮬레이션 기준값</h2><div class="toolbar">${['6:C11','6:C40','6:C41','6:C42','6:C43','2:D116'].map(k=>`<button class="smallbtn" data-edit="${k}">${esc(inputName(k))} · ${esc(displayValue(k))}</button>`).join('')}</div></article><div class="stack compactgap">${images.map(([id,t,sub])=>`<article class="panel"><header><h2>${t}</h2><a class="textbtn" target="_blank" rel="noopener" href="${assetPath(id+'.png')}">크게 보기 ↗</a></header><figure class="figure"><img loading="lazy" src="${assetPath(id+'.png')}" alt="${id==='relations'?'R10 위험 평가와 DoA 판정. 11점 이하는 수용 후 매월 재평가하고, 12점 이상은 통제 선택 후 잔여 위험을 다시 판정합니다.':t}"><figcaption>${sub}</figcaption></figure></article>`).join('')}</div>${sourceTables(6)}`;
}
function render(syncHash=true){
 if(syncHash && $('#dialog').open)$('#dialog').close();
 const parts=location.hash.slice(1).split('/'),chosen=routes.indexOf(parts[0]),old=active;
 active=chosen<0?0:chosen;if(old!==active){filter='all';query='';riskPage=1;}
 $('#tabs').innerHTML=titles.map((t,i)=>`<a href="#${routes[i]}" ${i===active?'aria-current="page"':''}>${esc(t)}</a>`).join('');
 $('#main').innerHTML=[overview,risks,controls,analysis,appearances,assets,guide,traceRisk][active]();
 document.title=titles[active]+' · 김동훈의 선발 데뷔 위험관리';
 if(syncHash){
   if(parts[1]&&/^\d+$/.test(parts[1])){
     const n=Number(parts[1]),det=[...document.querySelectorAll('details.detailgroup')].find(d=>+d.dataset.lo<=n&&n<=+d.dataset.hi);
     if(det){openGroup(det);det.open=true;const raw=det.querySelector('.source-rows');if(raw)raw.open=true;requestAnimationFrame(()=>(det.querySelector('[data-cellrow="'+n+'"]')||det).scrollIntoView({block:'start'}));}
   }else{window.scrollTo({top:0,behavior:'instant'});}
 }
}
function openGroup(d){
 const body=d.querySelector('.groupbody');
 if(body.childElementCount)return;
 const sheet=+d.dataset.sheet,lo=+d.dataset.lo,hi=+d.dataset.hi,chart=archiveChart(sheet,lo);
 body.innerHTML=chart?chart+`<details class="source-rows"><summary>원문 표와 수식 보기</summary>${rawSection(sheet,lo,hi)}</details>`:rawSection(sheet,lo,hi);
}
document.addEventListener('toggle',e=>{if(e.target.matches('details.detailgroup')&&e.target.open)openGroup(e.target);},true);
window.addEventListener('hashchange',()=>render(true));
function modal(title,body){
 $('#dialogTitle').textContent=title;$('#dialogBody').innerHTML=body;
 $('#dialog').showModal();
}
function editForm(keys,title){
 const valid=keys.filter(k=>BOOK.editable[k]);if(!valid.length)return;
 const fields=valid.map(k=>{
   const [min,max,step,kind]=BOOK.editable[k],scale=kind==='percent'?100:1,value=model.get(k)*scale;
   return `<label class="field">${esc(inputName(k))}${kind==='percent'?' (%)':''}<input type="number" required data-key="${k}" min="${min*scale}" max="${max*scale}" step="${step*scale}" value="${Number(value.toFixed(6))}"></label>`;
 }).join('');
 modal(title,`<form id="editForm">${fields}<p class="sub" id="formError" role="alert"></p><div class="row compactgap"><span class="minor">${hint}</span><button type="submit" class="primary">가정 적용</button></div></form>`);
}
document.addEventListener('submit',e=>{
 if(e.target.id==='gameForm'){e.preventDefault();saveGame(e.target);return;}
 if(e.target.id!=='editForm')return;e.preventDefault();
 const updates=[...e.target.querySelectorAll('[data-key]')].map(el=>[el.dataset.key,el.valueAsNumber/(BOOK.editable[el.dataset.key][3]==='percent'?100:1)]);
 if(updates.some(([k,v])=>!model.accepts(k,v))){$('#formError').textContent='허용된 범위의 숫자를 입력해 주세요.';return;}
 const prospective=k=>updates.find(([n])=>n===k)?.[1]??model.get(k);
 if(prospective('6:C40')>=prospective('6:C41')||prospective('6:C42')>=prospective('6:C43')){$('#formError').textContent='낮은 등급의 기준은 다음 등급의 기준보다 작아야 합니다.';return;}
 $('#dialog').close();change(()=>updates.forEach(([k,v])=>model.set(k,v)));notify('가정을 적용했습니다.');
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.close')){$('#dialog').close();return;}
 if(b.dataset.action==='export'){downloadResults();return;}
 if(b.dataset.game){openGame(Number(b.dataset.game));return;}
 if(b.dataset.removeGame){const r=Number(b.dataset.removeGame);$('#dialog').close();modal('평가 등판 '+(r-11)+' 기록을 삭제할까요?',`<p>삭제 후 남은 경기 수에 맞춰 다시 평가합니다.</p><div class="report-actions"><button class="outline" data-action="cancel">취소</button><button class="primary" data-confirm-remove="${r}">기록 삭제</button></div>`);return;}
 if(b.dataset.confirmRemove){$('#dialog').close();change(()=>removeGame(Number(b.dataset.confirmRemove)));return;}
 if(b.dataset.action==='reset'){
   if(!Object.keys(model.overrides).some(k=>!isFollowupKey(k))){notify('현재 엑셀 기본값과 같습니다.');return;}
   modal('가정을 초기화할까요?','<p>저장한 통제 조합과 비용·기준 가정을 엑셀 기본값으로 되돌립니다.</p><div class="toolbar"><button class="outline" data-action="cancel">취소</button><button class="primary" data-action="confirm-reset">기본값으로 초기화</button></div>');return;
 }
 if(b.dataset.action==='cancel'){$('#dialog').close();return;}
 if(b.dataset.action==='confirm-reset'){$('#dialog').close();change(()=>{for(const k of Object.keys(model.overrides))if(!isFollowupKey(k))delete model.overrides[k];model.cache.clear();});notify('통제와 기준 가정을 초기화했습니다.');return;}
 if(b.dataset.preset){change(()=>controlRows.forEach(r=>model.set('2:E'+r,selection(b.dataset.preset,r))));notify('통제 조합을 적용했습니다.');return;}
 if(b.dataset.toggle){const k='2:E'+b.dataset.toggle;change(()=>model.set(k,1-model.get(k)));return;}
 if(b.dataset.riskDetail){showRiskDetail(b.dataset.riskDetail);return;}
 if(b.dataset.filter){
   filter=b.dataset.filter;riskPage=1;
   for(const chip of document.querySelectorAll('[data-filter]'))chip.setAttribute('aria-pressed',String(chip===b));
   $('#riskResults').innerHTML=riskRegister(riskRows(),g(6,'C11'));return;
 }
 if(b.dataset.riskPage){
   riskPage=Number(b.dataset.riskPage);
   $('#riskResults').innerHTML=riskRegister(riskRows(),g(6,'C11'));
   $('#riskResults .scenario-name')?.focus();return;
 }
 if(b.dataset.control){const r=b.dataset.control;editForm(['2:K'+r,'2:N'+r,'2:O'+r],g(2,'B'+r)+' 통제 가정');return;}
 if(b.dataset.edit){
   const k=b.dataset.edit;
   if(BOOK.editable[k]?.[3]==='toggle'){change(()=>model.set(k,1-model.get(k)));return;}
   editForm([k],'시뮬레이션 가정 조정');
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='doa'){$('#doaValue').textContent=e.target.value+'점';e.target.setAttribute('aria-valuetext',e.target.value+'점');}
 if(e.target.id==='riskSearch'){query=e.target.value;riskPage=1;$('#riskResults').innerHTML=riskRegister(riskRows(),g(6,'C11'));}
});
document.addEventListener('change',e=>{if(e.target.id==='doa'){const v=e.target.valueAsNumber;change(()=>model.set('6:C11',v));$('#doa')?.focus({preventScroll:true});}});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
render();
