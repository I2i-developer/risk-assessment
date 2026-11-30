export const VERSION = 'I2I-2026.11-v3';
export const BANDS = [
  { name: 'Conservative', min: 6, max: 8, color: '#4e9679', description: 'You put capital preservation first and prefer smaller fluctuations, even when that means limited growth.', focus: 'Preserving your capital', categories: ['Overnight funds', 'Liquid funds'] },
  { name: 'Moderate', min: 9, max: 12, color: '#87a84e', description: 'You value stability, while accepting some fluctuations in pursuit of measured growth over time.', focus: 'Stability with measured growth', categories: ['High-quality short-duration debt funds', 'Conservative hybrid funds'] },
  { name: 'Moderate - Aggressive', min: 13, max: 17, color: '#d6a34c', description: 'You are comfortable with meaningful market fluctuations and seek a balance of growth and stability.', focus: 'A balance of growth and stability', categories: ['Diversified hybrid funds', 'Diversified equity funds'] },
  { name: 'Aggressive', min: 18, max: 24, color: '#d47654', description: 'You can accept substantial fluctuations and potential capital losses in pursuit of growth over a long investment horizon.', focus: 'Long-term capital growth', categories: ['Diversified equity funds', 'Broad-market equity index funds'] },
];
const o = (label, score, detail = '') => ({ label, score, detail });
export const QUESTIONS = [
  { title: 'Which age group do you belong to?', heading: 'Age group', exportHeader: 'Q1. Age Group', hint: 'Your life stage helps us understand your capacity to take investment risk. At age 45, select 45–60 years. For a minor’s investment, contact the distributor for a guardian assessment.', icon: 'user-round', options: [o('Below 30 years',4),o('30–45 years',3),o('45–60 years',2),o('Above 60 years',1)] },
  { title: 'What best describes your income?', heading: 'Income outlook', exportHeader: 'Q2.What best describes your income levels?', hint: 'Think about the stability and expected direction of your income.', icon: 'wallet', options: [o('I expect my income to increase at a high rate',4),o('I expect my income to remain steady',3),o('I do not have a fixed monthly income',2),o('I am retired and/or do not have a source of income',1)] },
  { title: 'How long do you plan to stay invested?', heading: 'Investment horizon', exportHeader: 'Q3.Investment Horizon', hint: 'Choose when you expect to need the money for this investment goal.', icon: 'calendar-days', options: [o('Less than 1 year',1),o('From 1–3 years',2),o('Between 3–5 years',3),o('More than 5 years',4)] },
  { title: 'What would you do if your portfolio fell 20%?', heading: 'Response to market falls', exportHeader: 'Q4.Reaction to 20% Portfolio Fall', hint: 'Imagine ₹1,00,000 falling to ₹80,000. Choose the response closest to how you would actually feel.', icon: 'chart-no-axes-combined', options: [o('Sell all my investments',1,'Cut losses immediately. Capital preservation is paramount.'),o('Feel worried, but wait a little longer',2,'Give my investments a little more time.'),o('Keep my investments as they are',3,'Accept volatility and a decline in value as part of investing.'),o('Add to my investments',4,'Remain confident despite notional losses.')] },
  { title: 'How familiar are you with investments?', heading: 'Investment knowledge', exportHeader: 'Q5.Your investment knowledge is best described as', hint: 'There are no right or wrong answers. An honest response makes the assessment more useful.', icon: 'book-open', options: [o('Limited',1,'Little or no knowledge beyond savings accounts and fixed deposits.'),o('Moderate',2,'Understand products beyond traditional investments and their risks.'),o('Advanced',3,'Understand various financial products and invest regularly.'),o('Extensive',4,'An active, experienced investor comfortable making investment decisions.')] },
  { title: 'How would you invest a lump sum?', heading: 'Investment preference', exportHeader: 'Q6. If you receive a lump sum amount of money. How would you invest it?', hint: 'Consider the trade-off between potential returns and the risk of losing capital.', icon: 'sprout', options: [o('Conservative income',1,'Moderate current income with a conservative approach.'),o('Income with moderate risk',2,'High current income with a moderate amount of risk.'),o('Growth with moderately high risk',3,'High total return through income and capital appreciation.'),o('Capital appreciation with high risk',4,'Substantial capital appreciation with a high amount of risk.')] },
];
export const HEADERS = ['SNO','FULL NAME','DATE','EMAIL ID',...QUESTIONS.map(q=>q.exportHeader),'SCORE','Profile'];
export const RISK_LEVELS = ['Low','Low to Moderate','Moderate','Moderately High','High','Very High'];
export const SOURCES = [
  {title:'AMFI Code of Conduct for Mutual Fund Distributors (April 2022)',url:'https://www.amfiindia.com/Themes/Theme1/downloads/RevisedCodeofConductforMutualFundDistributors-April2022.pdf'},
  {title:'SEBI Master Circular for Mutual Funds (20 March 2026)',url:'https://www.sebi.gov.in/legal/master-circulars/mar-2026/master-circular-for-mutual-funds_100491.html'},
  {title:'SEBI product labelling and Risk-o-meter circular (5 October 2020)',url:'https://www.sebi.gov.in/legal/circulars/oct-2020/circular-on-product-labeling-in-mutual-fund-schemes-risk-o-meter_47796.html'},
];
export function evaluate(answers) {
  if (!Array.isArray(answers) || answers.length !== 6 || Array.from(answers).some((a,i)=>!Number.isInteger(a)||!QUESTIONS[i].options[a])) throw new Error('Please answer all six questions.');
  const score = answers.reduce((sum,a,i)=>sum+QUESTIONS[i].options[a].score,0);
  return { score, profile: BANDS.find(b=>score>=b.min && score<=b.max) };
}
export function suitability(answers, s = {}) {
  evaluate(answers);
  s ??= {};
  const flags=[];
  if (answers[2]===0) flags.push('Your investment horizon is less than one year. Equity and hybrid categories are excluded from this indicative list.');
  if (answers[3]===0 && answers[5]>=2) flags.push('Your loss response and return preference conflict. Discuss this with your distributor before selecting a scheme.');
  if (s.reserve==='no') flags.push('Build or review an accessible emergency reserve before committing money to market-linked investments.');
  if (s.obligations==='yes') flags.push('Essential financial commitments need a separate cash-flow and affordability review.');
  if (s.loss==='none') flags.push('You cannot accept capital loss. Mutual fund investments do not guarantee capital or returns. No scheme is shortlisted.');
  if (s.tolerance==='lower') flags.push('Your stated comfort is lower than the questionnaire result. A distributor must resolve this difference before shortlisting schemes.');
  const complete=typeof s.goal==='string'&&s.goal.trim().length>0&&['yes','no'].includes(s.reserve)&&['yes','no'].includes(s.obligations)&&['none','some','substantial'].includes(s.loss)&&['agree','lower'].includes(s.tolerance);
  return {flags, complete, blocked:s.loss==='none'||s.tolerance==='lower'||s.reserve==='no'||s.obligations==='yes'||(answers[3]===0&&answers[5]>=2)};
}
export function indiaDate(date=new Date()) {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
export function excelDate(isoDate) { return (Date.parse(isoDate+'T00:00:00Z')-Date.UTC(1899,11,30))/86400000; }
export function answerText(i,a) { const x=QUESTIONS[i].options[a];return x.label+(x.detail?': '+x.detail:''); }
export function exportRow(record,serial=1) { return [serial,record.client.name,excelDate(record.assessedDate),record.client.email,...record.answers.map((a,i)=>answerText(i,a)),record.score,record.profile]; }
export function validateCatalogue(raw) {
  if (!Array.isArray(raw)||raw.length>150) throw new Error('Use a JSON array containing at most 150 schemes.');
  return raw.map((s,i)=>{
    const fail=msg=>{throw new Error(`Scheme ${i+1}: ${msg}`);};
    if (!s || typeof s!=='object' || Array.isArray(s)) fail('use an object for each scheme.');
    for (const k of ['name','amc','category','riskLevel','riskAsOf','sourceUrl','sidUrl','kimUrl','plan','commissionDisclosure','rationale','reviewedBy','reviewedAt']) if(typeof s[k]!=='string'||!s[k].trim()||s[k].length>1800)fail(`${k} is required.`);
    if(s.productType!=='MF')fail('only mutual funds are supported in this assessment.');
    if(!RISK_LEVELS.includes(s.riskLevel))fail('riskLevel must match one of the six official labels.');
    if(!Array.isArray(s.profiles)||!s.profiles.length||s.profiles.some(p=>!BANDS.some(b=>b.name===p)))fail('profiles must use the scoring guide profile names.');
    if(!Number.isFinite(s.minHorizonYears)||s.minHorizonYears<0||s.minHorizonYears>30)fail('minHorizonYears must be between 0 and 30.');
    for(const k of ['sourceUrl','sidUrl','kimUrl']) {let u;try{u=new URL(s[k]);}catch{fail(`${k} must be a valid URL.`);}if(u.protocol!=='https:')fail(`${k} must use HTTPS.`);}
    for(const k of ['riskAsOf','reviewedAt']) if(!/^\d{4}-\d{2}-\d{2}$/.test(s[k])||!Number.isFinite(Date.parse(s[k]))||new Date(s[k]+'T00:00:00Z').toISOString().slice(0,10)!==s[k])fail(`${k} must be a valid YYYY-MM-DD date.`);
    if(s.approved!==true)fail('approved must be true after distributor review.');
    return Object.fromEntries(['name','amc','category','riskLevel','riskAsOf','sourceUrl','sidUrl','kimUrl','plan','commissionDisclosure','rationale','reviewedBy','reviewedAt','profiles','minHorizonYears','approved','productType'].map(k=>[k,s[k]]));
  });
}
export function shortlist(catalogue,record,today=indiaDate()) {
  const screen=suitability(record.answers,record.suitability);
  if(screen.blocked||!screen.complete)return [];
  const [y,m,d]=today.split('-').map(Number);
  // Latest monthly disclosure is due within 10 days after month-end.
  const requiredMonth=new Date(Date.UTC(y,m-1-(d<=10?2:1),1)).toISOString().slice(0,7);
  const horizonCeiling=[0,1,3,5][record.answers[2]];
  return catalogue.filter(s=>s.approved&&s.productType==='MF'&&s.profiles.includes(record.profile)&&s.minHorizonYears<=horizonCeiling&&s.riskAsOf.slice(0,7)>=requiredMonth&&s.riskAsOf<=today&&s.reviewedAt<=today);
}
