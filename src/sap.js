const { net } = require("electron");

function settings() {

  const { SAP_SERVICE_LAYER_URL, SAP_COMPANY_DB, SAP_USERNAME, SAP_PASSWORD } =
    process.env;

  if (
    !SAP_SERVICE_LAYER_URL ||
    !SAP_COMPANY_DB ||
    !SAP_USERNAME ||
    !SAP_PASSWORD
  ) {
    throw new Error(
      "Configure SAP_SERVICE_LAYER_URL, SAP_COMPANY_DB, SAP_USERNAME e SAP_PASSWORD no ambiente.",
    );

  }

  const base = new URL(SAP_SERVICE_LAYER_URL);

  if (base.protocol !== "https:" || !base.pathname.endsWith("/b1s/v1/")) {
    throw new Error("A URL do Service Layer deve usar HTTPS e terminar em /b1s/v1/.",);
  }

  return {
    base,
    company: SAP_COMPANY_DB,
    username: SAP_USERNAME,
    password: SAP_PASSWORD,
  };
}

function sapError(payload, status) {

  const detail =
    payload?.error?.message?.value ||
    payload?.error?.message ||
    payload?.message;

  return new Error(

    typeof detail === "string"
      ? detail
      : `Service Layer retornou HTTP ${status}.`,
  );
}

async function request(base, route, body, cookie) {

  const headers = { Accept: "application/json" };

  if (body) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;

  const response = await net.fetch(new URL(route, base).toString(), {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
    bypassCustomProtocolHandlers: true,
  });

  const raw = await response.text();

  let payload;

  try {
    payload = raw ? JSON.parse(raw) : null;

  } catch {
    payload = null;

  }

  if (!response.ok) throw sapError(payload, response.status);

  return {
    payload,
    response
  };
}

function sessionCookie(response, payload) {
  const cookies =
    response.headers.getSetCookie?.() || [response.headers.get("set-cookie")].filter(Boolean);

  const pairs = cookies
    .map((value) => value.split(";")[0])
    .filter((value) => /^(B1SESSION|ROUTEID)=/i.test(value));

  if (
    !pairs.some((value) => value.startsWith("B1SESSION=")) &&
    payload?.SessionId

  ) {
    pairs.push(`B1SESSION=${payload.SessionId}`);

  }

  if (!pairs.some((value) => value.startsWith("B1SESSION=")))
    throw new Error("Login sem sessão B1SESSION.");

  return pairs.join("; ");

}

async function login() {
  const config = settings();

  const { payload, response } = await request(config.base, "Login", {
    CompanyDB: config.company,
    Password: config.password,
    UserName: config.username,
  });

  return {
    base: config.base,
    cookie: sessionCookie(response, payload)
  };
}

async function cancelInvoice(session, docEntry, comments) {

  if (!Number.isSafeInteger(docEntry) || docEntry <= 0)
    throw new Error("DocEntry|Doc deve ser um número inteiro positivo.");

  await request(
    session.base,
    "InvoicesService_Cancel2",

    {
      Document:
      {
        DocEntry: docEntry,
        Comments: comments
      }
    },
    session.cookie,

  );
}

async function logout(session) {
  await request(session.base, "Logout", null, session.cookie);

}

async function ping() {
  const session = await login();

  try {
    return true;
  } finally {
    await logout(session);
  }
}

module.exports = { login, cancelInvoice, logout, ping, settings };
