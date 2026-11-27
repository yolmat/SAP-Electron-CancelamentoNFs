const path = require("path");
const { app, BrowserWindow, dialog, ipcMain } = require("electron");

require("dotenv").config({
  path: path.join(
    app.isPackaged
      ? path.dirname(process.execPath)
      : path.join(__dirname, ".."),
    ".env",
  ),
});

const { parseSpreadsheet, createTemplate } = require("./spreadsheet");
const sap = require("./sap");

let window;
let loadedRows = [];
let running = false;

function send(channel, data) {
  if (window && !window.isDestroyed()) window.webContents.send(channel, data);
}

function createWindow() {
  window = new BrowserWindow({
    width: 1250,
    height: 850,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#f8f8f8",
    title: "Lopes | Cancelamento de Notas | SAP Business One",
    icon: path.join(__dirname, "..", "assets", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.removeMenu();

  window.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(() => {

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("sap:ping", async () => {

  try {
    await sap.ping();
    return { ok: true };

  } catch (error) {
    return {
      ok: false,
      error: error.message
    };
  }

});

ipcMain.handle("sheet:template", async () => {

  const result = await dialog.showSaveDialog(window, {
    defaultPath: "modelo-cancelamento-lopes.xlsx",
    filters: [
      {
        name: "Excel",
        extensions: ["xlsx"]
      }
    ],
  });

  if (!result.canceled && result.filePath)
    await createTemplate(result.filePath);
  return !result.canceled;

});
ipcMain.handle("sheet:open", async () => {

  if (running) throw new Error("Aguarde o processamento terminar.");

  const result = await dialog.showOpenDialog(window, {
    properties: ["openFile"],
    filters: [
      {
        name: "Excel",
        extensions: ["xlsx"]
      }
    ],
  });

  if (result.canceled) return null;

  loadedRows = [];
  loadedRows = await parseSpreadsheet(result.filePaths[0]);

  return {
    name: path.basename(result.filePaths[0]),
    rows: loadedRows
  };

});

ipcMain.handle("sap:process", async (_event, comments) => {

  if (running) throw new Error("Já existe um lote em andamento.");

  if (!loadedRows.length)
    throw new Error("Anexe uma planilha válida antes de processar.");

  if (
    typeof comments !== "string" ||
    !comments.trim() ||
    comments.length > 1000
  )
    throw new Error("Informe um motivo de até 1000 caracteres.");
  running = true;

  let session;

  try {
    session = await sap.login();
    let next = 0;

    const workers = Array.from(
      {
        length: Math.min(5, loadedRows.length)
      },

      async () => {

        while (next < loadedRows.length) {

          const index = next++;
          const item = loadedRows[index];

          send("sap:row", {
            index,
            status: "processing"
          });

          try {
            await sap.cancelInvoice(session, item.docEntry, comments.trim());

            send("sap:row", {
              index, status: "success",
              message: "Cancelada"
            });

          } catch (error) {
            send("sap:row", {
              index,
              status: "error",
              message: error.message
            });
          }
        }
      },
    );

    await Promise.all(workers);
    return { ok: true };

  } finally {
    try {
      if (session) await sap.logout(session);
    } catch (error) {
      send("sap:warning",
        `Logout falhou: ${error.message}`
      );
    }

    running = false;
  }
});
