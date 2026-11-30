import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { BANDS, HEADERS, QUESTIONS, evaluate, suitability, indiaDate, excelDate, exportRow, shortlist, validateCatalogue } from '../src/model.js';
import { createWorkbook } from '../src/export.js';

const suitable={goal:'Retirement',reserve:'yes',obligations:'no',loss:'substantial',tolerance:'agree'};
const record={id:'test-id',client:{name:'Example Investor',email:'investor@example.com'},answers:[0,0,3,3,3,3],suitability:suitable,score:24,profile:'Aggressive',flags:[],completedAt:'2026-11-07T10:00:00Z',assessedDate:'2026-11-07',consentAt:'2026-11-07T09:55:00Z',acknowledgedAt:'2026-11-07T10:01:00Z'};
const scheme={name:'Test fund',amc:'Test AMC',category:'Diversified equity',productType:'MF',plan:'Regular - Growth',riskLevel:'Very High',riskAsOf:'2026-10-31',sourceUrl:'https://amc.example/risk',sidUrl:'https://amc.example/sid',kimUrl:'https://amc.example/kim',profiles:['Aggressive'],minHorizonYears:5,commissionDisclosure:'Example commission disclosure',rationale:'Example suitability rationale',reviewedBy:'Test reviewer',reviewedAt:'2026-11-01',approved:true};

test('all 4,096 answer combinations match independent score totals and exactly one band',()=>{
 const seen=new Set();let checked=0;
 for(let n=0;n<4096;n++){
  const a=Array.from({length:6},(_,i)=>(n>>(i*2))&3);
  const expected=(4-a[0])+(4-a[1])+(a[2]+1)+(a[3]+1)+(a[4]+1)+(a[5]+1);
  const got=evaluate(a);assert.equal(got.score,expected);assert.equal(BANDS.filter(b=>expected>=b.min&&expected<=b.max).length,1);
  assert.equal(got.profile.name,expected<=8?'Conservative':expected<=12?'Moderate':expected<=17?'Moderate - Aggressive':'Aggressive');seen.add(expected);checked++;
 }
 assert.equal(checked,4096);assert.equal(seen.size,19);
});
test('incomplete, sparse and invalid answers cannot produce a result',()=>{
 for(const a of [[],Array(6),[0,0,null,0,0,0],[0,0,0,0,0,4],[0,0,0,0,0,-1],[0,0,0,0,0,'1']])assert.throws(()=>evaluate(a));
});
test('suitability concerns pause scheme suggestions without altering the score',()=>{
 assert.equal(suitability(record.answers,suitable).blocked,false);
 for(const partial of [{reserve:'no'},{obligations:'yes'},{loss:'none'},{tolerance:'lower'}]){
  const s={...suitable,...partial};assert.equal(suitability(record.answers,s).blocked,true);assert.deepEqual(shortlist([scheme],{...record,suitability:s},'2026-11-07'),[]);assert.equal(evaluate(record.answers).score,24);
 }
 assert.equal(suitability([0,0,3,0,3,3],suitable).blocked,true);
});
test('assessment date is the completion day in India, across UTC midnight boundaries',()=>{
 assert.equal(indiaDate(new Date('2026-11-06T18:29:59Z')),'2026-11-06');
 assert.equal(indiaDate(new Date('2026-11-06T18:30:00Z')),'2026-11-07');
 assert.equal(excelDate('2026-11-07'),46333);
});
test('catalogue rejects invalid risk labels, dates, links, unapproved and SIF products',()=>{
 assert.equal(validateCatalogue([scheme]).length,1);
 for(const patch of [{riskLevel:'Safe'},{riskAsOf:'2026-02-30'},{reviewedAt:'not a date'},{sourceUrl:'javascript:alert(1)'},{productType:'SIF'},{approved:false},{profiles:['Unknown']},{kimUrl:''},{minHorizonYears:-1}])assert.throws(()=>validateCatalogue([{...scheme,...patch}]));
});
test('shortlist filters horizon, stale and future data, profile and capacity',()=>{
 assert.equal(shortlist([scheme],record,'2026-11-07').length,1);
 for(const patch of [{minHorizonYears:7},{profiles:['Moderate']},{riskAsOf:'2026-08-31'},{riskAsOf:'2026-11-30'},{reviewedAt:'2026-11-08'},{approved:false},{productType:'SIF'}])assert.equal(shortlist([{...scheme,...patch}],record,'2026-11-07').length,0);
 assert.equal(shortlist([scheme],{...record,answers:[0,0,0,3,3,3]},'2026-11-07').length,0);
 assert.equal(shortlist([{...scheme,riskAsOf:'2026-09-30'}],record,'2026-11-10').length,1);
 assert.equal(shortlist([{...scheme,riskAsOf:'2026-09-30'}],record,'2026-11-11').length,0);
 assert.equal(shortlist([{...scheme,riskAsOf:'2025-11-30',reviewedAt:'2025-12-01'}],record,'2026-01-07').length,1);
});
test('Excel round trip preserves exact 12 headers, typed date, score and audit acknowledgements',async()=>{
 const book=await createWorkbook(record,[scheme]);const data=await book.xlsx.writeBuffer();const loaded=new ExcelJS.Workbook();await loaded.xlsx.load(data);
 const sheet=loaded.getWorksheet('Sheet1');assert.deepEqual(sheet.getRow(1).values.slice(1),HEADERS);assert.equal(sheet.columnCount,12);assert.equal(sheet.getCell('B2').value,'Example Investor');assert.equal(sheet.getCell('C2').value.toISOString().slice(0,10),'2026-11-07');assert.equal(sheet.getCell('K2').value,24);assert.equal(sheet.getCell('L2').value,'Aggressive');assert.equal(sheet.getCell('D2').value,'investor@example.com');
 const audit=loaded.getWorksheet('Assessment detail');const values=audit.getColumn(2).values;
 assert.ok(values.includes(record.acknowledgedAt));assert.ok(values.includes(record.consentAt));assert.ok(values.some(x=>typeof x==='string'&&x.includes('Test fund')));assert.equal(exportRow(record).length,12);assert.equal(QUESTIONS.length,6);
});
test('spreadsheet exports user strings as text, including formula-like names',async()=>{
 const book=await createWorkbook({...record,client:{name:'=HYPERLINK("https://example.com")',email:'a@example.com'}});const value=book.getWorksheet('Sheet1').getCell('B2');assert.equal(typeof value.value,'string');assert.equal(value.type,ExcelJS.ValueType.String);
});

test('six-question assessments export without inventing supplemental answers',async()=>{
 const sixQuestionRecord={...record,suitability:null};
 const screen=suitability(sixQuestionRecord.answers);
 assert.equal(screen.complete,false);
 assert.equal(screen.blocked,false);
 assert.deepEqual(shortlist([scheme],sixQuestionRecord,'2026-11-07'),[]);
 const book=await createWorkbook(sixQuestionRecord);
 const buffer=await book.xlsx.writeBuffer();const loaded=new ExcelJS.Workbook();await loaded.xlsx.load(buffer);
 assert.equal(loaded.getWorksheet('Sheet1').getCell('K2').value,24);
 assert.equal(loaded.getWorksheet('Sheet1').getCell('L2').value,'Aggressive');
 const audit=loaded.getWorksheet('Assessment detail');
 assert.ok(audit.getColumn(2).values.some(v=>typeof v==='string'&&v.includes('were not collected')));
 assert.ok(!audit.getColumn(1).values.includes('Emergency reserve'));
 assert.ok(!audit.getColumn(2).values.some(v=>typeof v==='string'&&v.includes('Indicative screen completed')));
});
