import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { HEADERS, VERSION, evaluate, indiaDate } from '../src/model.js';
import { DESTINATION, handleSheetsApi, signEnvelope, validateAssessment } from '../server/sheets-api.js';
import { getSheetsStatus, saveAssessmentToSheet } from '../src/sheets.js';

const secret = 'unit-test-secret-never-used-in-production-123456';
const sheetHeaders = [
 'S. No.', 'FULL NAME', 'Age as on Onboarding', 'On Boarding Date', 'Risk Profiling Date', 'EMAIL ID',
 ...HEADERS.slice(4), 'Last risk profiling date', 'Status',
];
const ageGroupDropdown = ['Below 30 Years', '30 - 45 Years', '45 - 60 Years', 'Above 60'];
const env = { SHEETS_WEB_APP_URL: 'https://script.google.com/macros/s/testDeployment/exec', SHEETS_SIGNING_SECRET: secret };
const record = { id:'d575cf86-81c1-4365-8300-7efb2f36ae51',client:{name:'Example Investor',email:'example@example.com'},answers:[0,0,3,3,3,3],score:24,profile:'Aggressive',completedAt:'2026-11-30T08:00:00Z',consentAt:'2026-11-30T07:59:00Z',acknowledgedAt:'2026-11-30T08:01:00Z',methodology:VERSION };
const req = (path, method='GET', body, extra={}) => new Request(`https://example.test/api/google-sheets/${path}`,{method,headers:{'oai-authenticated-user-id':'unit-test-user','Origin':'https://example.test','Content-Type':'application/json',...extra},...(body?{body:JSON.stringify(body)}:{})});
const success = extra => new Response(JSON.stringify({status:'success',...DESTINATION,...extra}),{headers:{'Content-Type':'application/json'}});

test('Sheets endpoint requires a signed-in visitor and same-origin writes',async()=>{
 const unsigned=new Request('https://example.test/api/google-sheets/status');
 assert.equal((await handleSheetsApi(unsigned,env)).status,401);
 assert.equal((await handleSheetsApi(req('assessments','POST',record,{Origin:'https://other.test'}),env)).status,403);
 assert.equal((await handleSheetsApi(req('assessments'),env)).status,405);
});
test('unconfigured Sheets does not report a connected or saved state',async()=>{
 const result=await handleSheetsApi(req('status'),{});
 assert.equal((await result.json()).status,'not_configured');
 assert.equal((await handleSheetsApi(req('assessments','POST',record),{})).status,503);
});
test('server recomputes score/profile/date and rejects missing acknowledgement',()=>{
 const now=new Date('2026-11-30T09:00:00Z');
 const validated=validateAssessment({...record,assessedDate:'2000-01-01'},now);
 assert.equal(validated.score,24);assert.equal(validated.assessedDate,'2026-11-30');assert.equal(validated.questionAnswers.length,6);
 for(const patch of [{score:6},{profile:'Conservative'},{acknowledgedAt:null},{methodology:'unknown'},{answers:[0,0,null,0,0,0]}])assert.throws(()=>validateAssessment({...record,...patch},now));
});
test('signed requests use an interoperable UTF-8 HMAC',async()=>{
 const value={message:'नाम ₹1,00,000'};
 const envelope=await signEnvelope(value,secret,Date.now());
 const expected=createHmac('sha256',secret).update(envelope.timestamp+'.'+envelope.payload).digest('hex');
 assert.equal(envelope.signature,expected);
});
test('provider errors, wrong target and unconfirmed writes are never called saved',async()=>{
 for(const body of [{status:'error',code:'SCHEMA_MISMATCH'},{status:'success',...DESTINATION,row:2,assessmentId:'other-id'},{status:'success',...DESTINATION,sheetName:'Latest Risk Profiling',row:2,assessmentId:record.id}]){
   const result=await handleSheetsApi(req('assessments','POST',record),env,async()=>new Response(JSON.stringify(body)));
   assert.equal(result.status,502);assert.equal((await result.json()).status,'error');
 }
});
test('an unavailable Sheets connection reports the configured tab and explains a destination mismatch',async()=>{
 const result=await handleSheetsApi(req('status'),env,async()=>Response.json({status:'error',code:'DESTINATION_MISMATCH'}));
 assert.equal(result.status,503);
 assert.deepEqual(await result.json(),{
  status:'unavailable',
  sheetName:'Risk Profiling as on onboarding',
  message:'The app and Apps Script target different Google Sheets destinations. Deploy matching versions of both.',
 });
});
test('successful append returns only the caller confirmation and forwards no browser-selected destination',async()=>{
 let sent;
 const result=await handleSheetsApi(req('assessments','POST',{...record,destination:{spreadsheetId:'not-allowed'}}),env,async(url,options)=>{
   sent=JSON.parse(JSON.parse(options.body).payload);
   return success({row:23,assessmentId:record.id,duplicate:false});
 });
 const confirmation=await result.json();
 assert.equal(confirmation.status,'saved');
 assert.equal(confirmation.sheetName,'Risk Profiling as on onboarding');
 assert.deepEqual(sent.destination,{...DESTINATION,sheetName:'Risk Profiling as on onboarding'});
 assert.equal(sent.record.score,24);
});
test('browser treats a 200 response containing an error as unconfirmed',async()=>{
 let calls=0;
 await assert.rejects(saveAssessmentToSheet(record,async()=>{calls++;return Response.json({status:'error',message:'Not saved'});}),/Not saved/);
 assert.equal(calls,1);
});

test('browser identifies a static preview HTML fallback as a missing server',async()=>{
 const html=()=>Promise.resolve(new Response('<!doctype html><html></html>',{headers:{'Content-Type':'text/html'}}));
 const result=await getSheetsStatus(html);
 assert.equal(result.status,'unavailable');assert.match(result.message,/restart npm run dev/);
 await assert.rejects(saveAssessmentToSheet(record,html),/server is unavailable/);
});

async function scriptHarness({headers=sheetHeaders,idColumn=true,busy=false,rows=[],writeError,formatError}={}) {
 const table=[[...headers,...(idColumn?['Assessment ID']:[])],...rows.map(row=>[...row])];let writes=0;
 const formats=[];
 const hidden=[];
 const logs=[];
 const operations=[];
 let formatPending=false;
 const sheet={
  getLastRow:()=>table.length,getLastColumn:()=>Math.max(...table.map(r=>r.findLastIndex(value=>value!=null&&value!=='')+1)),getMaxColumns:()=>30,getMaxRows:()=>1000,
  insertColumnsAfter(){},insertRowsAfter(){},hideColumns(col){hidden.push(col);},getParent:()=>({getSpreadsheetTimeZone:()=> 'Asia/Kolkata'}),
  getRange(row,col,count=1,width=1){return {
   getValues:()=>Array.from({length:count},(_,r)=>Array.from({length:width},(_,c)=>table[row+r-1]?.[col+c-1]??'')),
   getDisplayValues:()=>Array.from({length:count},(_,r)=>Array.from({length:width},(_,c)=>String(table[row+r-1]?.[col+c-1]??''))),
   setValue(value){table[row-1]??=[];table[row-1][col-1]=value;},
   setNumberFormat(format){formats.push({row,col,width,format});operations.push('format');formatPending=true;},
   setValues(values){
    if(writeError)throw writeError;
    assert.equal(values.length,count);
    if(row>1&&col===1)assert.ok(ageGroupDropdown.includes(values[0][6]), 'Column G requires a dropdown label');
    writes++;
    operations.push('write');
    values.forEach((values,r)=>{
     assert.equal(values.length,width);
     table[row+r-1]??=[];
     values.forEach((v,c)=>table[row+r-1][col+c-1]=v);
    });
   },
   createTextFinder(id){return {matchEntireCell(){return this;},useRegularExpression(){return this;},findNext(){const index=table.findIndex((r,i)=>i>=row-1&&r[col-1]===id);return index<0?null:{getRow:()=>index+1};}};},
  };},
 };
 const context={console:{log(value){logs.push(value);}},PropertiesService:{getScriptProperties:()=>({getProperty:()=>secret})},
  SpreadsheetApp:{
   openById:id=>{assert.equal(id,DESTINATION.spreadsheetId);return {getSheetByName:name=>{assert.equal(name,DESTINATION.sheetName);return sheet;}};},
   flush(){
    operations.push('flush');
    if(!formatPending)return;
    formatPending=false;
    if(formatError)throw formatError;
   },
  },
  LockService:{getScriptLock:()=>({tryLock:()=>!busy,releaseLock(){}})},
  Utilities:{getUuid:randomUUID,Charset:{UTF_8:'utf8'},computeHmacSha256Signature:(value,key)=>Array.from(createHmac('sha256',key).update(value).digest(),b=>b>127?b-256:b),formatDate:date=>indiaDate(date)},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:body=>({body,setMimeType(){return this;}})},
 };
 vm.runInNewContext(await readFile(new URL('../integrations/google-sheets/Code.gs',import.meta.url),'utf8'),context);
 async function invoke(payload,opts={}) {
  const outer=await signEnvelope({...payload,destination:opts.destination??DESTINATION},secret,opts.time??Date.now());
  if(opts.badSignature)outer.signature='bad';
  return JSON.parse(context.doPost({postData:{contents:JSON.stringify(outer)}}).body);
 }
 return {invoke,table,formats,hidden,logs,operations,mask:context.i2iMaskEmail_,setup:context.setupRiskProfiler,testSave:context.testRiskProfilerSave,get writes(){return writes;}};
}

test('the editor write test saves only synthetic data and exposes errors without leaking them through the web app',async()=>{
 const working=await scriptHarness();
 working.testSave();
 const saved=JSON.parse(working.logs[0]);
 assert.equal(saved.sheetName,'Risk Profiling as on onboarding');
 assert.equal(working.table[saved.row-1][1],'TEST ONLY - Ideas2Invest Sheets verification');
 assert.equal(working.table[saved.row-1][5],'in*****@example.invalid');
 assert.equal(working.table[saved.row-1][6],'Below 30 Years');
 assert.equal(working.table[saved.row-1][16],saved.assessmentId);

 const blocked=await scriptHarness({writeError:new Error('The destination cell rejected the value')});
 assert.throws(()=>blocked.testSave(),/The destination cell rejected the value/);
 const valid=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 assert.deepEqual(await blocked.invoke({action:'append',record:valid}),{status:'error',code:'WRITE_FAILED'});
 assert.equal(blocked.writes,0);
});

test('a deferred date-formatting error leaves the committed assessment confirmed and retryable',async()=>{
 const h=await scriptHarness({formatError:new Error('The format could not be applied')});
 const valid=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 const first=await h.invoke({action:'append',record:valid});
 assert.equal(first.status,'success');
 assert.equal(h.table[first.row-1][16],record.id);
 assert.deepEqual(h.operations,['write','flush','format','flush']);
 assert.equal((await h.invoke({action:'append',record:valid})).duplicate,true);
 assert.equal(h.writes,1);
});

test('Apps Script maps the 16-column onboarding tab and deduplicates after staff fill their columns',async()=>{
 const h=await scriptHarness();const validated=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 assert.deepEqual((await h.invoke({action:'probe'})).headers,sheetHeaders);
 const first=await h.invoke({action:'append',record:validated});
 assert.deepEqual(h.table[1],[1,record.client.name,'','',validated.dateSerial,'ex*****@example.com','Below 30 Years',...validated.questionAnswers.slice(1),24,'Aggressive','','',record.id]);
 assert.deepEqual(h.formats,[{row:2,col:4,width:2,format:'dd/MM/yy'}]);
 assert.deepEqual(h.hidden,[17]);
 const edited=[...h.table[1]];
 edited[2]=40;
 edited[3]='01-Nov-2026';
 edited[14]='15-Nov-2026';
 edited[15]='Complete';
 h.table[1]=[...edited];
 const second=await h.invoke({action:'append',record:validated});
 assert.equal(first.status,'success');assert.equal(first.row,2);assert.equal(second.duplicate,true);assert.equal(h.writes,1);assert.equal(h.table.length,2);
 assert.deepEqual(h.table[1],edited);
});

test('all four age groups save using the values accepted by the onboarding dropdown',async()=>{
 const h=await scriptHarness();
 const now=new Date('2026-11-30T09:00:00Z');
 for(const [index,label] of ageGroupDropdown.entries()) {
  const answers=[index,...record.answers.slice(1)];
  const {score,profile}=evaluate(answers);
  const valid=validateAssessment({...record,id:randomUUID(),answers,score,profile:profile.name},now);
  const saved=await h.invoke({action:'append',record:valid});
  assert.equal(saved.status,'success');
  assert.equal(h.table[saved.row-1][6],label);
  assert.equal(h.table[saved.row-1][12],score);
 }
});

test('Apps Script recognizes retries for assessments saved with the previous answer wording',async()=>{
 const now=new Date('2026-11-30T09:00:00Z');
 const responses={...record,answers:[1,3,1,3,3,2],score:17,profile:'Moderate - Aggressive'};
 const validated=validateAssessment(responses,now);
 const previousAnswers=[
   '30–45 years', 'I am retired and/or do not have a source of income', 'From 1–3 years',
   'Add to my investments: Remain confident despite notional losses.',
   'Extensive: An active, experienced investor comfortable making investment decisions.',
   'Growth with moderately high risk: High total return through income and capital appreciation.',
 ];
 const recentAnswers=[...validated.questionAnswers];
 recentAnswers[3]='I would add to my investments. I am confident about my investments and will not be worried by notional losses';
 recentAnswers[5]='I would invest in something that offered high total return (current income plus capital appreciation) with a moderately high amount of risk.';
 const different=validateAssessment({...responses,answers:[1,3,2,2,3,2]},now);
 for(const answers of [previousAnswers,recentAnswers]) {
  const existing=[1,record.client.name,'','',validated.dateSerial,'ex*****@example.com',...answers,responses.score,responses.profile,'','',record.id];
  const h=await scriptHarness({rows:[existing]});
  const retry=await h.invoke({action:'append',record:validated});
  assert.equal(retry.duplicate,true);
  assert.equal(retry.row,2);
  assert.equal((await h.invoke({action:'append',record:different})).code,'CONFLICT');
  assert.deepEqual(h.table[1],existing);
  assert.equal(h.writes,0);
 }
});

test('Apps Script setup hides the ID and preserves existing onboarding rows',async()=>{
 const existing=[7,'Existing Investor',40,'01-Nov-2026','15-Nov-2026','existing@example.com',...Array(6).fill('Existing answer'),12,'Moderate','10-Nov-2026','Complete'];
 const h=await scriptHarness({headers:[...sheetHeaders,...Array(9).fill('')],idColumn:false,rows:[existing]});
 h.setup();h.setup();
 assert.deepEqual(h.table[0],[...sheetHeaders,'Assessment ID',...Array(8).fill('')]);
 assert.deepEqual(h.table[1],existing);assert.equal(h.writes,0);
 assert.deepEqual(h.hidden,[17,17]);
 assert.deepEqual(h.formats,[]);
 const valid=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 const result=await h.invoke({action:'append',record:valid});
 assert.equal(result.row,3);assert.equal(h.table[2][0],8);assert.deepEqual(h.table[1],existing);
 const old=await scriptHarness({headers:HEADERS});
 assert.throws(()=>old.setup(),/column 3 expected "Age as on Onboarding" but found "DATE"/);
 assert.equal(old.writes,0);
});

test('email masks retain at most two letters and the complete domain and are repeatable',async()=>{
 const h=await scriptHarness();
 for(const [email,masked] of [['jalaj@gmail.com','ja*****@gmail.com'],['ja@gmail.com','ja*****@gmail.com'],['j@gmail.com','j*****@gmail.com'],['john.doe@company.co.in','jo*****@company.co.in'],['ja*****@gmail.com','ja*****@gmail.com'],['','']]) {
   assert.equal(h.mask(email),masked);assert.equal(h.mask(h.mask(email)),masked);
 }
});

test('legacy full-email retries do not append duplicates',async()=>{
 const h=await scriptHarness();const valid=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 await h.invoke({action:'append',record:valid});h.table[1][5]=record.client.email;
 const retry=await h.invoke({action:'append',record:valid});
 assert.equal(retry.duplicate,true);assert.equal(h.writes,1);
});
test('Apps Script refuses the old tab and tampered, expired, mismatched-header, missing-setup and busy requests',async()=>{
 const valid=validateAssessment(record,new Date('2026-11-30T09:00:00Z'));
 const normal=await scriptHarness();
 assert.equal((await normal.invoke({action:'append',record:valid},{destination:{...DESTINATION,sheetName:'Latest Risk Profiling'}})).code,'DESTINATION_MISMATCH');
 assert.equal((await normal.invoke({action:'append',record:valid},{badSignature:true})).code,'UNAUTHORIZED');
 assert.equal((await normal.invoke({action:'append',record:valid},{time:Date.now()-600000})).code,'UNAUTHORIZED');
 const mismatch=await scriptHarness({headers:['Different',...sheetHeaders.slice(1)]});assert.equal((await mismatch.invoke({action:'append',record:valid})).code,'SCHEMA_MISMATCH');
 const missing=await scriptHarness({idColumn:false});assert.equal((await missing.invoke({action:'probe'})).code,'SETUP_REQUIRED');
 const busy=await scriptHarness({busy:true});assert.equal((await busy.invoke({action:'append',record:valid})).code,'BUSY');
 assert.equal(normal.writes+mismatch.writes+missing.writes+busy.writes,0);
});
test('Apps Script saves formula-like names as text and rejects changed data under an existing ID',async()=>{
 const h=await scriptHarness();
 const valid=validateAssessment({...record,client:{...record.client,name:'=IMPORTXML("https://example.com")'}},new Date('2026-11-30T09:00:00Z'));
 assert.equal((await h.invoke({action:'append',record:valid})).status,'success');
 assert.ok(h.table[1][1].startsWith("'="));
 const other={...valid,client:{...valid.client,name:'Different Investor'}};
 assert.equal((await h.invoke({action:'append',record:other})).code,'CONFLICT');assert.equal(h.writes,1);
});
