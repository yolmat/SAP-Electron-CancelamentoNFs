const ExcelJS = require("exceljs");

const HEADERS = ["DocEntry|Doc", "Numero de documento da VGV"];

async function parseSpreadsheet(filePath) {
  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.readFile(filePath);

  const sheet = workbook.worksheets[0];

  if (!sheet) throw new Error("A planilha não contém uma aba.");

  const a1 = String(sheet.getCell("A1").value || "").trim();

  if (a1 !== HEADERS[0])
    throw new Error("Cabeçalho inválido. Use a planilha padrão.");

  const rows = [];

  for (let number = 2; number <= sheet.rowCount; number++) {

    const raw = sheet.getCell(number, 1).value;
    const extra = sheet.getCell(number, 2).value;

    if (
      (raw === null || raw === undefined || raw === "") &&
      (extra === null || extra === undefined || extra === "")
    )
      continue;

    const value =
      typeof raw === "number"
        ? raw
        : typeof raw === "string" && /^\d+$/.test(raw.trim())
          ? Number(raw.trim())
          : NaN;

    if (!Number.isSafeInteger(value) || value <= 0)
      throw new Error(`Linha ${number}: DocEntry|Doc deve ser um número inteiro positivo.`,);

    rows.push({
      row: number,
      docEntry: value,
      vgv: extra == null ? "" : String(extra),
    });

  }
  if (!rows.length)
    throw new Error("A planilha não contém DocEntry|Doc para processar.");
  return rows;
}

async function createTemplate(filePath) {

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Cancelamentos");

  sheet.columns = [
    {
      header: HEADERS[0],
      key: "docEntry",
      width: 20
    },
  ];

  sheet.getRow(1).font = {
    bold: true,
    color: {
      argb: "FFFFFFFF"
    }
  };

  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFEB194B" },
  };

  await workbook.xlsx.writeFile(filePath);
}

module.exports = { parseSpreadsheet, createTemplate };
