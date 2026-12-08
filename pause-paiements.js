/* GeoTerraChain QFS — interrupteur des paiements Pi sur l'adresse principale
   L'adresse https://hilaila.github.io est enregistrée chez Pi Network comme application
   Mainnet : un paiement signé y prélève de vrais Pi.
   Historique : paiements en pause du 28 octobre au 8 décembre 2026 ; rouverts le
   8 décembre 2026 à la demande de la fondatrice (paiement pilote de 0,001 π, uniquement en Pi).
   Quand une adresse figure dans ADRESSES_EN_PAUSE :
     1. bandeau d'information en haut des pages de paiement ;
     2. boutons de paiement renommés « Paiements en pause » (ils restent utilisables au
        clavier et affichent l'explication) ;
     3. garde-fou : Pi.createPayment n'ouvre plus de paiement sur cette adresse.
   Pour remettre en pause : ajouter "hilaila.github.io" à ADRESSES_EN_PAUSE (et, côté serveur,
   variable Vercel PAIEMENTS_MAINNET = pause).
   Indépendamment de la pause, aucun jeton GTCπ n'est émis depuis l'adresse principale
   (ADRESSES_PRINCIPALES ; le serveur le refuse aussi).
   Non concernés : l'adresse de test (Testnet) et les essais locaux. Les paiements déjà
   signés restent finalisés normalement à la connexion.
   Aucune donnée n'est envoyée ni conservée par ce script. */
(function () {
  "use strict";
  if (window.GTCPaiements) return;

  var ADRESSES_EN_PAUSE = [];                          // paiements rouverts le 8 décembre 2026
  var ADRESSES_PRINCIPALES = ["hilaila.github.io"];   // application Mainnet (vrais Pi)
  var forcer = /[?&]pause-paiements=1(&|$)/.test(location.search); // aperçu et tests
  var pause = forcer || ADRESSES_EN_PAUSE.indexOf(location.hostname) !== -1;
  var principale = forcer || ADRESSES_PRINCIPALES.indexOf(location.hostname) !== -1;

  var TXT = {
    fr: {
      bandeau: "⏸ Paiements Pi en pause sur cette adresse, jusqu'à la validation de GeoTerraChain QFS par Pi Network. Aucun Pi ne peut être prélevé. Vous pouvez consulter les projets et préparer vos demandes.",
      bouton: "⏸ Paiements en pause",
      clic: "Paiements ouverts après la validation de l'application par Pi Network. Aucun Pi n'a été prélevé.",
      statut: "PILOTE · PAIEMENTS EN PAUSE"
    },
    en: {
      bandeau: "⏸ Pi payments are paused on this address until GeoTerraChain QFS is approved by Pi Network. No Pi can be taken. You can browse projects and prepare your requests.",
      bouton: "⏸ Payments paused",
      clic: "Payments open once Pi Network approves the app. No Pi was taken.",
      statut: "PILOT · PAYMENTS PAUSED"
    }
  };
  function lang() {
    var l = "";
    try { l = localStorage.getItem("gtcLang") || ""; } catch (e) {}
    if (!l) l = document.documentElement.getAttribute("data-lang") || document.documentElement.lang || "fr";
    return String(l).slice(0, 2).toLowerCase() === "en" ? "en" : "fr";
  }
  function t(k) { return TXT[lang()][k]; }

  window.GTCPaiements = {
    pause: pause,
    // Adresse principale = application Mainnet : aucun jeton GTCπ n'y est émis (règles Pi :
    // transactions uniquement en Pi). ?pause-paiements=1 la simule pour un aperçu.
    adressePrincipale: principale,
    bouton: function () { return t("bouton"); },
    message: function () { return t("clic"); }
  };
  if (!pause) return;

  var st = document.createElement("style");
  st.id = "gtc-pause-paiements";
  st.textContent =
    "#gtc-pause{margin:0 0 14px;padding:11px 14px;border-radius:14px;border:1px solid rgba(232,200,114,.45);" +
    "background:rgba(232,200,114,.10);color:#F3E3B5;font-size:13px;line-height:1.5;text-align:center}";
  (document.head || document.documentElement).appendChild(st);

  function bandeau() {
    if (!document.body) return;
    var b = document.getElementById("gtc-pause");
    if (!b) {
      b = document.createElement("div");
      b.id = "gtc-pause";
      b.setAttribute("role", "status");
      var hote = document.querySelector(".app") || document.body;
      var tete = hote.querySelector("header");
      if (tete && tete.parentNode === hote) hote.insertBefore(b, tete.nextSibling);
      else hote.insertBefore(b, hote.firstChild);
    }
    b.textContent = t("bandeau");
    // Pastille « PHASE PILOTE » de l'en-tête (pas la pastille de connexion Pi).
    var s = document.querySelector(".header .status");
    if (s && (s.__gtcPause || /TESTNET|PI NETWORK|PHASE PILOTE/i.test(s.textContent))) {
      s.__gtcPause = true;
      var dot = s.querySelector(".status-dot");
      s.textContent = " " + t("statut");
      if (dot) s.insertBefore(dot, s.firstChild);
    }
  }

  // Garde-fou : aucun paiement ne s'ouvre, l'explication est donnée par la page (onError).
  function neutraliser() {
    var P = window.Pi;
    if (!P || P.__gtcPause) return;
    P.__gtcPause = true;
    P.createPayment = function (data, callbacks) {
      var err = new Error(t("clic"));
      err.code = "PAIEMENTS_EN_PAUSE";
      if (callbacks && typeof callbacks.onError === "function") {
        try { callbacks.onError(err); } catch (e) {}
      }
    };
  }

  neutraliser();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { neutraliser(); bandeau(); });
  else bandeau();
  window.addEventListener("load", neutraliser);
  window.addEventListener("gtc:lang", function () { bandeau(); boutons(); });
  window.addEventListener("storage", function (e) { if (e.key === "gtcLang") { bandeau(); boutons(); } });

  // Boutons de paiement déjà affichés (étiquette dans la langue choisie).
  function boutons() {
    var l = document.querySelectorAll("[data-gtc-paiement]");
    for (var i = 0; i < l.length; i++) l[i].textContent = t("bouton");
  }
})();
