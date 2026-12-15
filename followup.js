'use strict';
const gameFields=[
  ['B','등판일'],['C','초구 스트라이크 (구)'],['D','초구 투구 수 (구)'],
  ['E','풀카운트 볼 (구)'],['F','풀카운트 투구 수 (구)'],['G','볼넷 (개)'],
  ['H','몸에 맞는 공 (개)'],['I','상대 타자 (명)']
];
const followupCount=()=>[12,13,14].filter(r=>model.get('4:J'+r)==='완료').length;
const excelEpoch=Date.UTC(1899,11,30);
const gameDate=value=>Number.isFinite(value)?new Date(excelEpoch+value*86400000).toISOString().slice(0,10):'';
const rateText=value=>Number.isFinite(value)?(value*100).toFixed(1)+'%':'—';
function withoutFollowup(){
 const controls=Object.entries(model.overrides).filter(([k])=>!isFollowupKey(k));
 return new RiskModel(BOOK,Object.fromEntries(controls));
}
function followupPanel(){
 const count=followupCount(),before=withoutFollowup();
 const entries=[12,13,14].map((r,i)=>{
   const complete=model.get('4:J'+r)==='완료';
   return `<div class="game-slot"><div><strong>평가 등판 ${i+1}</strong><small>${gameDate(model.get('4:B'+r))||'기록 대기'}</small></div><button class="smallbtn" data-game="${r}" aria-label="${i+1}경기 ${complete?'수정':'입력'}">${complete?'수정':'입력'}</button></div>`;
 }).join('');
 const comparison=[[96,61],[97,66]].map(([r,risk])=>`<tr><th scope="row">${esc(g(3,'B'+r))}</th><td>${rateText(before.get('3:E'+r))} → ${rateText(g(3,'E'+r))}</td><td>${before.get('3:G'+r)} → ${g(3,'G'+r)}</td><td>${before.get('1:N'+risk)} → ${g(1,'N'+risk)}</td></tr>`).join('');
 return `<section class="panel followup"><header><div><h2>내 후속 평가 등판</h2><p class="sub">세 경기의 날짜와 투구 기록을 저장하면 내 시뮬레이션의 R05·R10을 재평가합니다.</p></div><strong>${count} / 3경기</strong></header>
   <div class="game-slots">${entries}</div><div class="followup-status">${count===3?'세 경기 입력 완료 · 같은 통제 조합에서 기록 반영 전후를 비교합니다.':`앞으로 ${3-count}경기를 더 입력하면 재평가합니다. 현재는 기준 7경기의 지표를 사용합니다.`}</div>
   <div class="scroll"><table class="tidy wide"><thead><tr><th>재평가 항목</th><th>평가 비율 (전 → 후)</th><th>취약성 V</th><th>선택안 후 위험점수</th></tr></thead><tbody>${comparison}</tbody></table></div>
   <p class="sub">R05는 초구 스트라이크율을 기존 회귀식에 넣고, R10은 풀카운트 볼 비율로 등급을 정합니다. 풀카운트가 세 경기 합계 0구이면 R10은 기준 7경기의 비율을 사용합니다.</p>
   ${count===3?`<p class="followup-status">${esc(g(3,'C100'))} · ${esc(g(3,'C101'))}</p>`:''}
   <p class="sub"><a class="trace-link" href="#trace/R10">모의훈련 이행률과 위험 변화 보기 →</a></p><p class="sub">후속 볼넷률 <strong>${rateText(g(4,'C17'))}</strong> · 사사구율 <strong>${rateText(g(4,'E17'))}</strong> (세 경기 합산)</p>
   <div class="report-actions"><a href="#risks" class="textbtn">위험 평가 보기 →</a><button class="outline" data-action="export">결과표 다운로드 (.xlsx)</button></div>
 </section>`;
}
function openGame(row){
 if(![12,13,14].includes(row))return;
 const fields=gameFields.map(([col,label])=>{
   const v=model.get('4:'+col+row);
   const input=col==='B'?`type="date" min="1900-01-01" max="9999-12-31" value="${gameDate(v)}"`:`type="number" inputmode="numeric" min="${['D','I'].includes(col)?1:0}" step="1" value="${v??''}"`;
   return `<label class="field">${label}<input name="${col}" ${input} required></label>`;
 }).join('');
 modal('후속 평가 등판 '+(row-11),`<form id="gameForm" data-row="${row}"><p class="sub">해당 상황이 없으면 0을 입력하세요. 기록은 이 브라우저에만 저장됩니다.</p><div class="game-fields">${fields}<label class="field">등판 전 풀카운트 모의훈련 (선택)<select name="practice" class="agree-input"><option value="">기록 없음</option><option value="1" ${model.get('4:L'+row)===1?'selected':''}>실시</option><option value="0" ${model.get('4:L'+row)===0?'selected':''}>미실시</option></select></label><label class="field">포수와 사인·코스 합의 (선택)<select name="agreement" class="agree-input"><option value="">기록 없음</option><option value="1" ${model.get('4:K'+row)===1?'selected':''}>합의함</option><option value="0" ${model.get('4:K'+row)===0?'selected':''}>합의하지 않음</option></select></label></div><p class="form-error" role="alert"></p>
 <div class="report-actions"><button class="primary" type="submit">경기 저장</button>${model.get('4:B'+row)?`<button class="textbtn" type="button" data-remove-game="${row}">이 경기 기록 삭제</button>`:''}</div></form>`);
}
function saveGame(form){
 const row=Number(form.dataset.row),values={};
 for(const [col] of gameFields){
   const input=form.elements.namedItem(col);
   values[col]=col==='B'?(input.valueAsNumber-excelEpoch)/86400000:input.valueAsNumber;
 }
 const {C,D,E,F,G,H,I}=values;
 const error=Object.entries(values).some(([c,v])=>!model.accepts('4:'+c+row,v))?'날짜와 정수 입력값을 확인해 주세요.':
   C>D?'초구 스트라이크는 초구 투구 수보다 많을 수 없습니다.':
   E>F?'풀카운트 볼은 풀카운트 투구 수보다 많을 수 없습니다.':
   G+H>I?'볼넷과 몸에 맞는 공의 합은 상대 타자 수 이하여야 합니다.':'';
 if(error){form.querySelector('.form-error').textContent=error;return;}
 $('#dialog').close();
 const practice=form.elements.namedItem('practice').value;
 const agreed=form.elements.namedItem('agreement').value;
 change(()=>{if(practice==='')delete model.overrides['4:L'+row];else model.set('4:L'+row,Number(practice));
 if(agreed==='')delete model.overrides['4:K'+row];else model.set('4:K'+row,Number(agreed));
 for(const [col,v] of Object.entries(values))model.set('4:'+col+row,v);});
}
function removeGame(row){
 if(![12,13,14].includes(row))return;
 delete model.overrides['4:K'+row];delete model.overrides['4:L'+row];
 for(const [col] of gameFields)delete model.overrides['4:'+col+row];
 model.cache.clear();
}
