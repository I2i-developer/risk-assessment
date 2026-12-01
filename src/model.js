export const VERSION = 'I2I-2026.11-v3';
export const BANDS = [
  { name: 'Conservative', min: 6, max: 8, color: '#4e9679', description: 'You put capital preservation first and prefer smaller fluctuations, even when that means limited growth.', focus: 'Preserving your capital', categories: ['Overnight funds', 'Liquid funds'] },
  { name: 'Moderate', min: 9, max: 12, color: '#87a84e', description: 'You value stability, while accepting some fluctuations in pursuit of measured growth over time.', focus: 'Stability with measured growth', categories: ['High-quality short-duration debt funds', 'Conservative hybrid funds'] },
  { name: 'Moderate - Aggressive', min: 13, max: 17, color: '#d6a34c', description: 'You are comfortable with meaningful market fluctuations and seek a balance of growth and stability.', focus: 'A balance of growth and stability', categories: ['Diversified hybrid funds', 'Diversified equity funds'] },
  { name: 'Aggressive', min: 18, max: 24, color: '#d47654', description: 'You can accept substantial fluctuations and potential capital losses in pursuit of growth over a long investment horizon.', focus: 'Long-term capital growth', categories: ['Diversified equity funds', 'Broad-market equity index funds'] },
];
const o = (label, score) => ({ label, score });
export const QUESTIONS = [
  {
    title: 'Age Group',
    heading: 'Age group',
    exportHeader: 'Q1. Age Group',
    options: [o('Below 30 years', 4), o('30-45 Years', 3), o('45-60 Years', 2), o('Above 60', 1)],
  },
  {
    title: 'What best describes your income levels?',
    heading: 'Income outlook',
    exportHeader: 'Q2.What best describes your income levels?',
    options: [
      o('I expect my income to increase at a high rate', 4),
      o('I expect my income to remain steady', 3),
      o('I do not have a fixed monthly income', 2),
      o('I am retired and /or do not have a source of income', 1),
    ],
  },
  {
    title: 'Investment Horizon',
    heading: 'Investment horizon',
    exportHeader: 'Q3.Investment Horizon',
    options: [o('Less than 1 year', 1), o('From 1-3 years', 2), o('Between 3-5 years', 3), o('More than 5 years', 4)],
  },
  {
    title: 'Reaction to 20% Portfolio Fall',
    heading: 'Response to market falls',
    exportHeader: 'Q4.Reaction to 20% Portfolio Fall',
    options: [
      o('Cut losses immediately and liquidate all investments. Capital preservation is paramount.', 1),
      o('I would be worried, but would give my investments a little more time.', 2),
      o('I will be ok with volatility and accept decline in portfolio value as a part of investing. I would keep my investments as they are.', 3),
      o('I would add to my investments. I am confident about my investments and will not be worried by notional losses.', 4),
    ],
  },
  {
    title: 'Your investment knowledge is best described as',
    heading: 'Investment knowledge',
    exportHeader: 'Q5.Your investment knowledge is best described as',
    options: [
      o('Limited: I have little/no investment knowledge beyond traditional bank savings accounts and fixed deposits.', 1),
      o('Moderate: I have knowledge and understanding of financial products beyond traditional investments and am aware of related risks.', 2),
      o('Advanced: I have sufficient understanding of various financial products and am a regular investor.', 3),
      o('Extensive: I have extensive knowledge and understanding of investment products, and am an active and experienced investor comfortable making my own investment decisions.', 4),
    ],
  },
  {
    title: 'If you receive a lump sum amount of money. How would you invest it?',
    heading: 'Investment preference',
    exportHeader: 'Q6. If you receive a lump sum amount of money. How would you invest it?',
    options: [
      o('I would invest in something that offered moderate current income and which is conservative.', 1),
      o('I would invest in something that offered high current income with a moderate amount of risk.', 2),
      o('I would invest in something that offered high total return with a moderately high amount of risk..', 3),
      o('I would invest in something that offered substantial capital appreciation even though it has a high amount of risk.', 4),
    ],
  },
];
export const SHEETS_TAB_NAME = 'Risk Profiling as on onboarding';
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
export function answerText(i,a) { return QUESTIONS[i].options[a].label; }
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
