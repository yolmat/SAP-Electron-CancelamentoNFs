const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("lopes", {

  ping: () => ipcRenderer.invoke("sap:ping"),

  template: () => ipcRenderer.invoke("sheet:template"),

  open: () => ipcRenderer.invoke("sheet:open"),

  process: (comments) => ipcRenderer.invoke("sap:process", comments),

  onRow: (callback) =>
    ipcRenderer.on("sap:row", (_event, value) => callback(value)),

  onWarning: (callback) =>
    ipcRenderer.on("sap:warning", (_event, value) => callback(value)),
});
