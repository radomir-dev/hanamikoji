import readline from "node:readline";

const modulePath = process.argv[2];
let hanamikojiAction;
try {
  const mod = await import(modulePath);
  hanamikojiAction =
    mod.hanamikoji_action ?? mod.HanamikojiAction ?? mod.hanamikojiAction ??
    (typeof mod.default === "function" ? mod.default : null);
  if (typeof hanamikojiAction !== "function") {
    throw new Error("module has no hanamikoji_action export");
  }
} catch (error) {
  console.error(`failed to load T3 bridge: ${error?.stack ?? error}`);
  process.exit(1);
}

process.stdout.write(JSON.stringify({ ready: true }) + "\n");

const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  if (!line.trim()) continue;
  let response;
  try {
    const request = JSON.parse(line);
    const reply = hanamikojiAction(
      request.history ?? "",
      request.cards ?? "",
      Int8Array.from(request.board ?? []),
    );
    response = { ok: true, reply };
  } catch (error) {
    response = { ok: false, error: String(error?.message ?? error) };
  }
  process.stdout.write(JSON.stringify(response) + "\n");
}
