const test = require("node:test");
const assert = require("node:assert/strict");

const fs = require("node:fs/promises");
const os = require("node:os");

const path = require("node:path");

const ExcelJS = require("exceljs");

const { createTemplate, parseSpreadsheet } = require("../src/spreadsheet");

test("modelo é legível e conserva DocEntry e número VGV", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lopes-planilha-"));

  try {
    const file = path.join(dir, "modelo.xlsx");

    await createTemplate(file);

    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(file);

    workbook.worksheets[0].addRow([123, "VGV-42"]);

    await workbook.xlsx.writeFile(file);

    assert.deepEqual(await parseSpreadsheet(file), [
      { row: 2, docEntry: 123, vgv: "VGV-42" },
    ]);

  } finally {
    await fs.rm(dir, { recursive: true, force: true });

  }
});

test("rejeita DocEntry|Doc inválido antes do processamento", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lopes-planilha-"));

  try {
    const file = path.join(dir, "modelo.xlsx");

    await createTemplate(file);

    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(file);

    workbook.worksheets[0].addRow(["12A", ""]);

    await workbook.xlsx.writeFile(file);

    await assert.rejects(parseSpreadsheet(file), /Linha 2.*DocEntry/);

  } finally {
    await fs.rm(dir, { recursive: true, force: true });

  }
});
