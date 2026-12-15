'use strict';
function simulationSheets(){
 const read=(s,a)=>model.get(s+':'+a),baseline=(s,a)=>teamModel.get(s+':'+a);
 const summary=[['비교 항목','우리 팀 분석','내 시뮬레이션'],['대응 기준 (점)',baseline(6,'C11'),read(6,'C11')]];
 for(const [label,r] of [['채택 통제 (개)',13],['예상 시간 (분)',14],['예상 비용 (원)',15],['통제 전 대응 대상 (건)',16],['선택안 후 대응 대상 (건)',17]]){
   summary.push([label,baseline(0,'K'+r),read(0,'K'+r)]);
 }
 summary.push(['보완안 후 대응 대상 (건)',baseline(0,'M17'),read(0,'M17')],['후속 경기 완료 수',0,followupCount()]);
 const risks=[['위험 ID','시나리오','자산','팀 선택안 후 (점)','내 통제 전 (점)','내 선택안 후 (점)','내 보완안 후 (점)','대응 기준 (점)','내 선택안 판정']];
 for(const row of riskRows()){
   risks.push([row.id,row.threat,row.asset,baseline(1,'N'+row.r),row.before,row.after,row.extra,read(6,'C11'),row.after>=read(6,'C11')?'대응 필요':'기준 미만']);
 }
 const controls=[['코드','통제 항목','팀 채택','내 채택','투입 시간 (분)','직접비 (원)','시간 비용 (원)','예상 비용 (원)','빈도 감소','취약성 감소','영역','성과 지표 및 목표','담당','증빙']];
 for(const r of controlRows){
   controls.push([read(2,'B'+r),read(2,'D'+r),baseline(2,'E'+r)?'채택':'미채택',read(2,'E'+r)?'채택':'미채택',
     ...['K','L','S','F','N','O','R','G','P','Q'].map(col=>read(2,col+r))]);
 }
 const games=[['평가 등판',...gameFields.map(([,label])=>label),'상태','포수와 사전 합의','풀카운트 모의훈련']];
 for(const r of [12,13,14]){
   games.push([r-11,gameDate(read(4,'B'+r)),...gameFields.slice(1).map(([col])=>read(4,col+r)),read(4,'J'+r)||'대기', ['미합의','합의'][read(4,'K'+r)]||'미기록',['미실시','실시'][read(4,'L'+r)]||'미기록']);
 }
 const before=withoutFollowup();
 const grades=[['항목','기록 반영 전 (%)','현재 평가 비율 (%)','반영 전 V','현재 V','반영 전 선택안 점수','현재 선택안 점수','평가 근거']];
 for(const [r,risk] of [[96,61],[97,66]]){
   grades.push([read(3,'B'+r),before.get('3:E'+r)*100,read(3,'E'+r)*100,before.get('3:G'+r),read(3,'G'+r),before.get('1:N'+risk),read(1,'N'+risk),read(3,'C'+(r+4))]);
 }
 const assumptions=[['가정 또는 지표','값','단위'],['시간 단가',read(2,'D116'),'원/시간'],['지연 가정 주당 최대 구속 상승폭',read(3,'J189'),'km/h']];
 for(const r of seq(40,43))assumptions.push([read(6,'B'+r),read(6,'C'+r)*100,'%']);
 for(const [label,cell] of [['후속 3경기 볼넷률','C17'],['후속 3경기 사사구율','E17']]){
   const v=read(4,cell);assumptions.push([label,Number.isFinite(v)?v*100:'3경기 완료 후 집계','%']);
 }
 return [
   ['결과 요약',summary,[34,24,25]],['위험 평가',risks,[13,48,29,19,18,19,19,17,18]],
   ['통제 선택',controls,[14,48,13,13,18,17,17,17,14,14,13,57,25,38]],['후속 등판',games,[14,18,22,19,20,22,14,20,18,14,24,24]],
   ['등판 재평가',grades,[33,23,24,14,14,23,23,53]],['계산 가정',assumptions,[42,27,16]]
 ];
}
// A stored ZIP is sufficient for these small, standalone OOXML tables.
function zipWorkbook(files){
 const encode=new TextEncoder(), parts=[], directory=[];
 let offset=0, directorySize=0;
 const crcTable=Uint32Array.from({length:256},(_,i)=>{
   let v=i;for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0);return v>>>0;
 });
 function header(size,fields){
   const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
   for(const [pos,value,length] of fields)length===4?view.setUint32(pos,value,true):view.setUint16(pos,value,true);
   return bytes;
 }
 for(const [path,xml] of files){
   const name=encode.encode(path),data=encode.encode(xml),size=data.length;
   let crc=0xffffffff;for(const v of data)crc=(crc>>>8)^crcTable[(crc^v)&255];crc=(crc^0xffffffff)>>>0;
   const local=header(30,[[0,0x04034b50,4],[4,20],[12,33],[14,crc,4],[18,size,4],[22,size,4],[26,name.length]]);
   const central=header(46,[[0,0x02014b50,4],[4,20],[6,20],[14,33],[16,crc,4],[20,size,4],[24,size,4],[28,name.length],[42,offset,4]]);
   parts.push(local,name,data);directory.push(central,name);
   offset+=local.length+name.length+size;directorySize+=central.length+name.length;
 }
 const end=header(22,[[0,0x06054b50,4],[8,files.length],[10,files.length],[12,directorySize,4],[16,offset,4]]);
 return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
// The style names are shared by the six exported tables.
const reportStyles={
  normal:    {align:'center'},
  heading:   {align:'center',font:1,fill:2},
  label:     {align:'left'},
  amount:    {align:'right',format:3},
  decimal:   {align:'center',format:164},
  highlight: {align:'center',font:2,fill:3,format:3},
  keyLabel:  {align:'left',font:3,fill:3},
  keyValue:  {align:'center',font:3,fill:3,format:3},
  emphasis:  {align:'center',font:2},
  total:     {align:'center',format:3},
  selected:  {align:'center',font:4,fill:2},
};
function reportStyleSheet(ns){
 const fonts=[
   ['Pretendard','302E2C',11], ['Pretendard ExtraBold','FFFFFF',11],
   ['Pretendard ExtraBold','C4112E',12], ['Pretendard ExtraBold','191818',11],
   ['Pretendard Black','F1E6C8',12]
 ];
 const formats=Object.values(reportStyles).map(({font=0,fill=0,format=0,align})=>{
   const inset=align==='left'||align==='right'?' indent="1"':'';
   return `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="1" xfId="0"
     applyAlignment="1" applyNumberFormat="1" applyFill="1" applyFont="1" applyBorder="1">
     <alignment horizontal="${align}" vertical="center" wrapText="1"${inset}/></xf>`;
 });
 return `<styleSheet xmlns="${ns}">
   <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0#"/></numFmts>
   <fonts count="${fonts.length}">${fonts.map(([name,color,size])=>
     `<font><sz val="${size}"/><color rgb="FF${color}"/><name val="${name}"/></font>`).join('')}</fonts>
   <fills count="4">
     <fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
     <fill><patternFill patternType="solid"><fgColor rgb="FF191818"/><bgColor indexed="64"/></patternFill></fill>
     <fill><patternFill patternType="solid"><fgColor rgb="FFF6F3ED"/><bgColor indexed="64"/></patternFill></fill>
   </fills>
   <borders count="2"><border/><border><bottom style="thin"><color rgb="FFE7E2DC"/></bottom></border></borders>
   <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
   <cellXfs count="${formats.length}">${formats.join('')}</cellXfs>
   <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
 </styleSheet>`;
}
function reportCellStyle(sheet,row,col,value){
 if(row===0)return sheet==='결과 요약'&&col===2?'selected':'heading';
 if(sheet==='결과 요약'){
   if(row===4||row===6)return ['keyLabel','keyValue','highlight'][col];
   return col===0?'label':'total';
 }
 if(sheet==='위험 평가'&&value==='대응 필요')return 'emphasis';
 if(sheet==='통제 선택'&&col===3&&value==='채택')return 'emphasis';
 if(sheet==='통제 선택'&&col>=5&&col<=7)return 'amount';
 if(Number.isFinite(value))return Number.isInteger(value)?'total':'decimal';
 if((sheet==='위험 평가'||sheet==='통제 선택')&&col===1)return 'label';
 if((sheet==='등판 재평가'||sheet==='계산 가정')&&col===0)return 'label';
 return 'normal';
}
function resultWorkbook(){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const rels=items=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([id,type,target])=>`<Relationship Id="rId${id}" Type="${rel}/${type}" Target="${target}"/>`).join('')+'</Relationships>';
 const sheets=simulationSheets();
 const types=[['workbook.xml','sheet.main'],['styles.xml','styles'],...sheets.map((_,i)=>['worksheets/sheet'+(i+1)+'.xml','worksheet'])];
 const files=[
   ['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types.map(([p,t])=>`<Override PartName="/xl/${p}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${t}+xml"/>`).join('')+'</Types>'],
   ['_rels/.rels',rels([[1,'officeDocument','xl/workbook.xml']])],
   ['xl/workbook.xml',`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${sheets.map(([name],i)=>`<sheet name="${esc(name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
   ['xl/_rels/workbook.xml.rels',rels([...sheets.map((_,i)=>[i+1,'worksheet','worksheets/sheet'+(i+1)+'.xml']),[sheets.length+1,'styles','styles.xml']])],
   ['xl/styles.xml',reportStyleSheet(ns)]
 ];
 const styleNames=Object.keys(reportStyles);
 sheets.forEach(([name,rows,widths],index)=>{
   const cols=widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('');
   const summary=name==='결과 요약';
   const height=summary?33:name==='위험 평가'?39:31;
   const content=rows.map((row,i)=>{
     const cells=row.map((value,j)=>{
       const ref=grid.col(j+1)+(i+1);
       const style=styleNames.indexOf(reportCellStyle(name,i,j,value));
       const attrs=`r="${ref}" s="${style}"`;
       if(value==null||value==='')return `<c ${attrs}/>`;
       if(Number.isFinite(value))return `<c ${attrs}><v>${value}</v></c>`;
       return `<c ${attrs} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
     }).join('');
     return `<row r="${i+1}" ht="${i?height:40}" customHeight="1">${cells}</row>`;
   }).join('');
   const tab=summary?'C4112E':'383230';
   const zoom=widths.length>3?85:100;
   const xml=`<worksheet xmlns="${ns}">
     <sheetPr><tabColor rgb="FF${tab}"/></sheetPr>
     <sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="${zoom}">
       <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
     </sheetView></sheetViews>
     <cols>${cols}</cols><sheetData>${content}</sheetData>
     <autoFilter ref="A1:${grid.col(widths.length)}${rows.length}"/>
   </worksheet>`;
   files.push(['xl/worksheets/sheet'+(index+1)+'.xml',xml]);
 });
 return zipWorkbook(files);
}
function downloadResults(){
 const url=URL.createObjectURL(resultWorkbook()),a=document.createElement('a');
 a.href=url;a.download='선발 데뷔_내 시뮬레이션 결과.xlsx';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),15000);
}
