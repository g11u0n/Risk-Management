'use strict';
function traceRisk(){
 const rows=riskRows().sort((a,b)=>a.id.localeCompare(b.id));
 const requested=location.hash.split('/')[1];
 const i=Math.max(0,rows.findIndex(r=>r.id===(requested||'R10')));
 const row=rows[i],origin=row.r-44,threshold=g(6,'C11');
 const choices=controlRows.filter(r=>g(2,'C'+r)===row.id);
 const on=choices.filter(r=>g(2,'E'+r)===1);
 const total=c=>on.reduce((sum,r)=>sum+g(2,c+r),0);
 const options=rows.map(r=>`<option value="${r.id}" ${r===row?'selected':''}>${r.id}　${esc(r.threat)}</option>`).join('');
 const points=['F','G','H'].map(c=>g(1,c+origin));
 const assetMax=Math.max(...points.filter(Number.isFinite));
 const highest=points.map((n,j)=>n===assetMax?['신체','심리','환경'][j]:'').filter(Boolean).join('·');
 const cost=total('F'),reduction=row.before-row.after;
 const beforeDecision=row.before>=threshold?'대응 필요':'수용';
 const assessment=row.after>=threshold?(on.length?'추가 대응 필요':'대응 필요'):'수용 · 매월 재평가';
 const riskId=row.id;
 const pick=n=>'#trace/'+rows[(i+n+rows.length)%rows.length].id;
 return `<section class="tr-view">
   <header class="tr-title"><div><h1>위험별 조회</h1><p>내 시뮬레이션에서 자산, 통제, 비용과 성과를 함께 확인합니다.</p></div>
   <div class="tr-picker"><a aria-label="이전 위험" href="${pick(-1)}">‹</a><select id="riskPicker" aria-label="위험 시나리오 선택">${options}</select><a aria-label="다음 위험" href="${pick(1)}">›</a></div></header>
   <section class="panel tr-summary" aria-live="polite">
    <div><div class="tr-eyebrow">${riskId}　${esc(row.asset)}</div><h2>${esc(row.threat)}</h2><p>취약성　${esc(g(5,'I'+origin))}</p>
     <div class="tr-dimensions">${points.map((n,j)=>`<span>${['신체 P','심리 M','환경 E'][j]} <b>${Number.isFinite(n)?n+'점':'해당 없음'}</b></span>`).join('')}</div>
    </div>
    <div class="tr-score">
     <span>DoA 판정　·　${threshold}점 이상 대응</span>
     <div><strong>${row.before}점</strong>${badge('통제 전 · '+beforeDecision,row.before>=threshold)}</div>
     <div><strong><em>${row.after}점</em></strong>${badge('선택안 후 · '+assessment,row.after>=threshold)}</div>
     <small>${highest} ${assetMax} + 빈도 ${g(1,'D'+row.r)} + 취약성 ${g(1,'E'+row.r)} = ${row.before}점</small>
    </div>
   </section>
   <article class="panel tr-candidates">
    <header><h2>통제 후보와 성과 지표</h2><a href="#controls" class="trace-link">전체 통제 계획 보기 →</a></header>
    ${choices.length?`<div class="tr-total" aria-live="polite"><span>채택 <b>${on.length} / ${choices.length}개</b></span><span>예상 시간 <b>${fmt(total('K'))}분</b></span><span>예상 비용 <b>${fmt(cost)}원</b></span><span>예상 감소폭 <b>${reduction}점</b></span><span>1만 원당 감소폭 <b>${cost?(reduction*10000/cost).toFixed(2)+'점':'산정 보류'}</b></span></div>
     ${choices.map(traceControl).join('')}<p class="tr-caption">스위치를 바꾸면 내 통제 계획과 예상 위험 점수에 바로 반영됩니다. 팀 분석 결과는 유지됩니다.</p>`:
    `<p class="tr-empty">이 위험에 등록된 통제 후보가 없습니다. ${row.before>=threshold?'현재 대응 기준에 해당하므로 새 통제 검토가 필요합니다.':'매월 다시 평가합니다.'}</p>`}
   </article>
   ${traceMeasurement(row)}
   <footer class="report-actions"><a class="outline" href="#risks">위험 평가 전체 보기</a><a class="outline" href="#guide/148">위험 데이터 모델</a><button class="primary" data-action="export">결과표 다운로드 (.xlsx)</button></footer></section>`;
}
function traceControl(r){
 const t=col=>g(2,col+r),id=t('B'),adopted=t('E')===1;
 const domain=seq(135,139).find(i=>String(g(6,'B'+i)).split(' ')[0]===t('R'));
 const costText=fmt(t('K'))+'분 · 시간 비용 '+fmt(t('S'))+'원 + 직접비 '+fmt(t('L'))+'원';
 return `<section class="tr-option">
  <div class="tr-pick"><button type="button" role="switch" aria-label="${id} 채택" aria-checked="${adopted}" class="toggle" data-toggle="${r}"><i></i></button>
  <span class="code">${id}</span></div>
  <div class="tr-detail"><h3>${esc(t('D'))}</h3><p><b>KPI</b>　${esc(t('G'))}</p>
  <p>담당　${esc(t('P'))}　/　증빙　${esc(t('Q'))}</p>
  <p>${domain?esc(g(6,'B'+domain))+' 통제　/　성숙도 추정 '+g(6,'C'+domain)+'단계':'영역 미지정'}</p></div>
  <div class="tr-expense"><strong>${fmt(t('F'))}원</strong><p>${costText}</p><p>예상 감소량　빈도 ${t('N')}점 · 취약성 ${t('O')}점</p></div>
 </section>`;
}
function traceMeasurement(row){
 const play=row.id==='R10',index=play?97:96;
 if(!play&&row.id!=='R05')return '';
 const qty=followupCount(),val=col=>g(3,col+index),rate=val('D');
 const practice=seq(12,14).filter(r=>g(4,'J'+r)==='완료').map(r=>g(4,'L'+r)).filter(Number.isFinite);
 const done=practice.reduce((sum,n)=>sum+n,0);
 const agreements=seq(12,14).filter(r=>g(4,'J'+r)==='완료').map(r=>g(4,'K'+r)).filter(Number.isFinite);
 const yes=agreements.reduce((sum,n)=>sum+n,0);
 const label=play?'풀카운트 볼 비율':'초구 스트라이크율';
 const target=play?g(6,'C43'):g(3,'C99');
 const measured=Number.isFinite(rate);
 const status=measured?(Number.isFinite(target)?((play?rate<target:rate>=target)?'목표 달성':'목표 미달'):'목표 산정 보류'):qty===3?'해당 투구가 없어 기준 유지':'후속 '+(3-qty)+'경기 대기';
 return `<article class="panel tr-measure">
  <header><h2>후속 3경기 재평가</h2><a class="trace-link" href="#appearances">등판 기록 입력 →</a></header>
  <div class="tr-total"><span>기준 7경기 ${label} <b>${rateText(val('C'))}</b></span><span>후속 ${qty}경기 <b>${rateText(rate)}</b>　${status}</span>
  <span>현재 취약성 <b>${val('G')}점</b></span>
  ${play?`<span>모의훈련 이행률 <b>${practice.length===3?rateText(done/3)+' ('+done+'/3경기)':'기록 '+practice.length+'/3경기'}</b></span><span>사전 합의율 <b>${agreements.length===3?rateText(yes/3)+' ('+yes+'/3경기)':'기록 '+agreements.length+'/3경기'}</b></span>`:''}</div>
  <p class="tr-caption">${play?'기본안은 모의훈련, 대안은 포수와의 사전 합의입니다. 두 조치의 실시 여부를 각각 기록합니다. 취약성은 풀카운트 볼 비율로 다시 매깁니다.':'초구 스트라이크율을 7경기 회귀식에 대입해 취약성을 다시 매깁니다.'} 재평가 후 선택안의 효과는 새 점수에서 추가로 줄어들 것으로 예상한 값입니다.</p></article>`;
}
document.addEventListener('change',e=>{if(e.target.id==='riskPicker')location.hash='trace/'+e.target.value;});
