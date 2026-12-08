// Klient Telegram Bot API (tylko to, czego Janek potrzebuje).
// TELEGRAM_API_BASE pozwala podmienić serwer w testach.
import net from "node:net";
import { ukryj } from "./wspolne.mjs";

// Maszyny GitHuba nie mają IPv6, a Node przy łączeniu daje każdemu adresowi domyślnie tylko 250 ms.
// Przy wolniejszej trasie do Telegrama kończyło się to błędem „fetch failed / ETIMEDOUT” (06.12 i 08.12.2026).
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);

const baza = () => process.env.TELEGRAM_API_BASE || "https://api.telegram.org";
const token = () => process.env.TELEGRAM_BOT_TOKEN;

// Przerwy między kolejnymi próbami (ms). TELEGRAM_PRZERWY="0,0" skraca je w testach.
const przerwy = () =>
  (process.env.TELEGRAM_PRZERWY || "5000,15000,30000").split(",").map((x) => Number(x) || 0);
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));

// Błędy, przy których zapytanie na pewno nie dotarło do Telegrama (można bezpiecznie ponowić).
const BLEDY_POLACZENIA = new Set(["ETIMEDOUT", "ENETUNREACH", "ECONNREFUSED", "EHOSTUNREACH", "EAI_AGAIN", "ENOTFOUND", "UND_ERR_CONNECT_TIMEOUT"]);
function bladPolaczenia(e) {
  const kody = [e?.cause?.code, ...(e?.cause?.errors || []).map((x) => x.code)];
  return kody.some((k) => BLEDY_POLACZENIA.has(k));
}

// fetch z ponawianiem: przy braku połączenia, 429 (z retry_after) i chwilowych błędach serwera.
async function zapytanie(url, opcje) {
  const lista = przerwy();
  for (let proba = 0; ; proba++) {
    let powod;
    try {
      const odp = await fetch(url, opcje);
      if (![429, 500, 502, 503, 504].includes(odp.status) || proba >= lista.length) return odp;
      const dane = await odp.clone().json().catch(() => ({}));
      const sek = dane?.parameters?.retry_after;
      powod = `HTTP ${odp.status}`;
      await czekaj(sek ? Math.min(sek, 60) * 1000 : lista[proba]);
    } catch (e) {
      if (!bladPolaczenia(e) || proba >= lista.length) throw e;
      powod = e.cause?.code || e.message;
      await czekaj(lista[proba]);
    }
    console.log(`Telegram: ponawiam (${powod}), próba ${proba + 2} z ${lista.length + 1}`);
  }
}

async function wywolaj(metoda, parametry = {}) {
  const odp = await zapytanie(`${baza()}/bot${token()}/${metoda}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(parametry),
  });
  const dane = await odp.json().catch(() => ({}));
  if (!dane.ok) throw new Error(ukryj(`Telegram ${metoda}: ${odp.status} ${dane.description || ""}`.trim()));
  return dane.result;
}

export const pobierzAktualizacje = (offset) =>
  wywolaj("getUpdates", { offset, timeout: 0, allowed_updates: ["message"] });

export const kimJestem = () => wywolaj("getMe");

export async function pobierzPlik(fileId) {
  const plik = await wywolaj("getFile", { file_id: fileId });
  const odp = await zapytanie(`${baza()}/file/bot${token()}/${plik.file_path}`);
  if (!odp.ok) throw new Error(`Telegram: nie udało się pobrać pliku (${odp.status})`);
  return { bufor: Buffer.from(await odp.arrayBuffer()), sciezka: plik.file_path };
}

export function wyslij(chatId, tekst, odpowiedzNa = null) {
  const p = { chat_id: chatId, text: tekst, link_preview_options: { is_disabled: false } };
  if (odpowiedzNa) p.reply_parameters = { message_id: odpowiedzNa, allow_sending_without_reply: true };
  return wywolaj("sendMessage", p);
}
