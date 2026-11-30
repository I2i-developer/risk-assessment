import { HEADERS, QUESTIONS, BANDS, VERSION, SOURCES, exportRow } from './model.js';
export async function createWorkbook(record, schemes = []) {
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  book.creator = 'Ideas2Invest | ARN - 113588';
  book.created = new Date(record.completedAt);
  book.subject = 'Client risk profile assessment';
  const sheet = book.addWorksheet('Sheet1', {views:[{state:'frozen',ySplit:1,xSplit:4}]});
  sheet.addRow(HEADERS);
  sheet.addRow(exportRow(record));
  sheet.getCell('C2').numFmt='dd-mmm-yyyy';
  sheet.columns.forEach((c,i)=>{c.width=[8,27,17,33,25,44,26,65,65,65,12,27][i];});
  sheet.getRow(1).height=62;
  sheet.getRow(2).height=110;
  sheet.autoFilter={from:'A1',to:'L2'};
  const audit=book.addWorksheet('Assessment detail',{views:[{state:'frozen',ySplit:1}]});
  audit.columns=[{width:32},{width:95},{width:18}];
  const rows=[
    ['ASSESSMENT RECORD','VALUE','SCORE'],
    ['Assessment ID',record.id],['Full name',record.client.name],['Email',record.client.email],
    ['Assessment date (IST)',record.assessedDate],['Completed at (UTC)',record.completedAt],['Methodology version',VERSION],
    ['Distributor','AMFI-registered Mutual Funds and SIF Distributor | ARN - 113588'],
    ['Questionnaire score',record.score],['Client risk profile',record.profile],
    ['Scoring source','Risk profiling (1).xlsx — Scoring guide. Score bands confirmed by the distributor on 7 November 2026: Conservative 6–8; Moderate 9–12; Moderate - Aggressive 13–17; Aggressive 18–24.'],
    ...QUESTIONS.map((q,i)=>[q.heading,exportRow(record)[i+4],q.options[record.answers[i]].score]),
    ...(record.suitability ? [
      ['Investment goal',record.suitability.goal],['Emergency reserve',record.suitability.reserve],['Financial commitments at risk',record.suitability.obligations],
      ['Capacity for capital loss',record.suitability.loss],['Comfort with profile',record.suitability.tolerance],
    ] : [['Assessment scope','Six-question risk profile only. Goals, emergency reserves, financial commitments and capacity for loss were not collected. Scheme suitability requires a separate distributor review.']]),
    ['Data processing consent',record.consentAt],['Client acknowledgement',record.acknowledgedAt],
    ['Suitability status',record.flags.length?record.flags.join('\n'):'Scheme suitability requires a separate distributor review.'],
    ['Scheme risk distinction','Client profile bands are internal methodology. Official scheme Riskometers have six distinct levels; no automatic regulatory equivalence is claimed.'],
    ['Scheme shortlist',schemes.length?schemes.map(s=>`${s.name} (${s.plan}) | ${s.riskLevel} | Riskometer as of ${s.riskAsOf} | Reviewed by ${s.reviewedBy} on ${s.reviewedAt} | Rationale: ${s.rationale} | ${s.sourceUrl} | SID ${s.sidUrl} | KIM ${s.kimUrl} | ${s.commissionDisclosure}`).join('\n\n'):'No approved current schemes shortlisted. Indicative categories only.'],
    ['Important disclosure','Ideas2Invest acts as a mutual fund distributor. Regular plans may pay distributor commissions. Direct plans are available without distributor commission. No assured returns or capital protection.'],
    ['Risk warning','Mutual Fund investments are subject to market risks, read all scheme related documents carefully.'],
    ['Record limitation','Client-generated download; no server retention, verified signature, KYC, transaction processing or immutable audit trail.'],
    ...BANDS.map(b=>['Score band',`${b.min}–${b.max}: ${b.name}`]),
    ...SOURCES.map(s=>['Regulatory reference',s.url]),
  ];
  audit.addRows(rows);
  for(const sh of [sheet,audit]) {
    sh.eachRow((row,n)=>{
      row.eachCell(c=>{c.font={name:'Calibri',size:11,color:{argb:'FF253B35'}};c.alignment={vertical:'top',wrapText:true};c.border={bottom:{style:'hair',color:{argb:'FFE0E8E2'}}};});
      if(n===1){row.eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF16634F'}};c.font={name:'Calibri',size:11,bold:true,color:{argb:'FFFFFFFF'}};});}
      else if(n%2===0)row.eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF3F7F3'}};});
    });
  }
  audit.getRow(1).height=28;
  audit.eachRow((row,i)=>{if(i>1)row.height=Math.max(30,Math.ceil(String(row.getCell(2).value??'').length/87)*16+14);});
  return book;
}
export function downloadBlob(blob,name) {
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
export async function downloadAssessment(record,schemes) {
  const book=await createWorkbook(record,schemes);
  const buffer=await book.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),`Ideas2Invest_Risk_Profile_${record.assessedDate}_${record.id.slice(0,8)}.xlsx`);
}
