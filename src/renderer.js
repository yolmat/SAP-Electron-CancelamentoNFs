const byId = (id) => document.getElementById(id);

let entries = [];
let busy = false;

function message(value) {

  byId("notice").textContent = value;
  byId("notice").hidden = !value;

}

function canProcess() {

  byId("process").disabled =
    busy || !entries.length || !byId("reason").value.trim();

}

function render() {

  const done = entries.filter(
    (item) => item.status === "success" || item.status === "error",
  ).length;

  const success = entries.filter((item) => item.status === "success").length;

  byId("count").textContent =
    `${entries.length} documento${entries.length === 1 ? "" : "s"}`;

  byId("total").textContent = entries.length;

  byId("pending").textContent = entries.length - success;

  byId("success").textContent = success;

  const percent = entries.length
    ? Math.round((done / entries.length) * 100)
    : 0;

  byId("progress").setAttribute("aria-valuenow", String(percent));

  byId("progress-fill").style.width = `${percent}%`;

  const body = byId("rows");

  body.replaceChildren();

  if (!entries.length) {
    const tr = body.insertRow();

    tr.className = "empty";

    const td = tr.insertCell();

    td.colSpan = 2;
    td.textContent = "Anexe uma planilha para visualizar os documentos aqui.";

    return;
  }
  for (const item of entries) {

    const tr = body.insertRow();

    const documentCell = tr.insertCell();

    const title = document.createElement("strong");

    title.textContent = `DocEntry ${item.docEntry}`;

    documentCell.append(title);

    const line = document.createElement("small");

    line.textContent = `Linha ${item.row}${item.vgv ? ` · VGV ${item.vgv}` : ""}`;

    documentCell.append(line);

    const statusCell = tr.insertCell();
    const badge = document.createElement("span");

    badge.className = `badge ${item.status}`;
    badge.textContent = {
      idle: "Sem envio",
      processing: "Enviando",
      success: "Cancelada",
      error: "Não cancelada",
    }[item.status];

    statusCell.append(badge);

    if (item.status === "error") {
      const detail = document.createElement("span");

      detail.className = "detail";
      detail.textContent = item.message;

      statusCell.append(detail);

    }
  }
}

async function checkConnection() {

  byId("connection").className = "connection";
  byId("connection").lastChild.textContent = " Verificando SAP...";

  const result = await window.lopes.ping();

  byId("connection").className =
    `connection ${result.ok ? "online" : "offline"}`;

  byId("connection").lastChild.textContent = result.ok
    ? " SAP conectado"
    : " SAP desconectado";

  byId("connection").title = result.error || "";
}

byId("reason").addEventListener("input", canProcess);
byId("check").addEventListener("click", checkConnection);

byId("template").addEventListener("click", async () => {
  try {
    await window.lopes.template();
  } catch (error) {
    message(error.message);
  }
});

byId("upload").addEventListener("click", async () => {

  try {
    const sheet = await window.lopes.open();

    if (!sheet) return;
    entries = sheet.rows.map((row) => ({
      ...row,
      status: "idle",
      message: "",
    }));

    byId("file-name").textContent = sheet.name;

    message("");
    render();
    canProcess();
  } catch (error) {
    entries = [];

    byId("file-name").textContent = "Nenhuma planilha válida";

    message(error.message);
    render();
    canProcess();
  }

});

window.lopes.onRow((update) => {

  Object.assign(entries[update.index], update);
  render();

});

window.lopes.onWarning(message);

byId("process").addEventListener("click", async () => {

  if (!entries.length || busy || !byId("reason").value.trim()) return;

  if (!confirm(`Confirmar o cancelamento de ${entries.length} nota(s)? Esta operação não pode ser desfeita.`,)) return;

  busy = true;

  canProcess();

  byId("upload").disabled = true;
  byId("reason").disabled = true;

  message("");
  entries.forEach((item) => {
    item.status = "idle";
    item.message = "";
  });

  render();

  try {

    await window.lopes.process(byId("reason").value);

    const failures = entries.filter((item) => item.status === "error").length;

    if (failures)
      message(
        `${failures} documento(s) não foram cancelados. Confira os motivos na tabela.`,
      );

  } catch (error) {
    message(`Não foi possível iniciar o lote: ${error.message}`);

  } finally {
    busy = false;

    byId("upload").disabled = false;
    byId("reason").disabled = false;

    canProcess();
  }
});

checkConnection();