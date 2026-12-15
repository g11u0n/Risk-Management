'use strict';
const chartColors=['var(--chart-before)','var(--chart-selected)','var(--chart-third)'];
function barPlot(labels,series,{unit='',max=null,perc=false,showCounts=false}={}) {
  const width=540,height=188,left=42,right=14,top=22,bottom=33;
  const plotW=width-left-right,plotH=height-top-bottom;
  const highest=Math.max(1,...series.flatMap(s=>s.values));
  const cap=max??(Math.ceil(highest/4)*4);
  const stride=plotW/labels.length,barWidth=Math.min(28,stride*.72/series.length);
  const y=v=>height-bottom-v/cap*plotH;
  let marks='';
  for(let i=0;i<=4;i++) {
    const val=cap*i/4, yy=y(val);
    marks+=`<path d="M${left} ${yy}h${plotW}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${left-8}" y="${yy+4}" text-anchor="end">${perc?Math.round(val*100)+'%':Number(val.toFixed(1))}</text>`;
  }
  labels.forEach((label,i)=>{
    const mid=left+(i+.5)*stride;
    marks+=`<text x="${mid}" y="${height-8}" text-anchor="middle">${esc(label)}</text>`;
    series.forEach((ser,j)=>{
      const value=ser.values[i],xx=mid-series.length*barWidth/2+j*barWidth;
      marks+=`<rect x="${xx+1}" y="${y(value)}" width="${barWidth-2}" height="${Math.max(0,height-bottom-y(value))}" rx="2.5" fill="${chartColors[j]}"><title>${esc(label)} · ${esc(ser.label)} ${perc?(value*100).toFixed(1)+'%':value+unit}</title></rect>`;
      if(showCounts){
        marks+=`<text class="count-label" x="${xx+barWidth/2}" y="${y(value)-7}" text-anchor="middle">${value}</text>`;
      }
    });
  });
  return chartLegend(series.map(s=>s.label))+svgChart(marks,width,height,labels.map((l,i)=>l+' '+series.map(s=>s.label+' '+(perc?(s.values[i]*100).toFixed(1)+'%':s.values[i]+unit)).join(', ')).join('. '));
}
function svgChart(contents,w,h,alt){return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}">${contents}</svg>`;}
function chartLegend(labels){return '<div class="legend">'+labels.map((label,i)=>`<span><i class="swatch" style="--sw:${chartColors[i]}"></i>${esc(label)}</span>`).join('')+'</div>';}
function distribution(){
  const rs=seq(142,146);return barPlot(rs.map(r=>g(1,'B'+r)),['통제 전','선택안 후'].map((label,i)=>({label,values:rs.map(r=>g(1,(i?'F':'E')+r))})),{unit:'건',showCounts:true});
}
function speedChart(showScenario=false) {
  const rows=seq(189,203),names=showScenario?['훈련 기록','비교용 상승 지연 가정']:['훈련 기록'],ys=(showScenario?['E','F']:['E']).map(c=>rows.map(r=>g(3,c+r))),all=ys.flat().filter(Number.isFinite);
  const lo=Math.floor(Math.min(...all)/2)*2-2,hi=Math.ceil(Math.max(...all)/2)*2+2;
  const x=i=>40+i*480/14,y=v=>155-(v-lo)/(hi-lo)*132;let marks='';
  for(let v=lo;v<=hi;v+=2) marks+=`<path d="M40 ${y(v)}h480" stroke="var(--line)"/><text x="32" y="${y(v)+4}" text-anchor="end">${v}</text>`;
  marks+=`<path d="M${x(6.5)} 20V155" stroke="var(--ink,#262322)" stroke-width="1.4" stroke-dasharray="5 3"/><text x="${x(6.5)}" y="14" text-anchor="middle" font-weight="700">8주차 팀플 시작</text>`;
  ys.forEach((series,j)=>{
    const pts=series.map((v,i)=>x(i)+','+y(v)).join(' ');
    marks+=`<polyline points="${pts}" fill="none" stroke="${chartColors[j]}" stroke-width="3" ${j?'stroke-dasharray="6 4"':''}/>`;
    marks+=series.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${chartColors[j]}"><title>${i+1}주 · ${names[j]} ${v} km/h</title></circle>`).join('');
  });
  [0,3,6,7,10,14].forEach(i=>{marks+=`<text x="${x(i)}" y="177" text-anchor="middle">${i+1}주</text>`;});
  return chartLegend(names)+svgChart(marks,540,188,'1~7주차 개인 훈련, 8주차부터 팀 프로젝트. 8주차의 측정 구속은 101km/h입니다.');
}
function scatterChart(){
  const points=seq(53,59).map(r=>[g(3,'E'+r),g(3,'D'+r)]),x=v=>47+v/100*456,y=v=>152-v/100*132;
  let marks='';
  for(const t of [0,25,50,75,100])marks+=`<path d="M47 ${y(t)}h456" stroke="var(--line)"/><text x="38" y="${y(t)+4}" text-anchor="end">${t}</text><text x="${x(t)}" y="169" text-anchor="middle">${t}</text>`;
  const slope=g(3,'E63'),b=g(3,'F63'),x1=Math.min(...points.map(p=>p[0])),x2=Math.max(...points.map(p=>p[0]));
  marks+=`<line x1="${x(x1)}" x2="${x(x2)}" y1="${y(slope*x1+b)}" y2="${y(slope*x2+b)}" stroke="var(--chart-before)" stroke-width="2" stroke-dasharray="5 4"/>`;
  points.forEach(([xx,yy],i)=>{marks+=`<circle cx="${x(xx)}" cy="${y(yy)}" r="5.5" fill="var(--chart-selected)" stroke="white"><title>${i+1}경기 · 초구 스트라이크율 ${xx.toFixed(1)}%, 기록상 사사구율 ${yy.toFixed(1)}%</title></circle>`;});
  return svgChart(marks,540,178,'기준 7경기 초구 스트라이크율과 기록상 사사구율의 산점도');
}
