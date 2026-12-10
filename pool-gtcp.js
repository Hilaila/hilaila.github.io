/* GeoTerraChain QFS — page « Pool GTCπ » (application Pi Testnet uniquement)
   Lit en direct, sur le Pi Testnet, l'état du jeton GTCπ de test et de son pool de liquidité
   officiel (GTCπ / Pi de test). Lecture seule : aucune opération n'est signée, aucune clé
   n'est demandée ; les échanges se font dans le portefeuille Pi de chaque Pioneer.
   Sur l'adresse principale (Mainnet, https://hilaila.github.io), rien n'est lu : la page
   indique seulement que le pool appartient à l'application Pi Testnet.
   Configuration : renseigner EMETTEUR (adresse publique G… du portefeuille Émetteur, jamais
   sa clé secrète) une fois le portefeuille créé et activé sur le Pi Testnet.
   Aucune donnée n'est envoyée ni conservée par ce script. */
(function () {
  "use strict";
  var GTCP_PI = {
    code: "GTCP",
    emetteur: "GCASGUFXJNR6KG7E62ZX2IR45HSEYCUIOFYJKG6224UVCFC4M5S452YC", // Émetteur (portefeuille d'application Pi Testnet, 9 déc. 2026)
    domaine: "gtcqfs-testnet.vercel.app",          // domaine de l'Émetteur (32 caractères au plus), même site Vercel
    horizon: "https://api.testnet.minepi.com"      // Pi Testnet (documentation officielle de Pi)
  };
  var root = document.documentElement;
  var principale = Boolean(window.GTCPaiements && window.GTCPaiements.adressePrincipale) ||
    /[?&]mainnet=1(&|$)/.test(location.search);

  var T = {
    fr: {
      principale: "Le pool GTCπ appartient à l'<b>application Pi Testnet</b> de GeoTerraChain QFS. Aucun pool n'est proposé sur l'adresse principale (Mainnet), et rien n'y est lu.",
      preparation: "<b>En préparation.</b> Le GTCπ de test n'est pas encore émis sur le Pi Testnet. Les étapes officielles de Pi sont suivies une à une (ci-dessous).",
      sansJeton: "<b>En préparation.</b> Le portefeuille Émetteur est enregistré, mais aucun GTCπ de test n'est encore émis sur le Pi Testnet.",
      sansPool: "<b>Jeton émis, pool à créer.</b> Le GTCπ de test existe sur le Pi Testnet ; le pool GTCπ / Pi de test n'est pas encore ouvert.",
      erreur: "Lecture du Pi Testnet impossible pour le moment. Réessayez plus tard.",
      reserveG: "Réserve GTCπ", reserveP: "Réserve Pi de test", prix: "Prix indicatif", parts: "Parts du pool",
      frais: "Frais (restent dans le pool)", comptes: "Comptes détenteurs de parts", jeton: "GTCπ en circulation", detenteurs: "Comptes détenteurs de GTCπ",
      unitePrix: "Pi de test / GTCπ", maj: "Lu le ",
      exemple: "Exemple de swap : 1 Pi de test donnerait environ {g} GTCπ (frais de 0,30 % inclus, prix du moment)."
    },
    en: {
      principale: "The GTCπ pool belongs to GeoTerraChain QFS's <b>Pi Testnet app</b>. No pool is offered on the main (Mainnet) address, and nothing is read there.",
      preparation: "<b>In preparation.</b> Test GTCπ has not been issued on Pi Testnet yet. Pi's official steps are being followed one by one (below).",
      sansJeton: "<b>In preparation.</b> The Issuer wallet is registered, but no test GTCπ has been issued on Pi Testnet yet.",
      sansPool: "<b>Token issued, pool to be created.</b> Test GTCπ exists on Pi Testnet; the GTCπ / test Pi pool is not open yet.",
      erreur: "Pi Testnet cannot be read right now. Please try again later.",
      reserveG: "GTCπ reserve", reserveP: "Test Pi reserve", prix: "Indicative price", parts: "Pool shares",
      frais: "Fee (stays in the pool)", comptes: "Accounts holding shares", jeton: "GTCπ in circulation", detenteurs: "Accounts holding GTCπ",
      unitePrix: "test Pi / GTCπ", maj: "Read on ",
      exemple: "Swap example: 1 test Pi would give about {g} GTCπ (0.30% fee included, current price)."
    }
  };
  function lang() { return root.getAttribute("data-lang") === "en" ? "en" : "fr"; }
  function t(k) { return T[lang()][k]; }
  function nombre(v, max) {
    var n = Number(v);
    if (!isFinite(n)) return "—";
    return n.toLocaleString(lang() === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: max == null ? 4 : max });
  }

  // ---------------------------------------------------------------- langue (FR / EN)
  function setLang(l) {
    root.setAttribute("data-lang", l); root.lang = l;
    document.querySelectorAll(".lang button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-l") === l); });
    afficher();
  }
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      var l = b.getAttribute("data-l");
      try { localStorage.setItem("gtcLang", l); } catch (e) {}
      setLang(l);
    });
  });

  // ---------------------------------------------------------------- lecture du Pi Testnet
  var etat = { cas: "lecture", jeton: null, pool: null, domaine: null, toml: false, quand: null };
  function lire(chemin) {
    return fetch(GTCP_PI.horizon + chemin, { headers: { Accept: "application/json" } }).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function premier(j) { return j && j._embedded && j._embedded.records && j._embedded.records[0] || null; }
  function tomlPublie() {
    return fetch("/.well-known/pi.toml", { cache: "no-store" }).then(function (r) {
      if (!r.ok) return false;
      return r.text().then(function (s) { return s.indexOf(GTCP_PI.emetteur) !== -1 && s.indexOf('"' + GTCP_PI.code + '"') !== -1; });
    }).catch(function () { return false; });
  }
  function charger() {
    if (principale) { etat.cas = "principale"; return afficher(); }
    if (!/^G[A-Z2-7]{55}$/.test(GTCP_PI.emetteur)) { etat.cas = "preparation"; return afficher(); }
    var actif = GTCP_PI.code + ":" + GTCP_PI.emetteur;
    Promise.all([
      lire("/accounts/" + GTCP_PI.emetteur),
      lire("/assets?asset_code=" + GTCP_PI.code + "&asset_issuer=" + GTCP_PI.emetteur),
      lire("/liquidity_pools?reserves=" + encodeURIComponent("native," + actif)),
      tomlPublie()
    ]).then(function (r) {
      etat.domaine = r[0] && r[0].home_domain || null;
      etat.jeton = premier(r[1]);
      etat.pool = premier(r[2]);
      etat.toml = r[3];
      etat.quand = new Date();
      etat.cas = etat.pool ? "pool" : etat.jeton ? "sansPool" : "sansJeton";
      afficher();
    }).catch(function () { etat.cas = "erreur"; afficher(); });
  }

  // ---------------------------------------------------------------- affichage
  function ligne(label, valeur, or) {
    return '<div class="prm"><span>' + label + '</span><b class="mono' + (or ? " gold" : "") + '">' + valeur + "</b></div>";
  }
  function reserve(pool, natif) {
    var r = (pool.reserves || []).filter(function (x) { return natif ? x.asset === "native" : x.asset !== "native"; })[0];
    return r ? Number(r.amount) : NaN;
  }
  function circulation(j) {
    if (!j) return NaN;
    if (j.balances && j.balances.authorized != null) return Number(j.balances.authorized);
    return Number(j.amount);
  }
  function etape(id, faite) {
    var el = document.getElementById(id); if (!el) return;
    el.className = faite ? "ok" : "wait";
    var si = el.querySelector(".si");
    if (si) si.innerHTML = faite
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  }
  function afficher() {
    var box = document.getElementById("etat"); if (!box) return;
    if (etat.cas === "lecture") return;
    box.setAttribute("aria-busy", "false");
    var h = "";
    if (etat.cas === "pool") {
      var g = reserve(etat.pool, false), p = reserve(etat.pool, true);
      h = '<div class="prms">' +
        ligne(t("reserveG"), nombre(g) + " GTCπ", true) +
        ligne(t("reserveP"), nombre(p) + " Pi", false) +
        ligne(t("prix"), (g > 0 ? nombre(p / g, 6) : "—") + " " + t("unitePrix"), true) +
        ligne(t("parts"), nombre(etat.pool.total_shares), false) +
        ligne(t("frais"), nombre((Number(etat.pool.fee_bp) || 0) / 100, 2) + " %", false) +
        ligne(t("comptes"), nombre(etat.pool.total_trustlines, 0), false) +
        (etat.jeton ? ligne(t("detenteurs"), nombre(etat.jeton.accounts && etat.jeton.accounts.authorized != null ? etat.jeton.accounts.authorized : etat.jeton.num_accounts, 0), true) : "") +
        "</div>";
      var f = 1 - (Number(etat.pool.fee_bp) || 0) / 10000, sortie = (g > 0 && p > 0) ? g * f / (p + f) : NaN;   // x · y = k, 1 Pi de test
      if (isFinite(sortie)) h += '<p class="msg">' + t("exemple").replace("{g}", nombre(sortie, 3)) + "</p>";
    } else if (etat.cas === "sansPool") {
      h = '<p class="msg">' + t("sansPool") + '</p><div class="prms">' +
        ligne(t("jeton"), nombre(circulation(etat.jeton)) + " GTCπ", true) +
        ligne(t("detenteurs"), nombre(etat.jeton.accounts && etat.jeton.accounts.authorized != null ? etat.jeton.accounts.authorized : etat.jeton.num_accounts, 0), false) +
        "</div>";
    } else {
      h = '<p class="msg">' + t(etat.cas) + "</p>";
    }
    if (etat.quand) h += '<p class="maj">' + t("maj") + etat.quand.toLocaleString(lang() === "en" ? "en-GB" : "fr-FR") + "</p>";
    box.innerHTML = h;

    var emis = Boolean(etat.jeton) || Boolean(etat.pool);
    etape("e1", /^G[A-Z2-7]{55}$/.test(GTCP_PI.emetteur));
    etape("e2", emis);
    etape("e3", emis);
    etape("e4", Boolean(etat.domaine) && etat.domaine === GTCP_PI.domaine);
    etape("e5", etat.toml);
    etape("e6", Boolean(etat.pool));
  }

  setLang(lang());
  charger();
})();
