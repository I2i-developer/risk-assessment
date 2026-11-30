import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';
import * as model from '../src/model.js';

test('six submitted questions lead directly to profile, categories and a downloadable record',async()=>{
  const appEvents={},documentEvents={};let exported=null;
  const element={setAttribute(){},focus(){},scrollIntoView(){},addEventListener(){},classList:{add(){},remove(){}}};
  const app={innerHTML:'',addEventListener(name,fn){appEvents[name]=fn;}};
  const document={querySelector(selector){return selector==='#app'?app:element;},addEventListener(name,fn){documentEvents[name]=fn;}};
  const context={...model,document,crypto:{randomUUID},createIcons(){},setTimeout(){},console,
    FormData:class{constructor(form){this.fields=form.fields;}get(key){return this.fields[key]??null;}},
    downloadAssessment:async(record)=>{exported=record;},downloadBlob(){},
    getSheetsStatus:async()=>({status:'not_configured'}),saveAssessmentToSheet:async()=>{throw new Error('Unexpected save before configuration');},
  };
  let source=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
  source=source.replace(/^import[\s\S]*?;\s*/gm,'').replace(/const icons = \{[\s\S]*?\};/,'const icons = {};');
  vm.runInNewContext(source,context,{filename:'main.js'});
  const submit=(id,fields)=>appEvents.submit({preventDefault(){},target:{id,fields}});
  const click=async(action)=>{
    const button={disabled:false,textContent:'',innerHTML:''};
    await documentEvents.click({target:{closest(selector){return selector==='button'?button:{dataset:{action}};}}});
  };
  assert.match(app.innerHTML,/Your details/);
  submit('details-form',{name:'Example Investor',email:'investor@example.com',consent:'on'});
  const answers=[0,0,3,3,3,3];
  for(let i=0;i<answers.length;i++){
    assert.match(app.innerHTML,new RegExp(`Question <strong>${i+1}</strong> of 6`));
    assert.ok(app.innerHTML.includes(`<h2>${model.QUESTIONS[i].title}</h2>`));
    assert.deepEqual(
      [...app.innerHTML.matchAll(/class="option-copy"><strong>([^<]+)<\/strong><\/span>/g)].map(match=>match[1]),
      model.QUESTIONS[i].options.map(option=>option.label),
    );
    submit('question-form',{answer:String(answers[i])});
  }
  assert.match(app.innerHTML,/<h2>Your risk profile<\/h2>/);
  assert.match(app.innerHTML,/TOTAL SCORE <strong>24/);
  assert.match(app.innerHTML,/<h3>Aggressive<\/h3>/);
  assert.doesNotMatch(app.innerHTML,/A little more context|review-form|Emergency reserve/);
  appEvents.input({target:{id:'ack',checked:true}});
  await click('show-schemes');
  assert.match(app.innerHTML,/<h2>Suggested categories<\/h2>/);
  assert.match(app.innerHTML,/Download Excel/);
  await click('download');
  assert.ok(exported);
  assert.equal(exported.score,24);
  assert.equal(exported.profile,'Aggressive');
  assert.equal(exported.answers.length,6);
  assert.equal(exported.suitability,null);
  assert.ok(exported.acknowledgedAt);
});
