// Generated from the profiler scoring guide. Contains no secret.
var I2I_CONFIG = {
  "spreadsheetId": "1QeDRr1ZvtopKCCvuMf1oeJ33KWEAU3g0ByRYgdNifQ8",
  "sheetName": "Risk Profiling as on onboarding",
  "headers": [
    "S. No.",
    "FULL NAME",
    "Age as on Onboarding",
    "On Boarding Date",
    "Risk Profiling Date",
    "EMAIL ID",
    "Q1. Age Group",
    "Q2.What best describes your income levels?",
    "Q3.Investment Horizon",
    "Q4.Reaction to 20% Portfolio Fall",
    "Q5.Your investment knowledge is best described as",
    "Q6. If you receive a lump sum amount of money. How would you invest it?",
    "SCORE",
    "Profile",
    "Last risk profiling date",
    "Status"
  ],
  "onboardingColumn": 4,
  "riskDateColumn": 5,
  "emailColumn": 6,
  "staffColumns": [
    3,
    4,
    15,
    16
  ],
  "ageGroupSheetLabels": [
    "Below 30 Years",
    "30 - 45 Years",
    "45 - 60 Years",
    "Above 60"
  ],
  "questions": [
    [
      {
        "label": "Below 30 years",
        "score": 4
      },
      {
        "label": "30-45 Years",
        "score": 3
      },
      {
        "label": "45-60 Years",
        "score": 2
      },
      {
        "label": "Above 60",
        "score": 1
      }
    ],
    [
      {
        "label": "I expect my income to increase at a high rate",
        "score": 4
      },
      {
        "label": "I expect my income to remain steady",
        "score": 3
      },
      {
        "label": "I do not have a fixed monthly income",
        "score": 2
      },
      {
        "label": "I am retired and /or do not have a source of income",
        "score": 1
      }
    ],
    [
      {
        "label": "Less than 1 year",
        "score": 1
      },
      {
        "label": "From 1-3 years",
        "score": 2
      },
      {
        "label": "Between 3-5 years",
        "score": 3
      },
      {
        "label": "More than 5 years",
        "score": 4
      }
    ],
    [
      {
        "label": "Cut losses immediately and liquidate all investments. Capital preservation is paramount.",
        "score": 1
      },
      {
        "label": "I would be worried, but would give my investments a little more time.",
        "score": 2
      },
      {
        "label": "I will be ok with volatility and accept decline in portfolio value as a part of investing. I would keep my investments as they are.",
        "score": 3
      },
      {
        "label": "I would add to my investments. I am confident about my investments and will not be worried by notional losses.",
        "score": 4
      }
    ],
    [
      {
        "label": "Limited: I have little/no investment knowledge beyond traditional bank savings accounts and fixed deposits.",
        "score": 1
      },
      {
        "label": "Moderate: I have knowledge and understanding of financial products beyond traditional investments and am aware of related risks.",
        "score": 2
      },
      {
        "label": "Advanced: I have sufficient understanding of various financial products and am a regular investor.",
        "score": 3
      },
      {
        "label": "Extensive: I have extensive knowledge and understanding of investment products, and am an active and experienced investor comfortable making my own investment decisions.",
        "score": 4
      }
    ],
    [
      {
        "label": "I would invest in something that offered moderate current income and which is conservative.",
        "score": 1
      },
      {
        "label": "I would invest in something that offered high current income with a moderate amount of risk.",
        "score": 2
      },
      {
        "label": "I would invest in something that offered high total return with a moderately high amount of risk..",
        "score": 3
      },
      {
        "label": "I would invest in something that offered substantial capital appreciation even though it has a high amount of risk.",
        "score": 4
      }
    ]
  ],
  "bands": [
    {
      "name": "Conservative",
      "min": 6,
      "max": 8
    },
    {
      "name": "Moderate",
      "min": 9,
      "max": 12
    },
    {
      "name": "Moderate - Aggressive",
      "min": 13,
      "max": 17
    },
    {
      "name": "Aggressive",
      "min": 18,
      "max": 24
    }
  ]
};

// Paste the generated Code.gs (not this template) into the sheet's Apps Script project.

// Previously saved rows use these labels. Match them only when retrying a saved assessment.
var I2I_PREVIOUS_ANSWER_TEXT = [
  ['Below 30 years', '30–45 years', '45–60 years', 'Above 60 years'],
  ['I expect my income to increase at a high rate', 'I expect my income to remain steady', 'I do not have a fixed monthly income', 'I am retired and/or do not have a source of income'],
  ['Less than 1 year', 'From 1–3 years', 'Between 3–5 years', 'More than 5 years'],
  [
    [
      'Sell all my investments: Cut losses immediately. Capital preservation is paramount.',
      'Cut losses immediately and liquidate all investments. Capital preservation is paramount',
    ],
    'Feel worried, but wait a little longer: Give my investments a little more time.',
    [
      'Keep my investments as they are: Accept volatility and a decline in value as part of investing.',
      'I will be ok with volatility and accept decline in portfolio value as a part of investing. I would keep my investments as they are',
    ],
    [
      'Add to my investments: Remain confident despite notional losses.',
      'I would add to my investments. I am confident about my investments and will not be worried by notional losses',
    ],
  ],
  [
    'Limited: Little or no knowledge beyond savings accounts and fixed deposits.',
    'Moderate: Understand products beyond traditional investments and their risks.',
    'Advanced: Understand various financial products and invest regularly.',
    'Extensive: An active, experienced investor comfortable making investment decisions.',
  ],
  [
    'Conservative income: Moderate current income with a conservative approach.',
    'Income with moderate risk: High current income with a moderate amount of risk.',
    [
      'Growth with moderately high risk: High total return through income and capital appreciation.',
      'I would invest in something that offered high total return (current income plus capital appreciation) with a moderately high amount of risk.',
    ],
    'Capital appreciation with high risk: Substantial capital appreciation with a high amount of risk.',
  ],
];

function setupRiskProfiler() {
  var secret = PropertiesService.getScriptProperties().getProperty('RISK_PROFILER_SECRET');
  if (!secret || secret.length < 32) throw new Error('Set RISK_PROFILER_SECRET in Project Settings > Script properties first.');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('Google Sheets is busy. Run setup again shortly.');
  try {
  var sheet = i2iSheet_();
  var existing = sheet.getRange(1, 1, 1, I2I_CONFIG.headers.length).getDisplayValues()[0];
  if (sheet.getLastRow() === 0 && existing.every(function(x) { return x === ''; })) {
    sheet.getRange(1, 1, 1, I2I_CONFIG.headers.length).setValues([I2I_CONFIG.headers]);
  }
  i2iCheckHeaders_(sheet, true);
  var idColumn = i2iIdColumn_(sheet);
  if (!idColumn) {
    idColumn = Math.max(sheet.getLastColumn(), I2I_CONFIG.headers.length) + 1;
    if (idColumn > 200) throw new Error('Review the destination columns before setup.');
    if (sheet.getMaxColumns() < idColumn) sheet.insertColumnsAfter(sheet.getMaxColumns(), idColumn - sheet.getMaxColumns());
    sheet.getRange(1, idColumn).setValue('Assessment ID');
  }
  sheet.hideColumns(idColumn);
  SpreadsheetApp.flush();
  console.log(JSON.stringify({status:'ready', spreadsheetId:I2I_CONFIG.spreadsheetId, sheetName:I2I_CONFIG.sheetName, assessmentIdColumn:idColumn}));
  } finally { lock.releaseLock(); }
}

function doGet() {
  return i2iJson_({status:'error',code:'METHOD_NOT_ALLOWED',message:'Use a signed POST request.'});
}

function doPost(e) {
  try {
    var text = e && e.postData && e.postData.contents;
    if (!text || text.length > 20000) return i2iJson_({status:'error',code:'INVALID_REQUEST'});
    var outer = JSON.parse(text);
    var secret = PropertiesService.getScriptProperties().getProperty('RISK_PROFILER_SECRET');
    if (!secret || secret.length < 32) return i2iJson_({status:'error',code:'SETUP_REQUIRED'});
    if (typeof outer.timestamp !== 'string' || !/^\d{13}$/.test(outer.timestamp) || Math.abs(Date.now() - Number(outer.timestamp)) > 300000 || typeof outer.payload !== 'string') return i2iJson_({status:'error',code:'UNAUTHORIZED'});
    var expected = Utilities.computeHmacSha256Signature(outer.timestamp + '.' + outer.payload, secret, Utilities.Charset.UTF_8)
      .map(function(b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
    if (!i2iEqual_(expected, outer.signature)) return i2iJson_({status:'error',code:'UNAUTHORIZED'});
    var payload = JSON.parse(outer.payload);
    if (!payload.destination || payload.destination.spreadsheetId !== I2I_CONFIG.spreadsheetId || payload.destination.sheetName !== I2I_CONFIG.sheetName) return i2iJson_({status:'error',code:'DESTINATION_MISMATCH'});
    if (payload.action !== 'append' && payload.action !== 'probe') return i2iJson_({status:'error',code:'INVALID_REQUEST'});
    var sheet = i2iSheet_();
    i2iCheckHeaders_(sheet);
    var idColumn = i2iIdColumn_(sheet);
    if (!idColumn) return i2iJson_({status:'error',code:'SETUP_REQUIRED'});
    if (payload.action === 'probe') return i2iJson_(i2iResult_({headers:I2I_CONFIG.headers}));
    var record = i2iValidate_(payload.record);
    return i2iJson_(i2iAppend_(sheet, idColumn, record));
  } catch (error) {
    return i2iJson_({status:'error',code:error.message === 'SCHEMA_MISMATCH' ? 'SCHEMA_MISMATCH' : 'WRITE_FAILED'});
  }
}

// Run from the editor to check one synthetic write and surface the native Sheets error there.
function testRiskProfilerSave() {
  var sheet = i2iSheet_();
  i2iCheckHeaders_(sheet, true);
  var idColumn = i2iIdColumn_(sheet);
  if (!idColumn) throw new Error('Run setupRiskProfiler first.');

  var date = new Date();
  var timestamps = date.toISOString();
  var answers = [0, 0, 3, 3, 3, 3];
  var score = answers.reduce(function(total, answer, i) { return total + I2I_CONFIG.questions[i][answer].score; }, 0);
  var band = I2I_CONFIG.bands.find(function(b) { return score >= b.min && score <= b.max; });
  var record = i2iValidate_(Object.assign(i2iDateFields_(date), {
    id: Utilities.getUuid(),
    client: {name:'TEST ONLY - Ideas2Invest Sheets verification',email:'integration-test@example.invalid'},
    answers: answers,
    score: score,
    profile: band.name,
    consentAt: timestamps,
    completedAt: timestamps,
    acknowledgedAt: timestamps,
  }));
  var result = i2iAppend_(sheet, idColumn, record);
  if (result.status !== 'success') throw new Error('Assessment write failed: ' + result.code);
  console.log(JSON.stringify(result));
}

function i2iAppend_(sheet, idColumn, record) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return {status:'error',code:'BUSY'};
  try {
    // Write the ID and assessment together so a retry can find the existing row.
    var last = sheet.getLastRow();
    var match = last > 1 ? sheet.getRange(2, idColumn, last - 1, 1).createTextFinder(record.id).matchEntireCell(true).useRegularExpression(false).findNext() : null;
    if (match) {
      var prior = sheet.getRange(match.getRow(), 1, 1, I2I_CONFIG.headers.length).getValues()[0];
      var expectedValues = i2iRow_(record, prior[0], idColumn).slice(0, I2I_CONFIG.headers.length);
      var same = prior.every(function(value, i) {
        // The distributor can fill these columns after the assessment is saved.
        if (I2I_CONFIG.staffColumns.includes(i + 1)) return true;
        if (i === I2I_CONFIG.riskDateColumn - 1 && value instanceof Date) return Utilities.formatDate(value, sheet.getParent().getSpreadsheetTimeZone(), 'yyyy-MM-dd') === record.assessedDate;
        // Accept an earlier full-email row without creating a second assessment.
        if (i === I2I_CONFIG.emailColumn - 1) {
          var email = String(value).replace(/^'/, '');
          return email === record.client.email || email === i2iMaskEmail_(record.client.email);
        }
        var storedText = String(value).replace(/^'/, '');
        if (storedText === String(expectedValues[i]).replace(/^'/, '')) return true;
        var questionIndex = i - I2I_CONFIG.emailColumn;
        // Also accept rows saved with the original questionnaire label before the dropdown mapping.
        if (questionIndex === 0 && storedText === record.questionAnswers[0]) return true;
        var previousOptions = I2I_PREVIOUS_ANSWER_TEXT[questionIndex];
        return !!previousOptions && [].concat(previousOptions[record.answers[questionIndex]]).includes(storedText);
      });
      if (!same) return {status:'error',code:'CONFLICT'};
      return i2iResult_({assessmentId:record.id,row:match.getRow(),duplicate:true});
    }
    var serials = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
    var nextSerial = serials.reduce(function(max, row) { return typeof row[0] === 'number' && Number.isFinite(row[0]) ? Math.max(max, row[0]) : max; }, 0) + 1;
    var rowNumber = Math.max(last + 1, 2);
    if (rowNumber > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), rowNumber - sheet.getMaxRows());
    sheet.getRange(rowNumber, 1, 1, idColumn).setValues([i2iRow_(record, nextSerial, idColumn)]);
    SpreadsheetApp.flush();
    // Commit the assessment before optional formatting, which can also fail at flush time.
    try {
      sheet.getRange(rowNumber, I2I_CONFIG.onboardingColumn, 1, 2).setNumberFormat('dd/MM/yy');
      sheet.hideColumns(idColumn);
      SpreadsheetApp.flush();
    } catch (ignored) {}
    return i2iResult_({assessmentId:record.id,row:rowNumber,duplicate:false});
  } finally { lock.releaseLock(); }
}

function i2iSheet_() {
  var sheet = SpreadsheetApp.openById(I2I_CONFIG.spreadsheetId).getSheetByName(I2I_CONFIG.sheetName);
  if (!sheet) throw new Error('SCHEMA_MISMATCH');
  return sheet;
}
function i2iNormalize_(value) { return String(value).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function i2iCheckHeaders_(sheet, explain) {
  var actual = sheet.getRange(1, 1, 1, I2I_CONFIG.headers.length).getDisplayValues()[0];
  I2I_CONFIG.headers.forEach(function(value, i) {
    if (i2iNormalize_(value) !== i2iNormalize_(actual[i])) {
      throw new Error(explain ? 'SCHEMA_MISMATCH: column ' + (i + 1) + ' expected "' + value + '" but found "' + actual[i] + '". Check the header row.' : 'SCHEMA_MISMATCH');
    }
  });
}
function i2iIdColumn_(sheet) {
  var width = Math.max(sheet.getLastColumn(), I2I_CONFIG.headers.length);
  if (width > 200) throw new Error('SCHEMA_MISMATCH');
  var headers = sheet.getRange(1, 1, 1, width).getDisplayValues()[0];
  var found = headers.reduce(function(cols, h, i) { if (i2iNormalize_(h) === 'assessmentid') cols.push(i + 1); return cols; }, []);
  if (found.length > 1 || (found.length && found[0] <= I2I_CONFIG.headers.length)) throw new Error('SCHEMA_MISMATCH');
  return found[0] || 0;
}
function i2iValidate_(r) {
  if (!r || typeof r.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(r.id) || !r.client || typeof r.client.name !== 'string' || typeof r.client.email !== 'string' || !Array.isArray(r.answers) || r.answers.length !== 6 || !r.consentAt || !r.acknowledgedAt) throw new Error('INVALID_RECORD');
  var score = 0;
  r.questionAnswers = r.answers.map(function(a, i) {
    var option = I2I_CONFIG.questions[i][a];
    if (!Number.isInteger(a) || !option) throw new Error('INVALID_RECORD');
    score += option.score;
    return option.label;
  });
  var band = I2I_CONFIG.bands.filter(function(b) { return score >= b.min && score <= b.max; })[0];
  var date = new Date(r.completedAt);
  if (!Number.isFinite(date.getTime())) throw new Error('INVALID_RECORD');
  var dateFields = i2iDateFields_(date);
  if (r.score !== score || r.profile !== band.name || r.assessedDate !== dateFields.assessedDate || r.dateSerial !== dateFields.dateSerial) throw new Error('INVALID_RECORD');
  return r;
}
function i2iDateFields_(date) {
  var assessedDate = Utilities.formatDate(date, 'Asia/Kolkata', 'yyyy-MM-dd');
  var dateSerial = (Date.parse(assessedDate + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 86400000;
  return {assessedDate:assessedDate,dateSerial:dateSerial};
}
function i2iCell_(value) { return typeof value === 'string' && /^\s*[=+\-@]/.test(value) ? "'" + value : value; }
function i2iMaskEmail_(value) {
  var email = String(value).trim();
  var at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return value;
  var local = email.slice(0, at);
  if (/^.{1,2}\*{5}$/u.test(local)) return email;
  return Array.from(local).slice(0, 2).join('') + '*****' + email.slice(at);
}
function i2iRow_(r, serial, width) {
  var ageGroupLabel = I2I_CONFIG.ageGroupSheetLabels[r.answers[0]];
  var row = [serial, r.client.name, '', '', r.dateSerial, i2iMaskEmail_(r.client.email), ageGroupLabel]
    .concat(r.questionAnswers.slice(1), [r.score, r.profile, '', '']);
  while (row.length < width) row.push('');
  row[width - 1] = r.id;
  return row.map(i2iCell_);
}
function i2iEqual_(a, b) {
  if (typeof b !== 'string' || a.length !== b.length) return false;
  var mismatch = 0; for (var i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
function i2iResult_(data) { return Object.assign({status:'success',spreadsheetId:I2I_CONFIG.spreadsheetId,sheetName:I2I_CONFIG.sheetName}, data); }
function i2iJson_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
