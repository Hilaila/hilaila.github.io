// GeoTerraChain QFS — test de la page « Pool GTCπ » (pool-gtcp.html, application Pi Testnet).
// Le Pi Testnet est simulé (aucun appel réel) : jeton absent, jeton émis sans pool, pool ouvert,
// Pi Testnet injoignable. Vérifie aussi l'adresse principale (Mainnet) : aucune lecture du
// Pi Testnet et page absente du menu ; et le fichier pi.toml (route Vercel, texte simple).
// Usage : node tests/pool.js [dossier]   (requis : npm install --no-save playwright)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const EMETTEUR = "GA6HCMBLTZS5VYYBCATRBRZ3BZJMAFUDKYYF6AH6MVCMGWMRDNSWJPIH"; // adresse d'essai
const HORIZON = "https://api.testnet.minepi.com";
const mime = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".txt": "text/plain", ".toml": "text/plain", ".jpg": "image/jpeg" };

let ok = 0, ko = 0;
const check = (c, m) => { if (c) { ok++; console.log("✓ " + m); } else { ko++; console.log("✗ " + m); if (process.env.GITHUB_ACTIONS) console.log("::error title=Pool GTCπ::" + m); } };

const POOL = { _embedded: { records: [{ id: "p1", fee_bp: 30, total_shares: "2449.4897", total_trustlines: "3",
  reserves: [{ asset: "native", amount: "1000.0000000" }, { asset: "GTCP:" + EMETTEUR, amount: "6000.0000000" }] }] } };
const JETON = { _embedded: { records: [{ asset_code: "GTCP", asset_issuer: EMETTEUR, accounts: { authorized: 4 }, balances: { authorized: "10000.0000000" } }] } };
const VIDE = { _embedded: { records: [] } };

async function ouvrir(browser, hote, cas, emetteur) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { try { localStorage.setItem("gtcLang", "fr"); sessionStorage.setItem("gtcSplash", "1"); } catch (e) {} });
  const appels = [];
  await ctx.route("https://" + hote + "/**", async (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname); if (p.endsWith("/")) p += "index.html";
    if (p === "/.well-known/pi.toml") {
      if (hote === "hilaila.github.io") return route.fulfill({ status: 404, body: "" });
      const s = fs.readFileSync(path.join(ROOT, "pi-testnet.toml"), "utf8").replace(/issuer="[^"]*"/, 'issuer="' + EMETTEUR + '"');
      return route.fulfill({ status: 200, contentType: "text/plain; charset=utf-8", body: s });
    }
    if (p === "/pool-gtcp.js") {
      const s = fs.readFileSync(path.join(ROOT, "pool-gtcp.js"), "utf8").replace(/emetteur: "[^"]*"/, 'emetteur: "' + emetteur + '"');
      return route.fulfill({ status: 200, contentType: "text/javascript", body: s });
    }
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ status: 200, contentType: mime[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await ctx.route(HORIZON + "/**", (route) => {
    const u = route.request().url(); appels.push(u);
    if (cas === "panne") return route.fulfill({ status: 503, body: "" });
    const j = (o) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
    if (u.includes("/accounts/")) return j({ id: EMETTEUR, home_domain: cas === "pool" ? "gtcqfs-testnet.vercel.app" : undefined });
    if (u.includes("/assets?")) return j(cas === "absent" ? VIDE : JETON);
    if (u.includes("/liquidity_pools?")) return j(cas === "pool" ? POOL : VIDE);
    return route.fulfill({ status: 404, body: "" });
  });
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("https://" + hote + "/pool-gtcp.html");
  await page.waitForFunction(() => document.getElementById("etat").getAttribute("aria-busy") === "false", null, { timeout: 8000 }).catch(() => {});
  const txt = (await page.locator("#etat").innerText()).replace(/[\u202f\u00a0]/g, " ");
  const etapes = await page.$$eval("#etapes li", (l) => l.map((x) => x.className));
  return { ctx, page, txt, etapes, appels, errs };
}

(async () => {
  const browser = await chromium.launch();
  const T = "hilailagithubio-testnet.vercel.app";

  let r = await ouvrir(browser, "hilaila.github.io", "pool", EMETTEUR);
  check(r.txt.includes("application Pi Testnet") && r.txt.includes("Mainnet"), "Adresse principale : message « application Pi Testnet »");
  check(r.appels.length === 0, "Adresse principale : aucune lecture du Pi Testnet");
  await r.page.click(".gtc-menu-btn").catch(() => {});
  const menuP = await r.page.$$eval("#gtc-menu a", (l) => l.map((a) => a.getAttribute("href")));
  check(menuP.length > 0 && !menuP.includes("/pool-gtcp.html") && menuP.includes("/pioneer.html"), "Adresse principale : page absente du menu");
  check(r.errs.length === 0, "Adresse principale : aucune erreur JavaScript");
  await r.ctx.close();

  r = await ouvrir(browser, T, "pool", "");
  check(r.txt.includes("En préparation") && r.appels.length === 0, "Testnet sans émetteur : « En préparation », aucune lecture");
  check(r.etapes.every((c) => c === "wait"), "Testnet sans émetteur : 6 étapes en attente");
  await r.page.click(".gtc-menu-btn").catch(() => {});
  const menuT = await r.page.$$eval("#gtc-menu a", (l) => l.map((a) => a.getAttribute("href")));
  check(menuT.includes("/pool-gtcp.html"), "Testnet : page présente dans le menu"); if (!menuT.includes("/pool-gtcp.html")) console.log(menuT);
  await r.ctx.close();

  r = await ouvrir(browser, T, "absent", EMETTEUR);
  check(r.txt.includes("aucun GTCπ de test n'est encore émis"), "Émetteur sans jeton : message adapté");
  check(r.etapes[0] === "ok" && r.etapes.slice(1, 4).every((c) => c === "wait"), "Émetteur sans jeton : étape 1 faite seulement (+ pi.toml)");
  await r.ctx.close();

  r = await ouvrir(browser, T, "sansPool", EMETTEUR);
  check(r.txt.includes("pool à créer") && r.txt.includes("10 000") && r.txt.includes("4"), "Jeton sans pool : circulation 10 000 GTCπ, 4 comptes");
  check(r.etapes[1] === "ok" && r.etapes[2] === "ok" && r.etapes[5] === "wait", "Jeton sans pool : étapes 2-3 faites, 6 en attente");
  await r.ctx.close();

  r = await ouvrir(browser, T, "pool", EMETTEUR);
  check(r.txt.includes("6 000 GTCπ") && r.txt.includes("1 000 Pi"), "Pool : réserves 6 000 GTCπ et 1 000 Pi de test");
  check(/0,166667/.test(r.txt), "Pool : prix indicatif 0,166667 Pi de test / GTCπ");
  check(r.txt.includes("0,3 %"), "Pool : frais 0,3 %");
  check(/Comptes détenteurs de GTCπ\s*4/.test(r.txt), "Pool : comptes détenteurs de GTCπ affichés (4)");
  check(r.txt.includes("1 Pi de test donnerait environ 5,976 GTCπ"), "Pool : exemple de swap calculé (x · y = k, frais 0,30 %)");
  const swap = await r.page.$$eval("#swap-ou-ordre ol.how li", (l) => l.length);
  check(swap === 6, "Section « Swap ou ordre ? » : 6 explications");
  check(r.etapes.every((c) => c === "ok"), "Pool : 6 étapes faites (domaine et pi.toml compris)");
  await r.page.click('.lang button[data-l="en"]');
  const en = (await r.page.locator("#etat").innerText()).replace(/[\u202f\u00a0]/g, " ");
  check(en.includes("GTCπ reserve") && en.includes("6,000"), "Pool : affichage en anglais");
  check(r.errs.length === 0, "Pool : aucune erreur JavaScript");
  await r.ctx.close();

  r = await ouvrir(browser, T, "panne", EMETTEUR);
  check(r.txt.includes("impossible pour le moment"), "Pi Testnet injoignable : message d'erreur clair");
  await r.ctx.close();

  const toml = fs.readFileSync(path.join(ROOT, "pi-testnet.toml"), "utf8");
  check(["code=", "issuer=", "name=", "desc=", "image=\"https://"].every((k) => toml.includes(k)) && toml.includes("[[CURRENCIES]]"), "pi.toml : champs obligatoires de Pi présents");
  check(!/S[A-Z2-7]{55}/.test(toml), "pi.toml : aucune clé secrète");
  const emis = (fs.readFileSync(path.join(ROOT, "pool-gtcp.js"), "utf8").match(/emetteur: "([^"]*)"/) || [])[1];
  check(emis && toml.includes('issuer="' + emis + '"'), "pi.toml et page : même adresse d'Émetteur");
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  const rt = v.routes.find((x) => x.src === "/.well-known/pi.toml");
  check(rt && rt.dest === "/pi-testnet.toml" && /text\/plain/.test(rt.headers["Content-Type"]), "vercel.json : pi.toml servi en texte simple");

  await browser.close();
  console.log(`\n${ok} réussis, ${ko} échoués`);
  process.exit(ko ? 1 : 0);
})();
