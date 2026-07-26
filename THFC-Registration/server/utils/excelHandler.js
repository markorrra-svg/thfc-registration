/**
 * excelHandler.js
 * ----------------------------------------------------------------
 * Manages responses.xlsx — creates the workbook with headers on
 * first run, and appends one new row per submission. Existing rows
 * are NEVER overwritten; ExcelJS reads the current file (if any),
 * adds a row, and re-saves it.
 *
 * A simple in-process queue (writeLock) prevents two simultaneous
 * submissions from corrupting the file if they both try to
 * read-modify-write at the same time.
 * ----------------------------------------------------------------
 */

const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

const RESPONSES_PATH = path.join(__dirname, '..', 'responses.xlsx');

const COLUMNS = [
  { header: 'Timestamp', key: 'timestamp', width: 22 },
  { header: 'Parent Name', key: 'parentName', width: 22 },
  { header: 'Children', key: 'children', width: 40 },
  { header: 'City', key: 'city', width: 16 },
  { header: 'Country', key: 'country', width: 16 },
  { header: 'Whatsapp', key: 'whatsapp', width: 18 },
  { header: 'Email', key: 'email', width: 26 },
  { header: 'Preferred Language', key: 'preferredLanguage', width: 16 },
  { header: 'Mother Challenge', key: 'motherChallenge', width: 32 },
  { header: 'Homeschool Challenge', key: 'homeschoolChallenge', width: 32 },
  { header: 'Fears', key: 'fears', width: 32 },
  { header: 'Question 1', key: 'question1', width: 26 },
  { header: 'Question 2', key: 'question2', width: 26 },
  { header: 'Question 3', key: 'question3', width: 26 },
  { header: 'Session Expectations', key: 'sessionExpectations', width: 32 },
  { header: 'Weakness', key: 'weakness', width: 28 },
  { header: 'Strength', key: 'strength', width: 28 },
  { header: 'Child Strengths', key: 'childStrengths', width: 40 },
  { header: 'Child Expectations', key: 'childExpectations', width: 40 },
  { header: 'Receipt File Name', key: 'receiptFileName', width: 26 },
  { header: 'Receipt File Path', key: 'receiptFilePath', width: 30 },
];

let writeLock = Promise.resolve();

async function getOrCreateWorkbook() {
  const workbook = new ExcelJS.Workbook();
  const isNewFile = !fs.existsSync(RESPONSES_PATH);

  let sheet;
  if (!isNewFile) {
    await workbook.xlsx.readFile(RESPONSES_PATH);
    sheet = workbook.getWorksheet('Responses');
  }
  if (!sheet) {
    sheet = workbook.addWorksheet('Responses');
  }

  // IMPORTANT: ExcelJS does NOT persist column "key" metadata inside the
  // .xlsx file itself — it's an in-memory-only concept. After
  // workbook.xlsx.readFile() on an existing file, sheet.columns exists
  // (matching the on-disk column widths/headers) but each column's `key`
  // is undefined. Re-applying COLUMNS here restores the key -> column
  // mapping that sheet.addRow(object) relies on, on every single run —
  // not just when the sheet is brand new. Because the header text is
  // identical, this is idempotent for existing rows/headers.
  sheet.columns = COLUMNS;

  if (isNewFile) {
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDCEFF7' },
    };
  }

  return { workbook, sheet };
}

/**
 * Appends one row to responses.xlsx. Queues concurrent calls so
 * simultaneous submissions never race on the same file.
 * @param {Object} rowData - keys must match COLUMNS[].key
 */
function appendResponseRow(rowData) {
  const task = writeLock.then(async () => {
    const { workbook, sheet } = await getOrCreateWorkbook();
    sheet.addRow(rowData);
    await workbook.xlsx.writeFile(RESPONSES_PATH);
    return true;
  });

  // Keep the chain alive even if this particular write fails, so
  // future submissions aren't blocked forever.
  writeLock = task.catch(() => {});
  return task;
}

module.exports = { appendResponseRow, RESPONSES_PATH };
