const STORAGE_KEY = "matchpulse.matches.v1";
const app = document.querySelector("#app");
const navButtons = [...document.querySelectorAll(".nav-btn")];
let route = "home";
let selectedMatchId = null;

const fields = {
  "Info partita": [
    ["date", "Data", "date", null, "1"],
    ["result", "Risultato", "text", null, "1"],

    [
      "outcome",
      "Esito",
      "select",
      ["Vittoria", "Pareggio", "Sconfitta"],
      "1"
    ],

    ["field", "Campo", "text", null, "1"]
  ],

  "Prestazione": [
    ["goals", "Gol", "number", null, "1"],
    ["assists", "Assist", "number", null, "1"],
    [
      "rating",
      "Valutazione generale",
      "number",
      null,
      "0.5"
    ]
  ]
};

const sectionNames = {
  info: "Info partita", attack: "Attacco", passing: "Passaggi", dribbling: "Dribbling", defense: "Difesa", possession: "Gestione palla", goalkeeper: "Portiere"
};

function getMatches() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}
function saveMatches(matches) { localStorage.setItem(STORAGE_KEY, JSON.stringify(matches)); }
function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function pct(a, b) { return num(b) > 0 ? `${((num(a) / num(b)) * 100).toFixed(1)}%` : "—"; }
function avg(a, b) { return num(b) > 0 ? (num(a) / num(b)).toFixed(2) : "—"; }
function formatDate(value) { if (!value) return "Senza data"; return new Date(value + "T12:00:00").toLocaleDateString("it-IT", { day: "2-digit", month: "long", year: "numeric" }); }
function sum(matches, key) { return matches.reduce((acc, m) => acc + num(m[key]), 0); }
function toast(text) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
  el.textContent = text; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 1800);
}

function mpSetTopProfileButtonVisible(visible) {
  const button = document.querySelector(
    ".top-profile-btn"
  );

  if (!button) {
    return;
  }

  button.classList.toggle(
    "is-hidden",
    !visible
  );

  button.setAttribute(
    "aria-hidden",
    String(!visible)
  );

  button.tabIndex = visible ? 0 : -1;
}


function mpSyncTopProfileButton() {
  const profilePageOpen =
    document.querySelector(
      ".profile-setup-section"
    );

  const shouldShow =
    route === "home" &&
    !profilePageOpen;

  mpSetTopProfileButtonVisible(
    shouldShow
  );
}

function setRoute(next, id = null) {
  route = next;
  selectedMatchId = id;

  navButtons.forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.route === route
    );
  });

  render();
  mpSyncTopProfileButton();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}
navButtons.forEach(btn => btn.addEventListener("click", () => setRoute(btn.dataset.route)));

function totals(matches = getMatches()) {
  const played = matches.length;
  const shots = sum(matches, "shots");
  const shotsOn = sum(matches, "shotsOn");
  const goals = sum(matches, "goals");
  const passAtt = sum(matches, "passesAttempted");
  const passComp = sum(matches, "passesCompleted");
  const dribAtt = sum(matches, "dribblesAttempted");
  const dribComp = sum(matches, "dribblesCompleted");
  const tackAtt = sum(matches, "tacklesAttempted");
  const tackWon = sum(matches, "tacklesWon");
  return { played, goals, assists: sum(matches, "assists"), shots, shotsOn, passAtt, passComp, dribAtt, dribComp, tackAtt, tackWon, rating: sum(matches, "rating") };
}

function clamp(value, min = 40, max = 99) {
  return Math.max(min, Math.min(max, Math.round(value)));
}
function ratioValue(a, b) {
  return num(b) > 0 ? (num(a) / num(b)) * 100 : 0;
}
function perMatch(matches, key) {
  return matches.length ? sum(matches, key) / matches.length : 0;
}

/* =========================================================
   PROFILO GIOCATORE
   ========================================================= */

let pendingProfilePhoto = null;
const MP_CARD_ROLE_OPTIONS = [
  ["ATT", "Attaccante"],
  ["ALA", "Ala / esterno"],
  ["COC", "Trequartista"],
  ["CC", "Centrocampista"],
  ["CDC", "Mediano"],
  ["DC", "Difensore centrale"],
  ["TERZINO", "Laterale difensivo"]
];

const MP_CARD_ROLES =
  MP_CARD_ROLE_OPTIONS.map(
    ([value]) => value
  );


const MP_CARD_STYLE_OPTIONS = [
  ["Equilibrato", "Completo"],
  ["Finalizzatore", "Tiro e attacco"],
  ["Regista", "Passaggi e visione"],
  ["Dribblatore", "Tecnica e controllo"],
  ["Difensore", "Difesa e marcatura"],
  ["Motore", "Corsa e intensità"],
  ["Velocista", "Scatti e accelerazione"],
  ["Boa", "Fisico e protezione palla"]
];

const MP_CARD_STYLES =
  MP_CARD_STYLE_OPTIONS.map(
    ([value]) => value
  );

function getPlayerProfile() {
  const saved = JSON.parse(
    localStorage.getItem(
      "matchpulse_player_profile"
    ) || "{}"
  );

  const savedRole = String(
    saved.role || ""
  )
    .trim()
    .toUpperCase();

  const savedStyle = String(
    saved.playStyle || ""
  ).trim();

  return {
    name:
      saved.name ||
      "PLAYER",

    role:
      MP_CARD_ROLES.includes(savedRole)
        ? savedRole
        : "CC",

    shirtNumber:
      saved.shirtNumber ||
      "10",

    foot:
      saved.foot ||
      "Destro",

    playStyle:
      MP_CARD_STYLES.includes(savedStyle)
        ? savedStyle
        : "Equilibrato",

    team:
      saved.team ||
      "",

    photo:
      saved.photo ||
      "profile.jpg",

    photoX:
      saved.photoX ?? 50,

    photoY:
      saved.photoY ?? 8,

    photoZoom:
      saved.photoZoom ?? 1.02,

    completed:
      saved.completed ||
      false
  };
}

function savePlayerProfileData(profile) {
  localStorage.setItem("matchpulse_player_profile", JSON.stringify(profile));
}

function isPlayerProfileReady() {
  const saved = JSON.parse(localStorage.getItem("matchpulse_player_profile") || "{}");
  return saved.completed === true;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function resizeProfileImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const maxSize = 900;
        const scale = Math.min(1, maxSize / img.width, maxSize / img.height);

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };

      img.onerror = reject;
      img.src = reader.result;
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function previewProfilePhoto(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    pendingProfilePhoto = await resizeProfileImage(file);

    const img = document.getElementById("profilePhotoPreview");
    if (img) {
      img.src = pendingProfilePhoto;
    }

    updateProfilePreview();
  } catch (error) {
    toast("Impossibile caricare questa foto");
  }
}

function updateProfilePreview() {
  const form = document.querySelector(".profile-setup-form");
  const img = document.getElementById("profilePhotoPreview");

  if (!form || !img) return;

  const x = form.photoX.value;
  const y = form.photoY.value;
  const zoom = form.photoZoom.value;

  img.style.objectPosition = `${x}% ${y}%`;
  img.style.transform = `scale(${zoom})`;

  const xLabel = document.getElementById("photoXValue");
  const yLabel = document.getElementById("photoYValue");
  const zoomLabel = document.getElementById("photoZoomValue");

  if (xLabel) xLabel.textContent = `${x}%`;
  if (yLabel) yLabel.textContent = `${y}%`;
  if (zoomLabel) zoomLabel.textContent = `${zoom}x`;
}

function renderProfileSetup(editMode = false) {
  mpSetTopProfileButtonVisible(false);
  const profile = getPlayerProfile();
  pendingProfilePhoto = profile.photo;

  app.innerHTML = `
    <section class="section profile-setup-section">
      <div class="profile-setup-hero">
        <div>
          <h2>${editMode ? "Modifica profilo" : "Crea il tuo profilo"}</h2>
          <p>Inserisci nome, ruolo e foto da usare sulla tua card.</p>
        </div>

        ${editMode ? `<button class="ghost-btn" onclick="setRoute('home')">← Home</button>` : ""}
      </div>

      <form class="card profile-setup-form" onsubmit="savePlayerProfile(event)">
        <div class="profile-card-preview">
          <div class="profile-photo-preview-wrap">
            <img
              id="profilePhotoPreview"
              src="${escapeHtml(profile.photo || "profile.jpg")}"
              alt="Anteprima foto"
              style="object-position:${profile.photoX}% ${profile.photoY}%; transform:scale(${profile.photoZoom});"
            >
          </div>
        </div>

        <div class="field">
          <label>Nome sulla carta</label>
          <input name="name" value="${escapeHtml(profile.name)}" placeholder="Il tuo nome" required>
        </div>

        <div class="field">
          <label>Ruolo principale della carta</label>

          <select
            name="role"
            required
          >
            ${MP_CARD_ROLE_OPTIONS
              .map(([value, label]) => `
                <option
                  value="${value}"
                  ${profile.role === value
                    ? "selected"
                    : ""}
                >
                  ${value} — ${label}
                </option>
              `)
              .join("")}
            </select>

            <small class="field-help">
              È il ruolo permanente mostrato sulla carta.
              Il ruolo scelto nelle singole partite non lo modifica.
            </small>
        </div>

        <div class="profile-extra-grid">
  <div class="field">
    <label>Numero maglia</label>
    <input name="shirtNumber" value="${escapeHtml(profile.shirtNumber)}" placeholder="10" maxlength="3">
  </div>

  <div class="field">
    <label>Piede preferito</label>
    <select name="foot">
      <option value="Destro" ${profile.foot === "Destro" ? "selected" : ""}>Destro</option>
      <option value="Sinistro" ${profile.foot === "Sinistro" ? "selected" : ""}>Sinistro</option>
      <option value="Ambidestro" ${profile.foot === "Ambidestro" ? "selected" : ""}>Ambidestro</option>
    </select>
  </div>
</div>

<div class="field">
  <label>Profilo di gioco</label>

  <select
    name="playStyle"
    required
  >
    ${MP_CARD_STYLE_OPTIONS
      .map(([value, description]) => `
        <option
          value="${value}"
          ${profile.playStyle === value
            ? "selected"
            : ""}
        >
          ${value} — ${description}
        </option>
      `)
      .join("")}
  </select>

  <small class="field-help">
    Modifica leggermente la distribuzione iniziale
    delle statistiche, senza cambiare l'Overall 60.
  </small>
</div>

<div class="field">
  <label>Squadra / nickname</label>
  <input name="team" value="${escapeHtml(profile.team)}" placeholder="Es. MatchPulse FC">
</div>
        
        <div class="field">
          <label>Foto giocatore</label>
          <input name="photo" type="file" accept="image/*" onchange="previewProfilePhoto(event)">
          <small class="field-help">Meglio una foto verticale o mezzo busto. Puoi sistemarla con i controlli sotto.</small>
        </div>

        <div class="photo-controls">
          <div class="field">
            <label>Sposta destra/sinistra <span id="photoXValue">${profile.photoX}%</span></label>
            <input name="photoX" type="range" min="0" max="100" value="${profile.photoX}" oninput="updateProfilePreview()">
          </div>

          <div class="field">
            <label>Sposta alto/basso <span id="photoYValue">${profile.photoY}%</span></label>
            <input name="photoY" type="range" min="0" max="100" value="${profile.photoY}" oninput="updateProfilePreview()">
          </div>

          <div class="field">
            <label>Zoom <span id="photoZoomValue">${profile.photoZoom}x</span></label>
            <input name="photoZoom" type="range" min="0.9" max="1.5" step="0.01" value="${profile.photoZoom}" oninput="updateProfilePreview()">
          </div>
        </div>

        <button class="primary-btn" type="submit">
          ${editMode ? "Salva modifiche" : "Crea profilo"}
        </button>
      </form>
    </section>
  `;
}

function savePlayerProfile(event) {
  event.preventDefault();

  const form = event.target;
  const previousProfile =
    getPlayerProfile();

  const selectedRole = String(
    form.role.value || ""
  )
    .trim()
    .toUpperCase();

  const selectedStyle = String(
    form.playStyle.value || ""
  ).trim();

  const profile = {
    name:
      form.name.value.trim() ||
      "PLAYER",

    role:
      MP_CARD_ROLES.includes(
        selectedRole
      )
        ? selectedRole
        : "CC",

    shirtNumber:
      form.shirtNumber.value.trim() ||
      "10",

    foot:
      form.foot.value,

    playStyle:
      MP_CARD_STYLES.includes(
        selectedStyle
      )
        ? selectedStyle
        : "Equilibrato",

    team:
      form.team.value.trim(),

    photo:
      pendingProfilePhoto ||
      "profile.jpg",

    photoX:
      Number(form.photoX.value),

    photoY:
      Number(form.photoY.value),

    photoZoom:
      Number(form.photoZoom.value),

    completed:
      true
  };

  const cardIdentityChanged =
    previousProfile.role !==
      profile.role ||
    previousProfile.playStyle !==
      profile.playStyle;

  savePlayerProfileData(profile);

  /*
    Cambiando ruolo principale o stile,
    la carta viene ricostruita partendo
    dal nuovo modello iniziale.

    I ruoli salvati nelle vecchie partite
    non vengono modificati.
  */

  if (
    cardIdentityChanged &&
    typeof rebuildCardStatsFromHistory ===
      "function"
  ) {
    rebuildCardStatsFromHistory();
  }

  toast("Profilo salvato");
  setRoute("home");
}


function playerProfileSummary() {
  const profile = getPlayerProfile();

  return `
    <section class="player-profile-summary">
      <div class="profile-summary-main">
        <div class="profile-summary-avatar">
          <img src="${escapeHtml(profile.photo)}" alt="Foto profilo">
        </div>

        <div>
          <h3>${escapeHtml(profile.name)}</h3>
          <span>${escapeHtml(profile.role)} · #${escapeHtml(profile.shirtNumber)}</span>
        </div>
      </div>

      <div class="profile-summary-tags">
        <span>🦶 ${escapeHtml(profile.foot)}</span>
        <span>🎮 ${escapeHtml(profile.playStyle)}</span>
        ${profile.team ? `<span>🛡️ ${escapeHtml(profile.team)}</span>` : ""}
      </div>
    </section>
  `;
}

/* rende i pulsanti profilo sempre cliccabili */
window.renderProfileSetup = renderProfileSetup;
window.savePlayerProfile = savePlayerProfile;
window.previewProfilePhoto = previewProfilePhoto;
window.updateProfilePreview = updateProfilePreview;

function cardTierFromOvr(ovr) {
  const value = Number(ovr) || 0;

  if (value < 65) {
    return { tier: "Bronzo", tierClass: "tier-bronze" };
  }

  if (value < 75) {
    return { tier: "Argento", tierClass: "tier-silver" };
  }

  if (value < 90) {
    return { tier: "Oro", tierClass: "tier-gold" };
  }

  return { tier: "Icona", tierClass: "tier-icon" };
}

function playerRatings(matches = getMatches()) {
  const profile = getPlayerProfile();
  if (!matches.length) {
  const finalOvr = 60; // TEST TEMPORANEO
  const tierInfo = cardTierFromOvr(finalOvr);

  return {
    name: profile.name,
    role: profile.role,
    ovr: finalOvr,
    pac: 60,
    sho: 60,
    pas: 60,
    dri: 60,
    def: 60,
    phy: 60,
    tier: tierInfo.tier,
    tierClass: tierInfo.tierClass
  };
}
  const last = [...matches].sort((a,b) => (b.date || "").localeCompare(a.date || ""))[0];
  const shotOnPct = ratioValue(sum(matches, "shotsOn"), sum(matches, "shots"));
  const conversionPct = ratioValue(sum(matches, "goals"), sum(matches, "shots"));
  const passPct = ratioValue(sum(matches, "passesCompleted"), sum(matches, "passesAttempted"));
  const dribPct = ratioValue(sum(matches, "dribblesCompleted"), sum(matches, "dribblesAttempted"));
  const tacklePct = ratioValue(sum(matches, "tacklesWon"), sum(matches, "tacklesAttempted"));
  const duelPct = ratioValue(sum(matches, "duelsWon"), sum(matches, "duelsWon") + sum(matches, "duelsLost"));

  const goalsPG = perMatch(matches, "goals");
  const assistsPG = perMatch(matches, "assists");
  const keyPassesPG = perMatch(matches, "keyPasses");
  const dribblesPG = perMatch(matches, "dribblesCompleted");
  const recoveriesPG = perMatch(matches, "recoveries");
  const interceptionsPG = perMatch(matches, "interceptions");
  const tacklesWonPG = perMatch(matches, "tacklesWon");
  const foulsWonPG = perMatch(matches, "foulsSuffered");
  const blocksPG = perMatch(matches, "blocks");
  const turnoversPG = perMatch(matches, "dangerousTurnovers");

  const pac = clamp(62 + dribblesPG * 3.2 + recoveriesPG * 1.4 - turnoversPG * 2.2, 45, 99);
  const sho = clamp(50 + goalsPG * 16 + shotOnPct * .16 + conversionPct * .28, 45, 99);
  const pas = clamp(48 + passPct * .28 + assistsPG * 11 + keyPassesPG * 4.5, 45, 99);
  const dri = clamp(50 + dribPct * .30 + dribblesPG * 3.5, 45, 99);
  const def = clamp(43 + tacklePct * .24 + recoveriesPG * 4 + interceptionsPG * 4 + blocksPG * 3, 40, 99);
  const phy = clamp(52 + duelPct * .20 + tacklesWonPG * 3 + foulsWonPG * 2.2 + recoveriesPG * 1.4, 45, 99);
  const calculatedOvr = clamp((pac + sho + pas + dri + def + phy) / 6, 0, 99);

/* TEST OVR: metti un numero solo per provare, poi rimetti null */
const testOvr = null;

const cardOvr = testOvr !==null? testOvr : Math.round(calculatedOvr);
 const tierInfo =
  cardOvr < 65
    ? { tier: "Bronzo", tierClass: "tier-bronze" }
    : cardOvr < 75
      ? { tier: "Argento", tierClass: "tier-silver" }
      : cardOvr < 90
        ? { tier: "Oro", tierClass: "tier-gold" }
        : { tier: "Icona", tierClass: "tier-icon" };
return {
  name: profile.name || "PLAYER",
  role: (profile.role || last.role || "PLAYER").toUpperCase().slice(0, 8),
  ovr: cardOvr,
  pac,
  sho,
  pas,
  dri,
  def,
  phy,
  tier: tierInfo.tier,
  tierClass: tierInfo.tierClass
};
}

/* =========================================================
   PS+ MOSTRATI SULLA CARTA
   ========================================================= */

function mpGetCardPlusIcons() {
  let saved = {};

  try {
    saved = JSON.parse(
      localStorage.getItem("matchpulse_playstyles_v1") || "{}"
    );
  } catch (error) {
    saved = {};
  }

  const plusIcons = [];

  /* TIRO A GIRO+ */
  if (saved.finesseShot === "plus") {
    plusIcons.push({
      name: "Tiro a giro+",
      src: "assets/playstyles/finesse-shot-plus.png"
    });
  }

  /* Sulla carta potranno apparire massimo 3 PS+ */
  return plusIcons.slice(0, 3);
}

function mpCardPlusIcon(icon) {
  if (!icon) return "";

  return `
    <img
      class="card-ps-plus-icon"
      src="${escapeHtml(icon.src)}"
      alt="${escapeHtml(icon.name)}"
    >
  `;
}

function playerCard(r) {
  const profile = getPlayerProfile();
  const photoSrc = profile.photo || "profile.jpg";
  const plusIcons = mpGetCardPlusIcons();

  const cardStats = getCardStats();
  const cardOvr = calculateOVR(cardStats);
  const cardRarity = getCardRarity(cardOvr);

  const cardTierLabel = {
    bronze: "Bronzo",
    silver: "Argento",
    gold: "Oro",
    icon: "Icona",
    special: "Icona"
  }[cardRarity] || "Argento";

  return `<article class="player-card card-${cardRarity}" aria-label="Carta giocatore" style="--photo-x:${profile.photoX}%; --photo-y:${profile.photoY}%; --photo-zoom:${profile.photoZoom};">
    <div class="player-card-glow"></div>

    <div class="player-top">
  <div>
    <strong class="card-ovr">
      ${cardOvr}
    </strong>

    <span class="card-overall-label">
      ${escapeHtml(
        profile.role ||
        "CC"
      )}
    </span>
  </div>
</div>

    <div class="player-card-side-info">
      <div>
        ${mpCardPlusIcon(plusIcons[0])}

        <span>MAGLIA</span>
        <strong>#${escapeHtml(profile.shirtNumber || "10")}</strong>
      </div>

      <div>
        ${mpCardPlusIcon(plusIcons[1])}

        <span>PIEDE</span>
        <strong>${escapeHtml((profile.foot || "Destro").toUpperCase())}</strong>
      </div>

      <div>
        ${mpCardPlusIcon(plusIcons[2])}

        <span>STILE</span>
        <strong>${escapeHtml((profile.playStyle || "Equilibrato").toUpperCase())}</strong>
      </div>
    </div>

    <div class="player-photo-wrap">
      <img class="player-photo" src="${escapeHtml(photoSrc)}" alt="Foto giocatore">
    </div>

    <h3>${escapeHtml(profile.name || "PLAYER")}</h3>

    <div class="player-stats">
  <div>
    <strong class="stat-pac">${Math.round(cardStats.pac)}</strong>
    <span>PAC</span>
  </div>

  <div>
    <strong class="stat-sho">${Math.round(cardStats.sho)}</strong>
    <span>SHO</span>
  </div>

  <div>
    <strong class="stat-pas">${Math.round(cardStats.pas)}</strong>
    <span>PAS</span>
  </div>

  <div>
    <strong class="stat-dri">${Math.round(cardStats.dri)}</strong>
    <span>DRI</span>
  </div>

  <div>
    <strong class="stat-def">${Math.round(cardStats.def)}</strong>
    <span>DEF</span>
  </div>

  <div>
    <strong class="stat-phy">${Math.round(cardStats.phy)}</strong>
    <span>PHY</span>
  </div>
</div>
  </article>`;
}
function playerStat(label, value) {
  return `<div><strong>${value}</strong><span>${label}</span></div>`;
}

function homeMiniStat(label, value, sublabel, accent = "green") {
  return `
    <div class="home-mini-card ${accent}">
      <span class="mini-label">${label}</span>
      <strong class="mini-value">${value}</strong>
      <span class="mini-sub">${sublabel}</span>
    </div>
  `;
}

function homeActionTile(icon, title, subtitle, routeName, accent = "green") {
  return `
    <button class="home-action-tile ${accent}" onclick="setRoute('${routeName}')">
      <div class="action-icon">${icon}</div>
      <div class="action-text">
        <strong>${title}</strong>
        <span>${subtitle}</span>
      </div>
    </button>
  `;
}

function homeTrendPreview(matches) {
  const ordered = [...matches].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const recent = ordered.slice(-6).map(m => num(m.rating)).filter(v => Number.isFinite(v) && v > 0);

  if (recent.length < 2) {
    return `
      <div class="home-trend-card">
        <div class="home-trend-head">
          <div>
            <h3>ANDAMENTO</h3>
            <span>Ultime partite</span>
          </div>
          <div class="trend-side-number">—</div>
        </div>
        <p class="trend-empty-text">Salva almeno 2 partite per vedere l’andamento.</p>
      </div>
    `;
  }

  const avgRecent = (recent.reduce((a, b) => a + b, 0) / recent.length).toFixed(1);
  const diff = recent[recent.length - 1] - recent[0];
  const diffText = `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}`;
  const up = diff >= 0;

  return `
    <div class="home-trend-card ${up ? "up" : "down"}">
      <div class="home-trend-head">
        <div>
          <h3>ANDAMENTO</h3>
          <span>Ultime ${recent.length} partite</span>
        </div>

        <div class="trend-side-box">
          <strong>${avgRecent}</strong>
          <span>MEDIA</span>
          <em>${diffText}</em>
        </div>
      </div>

      ${homeSparkline(recent)}
    </div>
  `;
}

function homeSparkline(values) {
  const w = 320;
  const h = 110;
  const pad = 12;

  let min = Math.min(...values);
  let max = Math.max(...values);

  if (min === max) {
    min -= 1;
    max += 1;
  }

  const points = values.map((v, i) => {
    const x = pad + i * ((w - pad * 2) / (values.length - 1));
    const y = h - pad - ((v - min) / (max - min)) * (h - pad * 2);
    return { x, y };
  });

  const line = points.map(p => `${p.x},${p.y}`).join(" ");
  const area = `${pad},${h - pad} ${line} ${w - pad},${h - pad}`;

  return `
    <svg class="home-sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polygon points="${area}" class="spark-area"></polygon>
      <polyline points="${line}" class="spark-line"></polyline>
      ${points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4" class="spark-dot"></circle>`).join("")}
    </svg>
  `;
}

function achievements(matches) {
  const t = totals(matches);
  const rating = playerRatings(matches);

  const passPct = t.passesAttempted > 0
    ? pctValue(t.passesCompleted, t.passesAttempted)
    : 0;

  const shotPct = t.shots > 0
    ? pctValue(t.shotsOn, t.shots)
    : 0;

  const dribblePct = t.dribblesAttempted > 0
    ? pctValue(t.dribblesCompleted, t.dribblesAttempted)
    : 0;

  return [
    {
      icon: "🏁",
      title: "Prima partita",
      desc: "Registra la tua prima partita",
      unlocked: t.played >= 1
    },
    {
      icon: "⚽",
      title: "Bomber",
      desc: "Raggiungi 10 gol totali",
      unlocked: t.goals >= 10,
      progress: `${t.goals}/10`
    },
    {
      icon: "🎯",
      title: "Assistman",
      desc: "Raggiungi 10 assist totali",
      unlocked: t.assists >= 10,
      progress: `${t.assists}/10`
    },
    {
      icon: "🚀",
      title: "Precisione",
      desc: "Almeno 60% di tiri in porta",
      unlocked: t.shots >= 10 && shotPct >= 60,
      progress: `${shotPct}%`
    },
    {
      icon: "🧠",
      title: "Regista",
      desc: "Almeno 80% precisione passaggi",
      unlocked: t.passesAttempted >= 30 && passPct >= 80,
      progress: `${passPct}%`
    },
    {
      icon: "🌀",
      title: "Dribblomane",
      desc: "Almeno 65% dribbling riusciti",
      unlocked: t.dribblesAttempted >= 10 && dribblePct >= 65,
      progress: `${dribblePct}%`
    },
    {
      icon: "🧱",
      title: "Muro",
      desc: "Raggiungi 20 recuperi palla",
      unlocked: t.recoveries >= 20,
      progress: `${t.recoveries}/20`
    },
    {
      icon: "🔥",
      title: "Forma alta",
      desc: "Valutazione media almeno 7.5",
      unlocked: t.played >= 3 && Number(avg(t.rating, t.played)) >= 7.5,
      progress: `${avg(t.rating, t.played)}/7.5`
    },
    {
      icon: "🥉",
      title: "Carta bronzo",
      desc: "OVR da 0 a 64",
      unlocked: rating.ovr < 65
    },
    {
      icon: "🥈",
      title: "Carta argento",
      desc: "OVR da 65 a 74",
      unlocked: rating.ovr >= 65 && rating.ovr < 75
    },
    {
      icon: "🥇",
      title: "Carta oro",
      desc: "OVR da 75 a 89",
      unlocked: rating.ovr >= 75 && rating.ovr < 90
    }
  ];
}

function getCustomAchievements() {
  return JSON.parse(localStorage.getItem("matchpulse_custom_achievements") || "[]");
}

function saveCustomAchievements(items) {
  localStorage.setItem("matchpulse_custom_achievements", JSON.stringify(items));
}

function customAchievementValue(stat, matches) {
  const t = totals(matches);
  const rating = playerRatings(matches);

  if (stat === "goals") return t.goals;
  if (stat === "assists") return t.assists;
  if (stat === "played") return t.played;
  if (stat === "recoveries") return t.recoveries;
  if (stat === "rating") return Number(avg(t.rating, t.played));
  if (stat === "ovr") return rating.ovr;
  if (stat === "passesCompleted") return t.passesCompleted;
  if (stat === "shotsOn") return t.shotsOn;
  if (stat === "dribblesCompleted") return t.dribblesCompleted;

  return 0;
}

function statLabel(stat) {
  const labels = {
    goals: "Gol",
    assists: "Assist",
    played: "Partite giocate",
    recoveries: "Recuperi palla",
    rating: "Voto medio",
    ovr: "OVR carta",
    passesCompleted: "Passaggi riusciti",
    shotsOn: "Tiri in porta",
    dribblesCompleted: "Dribbling riusciti"
  };

  return labels[stat] || stat;
}

function customAchievements(matches) {
  return getCustomAchievements().map(item => {
    const value = customAchievementValue(item.stat, matches);
    const target = num(item.target);

    return {
      icon: item.icon || "🏆",
      title: item.title || "Trofeo",
      desc: `${statLabel(item.stat)}: ${value}/${target}`,
      unlocked: value >= target,
      progress: `${value}/${target}`,
      custom: true
    };
  });
}

function achievementsPreview(matches) {
  const list = [...achievements(matches), ...customAchievements(matches)];
  const unlocked = list.filter(a => a.unlocked).length;

  return `
    <section class="home-achievements-card">
      <div class="achievements-head">
  <div>
    <h3>Bacheca trofei</h3>
    <span>${unlocked}/${list.length} sbloccati</span>
  </div>

  <div class="achievements-actions">
    <strong>${Math.round((unlocked / list.length) * 100)}%</strong>
    <button type="button" onclick="window.renderAchievementsManager()">Gestisci</button>
  </div>
</div>
          <h3>Bacheca trofei</h3>
          <span>${unlocked}/${list.length} sbloccati</span>
        </div>

        <strong>${Math.round((unlocked / list.length) * 100)}%</strong>
      </div>

      <div class="achievements-list">
        ${list.map(a => `
          <div class="achievement-item ${a.unlocked ? "unlocked" : "locked"}">
            <div class="achievement-icon">${a.icon}</div>

            <div class="achievement-info">
              <strong>${a.title}</strong>
              <span>${a.desc}</span>
              ${a.progress ? `<small>${a.progress}</small>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function renderAchievementsManager() {
  const items = getCustomAchievements();

  app.innerHTML = `
    <section class="section">
      <div class="page-head">
        <button class="ghost-btn" onclick="setRoute('home')">← Home</button>
        <div>
          <h2>Gestisci trofei</h2>
          <p>Crea obiettivi personalizzati per la tua card.</p>
        </div>
      </div>

      <form class="card custom-achievement-form" onsubmit="addCustomAchievement(event)">
        <div class="field">
          <label>Icona</label>
          <input name="icon" placeholder="🏆" maxlength="2">
        </div>

        <div class="field">
          <label>Nome trofeo</label>
          <input name="title" placeholder="Killer sotto porta" required>
        </div>

        <div class="field">
          <label>Statistica</label>
          <select name="stat" required>
            <option value="goals">Gol</option>
            <option value="assists">Assist</option>
            <option value="played">Partite giocate</option>
            <option value="recoveries">Recuperi palla</option>
            <option value="rating">Voto medio</option>
            <option value="ovr">OVR carta</option>
            <option value="passesCompleted">Passaggi riusciti</option>
            <option value="shotsOn">Tiri in porta</option>
            <option value="dribblesCompleted">Dribbling riusciti</option>
          </select>
        </div>

        <div class="field">
          <label>Obiettivo</label>
          <input name="target" type="number" step="0.1" min="1" placeholder="10" required>
        </div>

        <button class="primary-btn" type="submit">Aggiungi trofeo</button>
      </form>

      <div class="custom-achievements-list">
        ${
          items.length
            ? items.map((item, index) => `
              <div class="card custom-achievement-row">
                <div>
                  <strong>${item.icon || "🏆"} ${item.title}</strong>
                  <span>${statLabel(item.stat)} · obiettivo ${item.target}</span>
                </div>

                <button onclick="deleteCustomAchievement(${index})">Elimina</button>
              </div>
            `).join("")
            : `<div class="card"><p class="muted">Non hai ancora creato trofei personalizzati.</p></div>`
        }
      </div>
    </section>
  `;
}

function addCustomAchievement(event) {
  event.preventDefault();

  const form = event.target;
  const item = {
    icon: form.icon.value.trim() || "🏆",
    title: form.title.value.trim(),
    stat: form.stat.value,
    target: Number(form.target.value)
  };

  if (!item.title || !item.target || item.target <= 0) {
    toast("Compila bene il trofeo");
    return;
  }

  const items = getCustomAchievements();
  items.push(item);
  saveCustomAchievements(items);

  toast("Trofeo aggiunto");
  renderAchievementsManager();
}

function deleteCustomAchievement(index) {
  const ok = confirm("Vuoi eliminare questo trofeo?");
  if (!ok) return;

  const items = getCustomAchievements();
  items.splice(index, 1);
  saveCustomAchievements(items);

  toast("Trofeo eliminato");
  renderAchievementsManager();
}

/* =========================================================
   PAGINA OBIETTIVI: PRE-PARTITA + RECORD PERSONALI
   ========================================================= */

function getPreMatchGoals() {
  return JSON.parse(localStorage.getItem("matchpulse_pre_match_goals") || "[]");
}

function savePreMatchGoals(goals) {
  localStorage.setItem("matchpulse_pre_match_goals", JSON.stringify(goals));
}

function preMatchGoalOptions() {
  return [
    { key: "goals", label: "Gol", mode: "min", step: "1" },
    { key: "assists", label: "Assist", mode: "min", step: "1" },
    { key: "rating", label: "Voto personale", mode: "min", step: "0.1" },
    { key: "shotsOn", label: "Tiri in porta", mode: "min", step: "1" },
    { key: "passesPct", label: "Precisione passaggi %", mode: "min", step: "1" },
    { key: "dribblesCompleted", label: "Dribbling riusciti", mode: "min", step: "1" },
    { key: "recoveries", label: "Recuperi palla", mode: "min", step: "1" },
    { key: "tacklesWon", label: "Contrasti vinti", mode: "min", step: "1" },
    { key: "ballsLost", label: "Palle perse massimo", mode: "max", step: "1" }
  ];
}

function preMatchGoalLabel(key) {
  const option = preMatchGoalOptions().find(item => item.key === key);
  return option ? option.label : key;
}

function latestSavedMatch(matches) {
  if (!matches.length) return null;

  return [...matches].sort((a, b) => {
    const da = a.date || "";
    const db = b.date || "";
    return db.localeCompare(da);
  })[0];
}

function preMatchGoalValue(goal, match) {
  if (!match) return null;

  if (goal.key === "goals") return num(match.goals);
  if (goal.key === "assists") return num(match.assists);
  if (goal.key === "rating") return num(match.rating);
  if (goal.key === "shotsOn") return num(match.shotsOn);
  if (goal.key === "dribblesCompleted") return num(match.dribblesCompleted);
  if (goal.key === "recoveries") return num(match.recoveries);
  if (goal.key === "tacklesWon") return num(match.tacklesWon);
  if (goal.key === "ballsLost") return num(match.ballsLost);

  if (goal.key === "passesPct") {
    if (num(match.passesAttempted) <= 0) return 0;
    return pctValue(match.passesCompleted, match.passesAttempted);
  }

  return 0;
}

function isPreMatchGoalReached(goal, match) {
  const value = preMatchGoalValue(goal, match);

  if (value === null) return false;

  if (goal.mode === "max") {
    return value <= num(goal.target);
  }

  return value >= num(goal.target);
}

function addPreMatchGoal(event) {
  event.preventDefault();

  const form = event.target;
  const key = form.elements.goalType.value;
  const target = Number(form.elements.goalTarget.value);
  const option = preMatchGoalOptions().find(item => item.key === key);

  if (!option || !target || target <= 0) {
    toast("Inserisci bene l'obiettivo");
    return;
  }

  const title = form.elements.goalTitle.value.trim() || preMatchGoalLabel(key);

  const goals = getPreMatchGoals();

  goals.unshift({
    id: Date.now(),
    title,
    key,
    target,
    mode: option.mode,
    createdAt: new Date().toISOString()
  });

  savePreMatchGoals(goals);

  toast("Obiettivo aggiunto");
  renderGoalsPage();
}

function deletePreMatchGoal(id) {
  const ok = confirm("Vuoi eliminare questo obiettivo?");
  if (!ok) return;

  const goals = getPreMatchGoals().filter(goal => goal.id !== id);
  savePreMatchGoals(goals);

  toast("Obiettivo eliminato");
  renderGoalsPage();
}

function goalPageFormatDate(match) {
  if (!match || !match.date) return "Ultima partita";

  return new Date(match.date + "T12:00:00").toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit"
  });
}

function goalPageBestRecord(matches, label, icon, getValue, suffix = "", decimals = 0) {
  const valid = matches
    .map(match => ({
      match,
      value: getValue(match)
    }))
    .filter(item => Number.isFinite(item.value) && item.value > 0);

  if (!valid.length) return "";

  const best = valid.reduce((max, item) => item.value > max.value ? item : max, valid[0]);

  const date = goalPageFormatDate(best.match);
  const opponent = best.match.opponent || best.match.field || "";

  return `
    <div class="goal-record-item">
      <div class="goal-record-icon">${icon}</div>

      <div>
        <span>${label}</span>
        <strong>${best.value.toFixed(decimals)}${suffix}</strong>
        <small>${date}${opponent ? ` · ${escapeHtml(opponent)}` : ""}</small>
      </div>
    </div>
  `;
}

function goalsPageRecords(matches) {
  if (!matches.length) {
    return `
      <section class="goals-page-card">
        <div class="goals-page-head">
          <div>
            <h3>Record personali</h3>
            <span>Nessuna partita salvata</span>
          </div>
          <strong>🏆</strong>
        </div>

        <p class="goals-empty">Salva almeno una partita per creare i tuoi record personali.</p>
      </section>
    `;
  }

  const records = [
    goalPageBestRecord(matches, "Miglior voto", "⭐", m => num(m.rating), "/10", 1),
    goalPageBestRecord(matches, "Più gol", "⚽", m => num(m.goals)),
    goalPageBestRecord(matches, "Più assist", "🎯", m => num(m.assists)),
    goalPageBestRecord(matches, "Più dribbling", "🌀", m => num(m.dribblesCompleted)),
    goalPageBestRecord(matches, "Più recuperi", "🧱", m => num(m.recoveries)),
    goalPageBestRecord(matches, "Più contrasti vinti", "💪", m => num(m.tacklesWon)),
    goalPageBestRecord(matches, "Più parate", "🧤", m => num(m.saves)),
    goalPageBestRecord(
      matches,
      "Miglior precisione passaggi",
      "🧠",
      m => num(m.passesAttempted) >= 5 ? pctValue(m.passesCompleted, m.passesAttempted) : 0,
      "%",
      0
    )
  ].filter(Boolean);

  return `
    <section class="goals-page-card">
      <div class="goals-page-head">
        <div>
          <h3>Record personali</h3>
          <span>I tuoi picchi migliori in partita</span>
        </div>
        <strong>🏆</strong>
      </div>

      <div class="goal-records-grid">
        ${records.join("")}
      </div>
    </section>
  `;
}

/* =========================================================
   PROSSIMO UPGRADE CARTA
   ========================================================= */

function cardUpgradeInfo() {
  const rating = playerRatings(getMatches());
  const ovr = Number(rating.ovr) || 0;

  if (ovr < 65) {
    return {
      current: "Bronzo",
      next: "Argento",
      target: 65,
      from: 0,
      to: 65,
      remaining: 65 - ovr
    };
  }

  if (ovr < 75) {
    return {
      current: "Argento",
      next: "Oro",
      target: 75,
      from: 65,
      to: 75,
      remaining: 75 - ovr
    };
  }

  if (ovr < 90) {
    return {
      current: "Oro",
      next: "Icona",
      target: 90,
      from: 75,
      to: 90,
      remaining: 90 - ovr
    };
  }

  return {
    current: "Icona",
    next: "99 OVR",
    target: 99,
    from: 90,
    to: 99,
    remaining: Math.max(0, 99 - ovr)
  };
}

function cardUpgradePreview() {
  const rating = playerRatings(getMatches());
  const info = cardUpgradeInfo();
  const ovr = Number(rating.ovr) || 0;
  const cardRarity = getCardRarity(ovr);

  const progress = Math.max(
    0,
    Math.min(100, ((ovr - info.from) / (info.to - info.from)) * 100)
  );

  const remainingText = info.remaining <= 0
    ? "Upgrade massimo raggiunto"
    : `${Number(info.remaining.toFixed(1))} punti OVR`;

  return `
    <section class="goals-page-card card-upgrade-card-${cardRarity}">
      <div class="goals-page-head">
        <div>
          <h3>Prossimo upgrade carta</h3>
          <span>${info.current} → ${info.next}</span>
        </div>

        <strong>⬆️</strong>
      </div>

      <div class="card-upgrade-content">
        <div class="card-upgrade-ovr">
          <span>OVR</span>
          <strong>${rating.ovr}</strong>
          <small>${escapeHtml(info.current)}</small>
        </div>

        <div class="card-upgrade-details">
          <div>
            <span>Carta attuale</span>
            <strong>${escapeHtml(info.current)}</strong>
          </div>

          <div>
            <span>Prossimo step</span>
            <strong>${escapeHtml(info.next)}</strong>
          </div>

          <div>
            <span>Target</span>
            <strong>${info.target} OVR</strong>
          </div>

          <div>
            <span>Ti manca</span>
            <strong>${remainingText}</strong>
          </div>
        </div>
      </div>

      <div class="card-upgrade-progress">
        <div class="card-upgrade-bar">
          <div style="width:${progress}%"></div>
        </div>

        <small>${Math.round(progress)}% verso il prossimo upgrade</small>
      </div>
    </section>
  `;
}

function renderGoalsPage() {
  const matches = getMatches();
  const last = latestSavedMatch(matches);
  const goals = getPreMatchGoals();

  app.innerHTML = `
    <section class="section goals-page">
      <div class="page-head">
        <button class="ghost-btn" onclick="setRoute('home')">← Home</button>

        <div>
          <h2>Obiettivi</h2>
          <p>Imposta cosa vuoi fare prima della partita e controlla dopo se ci sei riuscito.</p>
        </div>
      </div>

      ${cardUpgradePreview()}

      <section class="goals-page-card">
        <div class="goals-page-head">
          <div>
            <h3>Obiettivi pre-partita</h3>
            <span>
              ${last ? `Valutati su: ${goalPageFormatDate(last)}` : "Nessuna partita salvata"}
            </span>
          </div>

          <strong>🎯</strong>
        </div>

        <form class="pre-goal-form" onsubmit="addPreMatchGoal(event)">
          <div class="field">
            <label>Nome obiettivo</label>
            <input name="goalTitle" placeholder="Es. Partita da bomber">
          </div>

          <div class="pre-goal-grid">
            <div class="field">
              <label>Statistica</label>
              <select name="goalType" required>
                ${preMatchGoalOptions().map(option => `
                  <option value="${option.key}">${option.label}</option>
                `).join("")}
              </select>
            </div>

            <div class="field">
              <label>Obiettivo</label>
              <input name="goalTarget" type="number" min="0.1" step="0.1" placeholder="1" required>
            </div>
          </div>

          <button class="primary-btn" type="submit">Aggiungi obiettivo</button>
        </form>

        <div class="pre-goals-list">
          ${
            goals.length
              ? goals.map(goal => {
                  const value = preMatchGoalValue(goal, last);
                  const reached = last ? isPreMatchGoalReached(goal, last) : false;
                  const statusClass = !last ? "pending" : reached ? "done" : "missed";
                  const statusText = !last ? "Da valutare" : reached ? "Raggiunto" : "Non raggiunto";
                  const symbol = goal.mode === "max" ? "≤" : "≥";

                  return `
                    <div class="pre-goal-item ${statusClass}">
                      <div>
                        <strong>${escapeHtml(goal.title)}</strong>
                        <span>
                          ${preMatchGoalLabel(goal.key)} ${symbol} ${goal.target}
                        </span>
                        <small>
                          Ultima partita: ${value === null ? "—" : value}
                        </small>
                      </div>

                      <div class="pre-goal-side">
                        <em>${statusText}</em>
                        <button type="button" onclick="deletePreMatchGoal(${goal.id})">Elimina</button>
                      </div>
                    </div>
                  `;
                }).join("")
              : `
                <div class="goals-empty-box">
                  <p>Nessun obiettivo pre-partita attivo.</p>
                  <span>Esempio: “voglio fare almeno 1 assist” oppure “voglio perdere massimo 5 palloni”.</span>
                </div>
              `
          }
        </div>
      </section>

      ${goalsPageRecords(matches)}
    </section>
  `;
}

/* rende cliccabili i pulsanti della pagina Obiettivi */
window.renderGoalsPage = renderGoalsPage;
window.addPreMatchGoal = addPreMatchGoal;
window.deletePreMatchGoal = deletePreMatchGoal;

/* =========================================================
   SPOGLIATOIO / CLUB
   ========================================================= */

function getLockerReports() {
  return JSON.parse(localStorage.getItem("matchpulse_locker_reports") || "[]");
}

function saveLockerReports(reports) {
  localStorage.setItem("matchpulse_locker_reports", JSON.stringify(reports));
}

function renderLockerRoom() {
  const reports = getLockerReports();

  app.innerHTML = `
    <section class="section locker-page">
      <div class="page-head">
        <div>
          <h2>Spogliatoio</h2>
          <p>Qui finiranno i report condivisi della squadra.</p>
        </div>
      </div>

      <section class="locker-hero-card">
        <div>
          <span>🏟️</span>
          <h3>Report squadra</h3>
          <p>
            Crea un report dopo la partita e pubblicalo qui. Più avanti potremo collegarlo online,
            così anche i tuoi amici potranno vedere i report entrando nello stesso Club.
          </p>
        </div>
      </section>

      <section class="locker-reports-card">
        <div class="locker-head">
          <div>
            <h3>Ultimi report</h3>
            <span>${reports.length} pubblicati</span>
          </div>

          <strong>🛡️</strong>
        </div>

        ${
          reports.length
            ? `
              <div class="locker-report-list">
                ${reports.map(report => `
                  <div class="locker-report-item">
                    <div class="locker-report-top">
                      <strong>${escapeHtml(report.playerName || "Giocatore")}</strong>
                      <span>${escapeHtml(report.rating || "—")}</span>
                    </div>

                    <p>
                      ${escapeHtml(report.summary || "Report partita")}
                    </p>

                    <small>${escapeHtml(report.date || "Data non disponibile")}</small>
                  </div>
                `).join("")}
              </div>
            `
            : `
              <div class="locker-empty">
                <strong>Nessun report pubblicato</strong>
                <p>
                  Per ora lo Spogliatoio è pronto, ma dobbiamo ancora creare il pulsante
                  “Pubblica report” dal dettaglio partita.
                </p>
                <button type="button" onclick="setRoute('history')">
                  Vai allo storico
                </button>
              </div>
            `
        }
      </section>
    </section>
  `;
}

function renderHome() {
  if (!isPlayerProfileReady()) {
    renderProfileSetup(false);
    return;
  }
  const matches = getMatches();
  const t = totals(matches);
  const last = [...matches].sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
  const best = [...matches].sort((a, b) => num(b.rating) - num(a.rating))[0];
  const ratingCard = playerRatings(matches);

  const avgRating = avg(t.rating, t.played);
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const monthMatches = matches.filter(m => {
    if (!m.date) return false;
    const d = new Date(m.date + "T12:00:00");
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  }).length;

  app.innerHTML = `
    <section class="premium-home">
      <div class="featured-card-wrap">
  <div class="home-brand">
    <div class="brand-mark">⚽</div>
    <div class="brand-text">
      <strong>MATCH<span>PULSE</span></strong>
      <small>Stats Tracker</small>
    </div>
    <div class="brand-pulse"></div>
  </div>

  ${playerCard(ratingCard)}
</div>
  
  
  ${playerProfileSummary()}
  ${achievementsPreview(matches)}

      <div class="home-mini-grid">
        ${homeMiniStat(
          "ULTIMA PARTITA",
          last ? (last.result || "—") : "—",
          last ? (last.outcome || "Nessun dato") : "Nessuna partita",
          "green"
        )}

        ${homeMiniStat(
          "VALUTAZIONE MEDIA",
          avgRating,
          t.played ? "Su tutte le partite" : "Ancora nessun dato",
          "yellow"
        )}

        ${homeMiniStat(
          "PARTITE GIOCATE",
          t.played,
          `${monthMatches} questo mese`,
          "blue"
        )}
      </div>

      

      ${homeTrendPreview(matches)}

      <div class="home-action-grid">
        ${homeActionTile("⚽", "NUOVA", "PARTITA", "new", "green")}
        ${homeActionTile("📋", "STORICO", "PARTITE", "history", "purple")}
        ${homeActionTile("📊", "STATISTICHE", "DETTAGLIATE", "stats", "orange")}
        ${homeActionTile("🎯", "OBIETTIVI", "PRE PARTITA", "goals", "blue")}
      </div>
    </section>
  `;
}

function actionTile(icon, title, subtitle, target, accent) {
  const click = target ? `setRoute('${target}')` : `toast('Obiettivi in arrivo')`;
  return `<button class="mp-action ${accent}" onclick="${click}"><span>${icon}</span><strong>${title}</strong><em>${subtitle}</em></button>`;
}
function statCard(value, label) { return `<div class="card stat-card"><strong>${value}</strong><span>${label}</span></div>`; }
function miniMatch(m) {
  return `<div class="match-card" onclick="setRoute('detail','${m.id}')">
    <h3>${m.result || "Partita"}</h3>
    <div class="match-meta">
      <span class="pill good">Gol ${num(m.goals)}</span><span class="pill">Assist ${num(m.assists)}</span><span class="pill">Voto ${m.rating || "—"}</span><span class="pill">Passaggi ${pct(m.passesCompleted, m.passesAttempted)}</span>
    </div>
  </div>`;
}

function mpSelfRatingRow(
  name,
  icon,
  title,
  description
) {
  return `
    <label class="self-rating-row">

      <div class="self-rating-head">

        <span class="self-rating-icon">
          ${icon}
        </span>

        <div class="self-rating-text">
          <strong>${title}</strong>
          <small>${description}</small>
        </div>

        <output
          class="self-rating-value"
          id="${name}Value"
        >
          6.0
        </output>

      </div>

      <input
        type="range"
        name="${name}"
        min="1"
        max="10"
        step="0.5"
        value="6"
        required
        oninput="mpUpdateSelfRating(this)"
      >

      <div class="self-rating-scale">
        <span>1</span>
        <span>5</span>
        <span>10</span>
      </div>

    </label>
  `;
}


function mpUpdateSelfRating(input) {
  const output = document.getElementById(
    `${input.name}Value`
  );

  if (!output) {
    return;
  }

  output.textContent = Number(
    input.value
  ).toFixed(1);
}

window.mpUpdateSelfRating = mpUpdateSelfRating;

function renderNew() {
  app.innerHTML = `
    <section class="section new-match-page">

      <div class="new-match-header">
        <span>REPORT PRESTAZIONE</span>
        <h2>Nuova partita</h2>

        <p>
          Inserisci i dati essenziali e valuta le
          caratteristiche della tua prestazione.
        </p>
      </div>

      <form
        id="match-form"
        class="grid"
      ></form>

    </section>
  `;

  const form = document.querySelector(
    "#match-form"
  );

  Object.entries(fields).forEach(
    ([key, items]) => {
      const section = document.createElement(
        "div"
      );

      section.className =
        "card form-section match-form-card";

      section.innerHTML = `
        <h3>${sectionNames[key] || key}</h3>

        <div class="grid form-grid"></div>
      `;

      const grid = section.querySelector(
        ".form-grid"
      );

      items.forEach(
        ([name, label, type, options, step]) => {
          grid.appendChild(
            createField(
              name,
              label,
              type,
              options,
              step
            )
          );
        }
      );

      form.appendChild(section);

      /*
        Il ruolo viene mostrato subito dopo
        le informazioni della partita.
      */

      if (key === "Info partita") {
        const roleSection =
          document.createElement("div");

        roleSection.className =
          "card form-section match-role-section";

        roleSection.innerHTML = `
          <div class="match-section-intro">
            <div>
              <span>IDENTITÀ TATTICA</span>
              <h3>Ruolo nella partita</h3>
            </div>

            <strong>⚽</strong>
          </div>

          <p class="match-section-help">
            Il ruolo stabilisce quali statistiche
            avranno più peso nell’upgrade della carta.
          </p>

          <div class="match-role-grid">

            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="ATT"
                required
              >

              <span>
                <b>ATT</b>
                <small>Attaccante</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="ALA"
                required
              >

              <span>
                <b>ALA</b>
                <small>Esterno</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="COC"
                required
              >

              <span>
                <b>COC</b>
                <small>Trequartista</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="CC"
                required
              >

              <span>
                <b>CC</b>
                <small>Centrocampista</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="CDC"
                required
              >

              <span>
                <b>CDC</b>
                <small>Mediano</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="DC"
                required
              >

              <span>
                <b>DC</b>
                <small>Difensore</small>
              </span>
            </label>


            <label class="match-role-option">
              <input
                type="radio"
                name="role"
                value="TERZINO"
                required
              >

              <span>
                <b>TERZINO</b>
                <small>Laterale difensivo</small>
              </span>
            </label>

          </div>
        `;

        form.appendChild(roleSection);
      }
    }
  );


  /*
    AUTOVALUTAZIONE DELLE SEI STATISTICHE
  */

  const evaluationSection =
    document.createElement("div");

  evaluationSection.className =
    "card form-section self-evaluation-section";

  evaluationSection.innerHTML = `
    <div class="match-section-intro">

      <div>
        <span>AUTOVALUTAZIONE</span>
        <h3>Come valuti la tua prestazione?</h3>
      </div>

      <strong>📊</strong>

    </div>

    <p class="match-section-help">
      Valuta quanto sei andato bene
      in ciascun aspetto, da 1 a 10.
    </p>

    <div class="self-rating-list">

      ${mpSelfRatingRow(
        "selfPac",
        "⚡",
        "Velocità",
        "Scatti, accelerazioni e recuperi"
      )}

      ${mpSelfRatingRow(
        "selfSho",
        "🎯",
        "Finalizzazione",
        "Conclusioni, precisione e freddezza"
      )}

      ${mpSelfRatingRow(
        "selfPas",
        "🧠",
        "Passaggi e visione",
        "Impostazione, assist e scelte di gioco"
      )}

      ${mpSelfRatingRow(
        "selfDri",
        "✨",
        "Dribbling e controllo",
        "Primo controllo, tecnica e gestione palla"
      )}

      ${mpSelfRatingRow(
        "selfDef",
        "🛡️",
        "Difesa e posizionamento",
        "Marcatura, intercetti e coperture"
      )}

      ${mpSelfRatingRow(
        "selfPhy",
        "💪",
        "Fisico e protezione palla",
        "Duelli, resistenza e gioco spalle alla porta"
      )}

    </div>
  `;

  form.appendChild(evaluationSection);


  /*
    NOTE
  */

  const notes = document.createElement("div");

  notes.className =
    "card form-section match-form-card";

  notes.innerHTML = `
    <h3>Note</h3>

    <label class="field">
      <span>Commento sulla partita</span>

      <textarea
        name="notes"
        placeholder="Es: ottima partita in impostazione, stanco nel finale..."
      ></textarea>
    </label>
  `;

  form.appendChild(notes);


  /*
    AZIONI
  */

  const actions = document.createElement("div");

  actions.className = "grid match-form-actions";

  actions.innerHTML = `
    <button
      class="primary-btn"
      type="submit"
    >
      Salva partita
    </button>

    <button
      class="secondary-btn"
      type="button"
      onclick="setRoute('home')"
    >
      Annulla
    </button>
  `;

  form.appendChild(actions);


  /*
    IMPOSTAZIONI CAMPI
  */

  const date = form.querySelector(
    "[name='date']"
  );

  if (date) {
    date.valueAsDate = new Date();
  }

  const ratingInput = form.querySelector(
    "[name='rating']"
  );

  if (ratingInput) {
    ratingInput.min = "1";
    ratingInput.max = "10";
    ratingInput.step = "0.5";
    ratingInput.placeholder = "Es. 7.5";
    ratingInput.required = true;
  }

  form.addEventListener(
    "submit",
    handleSave
  );
}

function createField(name, label, type, options, step) {
  const wrap = document.createElement("label"); wrap.className = "field";
  const span = document.createElement("span"); span.textContent = label; wrap.appendChild(span);
  let input;
  if (type === "select") {
    input = document.createElement("select"); input.name = name;
    ["", ...options].forEach(opt => { const o = document.createElement("option"); o.value = opt; o.textContent = opt || "Seleziona"; input.appendChild(o); });
  } else {
    input = document.createElement("input"); input.name = name; input.type = type; if (type === "number") { input.min = "0"; input.step = step || "1"; input.inputMode = "decimal"; input.placeholder = "0"; }
  }
  wrap.appendChild(input); return wrap;
}
function handleSave(e) {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(e.target).entries());
  const selfRatingKeys = [
  "selfPac",
  "selfSho",
  "selfPas",
  "selfDri",
  "selfDef",
  "selfPhy"
];

selfRatingKeys.forEach(key => {
  data[key] = num(data[key]);
});

data.role = String(
  data.role || ""
).trim().toUpperCase();

  Object.values(fields).flat().forEach(([name, label, type]) => {
    if (type === "number") data[name] = num(data[name]);
  });
  if (!data.role) {
  toast("Seleziona il ruolo della partita");
  return;
}

if (
  data.rating < 1 ||
  data.rating > 10
) {
  toast("Inserisci una valutazione da 1 a 10");
  return;
}

const invalidSelfRating =
  selfRatingKeys.some(key => {
    return (
      data[key] < 1 ||
      data[key] > 10
    );
  });

if (invalidSelfRating) {
  toast(
    "Completa tutte le autovalutazioni da 1 a 10"
  );

  return;
}

  // Compatibilità con il resto dell'app
// Alcune parti vecchie del codice usano nomi diversi.
data.shotsOnTarget = num(data.shotsOn);
data.dribbles = num(data.dribblesCompleted);
data.turnovers = num(data.ballsLost);
data.dangerousTurnovers = 0;

if (num(data.shots) < num(data.shotsOn)) {
  data.shots = num(data.shotsOn);
}
  data.id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
  data.createdAt = new Date().toISOString();

  const matches = getMatches();
  matches.push(data);
  saveMatches(matches);

  rebuildCardStatsFromHistory();
  // M7: presentation-only notification after V8 rebuild.
  try { window.mpM7OnMatchSaved?.(data); } catch (error) { console.warn("M7 promozione",error); }

  toast("Partita salvata");
  setRoute("detail", data.id);

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);
}

function renderHistory() {
  const matches = [...getMatches()].sort((a,b) => (b.date || "").localeCompare(a.date || ""));
  app.innerHTML = `<section class="section"><h2>Storico partite</h2><div class="grid">${matches.length ? matches.map(matchCard).join("") : `<div class="empty">Nessuna partita salvata. Aggiungine una dalla schermata “Nuova”.</div>`}</div></section>`;
}
function matchCard(m) {
  return `<article class="card match-card" onclick="setRoute('detail','${m.id}')">
    <div class="card-title"><h3>${formatDate(m.date)}</h3><span>${m.outcome || ""}</span></div>
    <div class="match-meta">
      <span class="pill good">${num(m.goals)} G</span><span class="pill">${num(m.assists)} A</span><span class="pill">Voto ${m.rating || "—"}</span><span class="pill">${m.role || "Ruolo —"}</span>
    </div>
    <div class="metric-list">
      ${metric("Tiri in porta", pct(m.shotsOn, m.shots))}
      ${metric("Realizzazione", pct(m.goals, m.shots))}
      ${metric("Passaggi", pct(m.passesCompleted, m.passesAttempted))}
    </div>
  </article>`;
}
function metric(label, value) { return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`; }

function renderDetail() {
  const m = getMatches().find(x => x.id === selectedMatchId);
  if (!m) { setRoute("history"); return; }
  app.innerHTML = `<section class="section">
    <div class="card">
      <div class="card-title"><h3>${formatDate(m.date)}</h3><span>${m.outcome || ""}</span></div>
      <div class="match-meta"><span class="pill good">${m.result || "Risultato —"}</span><span class="pill">${m.role || "Ruolo —"}</span><span class="pill">${m.duration || "—"} min</span><span class="pill warn">Voto ${m.rating || "—"}</span></div>
    </div>
    <div class="grid cards">
      <div class="card"><div class="card-title"><h3>Percentuali chiave</h3><span>calcolate</span></div><div class="metric-list">
        ${metric("Tiri in porta", pct(m.shotsOn, m.shots))}
        ${bar(pctValue(m.shotsOn, m.shots))}
        ${metric("Realizzazione", pct(m.goals, m.shots))}
        ${bar(pctValue(m.goals, m.shots))}
        ${metric("Precisione passaggi", pct(m.passesCompleted, m.passesAttempted))}
        ${bar(pctValue(m.passesCompleted, m.passesAttempted))}
        ${metric("Successo dribbling", pct(m.dribblesCompleted, m.dribblesAttempted))}
        ${bar(pctValue(m.dribblesCompleted, m.dribblesAttempted))}
        ${metric("Contrasti vinti", pct(m.tacklesWon, m.tacklesAttempted))}
        ${bar(pctValue(m.tacklesWon, m.tacklesAttempted))}
      </div></div>
      ${detailSection("Attacco", [["Gol", m.goals], ["Assist", m.assists], ["Tiri", m.shots], ["Tiri in porta", m.shotsOn], ["Tiri fuori", m.shotsOff], ["Pali/traverse", m.woodwork], ["Passaggi chiave", m.keyPasses], ["xG", m.xG], ["xA", m.xA]])}
      ${detailSection("Passaggi", [["Tentati", m.passesAttempted], ["Riusciti", m.passesCompleted], ["Sbagliati", m.passesFailed], ["Filtranti", `${num(m.throughBallsCompleted)}/${num(m.throughBallsAttempted)}`], ["Cross", `${num(m.crossesCompleted)}/${num(m.crossesAttempted)}`], ["Lanci lunghi", `${num(m.longBallsCompleted)}/${num(m.longBallsAttempted)}`]])}
      ${detailSection("Dribbling e difesa", [["Dribbling", `${num(m.dribblesCompleted)}/${num(m.dribblesAttempted)}`], ["Tunnel", m.nutmegs], ["Recuperi", m.recoveries], ["Intercetti", m.interceptions], ["Contrasti", `${num(m.tacklesWon)}/${num(m.tacklesAttempted)}`], ["Palle perse", m.turnovers], ["Palle perse gravi", m.dangerousTurnovers]])}
      ${m.notes ? `<div class="card"><div class="card-title"><h3>Note</h3></div><p style="color:var(--muted);line-height:1.5">${escapeHtml(m.notes)}</p></div>` : ""}
      <div class="actions detail-actions">
  <button class="secondary-btn" onclick="setRoute('history')">Storico</button>

  <button class="locker-publish-btn" onclick="publishMatchToLockerRoom('${m.id}')">
    Pubblica nello Spogliatoio
  </button>

  <button class="danger-btn" onclick="deleteMatch('${m.id}')">Elimina</button>
</div>
  </section>`;
}
function pctValue(a,b){ return num(b)>0 ? Math.max(0, Math.min(100, (num(a)/num(b))*100)) : 0; }
function bar(value){ return `<div class="progress"><i style="width:${value}%"></i></div>`; }
function detailSection(title, rows) { return `<div class="card"><div class="card-title"><h3>${title}</h3></div><div class="metric-list">${rows.map(([l,v]) => metric(l, v ?? 0)).join("")}</div></div>`; }
function escapeHtml(s) { return String(s).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c])); }
function deleteMatch(id) {
  if (!confirm("Eliminare questa partita?")) return;

  const updatedMatches = getMatches().filter(m => m.id !== id);

  saveMatches(updatedMatches);
  rebuildCardStatsFromHistory();

  toast("Partita eliminata");
  setRoute("history");

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);

}
function deleteAllMatches() {
  const matches = getMatches();

  if (!matches.length) {
    toast("Non ci sono partite da eliminare");
    return;
  }

  const ok = confirm("Vuoi eliminare TUTTE le partite salvate? Questa azione non si può annullare.");

  if (!ok) return;

  saveMatches([]);

  rebuildCardStatsFromHistory();

  toast("Tutte le partite sono state eliminate");
  setRoute("home");

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);
}

function formatShortDate(value, fallback) {
  if (!value) return `P${fallback + 1}`;
  return new Date(value + "T12:00:00").toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit"
  });
}

function trendMetric(match, key) {
  if (key === "rating") return num(match.rating);
  if (key === "goals") return num(match.goals);
  if (key === "assists") return num(match.assists);

  if (key === "shotsOnPct") {
    return num(match.shots) > 0 ? pctValue(match.shotsOn, match.shots) : null;
  }

  if (key === "passingPct") {
    return num(match.passesAttempted) > 0 ? pctValue(match.passesCompleted, match.passesAttempted) : null;
  }

  if (key === "dribblingPct") {
    return num(match.dribblesAttempted) > 0 ? pctValue(match.dribblesCompleted, match.dribblesAttempted) : null;
  }

  return null;
}

function trendCharts(matches) {
  const ordered = [...matches].sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  if (ordered.length < 2) {
    return `
      <div class="card trend-empty">
        <div class="card-title">
          <h3>Andamento</h3>
          <span>grafici</span>
        </div>
        <p>Salva almeno 2 partite per vedere i grafici dell’andamento.</p>
      </div>
    `;
  }

  const charts = [
    { key: "rating", title: "Voto personale", suffix: "/10" },
    { key: "goals", title: "Gol", suffix: "" },
    { key: "assists", title: "Assist", suffix: "" },
    { key: "shotsOnPct", title: "Tiri in porta", suffix: "%" },
    { key: "passingPct", title: "Precisione passaggi", suffix: "%" },
    { key: "dribblingPct", title: "Successo dribbling", suffix: "%" }
  ];

  return `
    <section class="section">
      <div class="card-title trend-title">
        <h3>Andamento prestazioni</h3>
        <span>partita dopo partita</span>
      </div>

      <div class="grid trend-grid">
        ${charts.map(chart => trendCard(ordered, chart)).join("")}
      </div>
    </section>
  `;
}

function trendCard(matches, config) {
  const data = matches
    .map((m, index) => ({
      label: formatShortDate(m.date, index),
      value: trendMetric(m, config.key)
    }))
    .filter(item => item.value !== null && Number.isFinite(item.value));

  if (data.length < 2) {
    return `
      <div class="card trend-card">
        <div class="trend-head">
          <div>
            <h3>${config.title}</h3>
            <span>Dati insufficienti</span>
          </div>
        </div>
      </div>
    `;
  }

  const first = data[0].value;
  const last = data[data.length - 1].value;
  const diff = last - first;
  const isUp = diff >= 0;

  const color = isUp ? "var(--green)" : "var(--red)";
  const label = isUp ? "In crescita" : "In calo";
  const sign = diff > 0 ? "+" : "";

  return `
    <div class="card trend-card" style="--trend-color:${color}">
      <div class="trend-head">
        <div>
          <h3>${config.title}</h3>
          <span>${data[0].label} → ${data[data.length - 1].label}</span>
        </div>

        <div class="trend-badge">
          ${label} · ${sign}${diff.toFixed(1)}${config.suffix}
        </div>
      </div>

      ${trendSvg(data)}

      <div class="trend-values">
        <span>Prima: <strong>${first.toFixed(1)}${config.suffix}</strong></span>
        <span>Ultima: <strong>${last.toFixed(1)}${config.suffix}</strong></span>
      </div>
    </div>
  `;
}

function trendSvg(data) {
  const w = 320;
  const h = 120;
  const pad = 16;

  let min = Math.min(...data.map(d => d.value));
  let max = Math.max(...data.map(d => d.value));

  if (min === max) {
    min -= 1;
    max += 1;
  }

  const points = data.map((d, index) => {
    const x = pad + index * ((w - pad * 2) / (data.length - 1));
    const y = h - pad - ((d.value - min) / (max - min)) * (h - pad * 2);
    return { x, y, value: d.value, label: d.label };
  });

  const line = points.map(p => `${p.x},${p.y}`).join(" ");
  const area = `${pad},${h - pad} ${line} ${w - pad},${h - pad}`;

  return `
    <svg class="trend-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${area}" class="trend-area"></polygon>

      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" class="trend-grid-line"></line>
      <line x1="${pad}" y1="${pad}" x2="${w - pad}" y2="${pad}" class="trend-grid-line"></line>

      <polyline points="${line}" class="trend-line"></polyline>

      ${points.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4.2" class="trend-dot"></circle>
      `).join("")}
    </svg>
  `;
}
function renderStats() {
  const matches = getMatches(); const t = totals(matches);
  app.innerHTML = `<section class="section"><h2>Statistiche generali</h2>
    ${trendCharts(matches)}
    ${matches.length ? `<div class="grid-2 cards">
      ${statCard(t.played, "Partite")}${statCard(t.goals, "Gol")}${statCard(t.assists, "Assist")}${statCard(avg(t.rating,t.played), "Media voto")}
    </div>
    <div class="grid cards">
      <div class="card"><div class="card-title"><h3>Medie partita</h3><span>totale</span></div><div class="metric-list">
        ${metric("Gol a partita", avg(t.goals, t.played))}
        ${metric("Assist a partita", avg(t.assists, t.played))}
        ${metric("Tiri a partita", avg(t.shots, t.played))}
        ${metric("Passaggi riusciti a partita", avg(t.passComp, t.played))}
        ${metric("Dribbling riusciti a partita", avg(t.dribComp, t.played))}
      </div></div>
      <div class="card"><div class="card-title"><h3>Percentuali totali</h3><span>aggregate</span></div><div class="metric-list">
        ${metric("Tiri in porta", pct(t.shotsOn, t.shots))}${bar(pctValue(t.shotsOn, t.shots))}
        ${metric("Realizzazione", pct(t.goals, t.shots))}${bar(pctValue(t.goals, t.shots))}
        ${metric("Precisione passaggi", pct(t.passComp, t.passAtt))}${bar(pctValue(t.passComp, t.passAtt))}
        ${metric("Successo dribbling", pct(t.dribComp, t.dribAtt))}${bar(pctValue(t.dribComp, t.dribAtt))}
        ${metric("Contrasti vinti", pct(t.tackWon, t.tackAtt))}${bar(pctValue(t.tackWon, t.tackAtt))}
      </div></div>
      <div class="card"><div class="card-title"><h3>Ultime partite</h3><span>andamento</span></div><div class="metric-list">
        ${[...matches].sort((a,b)=>(b.date||"").localeCompare(a.date||"")).slice(0,5).map(m => metric(formatDate(m.date), `G ${num(m.goals)} · A ${num(m.assists)} · V ${m.rating || "—"}`)).join("")}
      </div></div>
    </div>` : `<div class="empty">Le statistiche appariranno dopo aver salvato almeno una partita.</div>`}
  </section>`;
  app.insertAdjacentHTML("beforeend", `
    <section class="section">
      <div class="card danger-zone">
        <div class="card-title">
          <h3>Impostazioni dati</h3>
          <span>gestione partite</span>
        </div>

        <div class="metric-list">
          <div class="metric">
            <span>Partite salvate</span>
            <strong>${matches.length}</strong>
          </div>
        </div>

        <button class="danger-btn full-btn" onclick="deleteAllMatches()">
          Elimina tutte le partite salvate
        </button>

        <p class="danger-note">
          Attenzione: questa azione cancella lo storico dal browser e non può essere annullata.
        </p>
      </div>
    </section>
  `);
}
function render() {
  if (route === "home") renderHome();
  if (route === "new") renderNew();
  if (route === "history") renderHistory();
  if (route === "detail") renderDetail();
  if (route === "stats") renderStats();
  if (route === "goals") renderGoalsPage();
  if (route === "locker") renderLockerRoom();
}
render();

/* === rende cliccabili i pulsanti dei trofei === */
window.renderAchievementsManager = renderAchievementsManager;
window.addCustomAchievement = addCustomAchievement;
window.deleteCustomAchievement = deleteCustomAchievement;

/* =========================================================
   PROFILO RAPIDO + BACKUP
   ========================================================= */

function openProfileHub() {
  const profile = getPlayerProfile();

  const old = document.querySelector(".profile-hub-overlay");
  if (old) old.remove();

  document.body.insertAdjacentHTML("beforeend", `
    <div class="profile-hub-overlay" onclick="closeProfileHub(event)">
      <div class="profile-hub-panel" onclick="event.stopPropagation()">
        <div class="profile-hub-head">
          <div class="profile-hub-avatar">
            <img src="${escapeHtml(profile.photo || "profile.jpg")}" alt="Foto profilo">
          </div>

          <div>
            <h3>${escapeHtml(profile.name || "PLAYER")}</h3>
            <span>${escapeHtml(profile.role || "PLAYER")} · #${escapeHtml(profile.shirtNumber || "10")}</span>
          </div>

          <button type="button" onclick="closeProfileHub()">×</button>
        </div>

        <div class="profile-hub-tags">
          <span>🦶 ${escapeHtml(profile.foot || "Destro")}</span>
          <span>🎮 ${escapeHtml(profile.playStyle || "Equilibrato")}</span>
          ${profile.team ? `<span>🛡️ ${escapeHtml(profile.team)}</span>` : ""}
        </div>

        <div class="profile-hub-actions">
          <button type="button" onclick="closeProfileHub(); renderProfileSetup(true);">
            👤 Modifica profilo
          </button>

          <button type="button" onclick="exportMatchPulseBackup()">
            💾 Esporta backup
          </button>

          <button type="button" onclick="document.getElementById('backupImportInputHub').click()">
            📂 Importa backup
          </button>

          <input
            id="backupImportInputHub"
            type="file"
            accept=".json,application/json"
            hidden
            onchange="importMatchPulseBackup(event)"
          >
        </div>

        <p class="profile-hub-note">
          Il backup salva profilo, foto, partite, trofei e obiettivi.
        </p>
      </div>
    </div>
  `);
}

function closeProfileHub(event) {
  if (event && event.target !== event.currentTarget) return;

  const modal = document.querySelector(".profile-hub-overlay");
  if (modal) modal.remove();
}

window.openProfileHub = openProfileHub;
window.closeProfileHub = closeProfileHub;

/* =========================================================
   BACKUP DATI MATCHPULSE
   ========================================================= */

function readStorageJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function exportMatchPulseBackup() {
  const backup = {
    app: "MatchPulse",
    version: 1,
    exportedAt: new Date().toISOString(),

    matches: getMatches(),
    playerProfile: readStorageJson("matchpulse_player_profile", {}),
    customAchievements: readStorageJson("matchpulse_custom_achievements", []),
    preMatchGoals: readStorageJson("matchpulse_pre_match_goals", [])
  };

  const text = JSON.stringify(backup, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const date = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");

  link.href = url;
  link.download = `matchpulse-backup-${date}.json`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);

  toast("Backup esportato");
}

function importMatchPulseBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (!data || data.app !== "MatchPulse") {
        toast("File backup non valido");
        return;
      }

      const ok = confirm("Importare questo backup? I dati attuali verranno sostituiti.");
      if (!ok) return;

      if (Array.isArray(data.matches)) {
        saveMatches(data.matches);
      }

      if (data.playerProfile && typeof data.playerProfile === "object") {
        localStorage.setItem("matchpulse_player_profile", JSON.stringify(data.playerProfile));
      }

      if (Array.isArray(data.customAchievements)) {
        localStorage.setItem("matchpulse_custom_achievements", JSON.stringify(data.customAchievements));
      }

      if (Array.isArray(data.preMatchGoals)) {
        localStorage.setItem("matchpulse_pre_match_goals", JSON.stringify(data.preMatchGoals));
      }

      toast("Backup importato");
      setRoute("home");
    } catch (error) {
      toast("Errore durante l'importazione");
    } finally {
      event.target.value = "";
    }
  };

  reader.readAsText(file);
}

/* rende cliccabili i pulsanti backup */
window.exportMatchPulseBackup = exportMatchPulseBackup;
window.importMatchPulseBackup = importMatchPulseBackup;

/* =========================================================
   SPOGLIATOIO ONLINE - SUPABASE
   ========================================================= */

/*
  QUI DEVI METTERE I TUOI DATI SUPABASE.

  ESEMPIO:
  var MATCHPULSE_SUPABASE_URL = "https://xxxxx.supabase.co";
  var MATCHPULSE_SUPABASE_KEY = "sb_publishable_xxxxx";
*/

var MATCHPULSE_SUPABASE_URL = "https://ekinjrmxpzqyzqdnudsj.supabase.co";
var MATCHPULSE_SUPABASE_KEY = "sb_publishable_ooKXipESJwYqwUCYqcjZwA_SMr5HRwY";

var matchpulseSupabaseReady =
  MATCHPULSE_SUPABASE_URL.startsWith("https://") &&
  MATCHPULSE_SUPABASE_KEY.length > 20 &&
  window.supabase;

var matchpulseSupabase = matchpulseSupabaseReady
  ? window.supabase.createClient(MATCHPULSE_SUPABASE_URL, MATCHPULSE_SUPABASE_KEY)
  : null;

/* ID locale del giocatore: serve per capire quali report sono tuoi */
function getLocalPlayerId() {
  let id = localStorage.getItem("matchpulse_player_id");

  if (!id) {
    if (window.crypto && crypto.randomUUID) {
      id = crypto.randomUUID();
    } else {
      id = `mp_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    }

    localStorage.setItem("matchpulse_player_id", id);
  }

  return id;
}

function normalizeClubCode(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "-");
}

function getClubCode() {
  return localStorage.getItem("matchpulse_club_code") || "";
}

function saveClubCode(event) {
  event.preventDefault();

  const form = event.target;
  const code = normalizeClubCode(form.clubCode.value);

  if (!code) {
    toast("Inserisci un codice Club");
    return;
  }

  localStorage.setItem("matchpulse_club_code", code);
  toast("Codice Club salvato");
  renderLockerRoom();
}

async function fetchOnlineLockerReports() {
  if (!matchpulseSupabase) {
    throw new Error("Supabase non configurato");
  }

  const clubCode = getClubCode();

  if (!clubCode) {
    return [];
  }

  const { data, error } = await matchpulseSupabase
    .from("locker_reports")
    .select("*")
    .eq("club_code", clubCode)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw error;
  }

  return data || [];
}

/* =========================================================
   CLASSIFICA CLUB
   ========================================================= */

function buildClubLeaderboard(reports) {
  const players = {};

  reports.forEach(report => {
    const name = report.player_name || "Giocatore";
    const payload = report.payload || {};

    if (!players[name]) {
      players[name] = {
        name: name,
        reports: 0,
        goals: 0,
        assists: 0,
        ratingSum: 0,
        ratingCount: 0
      };
    }

    const player = players[name];

    player.reports += 1;
    player.goals += Number(payload.goals) || 0;
    player.assists += Number(payload.assists) || 0;

    if (report.rating !== null && report.rating !== undefined && report.rating !== "") {
      const rating = Number(report.rating);

      if (!Number.isNaN(rating)) {
        player.ratingSum += rating;
        player.ratingCount += 1;
      }
    }
  });

  return Object.values(players).map(player => ({
    ...player,
    avgRating: player.ratingCount ? player.ratingSum / player.ratingCount : 0
  }));
}

function renderLeaderboardRows(players, valueFn, formatFn, emptyText) {
  const sorted = [...players]
    .filter(player => valueFn(player) > 0)
    .sort((a, b) => valueFn(b) - valueFn(a))
    .slice(0, 5);

  if (!sorted.length) {
    return `
      <div class="club-ranking-empty">
        ${escapeHtml(emptyText)}
      </div>
    `;
  }

  return `
    <div class="club-ranking-list">
      ${sorted.map((player, index) => `
        <div class="club-ranking-row">
          <span>${index + 1}</span>

          <strong>${escapeHtml(player.name)}</strong>

          <em>${escapeHtml(formatFn(valueFn(player)))}</em>
        </div>
      `).join("")}
    </div>
  `;
}

function renderClubLeaderboard(reports) {
  if (!reports.length) {
    return `
      <div class="locker-empty">
        <strong>Classifica vuota</strong>
        <p>
          Pubblica almeno un report vero nello Spogliatoio per iniziare a creare la classifica Club.
        </p>
      </div>
    `;
  }

  const players = buildClubLeaderboard(reports);

  return `
    <div class="club-leaderboard-grid">
      <div class="club-ranking-card">
        <div class="club-ranking-title">
          <span>⚽</span>
          <strong>Bomber Club</strong>
        </div>

        ${renderLeaderboardRows(
          players,
          player => player.goals,
          value => `${value} gol`,
          "Ancora nessun gol nei report."
        )}
      </div>

      <div class="club-ranking-card">
        <div class="club-ranking-title">
          <span>🎯</span>
          <strong>Assistman</strong>
        </div>

        ${renderLeaderboardRows(
          players,
          player => player.assists,
          value => `${value} assist`,
          "Ancora nessun assist nei report."
        )}
      </div>

      <div class="club-ranking-card">
        <div class="club-ranking-title">
          <span>⭐</span>
          <strong>Media voto</strong>
        </div>

        ${renderLeaderboardRows(
          players,
          player => player.avgRating,
          value => value.toFixed(1),
          "Ancora nessun voto valido."
        )}
      </div>

      <div class="club-ranking-card">
        <div class="club-ranking-title">
          <span>📋</span>
          <strong>Report pubblicati</strong>
        </div>

        ${renderLeaderboardRows(
          players,
          player => player.reports,
          value => `${value} report`,
          "Ancora nessun report."
        )}
      </div>
    </div>
  `;
}

function renderOnlineLockerReports(reports) {
  if (!reports.length) {
    return `
      <div class="locker-empty">
        <strong>Nessun report online</strong>
        <p>
          Il Club è collegato, ma non ci sono ancora report pubblicati.
          Usa il pulsante “Pubblica report test” per provare.
        </p>
      </div>
    `;
  }

  return `
    <div class="locker-report-list">
      ${reports.map(report => {
        const payload = report.payload || {};

        const ratingText =
          report.rating !== null && report.rating !== undefined
            ? Number(report.rating).toFixed(1).replace(".0", "")
            : "—";

        const goals = payload.goals ?? 0;
        const assists = payload.assists ?? 0;
        const localPlayerId = getLocalPlayerId();
        const reportOwnerId = report.owner_id || "";
        const isLegacyReport = !reportOwnerId;
        const isMine = isLegacyReport || reportOwnerId === localPlayerId;

        const dateText =
          report.match_date ||
          (report.created_at ? new Date(report.created_at).toLocaleString("it-IT") : "Data non disponibile");

        return `
          <div class="locker-report-item">
            <div class="locker-report-top">
              <div>
                <strong>${escapeHtml(report.player_name || "Giocatore")}</strong>
                <small>${escapeHtml(report.tier || "Carta")} · ${escapeHtml(String(report.ovr || "—"))} OVR</small>
              </div>

              ${
  isMine
    ? `
      <button
        type="button"
        class="locker-delete-report"
        onclick="deleteOnlineLockerReport('${escapeHtml(report.id)}', '${escapeHtml(reportOwnerId)}')"
      >
        Elimina
      </button>
    `
    : `
      <span class="locker-owner-badge">
        Compagno
      </span>
    `
}
            </div>

            <div class="locker-report-stats">
              <div>
                <strong>${escapeHtml(String(goals))}</strong>
                <span>Gol</span>
              </div>

              <div>
                <strong>${escapeHtml(String(assists))}</strong>
                <span>Assist</span>
              </div>

              <div>
                <strong>${escapeHtml(ratingText)}</strong>
                <span>Valutazione</span>
              </div>
            </div>

            <p>${escapeHtml(report.summary || "Report partita")}</p>

            <small class="locker-report-date">
              ${escapeHtml(dateText)}
            </small>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

async function deleteOnlineLockerReport(reportId, reportOwnerId = "") {
  if (!matchpulseSupabase) {
    toast("Supabase non configurato");
    return;
  }

  const clubCode = getClubCode();

  if (!clubCode) {
    toast("Codice Club mancante");
    return;
  }

  const localPlayerId = getLocalPlayerId();

  if (reportOwnerId && reportOwnerId !== localPlayerId) {
    toast("Puoi eliminare solo i tuoi report");
    return;
  }

  const ok = confirm("Vuoi eliminare questo report dallo Spogliatoio?");
  if (!ok) return;

  let query = matchpulseSupabase
    .from("locker_reports")
    .delete()
    .eq("id", reportId)
    .eq("club_code", clubCode);

  if (reportOwnerId) {
    query = query.eq("owner_id", localPlayerId);
  }

  const { error } = await query;

  if (error) {
    console.error(error);
    toast("Errore eliminazione report");
    return;
  }

  toast("Report eliminato");
  renderLockerRoom();
}

window.deleteOnlineLockerReport = deleteOnlineLockerReport;

async function publishTestLockerReport() {
  if (!matchpulseSupabase) {
    toast("Supabase non configurato");
    return;
  }

  const clubCode = getClubCode();

  if (!clubCode) {
    toast("Prima salva un codice Club");
    return;
  }

  const profile = getPlayerProfile();
  const rating = playerRatings(getMatches());

  const report = {
    club_code: clubCode,
    owner_id: getLocalPlayerId(),
    player_name: profile.name || "Giocatore",
    role: profile.role || "PLAYER",
    ovr: Number(rating.ovr) || 0,
    tier: rating.tier || "Carta",
    rating: 8.0,
    summary: "Report test MatchPulse: 2 gol, 1 assist e valutazione 8.",
    match_date: new Date().toLocaleDateString("it-IT"),
    payload: {
      type: "test",
      createdFrom: "MatchPulse",
      goals: 2,
      assists: 1
    }
  };

  const { error } = await matchpulseSupabase
    .from("locker_reports")
    .insert(report);

  if (error) {
    console.error(error);
    toast("Errore pubblicazione online");
    return;
  }

  toast("Report test pubblicato");
  renderLockerRoom();
}

async function publishMatchToLockerRoom(matchId) {
  if (!matchpulseSupabase) {
    toast("Supabase non configurato");
    return;
  }

  const clubCode = getClubCode();

  if (!clubCode) {
    toast("Prima salva un codice Club");
    setRoute("locker");
    return;
  }

  const match = getMatches().find(m => m.id === matchId);

  if (!match) {
    toast("Partita non trovata");
    return;
  }

  const profile = getPlayerProfile();
  const rating = playerRatings(getMatches());

  const goals = num(match.goals);
  const assists = num(match.assists);
  const matchRating = num(match.rating);

  const summary = `${goals} gol, ${assists} assist, valutazione ${matchRating || "—"}.`;

  const report = {
    club_code: clubCode,
    owner_id: getLocalPlayerId(),
    player_name: profile.name || "Giocatore",
    role: profile.role || "PLAYER",
    ovr: Number(rating.ovr) || 0,
    tier: rating.tier || "Carta",
    rating: matchRating || null,
    summary: summary,
    match_date: match.date ? formatDate(match.date) : new Date().toLocaleDateString("it-IT"),
    payload: {
      type: "match",
      createdFrom: "MatchPulse",
      matchId: match.id,

      goals: goals,
      assists: assists,
      rating: matchRating,

      opponent: match.opponent || "",
      result: match.result || "",
      outcome: match.outcome || "",
      role: match.role || "",

      shots: num(match.shots),
      shotsOn: num(match.shotsOn),
      passesCompleted: num(match.passesCompleted),
      passesAttempted: num(match.passesAttempted),
      recoveries: num(match.recoveries),
      tacklesWon: num(match.tacklesWon)
    }
  };

  const { data: existingReports, error: checkError } = await matchpulseSupabase
  .from("locker_reports")
  .select("id,payload")
  .eq("club_code", clubCode)
  .limit(100);

if (checkError) {
  console.error(checkError);
  toast("Errore controllo doppioni");
  return;
}

const alreadyPublished = (existingReports || []).some(item => {
  const payload = item.payload || {};
  return String(payload.matchId || "") === String(match.id);
});

if (alreadyPublished) {
  toast("Questa partita è già nello Spogliatoio");
  setRoute("locker");
  return;
}

const ok = confirm("Pubblicare questa partita nello Spogliatoio?");
if (!ok) return;

const { error } = await matchpulseSupabase
  .from("locker_reports")
  .insert(report);

  if (error) {
    console.error(error);
    toast("Errore pubblicazione report");
    return;
  }

  toast("Report pubblicato nello Spogliatoio");
  setRoute("locker");
}

window.publishMatchToLockerRoom = publishMatchToLockerRoom;

async function renderLockerRoom() {
  const clubCode = getClubCode();

  app.innerHTML = `
    <section class="section locker-page">
      <div class="page-head">
        <div>
          <h2>Spogliatoio</h2>
          <p>Report condivisi della squadra tramite codice Club.</p>
        </div>
      </div>

      <section class="club-code-card">
        <div class="locker-head">
          <div>
            <h3>Codice Club</h3>
            <span>Usate tutti lo stesso codice per vedere gli stessi report</span>
          </div>

          <strong>🛡️</strong>
        </div>

        <form class="club-code-form" onsubmit="saveClubCode(event)">
          <input
            name="clubCode"
            value="${escapeHtml(clubCode)}"
            placeholder="Es. CALCETTO2026"
            autocomplete="off"
          >

          <button type="submit">
            Salva
          </button>
        </form>

        <p class="club-code-note">
          Esempio: tu e i tuoi amici inserite <b>CALCETTO2026</b>. Tutti i report pubblicati con quel codice appariranno qui.
        </p>
      </section>

      ${
  clubCode
    ? `
      <section class="club-leaderboard-card">
        <div class="locker-head">
          <div>
            <h3>Classifica Club</h3>
            <span>Statistiche calcolate dai report online</span>
          </div>

          <strong>🏆</strong>
        </div>

        <div id="clubLeaderboardContent" class="club-leaderboard-content">
          <div class="locker-loading">Calcolo classifica Club...</div>
        </div>
      </section>
    `
    : ""
}
      <section class="locker-reports-card">
        <div class="locker-head">
          <div>
            <h3>Report online</h3>
            <span>${clubCode ? `Club: ${escapeHtml(clubCode)}` : "Nessun Club selezionato"}</span>
          </div>

          <strong>🌐</strong>
        </div>

        <div class="locker-online-actions locker-online-actions-single">
  <button type="button" onclick="renderLockerRoom()">
    Aggiorna report
  </button>
</div>

        <div id="lockerOnlineContent" class="locker-online-content">
          ${
            clubCode
              ? `<div class="locker-loading">Caricamento report online...</div>`
              : `
                <div class="locker-empty">
                  <strong>Inserisci un codice Club</strong>
                  <p>
                    Dopo aver salvato il codice, qui compariranno i report pubblicati online.
                  </p>
                </div>
              `
          }
        </div>
      </section>
    </section>
  `;

  if (!clubCode) return;

  const onlineBox = document.getElementById("lockerOnlineContent");
  if (!onlineBox) return;

  try {
  const reports = await fetchOnlineLockerReports();

  const updatedBox = document.getElementById("lockerOnlineContent");
  const leaderboardBox = document.getElementById("clubLeaderboardContent");

  if (updatedBox) {
    updatedBox.innerHTML = renderOnlineLockerReports(reports);
  }

  if (leaderboardBox) {
    leaderboardBox.innerHTML = renderClubLeaderboard(reports);
  }
} catch (error) {
  console.error(error);

  const updatedBox = document.getElementById("lockerOnlineContent");
  const leaderboardBox = document.getElementById("clubLeaderboardContent");

  if (updatedBox) {
    updatedBox.innerHTML = `
      <div class="locker-empty">
        <strong>Errore collegamento online</strong>
        <p>
          Controlla Project URL, publishable key e tabella Supabase.
        </p>
      </div>
    `;
  }

  if (leaderboardBox) {
    leaderboardBox.innerHTML = `
      <div class="locker-empty">
        <strong>Errore classifica</strong>
        <p>
          Non riesco a calcolare la classifica dai report online.
        </p>
      </div>
    `;
  }

  toast("Errore caricamento online");
}
}

window.saveClubCode = saveClubCode;
window.publishTestLockerReport = publishTestLockerReport;
window.renderLockerRoom = renderLockerRoom;

// ======================================
// SISTEMA UPGRADE STATISTICHE CARTA
// ======================================

const CARD_STATS_KEY = "matchpulse_card_stats";

const DEFAULT_CARD_STATS = {
  pac: 70,
  sho: 70,
  pas: 70,
  dri: 70,
  def: 70,
  phy: 70
};

function getNumber(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function clampStat(value) {
  return Math.max(0, Math.min(99, value));
}

function getCardStats() {
  const saved = localStorage.getItem("matchpulse_card_stats");

  if (!saved) {
    saveCardStats({ ...DEFAULT_CARD_STATS });
    return { ...DEFAULT_CARD_STATS };
  }

  try {
    const stats = JSON.parse(saved);

    return {
      pac: Number(stats.pac) || DEFAULT_CARD_STATS.pac,
      sho: Number(stats.sho) || DEFAULT_CARD_STATS.sho,
      pas: Number(stats.pas) || DEFAULT_CARD_STATS.pas,
      dri: Number(stats.dri) || DEFAULT_CARD_STATS.dri,
      def: Number(stats.def) || DEFAULT_CARD_STATS.def,
      phy: Number(stats.phy) || DEFAULT_CARD_STATS.phy
    };
  } catch (error) {
    saveCardStats({ ...DEFAULT_CARD_STATS });
    return { ...DEFAULT_CARD_STATS };
  }
}

function saveCardStats(stats) {
  localStorage.setItem(CARD_STATS_KEY, JSON.stringify(stats));
}

function calculateOVR(stats) {
  const total =
    stats.pac +
    stats.sho +
    stats.pas +
    stats.dri +
    stats.def +
    stats.phy;

  return Math.round(total / 6);
}

function getCardRarity(ovr) {
  if (ovr <= 64) return "bronze";
  if (ovr <= 74) return "silver";
  if (ovr <= 89) return "gold";
  return "icon";
}

function getMatchValue(match, possibleNames) {
  for (const name of possibleNames) {
    if (match[name] !== undefined) {
      return getNumber(match[name]);
    }
  }

  return 0;
}

function cardValue(match, names) {
  for (const name of names) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return getNumber(match[name]);
    }
  }

  return 0;
}

function limitUpgrade(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function ratingMultiplier(rating) {
  if (rating <= 4.5) return 0;
  if (rating < 5.5) return 0.20;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.75;
  if (rating < 8.5) return 1;
  return 1.15;
}

// ======================================
// SISTEMA UPGRADE CARTA - VERSIONE GRIND
// ======================================

function cardUpgradeNumber(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function cardUpgradeValue(match, possibleNames) {
  for (const name of possibleNames) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return cardUpgradeNumber(match[name]);
    }
  }

  return 0;
}

function cardClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cardRatingBase(rating) {
  if (!rating) return 65;

  // Voto 6 => base circa 75
  // Voto 7 => base circa 80
  // Voto 8 => base circa 85
  // Voto 9 => base circa 90
  return cardClamp(45 + rating * 5, 45, 95);
}

function cardRatingCap(rating) {
  if (!rating) return 72;

  if (rating < 4.5) return 60;
  if (rating < 5.5) return 68;
  if (rating < 6.5) return 76;
  if (rating < 7.5) return 82;
  if (rating < 8.5) return 88;
  if (rating < 9.5) return 93;

  return 97;
}

function cardTargetByRating(rawTarget, rating) {
  const cap = cardRatingCap(rating);
  return cardClamp(rawTarget, 40, cap);
}

function moveCardStat(currentValue, targetValue, rating) {
  const difference = targetValue - currentValue;

  // La carta non prende direttamente il valore della partita.
  // Si avvicina piano piano.
  let change = difference * 0.12;

  let maxUp = 0.6;
  let maxDown = 0.5;

  if (rating < 4.5) {
    maxUp = 0;
    maxDown = 1.2;
  } else if (rating < 5.5) {
    maxUp = 0.1;
    maxDown = 0.9;
  } else if (rating < 6.5) {
    maxUp = 0.7;
    maxDown = 0.6;
  } else if (rating < 7.5) {
    maxUp = 1.0;
    maxDown = 0.45;
  } else if (rating < 8.5) {
    maxUp = 1.3;
    maxDown = 0.35;
  } else {
    maxUp = 1.8;
    maxDown = 0.25;
  }

  change = cardClamp(change, -maxDown, maxUp);

  return cardClamp(currentValue + change, 0, 99);
}

function mpNumber(value) {
  if (value === undefined || value === null || value === "") return 0;

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function mpValue(match, names) {
  for (const name of names) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return mpNumber(match[name]);
    }
  }

  return 0;
}

function mpClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mpRatingMultiplier(rating) {
  if (!rating) return 0.5;

  if (rating < 4.5) return 0;
  if (rating < 5.5) return 0.25;
  if (rating < 6.5) return 0.55;
  if (rating < 7.5) return 0.8;
  if (rating < 8.5) return 1;
  if (rating < 9.5) return 1.25;

  return 1.45;
}

function mpMaxUpByRating(rating) {
  if (!rating) return 0.35;

  if (rating < 4.5) return 0;
  if (rating < 5.5) return 0.15;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.75;
  if (rating < 8.5) return 1.05;
  if (rating < 9.5) return 1.35;

  return 1.7;
}

function mpMaxDownByRating(rating) {
  if (!rating) return 0.35;

  if (rating < 4.5) return 1.25;
  if (rating < 5.5) return 0.9;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.35;
  if (rating < 8.5) return 0.25;

  return 0.2;
}

function mpApplyDelta(current, rawDelta, rating) {
  const multiplier = mpRatingMultiplier(rating);
  const maxUp = mpMaxUpByRating(rating);
  const maxDown = mpMaxDownByRating(rating);

  let delta = rawDelta * multiplier;

  if (rating > 0 && rating < 5.5) {
    delta -= (5.5 - rating) * 0.15;
  }

  delta = mpClamp(delta, -maxDown, maxUp);

  return mpClamp(current + delta, 0, 99);
}

function mpSimpleNumber(value) {
  if (value === undefined || value === null || value === "") return 0;

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function mpSimpleValue(match, names) {
  for (const name of names) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return mpSimpleNumber(match[name]);
    }
  }

  return 0;
}

function mpClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mpRatingPower(rating) {
  if (!rating) return 0.5;

  if (rating < 4.5) return -0.8;
  if (rating < 5.5) return -0.3;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.75;
  if (rating < 8.5) return 1;
  if (rating < 9.5) return 1.25;

  return 1.45;
}

function applyMatchUpgrades(match) {
  const stats = getCardStats();

  const rating = mpSimpleValue(match, [
    "rating",
    "voto",
    "valutazione",
    "matchRating"
  ]);

  const goals = mpSimpleValue(match, [
    "goals",
    "goal",
    "gol"
  ]);

  const assists = mpSimpleValue(match, [
    "assists",
    "assist"
  ]);

  const shotsOnTarget = mpSimpleValue(match, [
    "shotsOnTarget",
    "tiriInPorta",
    "tiri_porta"
  ]);

  const keyPasses = mpSimpleValue(match, [
    "keyPasses",
    "passaggiChiave",
    "passaggi_chiave"
  ]);

  const dribbles = mpSimpleValue(match, [
    "dribbles",
    "dribbling",
    "dribblesCompleted",
    "dribblingRiusciti",
    "dribbling_riusciti"
  ]);

  const recoveries = mpSimpleValue(match, [
    "recoveries",
    "recuperi"
  ]);

  const power = mpRatingPower(rating);

  let delta = {
    pac: 0,
    sho: 0,
    pas: 0,
    dri: 0,
    def: 0,
    phy: 0
  };

  // TIRO
  delta.sho += goals * 0.16;
  delta.sho += shotsOnTarget * 0.05;

  // PASSAGGIO
  delta.pas += assists * 0.14;
  delta.pas += keyPasses * 0.05;

  // DRIBBLING
  delta.dri += dribbles * 0.025;

  // VELOCITÀ
  // PAC non dipende dai minuti.
  delta.pac += dribbles * 0.010;
  delta.pac += goals * 0.025;

  // DIFESA
  delta.def += recoveries * 0.05;

  // FISICO
  delta.phy += recoveries * 0.015;

  // Il voto controlla tutto.
  // Voto basso = può anche scendere.
  delta.pac *= power;
  delta.sho *= power;
  delta.pas *= power;
  delta.dri *= power;
  delta.def *= power;
  delta.phy *= power;

  // Malus se il voto è brutto.
  if (rating > 0 && rating < 5.5) {
    const penalty = (5.5 - rating) * 0.25;

    delta.pac -= penalty * 0.4;
    delta.sho -= penalty * 0.6;
    delta.pas -= penalty * 0.6;
    delta.dri -= penalty * 0.5;
    delta.def -= penalty * 0.4;
    delta.phy -= penalty * 0.3;
  }

  // Limite massimo per singola partita.
  // Anche se fai 5 gol, non diventi Icon.
  const maxUp = rating >= 8.5 ? 1.2 : rating >= 7 ? 0.8 : 0.45;
  const maxDown = rating < 5.5 ? 1.0 : 0.35;

  delta.pac = mpClamp(delta.pac, -maxDown, maxUp);
  delta.sho = mpClamp(delta.sho, -maxDown, maxUp);
  delta.pas = mpClamp(delta.pas, -maxDown, maxUp);
  delta.dri = mpClamp(delta.dri, -maxDown, maxUp);
  delta.def = mpClamp(delta.def, -maxDown, maxUp);
  delta.phy = mpClamp(delta.phy, -maxDown, maxUp);

  const updatedStats = {
    pac: mpClamp(stats.pac + delta.pac, 0, 99),
    sho: mpClamp(stats.sho + delta.sho, 0, 99),
    pas: mpClamp(stats.pas + delta.pas, 0, 99),
    dri: mpClamp(stats.dri + delta.dri, 0, 99),
    def: mpClamp(stats.def + delta.def, 0, 99),
    phy: mpClamp(stats.phy + delta.phy, 0, 99)
  };

  saveCardStats(updatedStats);

  console.log("SIMPLE_CARD_UPGRADE", {
    rating,
    goals,
    assists,
    shotsOnTarget,
    keyPasses,
    dribbles,
    recoveries,
    oldStats: stats,
    delta,
    updatedStats
  });

  return updatedStats;
}


function rebuildCardStatsFromHistory() {
  saveCardStats({ ...DEFAULT_CARD_STATS });

  const matches = typeof getMatches === "function" ? getMatches() : [];

  matches.forEach((match) => {
    applyMatchUpgrades(match);
  });

  renderPlayerCardStats();
}

window.rebuildCardStatsFromHistory = rebuildCardStatsFromHistory;

function renderPlayerCardStats() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);
  const rarity = getCardRarity(ovr);

  const ovrElement = document.querySelector(".card-ovr");
  const pacElement = document.querySelector(".stat-pac");
  const shoElement = document.querySelector(".stat-sho");
  const pasElement = document.querySelector(".stat-pas");
  const driElement = document.querySelector(".stat-dri");
  const defElement = document.querySelector(".stat-def");
  const phyElement = document.querySelector(".stat-phy");

if (ovrElement) ovrElement.textContent = ovr;
if (pacElement) pacElement.textContent = Math.round(stats.pac);
if (shoElement) shoElement.textContent = Math.round(stats.sho);
if (pasElement) pasElement.textContent = Math.round(stats.pas);
if (driElement) driElement.textContent = Math.round(stats.dri);
if (defElement) defElement.textContent = Math.round(stats.def);
if (phyElement) phyElement.textContent = Math.round(stats.phy);

  const card = document.querySelector(".player-card");

  if (card) {
    card.classList.remove(
  "card-bronze",
  "card-silver",
  "card-gold",
  "card-icon",
  "card-special",
  "bronze",
  "silver",
  "gold",
  "icon",
  "special"
);

card.classList.add(`card-${rarity}`);
  }
}

function resetCardStats() {
  saveCardStats(DEFAULT_CARD_STATS);
  renderPlayerCardStats();
}

// =====================================================
// CARD UPGRADE SYSTEM - VERSIONE DEFINITIVA GRIND
// =====================================================

function mpCardNumber(value) {
  if (value === undefined || value === null || value === "") return 0;

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function mpCardValue(match, names) {
  for (const name of names) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return mpCardNumber(match[name]);
    }
  }

  return 0;
}

function mpCardClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getCardStats() {
  const saved = localStorage.getItem("matchpulse_card_stats");

  if (!saved) {
    return {
      pac: 60,
      sho: 60,
      pas: 60,
      dri: 60,
      def: 60,
      phy: 60
    };
  }

  try {
    const stats = JSON.parse(saved);

    return {
      pac: mpCardNumber(stats.pac) || 60,
      sho: mpCardNumber(stats.sho) || 60,
      pas: mpCardNumber(stats.pas) || 60,
      dri: mpCardNumber(stats.dri) || 60,
      def: mpCardNumber(stats.def) || 60,
      phy: mpCardNumber(stats.phy) || 60
    };
  } catch (error) {
    return {
      pac: 60,
      sho: 60,
      pas: 60,
      dri: 60,
      def: 60,
      phy: 60
    };
  }
}

function saveCardStats(stats) {
  localStorage.setItem("matchpulse_card_stats", JSON.stringify(stats));
}

function calculateOVR(stats) {
  return Math.round(
    (stats.pac + stats.sho + stats.pas + stats.dri + stats.def + stats.phy) / 6
  );
}

function getCardRarity(ovr) {
  if (ovr <= 64) return "bronze";
  if (ovr <= 74) return "silver";
  if (ovr <= 89) return "gold";
  return "special";
}

function mpRatingBase(rating) {
  if (!rating) return 65;

  // Voto 6 = prestazione circa 75
  // Voto 7 = prestazione circa 80
  // Voto 8 = prestazione circa 85
  // Voto 9 = prestazione circa 90
  return mpCardClamp(45 + rating * 5, 45, 95);
}

function mpRatingCap(rating) {
  if (!rating) return 72;

  if (rating < 4.5) return 58;
  if (rating < 5.5) return 68;
  if (rating < 6.5) return 76;
  if (rating < 7.5) return 82;
  if (rating < 8.5) return 88;
  if (rating < 9.5) return 93;

  return 97;
}

function mpMoveStat(current, target, rating) {
  const diff = target - current;

  let maxUp = 0.50;
  let maxDown = 0.50;

  if (rating < 4.5) {
    maxUp = 0;
    maxDown = 1.40;
  } else if (rating < 5.5) {
    maxUp = 0.10;
    maxDown = 1.10;
  } else if (rating < 6.5) {
    maxUp = 0.70;
    maxDown = 0.90;
  } else if (rating < 7.5) {
    maxUp = 0.95;
    maxDown = 0.60;
  } else if (rating < 8.5) {
    maxUp = 1.20;
    maxDown = 0.45;
  } else {
    maxUp = 1.60;
    maxDown = 0.35;
  }

  const change = mpCardClamp(diff * 0.10, -maxDown, maxUp);

  return mpCardClamp(current + change, 0, 99);
}

function mpRatingMultiplier(rating) {
  if (!rating) return 0.45;

  if (rating < 4.5) return 0;
  if (rating < 5.5) return 0.20;
  if (rating < 6.5) return 0.65;
  if (rating < 7.5) return 0.85;
  if (rating < 8.5) return 1.05;
  if (rating < 9.5) return 1.25;

  return 1.45;
}

function mpMaxUpByRating(rating) {
  if (!rating) return 0.40;

  if (rating < 4.5) return 0;
  if (rating < 5.5) return 0.15;
  if (rating < 6.5) return 0.65;
  if (rating < 7.5) return 0.95;
  if (rating < 8.5) return 1.25;
  if (rating < 9.5) return 1.60;

  return 2.00;
}

function mpMaxDownByRating(rating) {
  if (!rating) return 0.40;

  if (rating < 4.5) return 1.40;
  if (rating < 5.5) return 1.00;
  if (rating < 6.5) return 0.50;
  if (rating < 7.5) return 0.35;
  if (rating < 8.5) return 0.25;

  return 0.20;
}

function mpApplyDelta(current, rawDelta, rating) {
  const multiplier = mpRatingMultiplier(rating);
  const maxUp = mpMaxUpByRating(rating);
  const maxDown = mpMaxDownByRating(rating);

  let delta = rawDelta * multiplier;

  if (rating > 0 && rating < 5.5) {
    delta -= (5.5 - rating) * 0.18;
  }

  delta = mpCardClamp(delta, -maxDown, maxUp);

  return mpCardClamp(current + delta, 0, 99);
}

function applyMatchUpgrades(match) {
  const stats = getCardStats();

  const rating = mpCardValue(match, [
    "rating",
    "voto",
    "valutazione",
    "matchRating"
  ]);

  const goals = mpCardValue(match, ["goals", "goal", "gol"]);
  const assists = mpCardValue(match, ["assists", "assist"]);

  const shots = mpCardValue(match, ["shots", "tiri"]);
  const shotsOnTarget = mpCardValue(match, [
    "shotsOnTarget",
    "tiriInPorta",
    "tiri_porta"
  ]);
  const shotsOffTarget = mpCardValue(match, [
    "shotsOffTarget",
    "tiriFuori",
    "tiri_fuori"
  ]);

  const xg = mpCardValue(match, [
    "xg",
    "expectedGoal",
    "expectedGoals",
    "expected_goal"
  ]);

  const xa = mpCardValue(match, [
    "xa",
    "expectedAssist",
    "expectedAssists",
    "expected_assist"
  ]);

  const keyPasses = mpCardValue(match, [
    "keyPasses",
    "passaggiChiave",
    "passaggi_chiave"
  ]);

  const passesAttempted = mpCardValue(match, [
    "passesAttempted",
    "passaggiTentati",
    "passaggi_tentati",
    "passes"
  ]);

  const passesCompleted = mpCardValue(match, [
    "passesCompleted",
    "passaggiRiusciti",
    "passaggi_riusciti"
  ]);

  const throughBallsCompleted = mpCardValue(match, [
    "throughBallsCompleted",
    "filtrantiRiusciti",
    "filtranti_riusciti"
  ]);

  const crossesCompleted = mpCardValue(match, [
    "crossesCompleted",
    "crossRiusciti",
    "cross_riusciti"
  ]);

  const longBallsCompleted = mpCardValue(match, [
    "longBallsCompleted",
    "lanciLunghiRiusciti",
    "lanci_lunghi_riusciti"
  ]);

  const dribblesCompleted = mpCardValue(match, [
    "dribblesCompleted",
    "dribblingRiusciti",
    "dribbling_riusciti",
    "dribbles",
    "dribbling"
  ]);

  const dribblesAttempted = mpCardValue(match, [
    "dribblesAttempted",
    "dribblingTentati",
    "dribbling_tentati"
  ]);

  const nutmegs = mpCardValue(match, ["nutmegs", "tunnel"]);

  const recoveries = mpCardValue(match, ["recoveries", "recuperi"]);
  const interceptions = mpCardValue(match, ["interceptions", "intercetti"]);

  const tacklesWon = mpCardValue(match, [
    "tacklesWon",
    "contrastiVinti",
    "contrasti_vinti",
    "tackles",
    "contrasti"
  ]);

  const tacklesAttempted = mpCardValue(match, [
    "tacklesAttempted",
    "contrastiTentati",
    "contrasti_tentati"
  ]);

  const duelsWon = mpCardValue(match, [
    "duelsWon",
    "duelliVinti",
    "duelli_vinti",
    "duels",
    "duelli"
  ]);

  const ballsLost = mpCardValue(match, [
    "ballsLost",
    "pallePerse",
    "palle_perse"
  ]);

  const seriousBallsLost = mpCardValue(match, [
    "seriousBallsLost",
    "pallePerseGravi",
    "palle_perse_gravi"
  ]);

  let passAccuracyBonus = 0;

  if (passesAttempted > 0) {
    const passAccuracy = passesCompleted / passesAttempted;

    if (passAccuracy >= 0.80) passAccuracyBonus = 0.16;
    else if (passAccuracy >= 0.70) passAccuracyBonus = 0.08;
    else if (passAccuracy < 0.55) passAccuracyBonus = -0.16;
  }

  let dribbleAccuracyBonus = 0;

  if (dribblesAttempted > 0) {
    const dribbleAccuracy = dribblesCompleted / dribblesAttempted;

    if (dribbleAccuracy >= 0.65) dribbleAccuracyBonus = 0.16;
    else if (dribbleAccuracy >= 0.50) dribbleAccuracyBonus = 0.08;
    else if (dribbleAccuracy < 0.40) dribbleAccuracyBonus = -0.18;
  }

  let tackleAccuracyBonus = 0;

  if (tacklesAttempted > 0) {
    const tackleAccuracy = tacklesWon / tacklesAttempted;

    if (tackleAccuracy >= 0.70) tackleAccuracyBonus = 0.16;
    else if (tackleAccuracy >= 0.50) tackleAccuracyBonus = 0.08;
    else if (tackleAccuracy < 0.35) tackleAccuracyBonus = -0.18;
  }

  const rawSho =
    goals * 0.16 +
    shotsOnTarget * 0.05 +
    shots * 0.015 +
    xg * 0.03 -
    shotsOffTarget * 0.025;

  const rawPas =
    assists * 0.12 +
    keyPasses * 0.04 +
    xa * 0.035 +
    passesCompleted * 0.006 +
    throughBallsCompleted * 0.035 +
    crossesCompleted * 0.025 +
    longBallsCompleted * 0.015 +
    passAccuracyBonus -
    ballsLost * 0.04 -
    seriousBallsLost * 0.18;

  const rawDri =
    dribblesCompleted * 0.012 +
    nutmegs * 0.06 +
    dribbleAccuracyBonus -
    ballsLost * 0.06 -
    seriousBallsLost * 0.20;

  const rawDef =
    recoveries * 0.035 +
    interceptions * 0.05 +
    tacklesWon * 0.07 +
    tackleAccuracyBonus -
    seriousBallsLost * 0.06;

  const rawPhy =
    duelsWon * 0.05 +
    tacklesWon * 0.035 +
    recoveries * 0.012 -
    seriousBallsLost * 0.05;

  const rawPac =
    dribblesCompleted * 0.006 +
    goals * 0.025 +
    nutmegs * 0.035 -
    ballsLost * 0.03 -
    seriousBallsLost * 0.10;

  const updatedStats = {
    pac: mpApplyDelta(stats.pac, rawPac, rating),
    sho: mpApplyDelta(stats.sho, rawSho, rating),
    pas: mpApplyDelta(stats.pas, rawPas, rating),
    dri: mpApplyDelta(stats.dri, rawDri, rating),
    def: mpApplyDelta(stats.def, rawDef, rating),
    phy: mpApplyDelta(stats.phy, rawPhy, rating)
  };

  console.log("CARD_UPGRADE_CALCETTO", {
    rating,
    oldStats: stats,
    raw: {
      pac: rawPac,
      sho: rawSho,
      pas: rawPas,
      dri: rawDri,
      def: rawDef,
      phy: rawPhy
    },
    updatedStats
  });

  saveCardStats(updatedStats);

  return updatedStats;
}

function renderPlayerCardStats() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);
  const rarity = getCardRarity(ovr);

  const ovrElement = document.querySelector(".card-ovr");
  const pacElement = document.querySelector(".stat-pac");
  const shoElement = document.querySelector(".stat-sho");
  const pasElement = document.querySelector(".stat-pas");
  const driElement = document.querySelector(".stat-dri");
  const defElement = document.querySelector(".stat-def");
  const phyElement = document.querySelector(".stat-phy");

  if (ovrElement) ovrElement.textContent = ovr;
  if (pacElement) pacElement.textContent = Math.round(stats.pac);
  if (shoElement) shoElement.textContent = Math.round(stats.sho);
  if (pasElement) pasElement.textContent = Math.round(stats.pas);
  if (driElement) driElement.textContent = Math.round(stats.dri);
  if (defElement) defElement.textContent = Math.round(stats.def);
  if (phyElement) phyElement.textContent = Math.round(stats.phy);

  const card = document.querySelector(".player-card");

  if (card) {
    card.classList.remove("card-bronze", "card-silver", "card-gold", "card-special");

    if (rarity === "bronze") card.classList.add("card-bronze");
    if (rarity === "silver") card.classList.add("card-silver");
    if (rarity === "gold") card.classList.add("card-gold");
    if (rarity === "special") card.classList.add("card-special");
  }
}

function resetCardStats() {
  saveCardStats({
    pac: 60,
    sho: 60,
    pas: 60,
    dri: 60,
    def: 60,
    phy: 60
  });

  renderPlayerCardStats();
}

function rebuildCardStatsFromHistory() {
  resetCardStats();

  const matches = typeof getMatches === "function" ? getMatches() : [];

  matches.forEach((match) => {
    applyMatchUpgrades(match);
  });

  renderPlayerCardStats();
}

window.applyMatchUpgrades = applyMatchUpgrades;
window.renderPlayerCardStats = renderPlayerCardStats;
window.resetCardStats = resetCardStats;
window.rebuildCardStatsFromHistory = rebuildCardStatsFromHistory;

renderPlayerCardStats();

// =====================================================
// FIX DEFINITIVO CARTA BASE 70 + RICALCOLO STORICO
// =====================================================

const MP_BASE_CARD_STATS_70 = {
  pac: 70,
  sho: 70,
  pas: 70,
  dri: 70,
  def: 70,
  phy: 70
};

function getBaseCardStats70() {
  return { ...MP_BASE_CARD_STATS_70 };
}

function saveCardStats(stats) {
  localStorage.setItem("matchpulse_card_stats", JSON.stringify(stats));
}

function getCardStats() {
  const saved = localStorage.getItem("matchpulse_card_stats");

  if (!saved) {
    saveCardStats(getBaseCardStats70());
    return getBaseCardStats70();
  }

  try {
    const stats = JSON.parse(saved);

    return {
      pac: Number(stats.pac) || 70,
      sho: Number(stats.sho) || 70,
      pas: Number(stats.pas) || 70,
      dri: Number(stats.dri) || 70,
      def: Number(stats.def) || 70,
      phy: Number(stats.phy) || 70
    };
  } catch (error) {
    saveCardStats(getBaseCardStats70());
    return getBaseCardStats70();
  }
}

function calculateOVR(stats) {
  return Math.round(
    (stats.pac + stats.sho + stats.pas + stats.dri + stats.def + stats.phy) / 6
  );
}

function getCardRarity(ovr) {
  if (ovr <= 64) return "bronze";
  if (ovr <= 74) return "silver";
  if (ovr <= 89) return "gold";
  return "icon";
}

function resetCardStats() {
  saveCardStats(getBaseCardStats70());
  renderPlayerCardStats();

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);
}

function rebuildCardStatsFromHistory() {
  saveCardStats(getBaseCardStats70());

  const matches = typeof getMatches === "function" ? getMatches() : [];

  matches.forEach((match) => {
    applyMatchUpgrades(match);
  });

  renderPlayerCardStats();

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);
}

window.resetCardStats = resetCardStats;
window.rebuildCardStatsFromHistory = rebuildCardStatsFromHistory;
window.getCardStats = getCardStats;
window.saveCardStats = saveCardStats;

function syncCardStatsOnPageLoad() {
  if (typeof rebuildCardStatsFromHistory === "function") {
    rebuildCardStatsFromHistory();
    return;
  }

  saveCardStats(getBaseCardStats70());
  renderPlayerCardStats();

  setTimeout(() => {
  rebuildCardStatsFromHistory();
  render();
  renderPlayerCardStats();
}, 50);
}

syncCardStatsOnPageLoad();

// =====================================================
// MATCHPULSE CARD SYSTEM - BASE 70 + UPGRADE SEMPLICE
// =====================================================

var MP_FINAL_BASE_CARD_STATS = {
  pac: 60,
  sho: 60,
  pas: 60,
  dri: 60,
  def: 60,
  phy: 60
};

function mpFinalBaseStats() {
  return { ...MP_FINAL_BASE_CARD_STATS };
}

function mpFinalNumber(value) {
  if (value === undefined || value === null || value === "") return 0;

  const number = Number(String(value).replace(",", "."));
  return Number.isFinite(number) ? number : 0;
}

function mpFinalValue(match, names) {
  for (const name of names) {
    if (match[name] !== undefined && match[name] !== null && match[name] !== "") {
      return mpFinalNumber(match[name]);
    }
  }

  return 0;
}

function mpFinalClamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function saveCardStats(stats) {
  localStorage.setItem("matchpulse_card_stats", JSON.stringify(stats));
}

function getCardStats() {
  const saved = localStorage.getItem("matchpulse_card_stats");

  if (!saved) {
    saveCardStats(mpFinalBaseStats());
    return mpFinalBaseStats();
  }

  try {
    const stats = JSON.parse(saved);

    return {
      pac: Number(stats.pac) || MP_FINAL_BASE_CARD_STATS.pac,
      sho: Number(stats.sho) || MP_FINAL_BASE_CARD_STATS.sho,
      pas: Number(stats.pas) || MP_FINAL_BASE_CARD_STATS.pas,
      dri: Number(stats.dri) || MP_FINAL_BASE_CARD_STATS.dri,
      def: Number(stats.def) || MP_FINAL_BASE_CARD_STATS.def,
      phy: Number(stats.phy) || MP_FINAL_BASE_CARD_STATS.phy
    };
  } catch (error) {
    saveCardStats(mpFinalBaseStats());
    return mpFinalBaseStats();
  }
}

function calculateOVR(stats) {
  return Math.round(
    (stats.pac + stats.sho + stats.pas + stats.dri + stats.def + stats.phy) / 6
  );
}

function getCardRarity(ovr) {
  if (ovr <= 64) return "bronze";
  if (ovr <= 74) return "silver";
  if (ovr <= 89) return "gold";
  return "icon";
}

function mpFinalRatingPower(rating) {
  if (!rating) return 0.45;

  if (rating < 4.5) return -0.8;
  if (rating < 5.5) return -0.25;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.7;
  if (rating < 8.5) return 0.95;
  if (rating < 9.5) return 1.2;

  return 1.4;
}

function mpFinalMaxUp(rating) {
  if (!rating) return 0.35;

  if (rating < 4.5) return 0;
  if (rating < 5.5) return 0.12;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.75;
  if (rating < 8.5) return 1.0;
  if (rating < 9.5) return 1.25;

  return 1.5;
}

function mpFinalMaxDown(rating) {
  if (!rating) return 0.35;

  if (rating < 4.5) return 1.2;
  if (rating < 5.5) return 0.8;
  if (rating < 6.5) return 0.45;
  if (rating < 7.5) return 0.35;

  return 0.25;
}

function mpFinalApplyDelta(current, rawDelta, rating) {
  const power = mpFinalRatingPower(rating);
  const maxUp = mpFinalMaxUp(rating);
  const maxDown = mpFinalMaxDown(rating);

  let delta = rawDelta * power;

  if (rating > 0 && rating < 5.5) {
    delta -= (5.5 - rating) * 0.15;
  }

  delta = mpFinalClamp(delta, -maxDown, maxUp);

  return mpFinalClamp(current + delta, 0, 99);
}

function applyMatchUpgrades(match) {
  const stats = getCardStats();

  const rating = mpFinalValue(match, ["rating", "voto", "valutazione", "matchRating"]);

  const goals = mpFinalValue(match, ["goals", "goal", "gol"]);
  const assists = mpFinalValue(match, ["assists", "assist"]);
  const shotsOnTarget = mpFinalValue(match, ["shotsOnTarget", "tiriInPorta", "tiri_porta"]);
  const keyPasses = mpFinalValue(match, ["keyPasses", "passaggiChiave", "passaggi_chiave"]);
  const dribbles = mpFinalValue(match, ["dribbles", "dribbling", "dribblesCompleted", "dribblingRiusciti"]);
  const ballsLost = mpFinalValue(match, ["ballsLost", "pallePerse", "palle_perse"]);
  const recoveries = mpFinalValue(match, ["recoveries", "recuperi"]);
  const duelsWon = mpFinalValue(match, ["duelsWon", "duelliVinti", "duelli_vinti"]);

  const raw = {
    pac: 0,
    sho: 0,
    pas: 0,
    dri: 0,
    def: 0,
    phy: 0
  };

  // PAC - Velocità
  raw.pac += dribbles * 0.006;
  raw.pac += goals * 0.015;
  raw.pac -= ballsLost * 0.018;

  // SHO - Tiro
  raw.sho += goals * 0.11;
  raw.sho += shotsOnTarget * 0.04;

  // PAS - Passaggio
  raw.pas += assists * 0.10;
  raw.pas += keyPasses * 0.04;
  raw.pas -= ballsLost * 0.025;

  // DRI - Dribbling
  raw.dri += dribbles * 0.018;
  raw.dri -= ballsLost * 0.04;

  // DEF - Difesa
  raw.def += recoveries * 0.045;

  // PHY - Fisico
  raw.phy += duelsWon * 0.055;
  raw.phy += recoveries * 0.012;

  const updatedStats = {
    pac: mpFinalApplyDelta(stats.pac, raw.pac, rating),
    sho: mpFinalApplyDelta(stats.sho, raw.sho, rating),
    pas: mpFinalApplyDelta(stats.pas, raw.pas, rating),
    dri: mpFinalApplyDelta(stats.dri, raw.dri, rating),
    def: mpFinalApplyDelta(stats.def, raw.def, rating),
    phy: mpFinalApplyDelta(stats.phy, raw.phy, rating)
  };

  saveCardStats(updatedStats);

  console.log("MATCHPULSE_CARD_UPGRADE", {
    rating,
    goals,
    assists,
    shotsOnTarget,
    keyPasses,
    dribbles,
    ballsLost,
    recoveries,
    duelsWon,
    oldStats: stats,
    raw,
    updatedStats
  });

  return updatedStats;
}

function renderPlayerCardStats() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);
  const rarity = getCardRarity(ovr);

  const ovrElement = document.querySelector(".card-ovr");
  const pacElement = document.querySelector(".stat-pac");
  const shoElement = document.querySelector(".stat-sho");
  const pasElement = document.querySelector(".stat-pas");
  const driElement = document.querySelector(".stat-dri");
  const defElement = document.querySelector(".stat-def");
  const phyElement = document.querySelector(".stat-phy");

  if (ovrElement) ovrElement.textContent = ovr;
  if (pacElement) pacElement.textContent = Math.round(stats.pac);
  if (shoElement) shoElement.textContent = Math.round(stats.sho);
  if (pasElement) pasElement.textContent = Math.round(stats.pas);
  if (driElement) driElement.textContent = Math.round(stats.dri);
  if (defElement) defElement.textContent = Math.round(stats.def);
  if (phyElement) phyElement.textContent = Math.round(stats.phy);

  const card = document.querySelector(".player-card");

  if (card) {
    card.classList.remove(
      "card-bronze",
      "card-silver",
      "card-gold",
      "card-icon",
      "card-special",
      "bronze",
      "silver",
      "gold",
      "icon",
      "special"
    );

    card.classList.add(`card-${rarity}`);
  }
}

function resetCardStats() {
  saveCardStats(mpFinalBaseStats());
  renderPlayerCardStats();
}

function rebuildCardStatsFromHistory() {
  saveCardStats(mpFinalBaseStats());

  const matches = typeof getMatches === "function" ? getMatches() : [];

  matches.forEach((match) => {
    applyMatchUpgrades(match);
  });

  renderPlayerCardStats();
}

function syncCardStatsOnPageLoad() {
  rebuildCardStatsFromHistory();

  setTimeout(() => {
    renderPlayerCardStats();
  }, 0);
}

window.getCardStats = getCardStats;
window.saveCardStats = saveCardStats;
window.calculateOVR = calculateOVR;
window.getCardRarity = getCardRarity;
window.applyMatchUpgrades = applyMatchUpgrades;
window.renderPlayerCardStats = renderPlayerCardStats;
window.resetCardStats = resetCardStats;
window.rebuildCardStatsFromHistory = rebuildCardStatsFromHistory;
window.syncCardStatsOnPageLoad = syncCardStatsOnPageLoad;

syncCardStatsOnPageLoad();

/* =========================================================
   MATCHPULSE FIX FINALE - STATS NUOVE + TROFEI + CARD
   Incollare in fondo ad app.js
   ========================================================= */

function totals(matches = getMatches()) {
  const played = matches.length;

  const goals = sum(matches, "goals");
  const assists = sum(matches, "assists");
  const rating = sum(matches, "rating");

  const shots = sum(matches, "shots");
  const shotsOn = sum(matches, "shotsOn") + sum(matches, "shotsOnTarget");

  const keyPasses = sum(matches, "keyPasses");

  const dribbles =
    sum(matches, "dribblesCompleted") +
    sum(matches, "dribbles");

  const ballsLost = sum(matches, "ballsLost");
  const recoveries = sum(matches, "recoveries");
  const duelsWon = sum(matches, "duelsWon");

  return {
    played,
    goals,
    assists,
    rating,
    shots,
    shotsOn,
    keyPasses,
    dribbles,
    dribblesCompleted: dribbles,
    ballsLost,
    recoveries,
    duelsWon
  };
}

function applyMatchUpgrades(match) {
  const stats = getCardStats();

  const rating = mpFinalValue(match, ["rating", "voto", "valutazione", "matchRating"]);
  const matchRating = rating > 0 ? rating : 6;

  const outcome = String(match.outcome || "").toLowerCase();
  const isLoss =
    outcome.includes("sconfitta") ||
    outcome.includes("perso") ||
    outcome.includes("persa") ||
    outcome.includes("lost");

  const goals = mpFinalValue(match, ["goals", "goal", "gol"]);
  const assists = mpFinalValue(match, ["assists", "assist"]);

  const shots = mpFinalValue(match, ["shots", "tiri", "shotsTotal", "tiriTotali"]);
  const shotsOn = mpFinalValue(match, ["shotsOn", "shotsOnTarget", "tiriInPorta", "tiri_porta"]);

  const keyPasses = mpFinalValue(match, ["keyPasses", "passaggiChiave", "passaggi_chiave"]);

  const dribbles = mpFinalValue(match, [
    "dribbles",
    "dribblesCompleted",
    "dribbling",
    "dribblingRiusciti"
  ]);

  const ballsLost = mpFinalValue(match, ["ballsLost", "pallePerse", "palle_perse"]);
  const recoveries = mpFinalValue(match, ["recoveries", "recuperi"]);
  const duelsWon = mpFinalValue(match, ["duelsWon", "duelliVinti", "duelli_vinti"]);

  const shotAccuracy = shots > 0 ? shotsOn / shots : 0;

  function qualityMultiplier(r) {
    if (r < 4.5) return 0.20;
    if (r < 5.5) return 0.35;
    if (r < 6.0) return 0.55;
    if (r < 6.5) return 0.75;
    if (r < 7.0) return 0.95;
    if (r < 7.5) return 1.10;
    if (r < 8.0) return 1.25;
    if (r < 8.5) return 1.40;
    if (r < 9.0) return 1.60;
    if (r < 9.5) return 1.85;
    return 2.10;
  }

  function maxUpgradeByRating(r) {
    if (r < 5.5) return 0;      // partita brutta: non puoi salire
    if (r < 6.0) return 0.15;
    if (r < 6.5) return 0.45;
    if (r < 7.0) return 0.90;
    if (r < 7.5) return 1.40;
    if (r < 8.0) return 2.10;
    if (r < 8.5) return 2.80;
    if (r < 9.0) return 3.70;
    if (r < 9.5) return 4.80;
    return 5.60;
  }

  function maxDowngradeByRating(r) {
    if (r < 4.5) return 2.80;
    if (r < 5.5) return 1.90;
    if (r < 6.0) return 1.10;
    if (r < 6.5) return 0.55;
    return 0.20;
  }

  function applyStatDelta(current, rawDelta) {
    const maxUp = maxUpgradeByRating(matchRating);
    const maxDown = maxDowngradeByRating(matchRating);

    const delta = mpFinalClamp(rawDelta, -maxDown, maxUp);
    const next = mpFinalClamp(current + delta, 0, 99);

    return Number(next.toFixed(2));
  }

  const q = qualityMultiplier(matchRating);

  const raw = {
    pac: 0,
    sho: 0,
    pas: 0,
    dri: 0,
    def: 0,
    phy: 0
  };

  /*
    IMPORTANTISSIMO:
    Qui NON mettiamo più un bonus generico uguale su tutte le stats.
    Ogni statistica sale solo se fai cose collegate a quella statistica.
  */

  // PAC - Velocità / esplosività
  raw.pac += dribbles * 0.22 * q;
  raw.pac += recoveries * 0.06 * q;
  raw.pac -= ballsLost * 0.08;

  // SHO - Tiro
  raw.sho += goals * 0.95 * q;
  raw.sho += shotsOn * 0.16 * q;
  raw.sho += shotAccuracy * 0.35 * q;

  // PAS - Passaggio
  raw.pas += assists * 0.90 * q;
  raw.pas += keyPasses * 0.36 * q;
  raw.pas -= ballsLost * 0.08;

  // DRI - Dribbling / controllo palla
  raw.dri += dribbles * 0.42 * q;
  raw.dri -= ballsLost * 0.18;

  // DEF - Difesa
  raw.def += recoveries * 0.36 * q;
  raw.def += duelsWon * 0.14 * q;

  // PHY - Fisico
  raw.phy += duelsWon * 0.38 * q;
  raw.phy += recoveries * 0.10 * q;
  raw.phy -= ballsLost * 0.04;

  // Penalità generale per voto basso.
  // Non fa salire tutte le stats: le frena o le abbassa.
  if (matchRating < 6) {
    const badPenalty = matchRating < 5.5 ? 0.65 : 0.30;

    raw.pac -= badPenalty;
    raw.sho -= badPenalty;
    raw.pas -= badPenalty;
    raw.dri -= badPenalty;
    raw.def -= badPenalty;
    raw.phy -= badPenalty;
  }

  // Se perdi e ti dai voto basso, la partita è chiaramente negativa.
  if (isLoss && matchRating < 6) {
    raw.pac -= 0.25;
    raw.sho -= 0.25;
    raw.pas -= 0.25;
    raw.dri -= 0.25;
    raw.def -= 0.25;
    raw.phy -= 0.25;
  }

  let updatedStats = {
    pac: applyStatDelta(stats.pac, raw.pac),
    sho: applyStatDelta(stats.sho, raw.sho),
    pas: applyStatDelta(stats.pas, raw.pas),
    dri: applyStatDelta(stats.dri, raw.dri),
    def: applyStatDelta(stats.def, raw.def),
    phy: applyStatDelta(stats.phy, raw.phy)
  };

  const oldOvr = calculateOVR(stats);
  const newOvr = calculateOVR(updatedStats);

  /*
    Blocco coerenza:
    se il voto è brutto, l'OVR non può salire.
    Può restare uguale o scendere.
  */
  if (matchRating < 5.5 && newOvr > oldOvr) {
    updatedStats = {
      pac: Math.min(updatedStats.pac, stats.pac),
      sho: Math.min(updatedStats.sho, stats.sho),
      pas: Math.min(updatedStats.pas, stats.pas),
      dri: Math.min(updatedStats.dri, stats.dri),
      def: Math.min(updatedStats.def, stats.def),
      phy: Math.min(updatedStats.phy, stats.phy)
    };
  }

  saveCardStats(updatedStats);

  console.log("MATCHPULSE_CARD_UPGRADE", {
    rating,
    matchRating,
    isLoss,
    goals,
    assists,
    shots,
    shotsOn,
    shotAccuracy,
    keyPasses,
    dribbles,
    ballsLost,
    recoveries,
    duelsWon,
    oldStats: stats,
    raw,
    updatedStats,
    oldOvr,
    newOvr: calculateOVR(updatedStats)
  });

  return updatedStats;
}

function achievements(matches) {
  const t = totals(matches);
  const cardStats = getCardStats();
  const ovr = calculateOVR(cardStats);

  const avgRating = t.played ? Number(avg(t.rating, t.played)) : 0;
  const shotPct = t.shots > 0 ? pctValue(t.shotsOn, t.shots) : 0;

  return [
    {
      icon: "🏁",
      title: "Prima partita",
      desc: "Registra la tua prima partita",
      unlocked: t.played >= 1
    },
    {
      icon: "⚽",
      title: "Bomber",
      desc: "Raggiungi 10 gol totali",
      unlocked: t.goals >= 10,
      progress: `${t.goals}/10`
    },
    {
      icon: "🎯",
      title: "Assistman",
      desc: "Raggiungi 10 assist totali",
      unlocked: t.assists >= 10,
      progress: `${t.assists}/10`
    },
    {
      icon: "🚀",
      title: "Cecchino",
      desc: "Raggiungi 20 tiri in porta totali",
      unlocked: t.shotsOn >= 20,
      progress: `${t.shotsOn}/20`
    },
    {
      icon: "🔥",
      title: "Precisione offensiva",
      desc: "Almeno 60% di tiri in porta con 10+ tiri totali",
      unlocked: t.shots >= 10 && shotPct >= 60,
      progress: `${Math.round(shotPct)}%`
    },
    {
      icon: "🧠",
      title: "Regista",
      desc: "Raggiungi 15 passaggi chiave",
      unlocked: t.keyPasses >= 15,
      progress: `${t.keyPasses}/15`
    },
    {
      icon: "🌀",
      title: "Dribblatore",
      desc: "Raggiungi 20 dribbling riusciti",
      unlocked: t.dribbles >= 20,
      progress: `${t.dribbles}/20`
    },
    {
      icon: "🧱",
      title: "Muro",
      desc: "Raggiungi 20 recuperi palla",
      unlocked: t.recoveries >= 20,
      progress: `${t.recoveries}/20`
    },
    {
      icon: "💪",
      title: "Fisico dominante",
      desc: "Raggiungi 20 duelli vinti",
      unlocked: t.duelsWon >= 20,
      progress: `${t.duelsWon}/20`
    },
    {
      icon: "✨",
      title: "Piedi puliti",
      desc: "Meno di 20 palle perse dopo almeno 5 partite",
      unlocked: t.played >= 5 && t.ballsLost < 20,
      progress: `${t.ballsLost}/20`
    },
    {
      icon: "🔥",
      title: "Forma alta",
      desc: "Valutazione media almeno 7.5 dopo 3 partite",
      unlocked: t.played >= 3 && avgRating >= 7.5,
      progress: `${avgRating.toFixed(1)}/7.5`
    },
    {
      icon: "🥉",
      title: "Carta bronzo",
      desc: "OVR da 0 a 64",
      unlocked: ovr < 65
    },
    {
      icon: "🥈",
      title: "Carta argento",
      desc: "OVR da 65 a 74",
      unlocked: ovr >= 65 && ovr < 75
    },
    {
      icon: "🥇",
      title: "Carta oro",
      desc: "OVR da 75 a 89",
      unlocked: ovr >= 75 && ovr < 90
    },
    {
      icon: "👑",
      title: "Icona",
      desc: "OVR da 90 in su",
      unlocked: ovr >= 90
    }
  ];
}

function customAchievementValue(stat, matches) {
  const t = totals(matches);
  const cardStats = getCardStats();
  const ovr = calculateOVR(cardStats);

  if (stat === "goals") return t.goals;
  if (stat === "assists") return t.assists;
  if (stat === "played") return t.played;
  if (stat === "rating") return Number(avg(t.rating, t.played));
  if (stat === "ovr") return ovr;
  if (stat === "shotsOn") return t.shotsOn;
  if (stat === "keyPasses") return t.keyPasses;
  if (stat === "dribbles") return t.dribbles;
  if (stat === "dribblesCompleted") return t.dribbles;
  if (stat === "recoveries") return t.recoveries;
  if (stat === "duelsWon") return t.duelsWon;
  if (stat === "ballsLost") return t.ballsLost;

  return 0;
}

function statLabel(stat) {
  const labels = {
    goals: "Gol",
    assists: "Assist",
    played: "Partite giocate",
    rating: "Voto medio",
    ovr: "OVR carta",
    shotsOn: "Tiri in porta",
    keyPasses: "Passaggi chiave",
    dribbles: "Dribbling riusciti",
    dribblesCompleted: "Dribbling riusciti",
    recoveries: "Recuperi palla",
    duelsWon: "Duelli vinti",
    ballsLost: "Palle perse"
  };

  return labels[stat] || stat;
}

function preMatchGoalOptions() {
  return [
    { key: "goals", label: "Gol", mode: "min", step: "1" },
    { key: "assists", label: "Assist", mode: "min", step: "1" },
    { key: "rating", label: "Voto personale", mode: "min", step: "0.1" },
    { key: "shotsOn", label: "Tiri in porta", mode: "min", step: "1" },
    { key: "keyPasses", label: "Passaggi chiave", mode: "min", step: "1" },
    { key: "dribblesCompleted", label: "Dribbling riusciti", mode: "min", step: "1" },
    { key: "recoveries", label: "Recuperi palla", mode: "min", step: "1" },
    { key: "duelsWon", label: "Duelli vinti", mode: "min", step: "1" },
    { key: "ballsLost", label: "Palle perse massimo", mode: "max", step: "1" }
  ];
}

function preMatchGoalValue(goal, match) {
  if (!match) return null;

  if (goal.key === "goals") return num(match.goals);
  if (goal.key === "assists") return num(match.assists);
  if (goal.key === "rating") return num(match.rating);
  if (goal.key === "shotsOn") return num(match.shotsOn) + num(match.shotsOnTarget);
  if (goal.key === "keyPasses") return num(match.keyPasses);
  if (goal.key === "dribblesCompleted") return num(match.dribblesCompleted) + num(match.dribbles);
  if (goal.key === "recoveries") return num(match.recoveries);
  if (goal.key === "duelsWon") return num(match.duelsWon);
  if (goal.key === "ballsLost") return num(match.ballsLost);

  return 0;
}

function goalsPageRecords(matches) {
  if (!matches.length) {
    return `
      <section class="goals-page-card">
        <div class="goals-page-head">
          <div>
            <h3>Record personali</h3>
            <span>Nessuna partita salvata</span>
          </div>
          <strong>🏆</strong>
        </div>

        <p class="goals-empty">Salva almeno una partita per creare i tuoi record personali.</p>
      </section>
    `;
  }

  const records = [
    goalPageBestRecord(matches, "Miglior voto", "⭐", m => num(m.rating), "/10", 1),
    goalPageBestRecord(matches, "Più gol", "⚽", m => num(m.goals)),
    goalPageBestRecord(matches, "Più assist", "🎯", m => num(m.assists)),
    goalPageBestRecord(matches, "Più tiri in porta", "🚀", m => num(m.shotsOn) + num(m.shotsOnTarget)),
    goalPageBestRecord(matches, "Più passaggi chiave", "🧠", m => num(m.keyPasses)),
    goalPageBestRecord(matches, "Più dribbling", "🌀", m => num(m.dribblesCompleted) + num(m.dribbles)),
    goalPageBestRecord(matches, "Più recuperi", "🧱", m => num(m.recoveries)),
    goalPageBestRecord(matches, "Più duelli vinti", "💪", m => num(m.duelsWon))
  ].filter(Boolean);

  return `
    <section class="goals-page-card">
      <div class="goals-page-head">
        <div>
          <h3>Record personali</h3>
          <span>I tuoi picchi migliori in partita</span>
        </div>
        <strong>🏆</strong>
      </div>

      <div class="goal-records-grid">
        ${records.join("")}
      </div>
    </section>
  `;
}

function cardUpgradeInfo() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);

  if (ovr < 65) {
    return {
      current: "Bronzo",
      next: "Argento",
      target: 65,
      from: 0,
      to: 65,
      remaining: 65 - ovr
    };
  }

  if (ovr < 75) {
    return {
      current: "Argento",
      next: "Oro",
      target: 75,
      from: 65,
      to: 75,
      remaining: 75 - ovr
    };
  }

  if (ovr < 90) {
    return {
      current: "Oro",
      next: "Icona",
      target: 90,
      from: 75,
      to: 90,
      remaining: 90 - ovr
    };
  }

  return {
    current: "Icona",
    next: "99 OVR",
    target: 99,
    from: 90,
    to: 99,
    remaining: Math.max(0, 99 - ovr)
  };
}

function cardUpgradePreview() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);
  const info = cardUpgradeInfo();
  const cardRarity = getCardRarity(ovr);

  const progress = Math.max(
    0,
    Math.min(100, ((ovr - info.from) / (info.to - info.from)) * 100)
  );

  const remainingText = info.remaining <= 0
    ? "Upgrade massimo raggiunto"
    : `${Number(info.remaining.toFixed(1))} punti OVR`;

  return `
    <section class="goals-page-card card-upgrade-card-${cardRarity}">
      <div class="goals-page-head">
        <div>
          <h3>Prossimo upgrade carta</h3>
          <span>${info.current} → ${info.next}</span>
        </div>

        <strong>⬆️</strong>
      </div>

      <div class="card-upgrade-content">
        <div class="card-upgrade-ovr">
          <span>OVR</span>
          <strong>${ovr}</strong>
          <small>${escapeHtml(info.current)}</small>
        </div>

        <div class="card-upgrade-details">
          <div>
            <span>Carta attuale</span>
            <strong>${escapeHtml(info.current)}</strong>
          </div>

          <div>
            <span>Prossimo step</span>
            <strong>${escapeHtml(info.next)}</strong>
          </div>

          <div>
            <span>Target</span>
            <strong>${info.target} OVR</strong>
          </div>

          <div>
            <span>Ti manca</span>
            <strong>${remainingText}</strong>
          </div>
        </div>
      </div>

      <div class="card-upgrade-progress">
        <div class="card-upgrade-bar">
          <div style="width:${progress}%"></div>
        </div>

        <small>${Math.round(progress)}% verso il prossimo upgrade</small>
      </div>
    </section>
  `;
}

function renderPlayerCardStats() {
  const stats = getCardStats();
  const ovr = calculateOVR(stats);
  const rarity = getCardRarity(ovr);

  const tierLabel = {
    bronze: "Bronzo",
    silver: "Argento",
    gold: "Oro",
    icon: "Icona",
    special: "Icona"
  }[rarity] || "Argento";

  const ovrElement = document.querySelector(".card-ovr");
  const pacElement = document.querySelector(".stat-pac");
  const shoElement = document.querySelector(".stat-sho");
  const pasElement = document.querySelector(".stat-pas");
  const driElement = document.querySelector(".stat-dri");
  const defElement = document.querySelector(".stat-def");
  const phyElement = document.querySelector(".stat-phy");

  if (ovrElement) ovrElement.textContent = ovr;
  if (pacElement) pacElement.textContent = Math.round(stats.pac);
  if (shoElement) shoElement.textContent = Math.round(stats.sho);
  if (pasElement) pasElement.textContent = Math.round(stats.pas);
  if (driElement) driElement.textContent = Math.round(stats.dri);
  if (defElement) defElement.textContent = Math.round(stats.def);
  if (phyElement) phyElement.textContent = Math.round(stats.phy);

  const card = document.querySelector(".player-card");

  if (card) {
    card.classList.remove(
      "card-bronze",
      "card-silver",
      "card-gold",
      "card-icon",
      "card-special",
      "bronze",
      "silver",
      "gold",
      "icon",
      "special"
    );

    card.classList.add(`card-${rarity}`);
  }

  const tierText = document.querySelector(".player-top > div:nth-child(2) span");
  if (tierText) tierText.textContent = tierLabel;
}

window.totals = totals;
window.applyMatchUpgrades = applyMatchUpgrades;
window.achievements = achievements;
window.customAchievementValue = customAchievementValue;
window.statLabel = statLabel;
window.preMatchGoalOptions = preMatchGoalOptions;
window.preMatchGoalValue = preMatchGoalValue;
window.goalsPageRecords = goalsPageRecords;
window.cardUpgradeInfo = cardUpgradeInfo;
window.cardUpgradePreview = cardUpgradePreview;
window.renderPlayerCardStats = renderPlayerCardStats;

/* =========================================================
   MATCHPULSE - NASCONDI TROFEI BASE / ELIMINA PERSONALIZZATI
   VERSIONE SICURA
   ========================================================= */

var MP_HIDDEN_ACHIEVEMENTS_KEY = "matchpulse_hidden_base_achievements";

function mpAchievementKey(item, index) {
  if (item.key) return item.key;

  return String(item.title || `trofeo_${index}`)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function getHiddenAchievements() {
  try {
    return JSON.parse(localStorage.getItem(MP_HIDDEN_ACHIEVEMENTS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHiddenAchievements(items) {
  localStorage.setItem(MP_HIDDEN_ACHIEVEMENTS_KEY, JSON.stringify(items));
}

function hideBaseAchievement(key) {
  const hidden = getHiddenAchievements();

  if (!hidden.includes(key)) {
    hidden.push(key);
  }

  saveHiddenAchievements(hidden);
  toast("Trofeo nascosto");
  renderAchievementsManager();
}

function restoreBaseAchievement(key) {
  const hidden = getHiddenAchievements().filter(item => item !== key);
  saveHiddenAchievements(hidden);

  toast("Trofeo ripristinato");
  renderAchievementsManager();
}

function resetHiddenAchievements() {
  saveHiddenAchievements([]);
  toast("Trofei base ripristinati");
  renderAchievementsManager();
}

function achievementsPreview(matches) {
  const hidden = getHiddenAchievements();

  const baseList = achievements(matches).filter((item, index) => {
    const key = mpAchievementKey(item, index);
    return !hidden.includes(key);
  });

  const customList = customAchievements(matches);
  const list = [...baseList, ...customList];

  const unlocked = list.filter(item => item.unlocked).length;
  const percentage = list.length ? Math.round((unlocked / list.length) * 100) : 0;

  return `
    <section class="home-achievements-card">
      <div class="achievements-head">
        <div>
          <h3>Bacheca trofei</h3>
          <span>${unlocked}/${list.length} sbloccati</span>
        </div>

        <div class="achievements-actions">
          <strong>${percentage}%</strong>
          <button type="button" onclick="renderAchievementsManager()">Gestisci</button>
        </div>
      </div>

      <div class="achievements-list">
        ${
          list.length
            ? list.map(item => `
              <div class="achievement-item ${item.unlocked ? "unlocked" : "locked"}">
                <div class="achievement-icon">${item.icon}</div>

                <div class="achievement-info">
                  <strong>${escapeHtml(item.title)}</strong>
                  <span>${escapeHtml(item.desc)}</span>
                  ${item.progress ? `<small>${escapeHtml(item.progress)}</small>` : ""}
                </div>
              </div>
            `).join("")
            : `
              <div class="achievement-item locked">
                <div class="achievement-icon">🏆</div>
                <div class="achievement-info">
                  <strong>Nessun trofeo visibile</strong>
                  <span>Puoi ripristinarli da Gestisci trofei.</span>
                </div>
              </div>
            `
        }
      </div>
    </section>
  `;
}

function renderAchievementsManager() {
  const matches = getMatches();
  const hidden = getHiddenAchievements();

  const baseItems = achievements(matches);
  const customItems = getCustomAchievements();

  const baseHtml = baseItems.map((item, index) => {
    const key = mpAchievementKey(item, index);
    const isHidden = hidden.includes(key);

    const actionButton = isHidden
      ? `<button type="button" onclick="restoreBaseAchievement('${key}')">Ripristina</button>`
      : `<button type="button" class="danger-btn" onclick="hideBaseAchievement('${key}')">Nascondi</button>`;

    return `
      <div class="card custom-achievement-row">
        <div>
          <strong>${item.icon} ${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.desc)}${item.progress ? ` · ${escapeHtml(item.progress)}` : ""}</span>
          ${isHidden ? `<small class="muted">Nascosto dalla bacheca</small>` : ""}
        </div>

        ${actionButton}
      </div>
    `;
  }).join("");

  const customHtml = customItems.length
    ? customItems.map((item, index) => `
      <div class="card custom-achievement-row">
        <div>
          <strong>${escapeHtml(item.icon || "🏆")} ${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(statLabel(item.stat))} · obiettivo ${escapeHtml(item.target)}</span>
        </div>

        <button type="button" class="danger-btn" onclick="deleteCustomAchievement(${index})">
          Elimina
        </button>
      </div>
    `).join("")
    : `<div class="card"><p class="muted">Non hai ancora creato trofei personalizzati.</p></div>`;

  app.innerHTML = `
    <section class="section">
      <div class="page-head">
        <button class="ghost-btn" onclick="setRoute('home')">← Home</button>

        <div>
          <h2>Gestisci trofei</h2>
          <p>Nascondi i trofei base o elimina quelli personalizzati.</p>
        </div>
      </div>

      <section class="card">
        <div class="card-title">
          <h3>Trofei base</h3>
          <button type="button" class="secondary-btn" onclick="resetHiddenAchievements()">
            Ripristina tutti
          </button>
        </div>

        <div class="custom-achievements-list">
          ${baseHtml}
        </div>
      </section>

      <form class="card custom-achievement-form" onsubmit="addCustomAchievement(event)">
        <div class="field">
          <label>Icona</label>
          <input name="icon" placeholder="🏆" maxlength="2">
        </div>

        <div class="field">
          <label>Nome trofeo</label>
          <input name="title" placeholder="Killer sotto porta" required>
        </div>

        <div class="field">
          <label>Statistica</label>
          <select name="stat" required>
            <option value="goals">Gol</option>
            <option value="assists">Assist</option>
            <option value="played">Partite giocate</option>
            <option value="rating">Voto medio</option>
            <option value="ovr">OVR carta</option>
            <option value="shotsOn">Tiri in porta</option>
            <option value="keyPasses">Passaggi chiave</option>
            <option value="dribbles">Dribbling riusciti</option>
            <option value="recoveries">Recuperi palla</option>
            <option value="duelsWon">Duelli vinti</option>
            <option value="ballsLost">Palle perse</option>
          </select>
        </div>

        <div class="field">
          <label>Obiettivo</label>
          <input name="target" type="number" step="0.1" min="1" placeholder="10" required>
        </div>

        <button class="primary-btn" type="submit">Aggiungi trofeo</button>
      </form>

      <section class="card">
        <div class="card-title">
          <h3>Trofei personalizzati</h3>
          <span>${customItems.length}</span>
        </div>

        <div class="custom-achievements-list">
          ${customHtml}
        </div>
      </section>
    </section>
  `;
}

window.getHiddenAchievements = getHiddenAchievements;
window.hideBaseAchievement = hideBaseAchievement;
window.restoreBaseAchievement = restoreBaseAchievement;
window.resetHiddenAchievements = resetHiddenAchievements;
window.achievementsPreview = achievementsPreview;
window.renderAchievementsManager = renderAchievementsManager;

/* =========================================================
   MATCHPULSE PATCH FINALE - CARD DIFFERENZIATA + STATS NUOVE
   Incolla QUESTO BLOCCO ALLA FINE DI app.js
   ========================================================= */

function mpRoleBaseStats60(role) {
  const roleBases = {

    ATT: {
      pac: 64,
      sho: 68,
      pas: 58,
      dri: 64,
      def: 48,
      phy: 58
    },

    ALA: {
      pac: 68,
      sho: 61,
      pas: 61,
      dri: 67,
      def: 48,
      phy: 55
    },

    COC: {
      pac: 61,
      sho: 61,
      pas: 68,
      dri: 66,
      def: 49,
      phy: 55
    },

    CC: {
      pac: 60,
      sho: 56,
      pas: 68,
      dri: 63,
      def: 57,
      phy: 56
    },

    CDC: {
      pac: 59,
      sho: 49,
      pas: 65,
      dri: 56,
      def: 67,
      phy: 64
    },

    DC: {
      pac: 62,
      sho: 46,
      pas: 64,
      dri: 53,
      def: 69,
      phy: 66
    },

    TERZINO: {
      pac: 66,
      sho: 50,
      pas: 62,
      dri: 59,
      def: 64,
      phy: 59
    }
  };

  return {
    ...(
      roleBases[role] ||
      roleBases.CC
    )
  };
}


function mpCardStyleModifiers60(
  playStyle
) {
  const modifiers = {

    Equilibrato: {
      pac: 0,
      sho: 0,
      pas: 0,
      dri: 0,
      def: 0,
      phy: 0
    },

    Finalizzatore: {
      pac: 1,
      sho: 3,
      pas: -1,
      dri: 1,
      def: -3,
      phy: -1
    },

    Regista: {
      pac: -1,
      sho: -2,
      pas: 4,
      dri: 1,
      def: -1,
      phy: -1
    },

    Dribblatore: {
      pac: 2,
      sho: 0,
      pas: -1,
      dri: 4,
      def: -3,
      phy: -2
    },

    Difensore: {
      pac: 0,
      sho: -3,
      pas: 1,
      dri: -1,
      def: 4,
      phy: -1
    },

    Motore: {
      pac: 2,
      sho: -2,
      pas: 1,
      dri: -1,
      def: -1,
      phy: 1
    },

    Velocista: {
      pac: 4,
      sho: 0,
      pas: -1,
      dri: 1,
      def: -2,
      phy: -2
    },

    Boa: {
      pac: -2,
      sho: 2,
      pas: -1,
      dri: 0,
      def: -2,
      phy: 3
    }
  };

  return (
    modifiers[playStyle] ||
    modifiers.Equilibrato
  );
}


function mpBaseCardStats60() {
  const profile = getPlayerProfile();

  const roleBase =
    mpRoleBaseStats60(
      profile.role
    );

  const styleModifiers =
    mpCardStyleModifiers60(
      profile.playStyle
    );

  return {
    pac:
      roleBase.pac +
      styleModifiers.pac,

    sho:
      roleBase.sho +
      styleModifiers.sho,

    pas:
      roleBase.pas +
      styleModifiers.pas,

    dri:
      roleBase.dri +
      styleModifiers.dri,

    def:
      roleBase.def +
      styleModifiers.def,

    phy:
      roleBase.phy +
      styleModifiers.phy
  };
}

function mpShotAccuracyValue(shotsOn, shots) {
  return shots > 0 ? Math.max(0, Math.min(1, shotsOn / shots)) : 0;
}

function mpQualityMultiplier(rating) {
  const r = Number(rating) || 6;

  if (r < 5.5) return 0;
  if (r < 6.0) return 0.45;
  if (r < 6.5) return 0.75;
  if (r < 7.0) return 1.00;
  if (r < 7.5) return 1.25;
  if (r < 8.0) return 1.55;
  if (r < 8.5) return 1.90;
  if (r < 9.0) return 2.25;
  if (r < 9.5) return 2.65;
  return 3.00;
}

function mpMaxGainByRating(rating) {
  const r = Number(rating) || 6;

  if (r < 5.5) return 0;
  if (r < 6.0) return 0.25;
  if (r < 6.5) return 1.00;
  if (r < 7.0) return 2.25;
  if (r < 7.5) return 3.50;
  if (r < 8.0) return 5.00;
  if (r < 8.5) return 6.50;
  if (r < 9.0) return 8.00;
  if (r < 9.5) return 9.50;
  return 11.00;
}

function mpMaxLossByRating(rating) {
  const r = Number(rating) || 6;

  if (r < 4.5) return 4.00;
  if (r < 5.5) return 2.75;
  if (r < 6.0) return 1.40;
  if (r < 6.5) return 0.55;
  return 0.15;
}

function mpApplyCardDelta(current, rawDelta, rating) {
  const gainCap = mpMaxGainByRating(rating);
  const lossCap = mpMaxLossByRating(rating);

  const delta = mpFinalClamp(rawDelta, -lossCap, gainCap);
  const next = mpFinalClamp(current + delta, 0, 99);

  return Number(next.toFixed(2));
}

function applyMatchUpgrades(match) {
  const oldStats = getCardStats();

  const rating = mpFinalValue(match, ["rating", "voto", "valutazione", "matchRating"]);
  const r = rating > 0 ? rating : 6;

  const outcome = String(match.outcome || match.result || "").toLowerCase();
  const isLoss =
    outcome.includes("sconfitta") ||
    outcome.includes("perso") ||
    outcome.includes("persa") ||
    outcome.includes("lost");

  const goals = mpFinalValue(match, ["goals", "goal", "gol"]);
  const assists = mpFinalValue(match, ["assists", "assist"]);

  const shotsInput = mpFinalValue(match, ["shots", "tiri", "shotsTotal", "tiriTotali"]);
  const shotsOnInput = mpFinalValue(match, ["shotsOn", "shotsOnTarget", "tiriInPorta", "tiri_porta"]);

  const shots = Math.max(shotsInput, shotsOnInput);
  const shotsOn = shotsOnInput;
  const missedShots = Math.max(0, shots - shotsOn);
  const shotAccuracy = mpShotAccuracyValue(shotsOn, shots);

  const keyPasses = mpFinalValue(match, ["keyPasses", "passaggiChiave", "passaggi_chiave"]);

  const dribbles = mpFinalValue(match, [
    "dribbles",
    "dribblesCompleted",
    "dribbling",
    "dribblingRiusciti"
  ]);

  const ballsLost = mpFinalValue(match, ["ballsLost", "pallePerse", "palle_perse"]);
  const recoveries = mpFinalValue(match, ["recoveries", "recuperi"]);
  const duelsWon = mpFinalValue(match, ["duelsWon", "duelliVinti", "duelli_vinti"]);

  const q = mpQualityMultiplier(r);

  const raw = {
    pac: 0,
    sho: 0,
    pas: 0,
    dri: 0,
    def: 0,
    phy: 0
  };

  /*
    Formula nuova:
    - niente bonus uguale su tutte le stats;
    - ogni stat sale solo per azioni collegate;
    - i tiri totali contano: se fai 6 tiri e solo 2 in porta, SHO viene frenato.
  */

  // PAC - velocità, strappi, attività
  raw.pac += dribbles * 0.55 * q;
  raw.pac += recoveries * 0.12 * q;
  raw.pac -= ballsLost * 0.14;

  // SHO - tiro, gol, precisione
  raw.sho += goals * 1.85 * q;
  raw.sho += shotsOn * 0.42 * q;
  raw.sho += shotAccuracy * 1.15 * q;
  raw.sho -= missedShots * 0.42;

  // PAS - assist e passaggi chiave
  raw.pas += assists * 1.65 * q;
  raw.pas += keyPasses * 0.75 * q;
  raw.pas -= ballsLost * 0.16;

  // DRI - dribbling e gestione palla
  raw.dri += dribbles * 0.90 * q;
  raw.dri -= ballsLost * 0.28;

  // DEF - recuperi e duelli
  raw.def += recoveries * 0.80 * q;
  raw.def += duelsWon * 0.24 * q;

  // PHY - fisico, duelli, intensità
  raw.phy += duelsWon * 0.85 * q;
  raw.phy += recoveries * 0.20 * q;
  raw.phy -= ballsLost * 0.08;

  // Voto brutto: la partita non può produrre upgrade furbi.
  if (r < 5.5) {
    raw.pac -= 0.90;
    raw.sho -= 0.90;
    raw.pas -= 0.90;
    raw.dri -= 0.90;
    raw.def -= 0.90;
    raw.phy -= 0.90;
  }

  // Sconfitta + voto basso: prestazione negativa.
  if (isLoss && r < 6) {
    raw.pac -= 0.35;
    raw.sho -= 0.35;
    raw.pas -= 0.35;
    raw.dri -= 0.35;
    raw.def -= 0.35;
    raw.phy -= 0.35;
  }

  let newStats = {
    pac: mpApplyCardDelta(oldStats.pac, raw.pac, r),
    sho: mpApplyCardDelta(oldStats.sho, raw.sho, r),
    pas: mpApplyCardDelta(oldStats.pas, raw.pas, r),
    dri: mpApplyCardDelta(oldStats.dri, raw.dri, r),
    def: mpApplyCardDelta(oldStats.def, raw.def, r),
    phy: mpApplyCardDelta(oldStats.phy, raw.phy, r)
  };

  const oldOvr = calculateOVR(oldStats);
  const newOvr = calculateOVR(newStats);

  // Se il voto è brutto, l'OVR non può salire.
  if (r < 5.5 && newOvr > oldOvr) {
    newStats = {
      pac: Math.min(newStats.pac, oldStats.pac),
      sho: Math.min(newStats.sho, oldStats.sho),
      pas: Math.min(newStats.pas, oldStats.pas),
      dri: Math.min(newStats.dri, oldStats.dri),
      def: Math.min(newStats.def, oldStats.def),
      phy: Math.min(newStats.phy, oldStats.phy)
    };
  }

  saveCardStats(newStats);

  console.log("MATCHPULSE_CARD_UPGRADE_FINAL", {
    rating: r,
    q,
    isLoss,
    goals,
    assists,
    shots,
    shotsOn,
    missedShots,
    shotAccuracy,
    keyPasses,
    dribbles,
    ballsLost,
    recoveries,
    duelsWon,
    oldStats,
    raw,
    newStats,
    oldOvr,
    newOvr: calculateOVR(newStats)
  });

  return newStats;
}

function resetCardStats() {
  saveCardStats(mpBaseCardStats60());
  renderPlayerCardStats();
}

function rebuildCardStatsFromHistory() {
  saveCardStats(mpBaseCardStats60());

  const matches = typeof getMatches === "function" ? getMatches() : [];

  matches.forEach(match => {
    applyMatchUpgrades(match);
  });

  renderPlayerCardStats();
}

/* =========================================================
   STATS APP - NUOVE STATISTICHE, NIENTE PASSAGGI VECCHI
   ========================================================= */

function totals(matches = getMatches()) {
  const played = matches.length;

  const goals = sum(matches, "goals");
  const assists = sum(matches, "assists");
  const rating = sum(matches, "rating");

  const shots = sum(matches, "shots");
  const shotsOn = sum(matches, "shotsOn") + sum(matches, "shotsOnTarget");
  const keyPasses = sum(matches, "keyPasses");

  const dribbles =
    sum(matches, "dribblesCompleted") +
    sum(matches, "dribbles");

  const ballsLost = sum(matches, "ballsLost");
  const recoveries = sum(matches, "recoveries");
  const duelsWon = sum(matches, "duelsWon");

  return {
    played,
    goals,
    assists,
    rating,
    shots,
    shotsOn,
    keyPasses,
    dribbles,
    dribblesCompleted: dribbles,
    ballsLost,
    recoveries,
    duelsWon
  };
}

function trendMetric(match, key) {
  if (key === "rating") return num(match.rating);
  if (key === "goals") return num(match.goals);
  if (key === "assists") return num(match.assists);
  if (key === "shotsOnPct") {
    const shots = Math.max(num(match.shots), num(match.shotsOn), num(match.shotsOnTarget));
    const shotsOn = num(match.shotsOn) + num(match.shotsOnTarget);
    return shots > 0 ? pctValue(shotsOn, shots) : null;
  }
  if (key === "keyPasses") return num(match.keyPasses);
  if (key === "dribbles") return num(match.dribblesCompleted) + num(match.dribbles);
  if (key === "recoveries") return num(match.recoveries);
  if (key === "duelsWon") return num(match.duelsWon);
  if (key === "ballsLost") return num(match.ballsLost);

  return null;
}

function trendCharts(matches) {
  const ordered = [...matches].sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  if (ordered.length < 2) {
    return `
      <div class="card trend-empty">
        <div class="card-title">
          <h3>Andamento</h3>
          <span>grafici</span>
        </div>
        <p>Salva almeno 2 partite per vedere i grafici dell’andamento.</p>
      </div>
    `;
  }

  const charts = [
    { key: "rating", title: "Voto personale", suffix: "/10" },
    { key: "goals", title: "Gol", suffix: "" },
    { key: "assists", title: "Assist", suffix: "" },
    { key: "shotsOnPct", title: "Precisione tiro", suffix: "%" },
    { key: "keyPasses", title: "Passaggi chiave", suffix: "" },
    { key: "dribbles", title: "Dribbling riusciti", suffix: "" },
    { key: "recoveries", title: "Recuperi", suffix: "" },
    { key: "duelsWon", title: "Duelli vinti", suffix: "" }
  ];

  return `
    <section class="section">
      <div class="card-title trend-title">
        <h3>Andamento prestazioni</h3>
        <span>partita dopo partita</span>
      </div>

      <div class="grid trend-grid">
        ${charts.map(chart => trendCard(ordered, chart)).join("")}
      </div>
    </section>
  `;
}

function matchCard(m) {
  return `<article class="card match-card" onclick="setRoute('detail','${m.id}')">
    <div class="card-title"><h3>${formatDate(m.date)}</h3><span>${m.outcome || ""}</span></div>
    <div class="match-meta">
      <span class="pill good">${num(m.goals)} G</span>
      <span class="pill">${num(m.assists)} A</span>
      <span class="pill">Voto ${m.rating || "—"}</span>
      <span class="pill">${m.role || "Ruolo —"}</span>
    </div>
    <div class="metric-list">
      ${metric("Tiri in porta", pct(num(m.shotsOn) + num(m.shotsOnTarget), Math.max(num(m.shots), num(m.shotsOn), num(m.shotsOnTarget))))}
      ${metric("Realizzazione", pct(m.goals, m.shots))}
      ${metric("Passaggi chiave", num(m.keyPasses))}
    </div>
  </article>`;
}

function renderDetail() {
  const m = getMatches().find(x => x.id === selectedMatchId);
  if (!m) {
    setRoute("history");
    return;
  }

  const shots = Math.max(num(m.shots), num(m.shotsOn), num(m.shotsOnTarget));
  const shotsOn = num(m.shotsOn) + num(m.shotsOnTarget);
  const missedShots = Math.max(0, shots - shotsOn);

  app.innerHTML = `<section class="section">
    <div class="card">
      <div class="card-title">
        <h3>${formatDate(m.date)}</h3>
        <span>${m.outcome || ""}</span>
      </div>
      <div class="match-meta">
        <span class="pill good">${m.result || "Risultato —"}</span>
        <span class="pill">${m.role || "Ruolo —"}</span>
        <span class="pill warn">Voto ${m.rating || "—"}</span>
      </div>
    </div>

    <div class="grid cards">
      <div class="card">
        <div class="card-title">
          <h3>Percentuali chiave</h3>
          <span>calcolate</span>
        </div>
        <div class="metric-list">
          ${metric("Precisione tiro", pct(shotsOn, shots))}
          ${bar(pctValue(shotsOn, shots))}
          ${metric("Realizzazione", pct(m.goals, shots))}
          ${bar(pctValue(m.goals, shots))}
          ${metric("Tiri fuori", missedShots)}
          ${metric("Palle perse", num(m.ballsLost))}
        </div>
      </div>

      ${detailSection("Attacco", [
        ["Gol", m.goals],
        ["Assist", m.assists],
        ["Tiri totali", shots],
        ["Tiri in porta", shotsOn],
        ["Tiri fuori", missedShots],
        ["Passaggi chiave", m.keyPasses]
      ])}

      ${detailSection("Tecnica", [
        ["Dribbling riusciti", num(m.dribblesCompleted) + num(m.dribbles)],
        ["Palle perse", m.ballsLost]
      ])}

      ${detailSection("Difesa e fisico", [
        ["Recuperi", m.recoveries],
        ["Duelli vinti", m.duelsWon]
      ])}

      ${m.notes ? `<div class="card"><div class="card-title"><h3>Note</h3></div><p style="color:var(--muted);line-height:1.5">${escapeHtml(m.notes)}</p></div>` : ""}

      <div class="actions detail-actions">
        <button class="secondary-btn" onclick="setRoute('history')">Storico</button>

        <button class="locker-publish-btn" onclick="publishMatchToLockerRoom('${m.id}')">
          Pubblica nello Spogliatoio
        </button>

        <button class="danger-btn" onclick="deleteMatch('${m.id}')">Elimina</button>
      </div>
    </div>
  </section>`;
}

function renderStats() {
  const matches = getMatches();
  const t = totals(matches);

  app.innerHTML = `<section class="section"><h2>Statistiche generali</h2>
    ${trendCharts(matches)}
    ${matches.length ? `<div class="grid-2 cards">
      ${statCard(t.played, "Partite")}
      ${statCard(t.goals, "Gol")}
      ${statCard(t.assists, "Assist")}
      ${statCard(avg(t.rating, t.played), "Media voto")}
    </div>

    <div class="grid cards">
      <div class="card">
        <div class="card-title"><h3>Medie partita</h3><span>totale</span></div>
        <div class="metric-list">
          ${metric("Gol a partita", avg(t.goals, t.played))}
          ${metric("Assist a partita", avg(t.assists, t.played))}
          ${metric("Tiri a partita", avg(t.shots, t.played))}
          ${metric("Tiri in porta a partita", avg(t.shotsOn, t.played))}
          ${metric("Passaggi chiave a partita", avg(t.keyPasses, t.played))}
          ${metric("Dribbling riusciti a partita", avg(t.dribbles, t.played))}
          ${metric("Recuperi a partita", avg(t.recoveries, t.played))}
          ${metric("Duelli vinti a partita", avg(t.duelsWon, t.played))}
          ${metric("Palle perse a partita", avg(t.ballsLost, t.played))}
        </div>
      </div>

      <div class="card">
        <div class="card-title"><h3>Percentuali totali</h3><span>aggregate</span></div>
        <div class="metric-list">
          ${metric("Precisione tiro", pct(t.shotsOn, t.shots))}
          ${bar(pctValue(t.shotsOn, t.shots))}
          ${metric("Realizzazione", pct(t.goals, t.shots))}
          ${bar(pctValue(t.goals, t.shots))}
        </div>
      </div>

      <div class="card">
        <div class="card-title"><h3>Ultime partite</h3><span>andamento</span></div>
        <div class="metric-list">
          ${[...matches]
            .sort((a,b)=>(b.date||"").localeCompare(a.date||""))
            .slice(0,5)
            .map(m => metric(formatDate(m.date), `G ${num(m.goals)} · A ${num(m.assists)} · V ${m.rating || "—"}`))
            .join("")}
        </div>
      </div>
    </div>` : `<div class="empty">Le statistiche appariranno dopo aver salvato almeno una partita.</div>`}
  </section>`;

  app.insertAdjacentHTML("beforeend", `
    <section class="section">
      <div class="card danger-zone">
        <div class="card-title">
          <h3>Impostazioni dati</h3>
          <span>gestione partite</span>
        </div>

        <div class="metric-list">
          <div class="metric">
            <span>Partite salvate</span>
            <strong>${matches.length}</strong>
          </div>
        </div>

        <button class="danger-btn full-btn" onclick="deleteAllMatches()">
          Elimina tutte le partite salvate
        </button>

        <p class="danger-note">
          Attenzione: questa azione cancella lo storico dal browser e non può essere annullata.
        </p>
      </div>
    </section>
  `);
}

window.applyMatchUpgrades = applyMatchUpgrades;
window.resetCardStats = resetCardStats;
window.rebuildCardStatsFromHistory = rebuildCardStatsFromHistory;
window.totals = totals;
window.trendMetric = trendMetric;
window.trendCharts = trendCharts;
window.matchCard = matchCard;
window.renderDetail = renderDetail;
window.renderStats = renderStats;

setTimeout(() => {
  rebuildCardStatsFromHistory();
  renderPlayerCardStats();
}, 0);

/* =========================================================
   MATCHPULSE PATCH - FIX TIRI IN PORTA DOPPI
   Incolla ALLA FINE di app.js
   ========================================================= */

function mpSafeShotsOn(match) {
  if (!match) return 0;

  // Nuovo campo ufficiale
  if (
    match.shotsOn !== undefined &&
    match.shotsOn !== null &&
    match.shotsOn !== ""
  ) {
    return num(match.shotsOn);
  }

  // Vecchio campo di compatibilità
  return num(match.shotsOnTarget);
}

function mpSafeShots(match) {
  if (!match) return 0;

  const total = num(match.shots);
  const onTarget = mpSafeShotsOn(match);

  // Se per errore i tiri totali sono minori dei tiri in porta, correggiamo.
  return Math.max(total, onTarget);
}

function mpSafeShotPct(match) {
  const shots = mpSafeShots(match);
  const shotsOn = mpSafeShotsOn(match);

  return shots > 0 ? pctValue(shotsOn, shots) : 0;
}

function totals(matches = getMatches()) {
  const played = matches.length;

  const goals = sum(matches, "goals");
  const assists = sum(matches, "assists");
  const rating = sum(matches, "rating");

  const shots = matches.reduce((acc, match) => acc + mpSafeShots(match), 0);
  const shotsOn = matches.reduce((acc, match) => acc + mpSafeShotsOn(match), 0);

  const keyPasses = sum(matches, "keyPasses");

  const dribbles =
    sum(matches, "dribblesCompleted") +
    sum(matches, "dribbles");

  const ballsLost = sum(matches, "ballsLost");
  const recoveries = sum(matches, "recoveries");
  const duelsWon = sum(matches, "duelsWon");

  return {
    played,
    goals,
    assists,
    rating,
    shots,
    shotsOn,
    keyPasses,
    dribbles,
    dribblesCompleted: dribbles,
    ballsLost,
    recoveries,
    duelsWon
  };
}

function trendMetric(match, key) {
  if (key === "rating") return num(match.rating);
  if (key === "goals") return num(match.goals);
  if (key === "assists") return num(match.assists);

  if (key === "shotsOnPct") {
    const shots = mpSafeShots(match);
    const shotsOn = mpSafeShotsOn(match);
    return shots > 0 ? pctValue(shotsOn, shots) : null;
  }

  if (key === "keyPasses") return num(match.keyPasses);
  if (key === "dribbles") return num(match.dribblesCompleted) + num(match.dribbles);
  if (key === "recoveries") return num(match.recoveries);
  if (key === "duelsWon") return num(match.duelsWon);
  if (key === "ballsLost") return num(match.ballsLost);

  return null;
}

function preMatchGoalValue(goal, match) {
  if (!match) return null;

  if (goal.key === "goals") return num(match.goals);
  if (goal.key === "assists") return num(match.assists);
  if (goal.key === "rating") return num(match.rating);
  if (goal.key === "shotsOn") return mpSafeShotsOn(match);
  if (goal.key === "keyPasses") return num(match.keyPasses);
  if (goal.key === "dribblesCompleted") return num(match.dribblesCompleted) + num(match.dribbles);
  if (goal.key === "recoveries") return num(match.recoveries);
  if (goal.key === "duelsWon") return num(match.duelsWon);
  if (goal.key === "ballsLost") return num(match.ballsLost);

  return 0;
}

function matchCard(m) {
  const shots = mpSafeShots(m);
  const shotsOn = mpSafeShotsOn(m);

  return `<article class="card match-card" onclick="setRoute('detail','${m.id}')">
    <div class="card-title"><h3>${formatDate(m.date)}</h3><span>${m.outcome || ""}</span></div>

    <div class="match-meta">
      <span class="pill good">${num(m.goals)} G</span>
      <span class="pill">${num(m.assists)} A</span>
      <span class="pill">Voto ${m.rating || "—"}</span>
      <span class="pill">${m.role || "Ruolo —"}</span>
    </div>

    <div class="metric-list">
      ${metric("Tiri in porta", pct(shotsOn, shots))}
      ${metric("Realizzazione", pct(m.goals, shots))}
      ${metric("Passaggi chiave", num(m.keyPasses))}
    </div>
  </article>`;
}

function renderDetail() {
  const m = getMatches().find(x => x.id === selectedMatchId);

  if (!m) {
    setRoute("history");
    return;
  }

  const shots = mpSafeShots(m);
  const shotsOn = mpSafeShotsOn(m);
  const missedShots = Math.max(0, shots - shotsOn);

  app.innerHTML = `<section class="section">
    <div class="card">
      <div class="card-title">
        <h3>${formatDate(m.date)}</h3>
        <span>${m.outcome || ""}</span>
      </div>

      <div class="match-meta">
        <span class="pill good">${m.result || "Risultato —"}</span>
        <span class="pill">${m.role || "Ruolo —"}</span>
        <span class="pill warn">Voto ${m.rating || "—"}</span>
      </div>
    </div>

    <div class="grid cards">
      <div class="card">
        <div class="card-title">
          <h3>Percentuali chiave</h3>
          <span>calcolate</span>
        </div>

        <div class="metric-list">
          ${metric("Precisione tiro", pct(shotsOn, shots))}
          ${bar(pctValue(shotsOn, shots))}
          ${metric("Realizzazione", pct(m.goals, shots))}
          ${bar(pctValue(m.goals, shots))}
          ${metric("Tiri fuori", missedShots)}
          ${metric("Palle perse", num(m.ballsLost))}
        </div>
      </div>

      ${detailSection("Attacco", [
        ["Gol", m.goals],
        ["Assist", m.assists],
        ["Tiri totali", shots],
        ["Tiri in porta", shotsOn],
        ["Tiri fuori", missedShots],
        ["Passaggi chiave", m.keyPasses]
      ])}

      ${detailSection("Tecnica", [
        ["Dribbling riusciti", num(m.dribblesCompleted) + num(m.dribbles)],
        ["Palle perse", m.ballsLost]
      ])}

      ${detailSection("Difesa e fisico", [
        ["Recuperi", m.recoveries],
        ["Duelli vinti", m.duelsWon]
      ])}

      ${m.notes ? `<div class="card"><div class="card-title"><h3>Note</h3></div><p style="color:var(--muted);line-height:1.5">${escapeHtml(m.notes)}</p></div>` : ""}

      <div class="actions detail-actions">
        <button class="secondary-btn" onclick="setRoute('history')">Storico</button>

        <button class="locker-publish-btn" onclick="publishMatchToLockerRoom('${m.id}')">
          Pubblica nello Spogliatoio
        </button>

        <button class="danger-btn" onclick="deleteMatch('${m.id}')">Elimina</button>
      </div>
    </div>
  </section>`;
}

function goalsPageRecords(matches) {
  if (!matches.length) {
    return `
      <section class="goals-page-card">
        <div class="goals-page-head">
          <div>
            <h3>Record personali</h3>
            <span>Nessuna partita salvata</span>
          </div>
          <strong>🏆</strong>
        </div>

        <p class="goals-empty">Salva almeno una partita per creare i tuoi record personali.</p>
      </section>
    `;
  }

  const records = [
    goalPageBestRecord(matches, "Miglior voto", "⭐", m => num(m.rating), "/10", 1),
    goalPageBestRecord(matches, "Più gol", "⚽", m => num(m.goals)),
    goalPageBestRecord(matches, "Più assist", "🎯", m => num(m.assists)),
    goalPageBestRecord(matches, "Più tiri in porta", "🚀", m => mpSafeShotsOn(m)),
    goalPageBestRecord(matches, "Miglior precisione tiro", "🎯", m => mpSafeShots(m) >= 3 ? mpSafeShotPct(m) : 0, "%", 0),
    goalPageBestRecord(matches, "Più passaggi chiave", "🧠", m => num(m.keyPasses)),
    goalPageBestRecord(matches, "Più dribbling", "🌀", m => num(m.dribblesCompleted) + num(m.dribbles)),
    goalPageBestRecord(matches, "Più recuperi", "🧱", m => num(m.recoveries)),
    goalPageBestRecord(matches, "Più duelli vinti", "💪", m => num(m.duelsWon))
  ].filter(Boolean);

  return `
    <section class="goals-page-card">
      <div class="goals-page-head">
        <div>
          <h3>Record personali</h3>
          <span>I tuoi picchi migliori in partita</span>
        </div>
        <strong>🏆</strong>
      </div>

      <div class="goal-records-grid">
        ${records.join("")}
      </div>
    </section>
  `;
}

window.mpSafeShotsOn = mpSafeShotsOn;
window.mpSafeShots = mpSafeShots;
window.mpSafeShotPct = mpSafeShotPct;
window.totals = totals;
window.trendMetric = trendMetric;
window.preMatchGoalValue = preMatchGoalValue;
window.matchCard = matchCard;
window.renderDetail = renderDetail;
window.goalsPageRecords = goalsPageRecords;

setTimeout(() => {
  if (route === "detail") {
    renderDetail();
  } else if (route === "history") {
    renderHistory();
  } else if (route === "stats") {
    renderStats();
  } else if (route === "goals") {
    renderGoalsPage();
  } else {
    render();
    renderPlayerCardStats();
  }
}, 0)

/* =========================================================
   MATCHPULSE PATCH - OVR CONSERVATIVO
   L'OVR sale solo quando la media arriva davvero al punto pieno
   ========================================================= */

/* =========================================================
   MATCHPULSE
   OVR UNIFICATO DEFINITIVO

   L'OVR viene calcolato sulle STESSE statistiche intere
   che il giocatore vede sulla carta.

   Quindi:
   HOME = CLUB = PLAYSTYLE = RARITÀ
   ========================================================= */

function calculateOVR(stats) {

  const pac =
    Math.round(
      Number(stats?.pac) || 60
    );

  const sho =
    Math.round(
      Number(stats?.sho) || 60
    );

  const pas =
    Math.round(
      Number(stats?.pas) || 60
    );

  const dri =
    Math.round(
      Number(stats?.dri) || 60
    );

  const def =
    Math.round(
      Number(stats?.def) || 60
    );

  const phy =
    Math.round(
      Number(stats?.phy) || 60
    );


  const average =
    (
      pac +
      sho +
      pas +
      dri +
      def +
      phy
    ) / 6;


  /*
    Conservativo:
    64.99 = 64
    65.00 = 65
  */

  return Math.floor(
    average
  );

}


window.calculateOVR =
  calculateOVR;

/* =========================================================
   MATCHPULSE - SISTEMA GENERALE PLAYSTYLES
   ========================================================= */

const MP_PS_STORAGE_KEY = "matchpulse_playstyles_v1";

/*
  Sblocco slot:
  PS normali: massimo 8
  PS+: massimo 3
*/

const MP_PS_NORMAL_THRESHOLDS = [
  60,
  65,
  70,
  74,
  78,
  82,
  86,
  90
];

const MP_PS_PLUS_THRESHOLDS = [
  70,
  80,
  90
];


/* =========================================================
   CATEGORIE PLAYSTYLE
   Per aggiungere una categoria in futuro basta inserirla qui.
   Nessuna categoria Portiere.
   ========================================================= */

const MP_PS_CATEGORIES = [
  {
    id: "shooting",
    eyebrow: "FINALIZZAZIONE",
    title: "TIRO"
  },

  {
    id: "passing",
    eyebrow: "CREAZIONE",
    title: "PASSAGGIO"
  },
  
  {
  id: "defending",
  eyebrow: "PROTEZIONE",
  title: "DIFESA"
  },

  {
  id: "ballControl",
  eyebrow: "TECNICA E MOVIMENTO",
  title: "CONTROLLO PALLA"
  },

  {
  id: "physical",
  eyebrow: "FORZA E RESISTENZA",
  title: "FISICO"
  }
];


/* =========================================================
   CATALOGO GENERALE PLAYSTYLES
   ========================================================= */

const MP_PLAYSTYLES = [
  {
    id: "finesseShot",
    name: "Tiro a giro",
    category: "shooting",
    normalIcon: "assets/playstyles/finesse-shot-normal.png",
    plusIcon: "assets/playstyles/finesse-shot-plus.png"
  },

  {
    id: "deadBall",
    name: "Palle inattive",
    category: "shooting",
    normalIcon: "assets/playstyles/dead-ball-normal.png",
    plusIcon: "assets/playstyles/dead-ball-plus.png"
  },

  {
    id: "chipShot",
    name: "Pallonetto",
    category: "shooting",
    normalIcon: "assets/playstyles/chip-shot-normal.png",
    plusIcon: "assets/playstyles/chip-shot-plus.png"
  },

  {
    id: "acrobatic",
    name: "Acrobata",
    category: "shooting",
    normalIcon: "assets/playstyles/acrobatic-normal.png",
    plusIcon: "assets/playstyles/acrobatic-plus.png"
  },

  {
    id: "gamechanger",
    name: "Funambolo",
    category: "shooting",
    normalIcon: "assets/playstyles/gamechanger-normal.png",
    plusIcon: "assets/playstyles/gamechanger-plus.png"
  },

  {
    id: "powerShot",
    name: "Tiro potente",
    category: "shooting",
    normalIcon: "assets/playstyles/power-shot-normal.png",
    plusIcon: "assets/playstyles/power-shot-plus.png"
  },

  {
    id: "precisionHeader",
    name: "Forte di testa",
    category: "shooting",
    normalIcon: "assets/playstyles/precision-header-normal.png",
    plusIcon: "assets/playstyles/precision-header-plus.png"
  },

  {
    id: "lowDriven",
    name: "Tiro rasoterra",
    category: "shooting",
    normalIcon: "assets/playstyles/low-driven-normal.png",
    plusIcon: "assets/playstyles/low-driven-plus.png"
  },

  {
  id: "inventive",
  name: "Fantasia",
  category: "passing",
  normalIcon: "assets/playstyles/inventive-normal.png",
  plusIcon: "assets/playstyles/inventive-plus.png"
},

{
  id: "incisivePass",
  name: "Passaggio incisivo",
  category: "passing",
  normalIcon: "assets/playstyles/incisive-pass-normal.png",
  plusIcon: "assets/playstyles/incisive-pass-plus.png"
},

{
  id: "pingedPass",
  name: "Passaggio calibrato",
  category: "passing",
  normalIcon: "assets/playstyles/pinged-pass-normal.png",
  plusIcon: "assets/playstyles/pinged-pass-plus.png"
},

{
  id: "longBallPass",
  name: "Passaggio lungo",
  category: "passing",
  normalIcon: "assets/playstyles/long-ball-pass-normal.png",
  plusIcon: "assets/playstyles/long-ball-pass-plus.png"
},

{
  id: "tikiTaka",
  name: "Tiki Taka",
  category: "passing",
  normalIcon: "assets/playstyles/tiki-taka-normal.png",
  plusIcon: "assets/playstyles/tiki-taka-plus.png"
},

{
  id: "whippedPass",
  name: "Passaggio teso",
  category: "passing",
  normalIcon: "assets/playstyles/whipped-pass-normal.png",
  plusIcon: "assets/playstyles/whipped-pass-plus.png"
},

{
  id: "jockey",
  name: "Affronta",
  category: "defending",
  normalIcon: "assets/playstyles/jockey-normal.png",
  plusIcon: "assets/playstyles/jockey-plus.png"
},

{
  id: "block",
  name: "Blocco",
  category: "defending",
  normalIcon: "assets/playstyles/block-normal.png",
  plusIcon: "assets/playstyles/block-plus.png"
},

{
  id: "intercept",
  name: "Intercetto",
  category: "defending",
  normalIcon: "assets/playstyles/intercept-normal.png",
  plusIcon: "assets/playstyles/intercept-plus.png"
},

{
  id: "anticipate",
  name: "Procione",
  category: "defending",
  normalIcon: "assets/playstyles/anticipate-normal.png",
  plusIcon: "assets/playstyles/anticipate-plus.png"
},

{
  id: "slideTackle",
  name: "Scivolata",
  category: "defending",
  normalIcon: "assets/playstyles/slide-tackle-normal.png",
  plusIcon: "assets/playstyles/slide-tackle-plus.png"
},

{
  id: "aerialFortress",
  name: "Forte di testa",
  category: "defending",
  normalIcon: "assets/playstyles/aerial-fortress-normal.png",
  plusIcon: "assets/playstyles/aerial-fortress-plus.png"
},

{
  id: "firstTouch",
  name: "Primo controllo",
  category: "ballControl",
  normalIcon: "assets/playstyles/first-touch-normal.png",
  plusIcon: "assets/playstyles/first-touch-plus.png"
},

{
  id: "pressProven",
  name: "A prova di pressing",
  category: "ballControl",
  normalIcon: "assets/playstyles/press-proven-normal.png",
  plusIcon: "assets/playstyles/press-proven-plus.png"
},

{
  id: "rapid",
  name: "Rapido",
  category: "ballControl",
  normalIcon: "assets/playstyles/rapid-normal.png",
  plusIcon: "assets/playstyles/rapid-plus.png"
},

{
  id: "technical",
  name: "Tecnico",
  category: "ballControl",
  normalIcon: "assets/playstyles/technical-normal.png",
  plusIcon: "assets/playstyles/technical-plus.png"
},

{
  id: "trickster",
  name: "Illusionista",
  category: "ballControl",
  normalIcon: "assets/playstyles/trickster-normal.png",
  plusIcon: "assets/playstyles/trickster-plus.png"
},

{
  id: "bruiser",
  name: "Mastino",
  category: "physical",
  normalIcon: "assets/playstyles/bruiser-normal.png",
  plusIcon: "assets/playstyles/bruiser-plus.png"
},

{
  id: "enforcer",
  name: "Solidità",
  category: "physical",
  normalIcon: "assets/playstyles/enforcer-normal.png",
  plusIcon: "assets/playstyles/enforcer-plus.png"
},

{
  id: "quickStep",
  name: "Passo veloce",
  category: "physical",
  normalIcon: "assets/playstyles/quick-step-normal.png",
  plusIcon: "assets/playstyles/quick-step-plus.png"
},

{
  id: "relentless",
  name: "Inesauribile",
  category: "physical",
  normalIcon: "assets/playstyles/relentless-normal.png",
  plusIcon: "assets/playstyles/relentless-plus.png"
},

];


/* =========================================================
   RICERCA PLAYSTYLE
   ========================================================= */

function mpGetPlayStyle(playStyleId) {
  return MP_PLAYSTYLES.find(
    playStyle => playStyle.id === playStyleId
  ) || null;
}


/* =========================================================
   SALVATAGGIO PLAYSTYLES
   ========================================================= */

function mpGetPsData() {
  let saved = {};

  try {
    saved = JSON.parse(
      localStorage.getItem(MP_PS_STORAGE_KEY) || "{}"
    );
  } catch (error) {
    saved = {};
  }

  /*
  Migrazione dei vecchi nomi:
  evita di perdere eventuali PlayStyle già selezionati.
*/

if (saved.trivela && !saved.gamechanger) {
  saved.gamechanger = saved.trivela;
}

if (saved.powerHeader && !saved.precisionHeader) {
  saved.precisionHeader = saved.powerHeader;
}

  const data = {};

  MP_PLAYSTYLES.forEach(playStyle => {
    const savedState = saved[playStyle.id];

    data[playStyle.id] =
      savedState === "normal" || savedState === "plus"
        ? savedState
        : "none";
  });

  return data;
}

/* =========================================================
   MATCHPULSE
   PLAYSTYLE SAVE + CLUB DIRECT SYNC V2
   ========================================================= */

function mpSavePsData(data) {

  /* =========================
     1. SALVATAGGIO LOCALE
     ========================= */

  localStorage.setItem(
    MP_PS_STORAGE_KEY,
    JSON.stringify(data)
  );


  /* =========================
     2. SYNC CLUB DIRETTO
     ========================= */

  setTimeout(
    () => {

      mpSyncPlayStylesDirectToClub(
        data
      );

    },
    20
  );

}

/* =========================================================
   MATCHPULSE
   CLUB PLAYSTYLE DIRECT SYNC V2

   Aggiorna ESCLUSIVAMENTE i PlayStyle
   del membro nel Club.

   Supporta:
   - tutti i PS normali
   - tutti i PS+
   - rimozioni
   - trasformazioni normale -> Plus
   ========================================================= */

async function mpSyncPlayStylesDirectToClub(
  sourceData = null
) {

  try {

    if (
      typeof matchpulseSupabase ===
        "undefined" ||
      !matchpulseSupabase
    ) {
      return null;
    }


    /* =====================================================
       UTENTE
       ===================================================== */

    let user =
      null;


    if (
      typeof mpEnsureClubAuth ===
        "function"
    ) {

      user =
        await mpEnsureClubAuth();

    } else {

      const {
        data
      } =
        await matchpulseSupabase
          .auth
          .getUser();


      user =
        data?.user ||
        null;

    }


    if (
      !user?.id
    ) {
      return null;
    }


    /* =====================================================
       CLUB ATTUALE
       ===================================================== */

    let club =
      null;


    if (
      typeof MP_CLUB_CURRENT !==
        "undefined" &&
      MP_CLUB_CURRENT?.club_id
    ) {

      club =
        MP_CLUB_CURRENT;

    }


    if (
      !club &&
      typeof mpGetMyClub ===
        "function"
    ) {

      club =
        await mpGetMyClub();

    }


    if (
      !club?.club_id
    ) {

      /*
        Non è dentro un Club:
        il PS resta comunque salvato
        normalmente in locale/cloud.
      */

      return null;

    }


    /* =====================================================
       DATI PLAYSTYLE

       Usiamo DIRETTAMENTE quelli appena
       salvati. Non mpClubGetPlayStylesData(),
       perché quella funzione può essere
       modificata dal sistema Promo.
       ===================================================== */

    const raw =

  typeof window
    .mpClubGetPlayStylesData ===
    "function"

    ? window
        .mpClubGetPlayStylesData()

    : (
        sourceData &&
        typeof sourceData ===
          "object"

          ? sourceData

          : typeof mpGetPsData ===
              "function"

            ? mpGetPsData()

            : {}
      );


    const playstyles =
      {};


    /*
      Ricostruiamo solamente stati validi.

      Questo evita qualsiasi dato sporco.
    */

    if (
      typeof MP_PLAYSTYLES !==
        "undefined" &&
      Array.isArray(
        MP_PLAYSTYLES
      )
    ) {

      MP_PLAYSTYLES.forEach(
        playStyle => {

          const state =
            raw[
              playStyle.id
            ];


          playstyles[
            playStyle.id
          ] =

            state === "normal" ||
            state === "plus"

              ? state

              : "none";

        }
      );

    }


    /* =====================================================
       UPDATE DIRETTO SUPABASE
       ===================================================== */

    const {
      data:
        updatedRows,
      error
    } =
      await matchpulseSupabase
        .from(
          "matchpulse_club_members"
        )
        .update({

          playstyles,

          last_seen_at:
            new Date()
              .toISOString()

        })
        .eq(
          "club_id",
          club.club_id
        )
        .eq(
          "user_id",
          user.id
        )
        .select(
          `
            user_id,
            playstyles,
            updated_at,
            last_seen_at
          `
        );


    if (
      error
    ) {
      throw error;
    }


    const updated =
      Array.isArray(
        updatedRows
      )
        ? updatedRows[0]
        : updatedRows;


    /* =====================================================
       DEBUG

       Qui vedremo chiaramente quanti
       normali e Plus sono arrivati
       DAVVERO sul server.
       ===================================================== */

    const normalCount =
      Object
        .values(
          updated?.playstyles ||
          {}
        )
        .filter(
          state =>
            state === "normal"
        )
        .length;


    const plusCount =
      Object
        .values(
          updated?.playstyles ||
          {}
        )
        .filter(
          state =>
            state === "plus"
        )
        .length;


    console.log(
      "CLUB PLAYSTYLE SERVER SYNC",
      {
        clubId:
          club.club_id,

        userId:
          user.id,

        normal:
          normalCount,

        plus:
          plusCount,

        playstyles:
          updated
            ?.playstyles ||
          {}
      }
    );


    return updated;


  } catch (
    error
  ) {

    console.error(
      "CLUB PLAYSTYLE DIRECT SYNC ERROR:",
      error
    );


    return null;

  }

}


window.mpSyncPlayStylesDirectToClub =
  mpSyncPlayStylesDirectToClub;


/* =========================================================
   SLOT SBLOCCATI DALL'OVR
   ========================================================= */

function mpNormalPsSlots(ovr) {
  return MP_PS_NORMAL_THRESHOLDS.filter(
    threshold => ovr >= threshold
  ).length;
}

function mpPlusPsSlots(ovr) {
  return MP_PS_PLUS_THRESHOLDS.filter(
    threshold => ovr >= threshold
  ).length;
}

function mpCurrentCardOvr() {
  return calculateOVR(getCardStats());
}


/* =========================================================
   PLAYSTYLES EQUIPAGGIATI
   ========================================================= */

function mpEquippedPlayStyles(kind, data = mpGetPsData()) {
  return MP_PLAYSTYLES.filter(
    playStyle => data[playStyle.id] === kind
  );
}

function mpCountOtherPlayStyles(data, playStyleId, kind) {
  return MP_PLAYSTYLES.filter(
    playStyle =>
      playStyle.id !== playStyleId &&
      data[playStyle.id] === kind
  ).length;
}


/* =========================================================
   SLOT VISIBILI
   ========================================================= */

function mpPsSlotRow(kind, data, ovr) {
  const isNormal = kind === "normal";

  const thresholds = isNormal
    ? MP_PS_NORMAL_THRESHOLDS
    : MP_PS_PLUS_THRESHOLDS;

  const unlockedSlots = isNormal
    ? mpNormalPsSlots(ovr)
    : mpPlusPsSlots(ovr);

  const equippedPlayStyles = mpEquippedPlayStyles(
    kind,
    data
  );

  return thresholds.map((threshold, index) => {
    const unlocked = index < unlockedSlots;
    const playStyle = equippedPlayStyles[index] || null;
    const equipped = unlocked && Boolean(playStyle);

    let slotContent = "";

    if (equipped) {
      const icon = isNormal
        ? playStyle.normalIcon
        : playStyle.plusIcon;

      slotContent = `
        <img
          src="${escapeHtml(icon)}"
          alt="${escapeHtml(playStyle.name)}"
        >
      `;
    } else if (unlocked) {
      slotContent = `
        <span class="ps-empty-slot"></span>
      `;
    } else {
      slotContent = `
        <b>${threshold}</b>
      `;
    }

    return `
      <div
        class="
          ps-slot
          ps-slot-${kind}
          ${unlocked ? "unlocked" : "locked"}
          ${equipped ? "equipped" : ""}
        "
      >
        ${slotContent}
      </div>
    `;
  }).join("");
}


/* =========================================================
   TESTO STATO
   ========================================================= */

function mpPsStateLabel(state) {
  if (state === "normal") {
    return "PS normale";
  }

  if (state === "plus") {
    return "PS+";
  }

  return "Non selezionato";
}


/* =========================================================
   SINGOLO ELEMENTO PLAYSTYLE
   ========================================================= */

function mpRenderPlayStyleItem(playStyle, data) {
  const state = data[playStyle.id] || "none";

  const displayedIcon =
    state === "plus"
      ? playStyle.plusIcon
      : playStyle.normalIcon;

  return `
    <button
      type="button"
      class="ps-item ps-state-${state}"
      onclick="mpOpenPsSelector('${playStyle.id}')"
    >
      <div class="ps-item-icon">
        <img
          src="${escapeHtml(displayedIcon)}"
          alt="${escapeHtml(playStyle.name)}"
        >
      </div>

      <strong>${escapeHtml(playStyle.name)}</strong>

      <small>
        ${mpPsStateLabel(state)}
      </small>
    </button>
  `;
}


/* =========================================================
   SINGOLA CATEGORIA
   ========================================================= */

function mpRenderPlayStyleCategory(category, data) {
  const playStyles = MP_PLAYSTYLES.filter(
    playStyle => playStyle.category === category.id
  );

  if (!playStyles.length) {
    return "";
  }

  return `
    <section class="ps-category-card">

      <div class="ps-category-header">
        <span>${escapeHtml(category.eyebrow)}</span>
        <h3>${escapeHtml(category.title)}</h3>
      </div>

      <div
        class="ps-category-scroll"
        id="ps-scroll-${category.id}"
      >
        ${playStyles.map(
          playStyle => mpRenderPlayStyleItem(
            playStyle,
            data
          )
        ).join("")}
      </div>

    </section>
  `;
}

function mpEnablePlayStyleDragScroll() {
  const scrollers = document.querySelectorAll(
    ".ps-category-scroll"
  );

  scrollers.forEach(scroller => {
    if (scroller.dataset.dragReady === "true") {
      return;
    }

    scroller.dataset.dragReady = "true";

    let isPressed = false;
    let isDragging = false;
    let suppressClick = false;

    let startX = 0;
    let initialScrollLeft = 0;

    scroller.addEventListener("pointerdown", event => {
      /*
        Lo scorrimento manuale serve soltanto al mouse.
        Su telefono lasciamo il comportamento nativo.
      */
      if (
        event.pointerType !== "mouse" ||
        event.button !== 0
      ) {
        return;
      }

      isPressed = true;
      isDragging = false;
      suppressClick = false;

      startX = event.clientX;
      initialScrollLeft = scroller.scrollLeft;
    });

    scroller.addEventListener("pointermove", event => {
      if (!isPressed) {
        return;
      }

      const distance = event.clientX - startX;

      /*
        Finché il mouse si muove poco, viene considerato
        un normale clic sul PlayStyle.
      */
      if (!isDragging && Math.abs(distance) < 7) {
        return;
      }

      isDragging = true;
      suppressClick = true;

      scroller.classList.add("is-dragging");

      scroller.scrollLeft =
        initialScrollLeft - distance;

      event.preventDefault();
    });

    function finishDrag() {
      if (!isPressed) {
        return;
      }

      isPressed = false;
      isDragging = false;

      scroller.classList.remove("is-dragging");

      /*
        Lascia suppressClick attivo fino all'eventuale click
        generato subito dopo il trascinamento.
      */
      setTimeout(() => {
        suppressClick = false;
      }, 0);
    }

    scroller.addEventListener("pointerup", finishDrag);
    scroller.addEventListener("pointercancel", finishDrag);
    scroller.addEventListener("pointerleave", finishDrag);

    scroller.addEventListener(
      "click",
      event => {
        /*
          Blocca il clic solamente quando hai davvero trascinato.
          Un normale clic o tap continua ad aprire il PlayStyle.
        */
        if (!suppressClick) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();

        suppressClick = false;
      },
      true
    );
  });
}


/* =========================================================
   PAGINA PLAYSTYLES
   ========================================================= */

function renderPlayStyles() {
  const ovr = mpCurrentCardOvr();
  const data = mpGetPsData();

  const normalEquipped = mpEquippedPlayStyles(
    "normal",
    data
  ).length;

  const plusEquipped = mpEquippedPlayStyles(
    "plus",
    data
  ).length;

  const normalSlots = mpNormalPsSlots(ovr);
  const plusSlots = mpPlusPsSlots(ovr);

  app.innerHTML = `
    <section class="section ps-page">

      <div class="ps-page-header">

        <button
          type="button"
          class="ghost-btn"
          onclick="setRoute('home')"
        >
          ← Home
        </button>

        <div class="ps-page-title">
          <span>GESTIONE GIOCATORE</span>
          <h2>PlayStyles</h2>
        </div>

        <div class="ps-page-ovr">
          <span>OVR</span>
          <strong>${ovr}</strong>
        </div>

      </div>


      <section class="ps-loadout-card">

        <div class="ps-loadout-group">

          <div class="ps-loadout-title">
            <span>
              PS NORMALI · ${normalEquipped}/${normalSlots}
            </span>
          </div>

          <div class="ps-slot-row ps-normal-row">
            ${mpPsSlotRow("normal", data, ovr)}
          </div>

        </div>


        <div class="ps-loadout-group">

          <div class="ps-loadout-title">
            <span>
              PLAYSTYLE+ · ${plusEquipped}/${plusSlots}
            </span>
          </div>

          <div class="ps-slot-row ps-plus-row">
            ${mpPsSlotRow("plus", data, ovr)}
          </div>

        </div>

      </section>


      ${MP_PS_CATEGORIES.map(
        category => mpRenderPlayStyleCategory(
          category,
          data
        )
      ).join("")}

    </section>
  `;

  requestAnimationFrame(() => {
    mpEnablePlayStyleDragScroll();
  });
}



/* =========================================================
   TESTO DISPONIBILITÀ SELETTORE
   ========================================================= */

function mpPsSelectionText(
  kind,
  currentState,
  ovr,
  otherEquipped
) {
  const isNormal = kind === "normal";

  const requiredOvr = isNormal ? 60 : 70;

  const availableSlots = isNormal
    ? mpNormalPsSlots(ovr)
    : mpPlusPsSlots(ovr);

  if (currentState === kind) {
    return "Selezionato";
  }

  if (ovr < requiredOvr) {
    return `Richiede ${requiredOvr} OVR`;
  }

  if (otherEquipped >= availableSlots) {
    return "Slot pieni";
  }

  return "Seleziona";
}


/* =========================================================
   MENU DI SELEZIONE GENERICO
   ========================================================= */

function mpOpenPsSelector(playStyleId) {
  mpClosePsSelector();

  const playStyle = mpGetPlayStyle(playStyleId);

  if (!playStyle) {
    toast("PlayStyle non trovato");
    return;
  }

  const data = mpGetPsData();
  const ovr = mpCurrentCardOvr();
  const currentState = data[playStyle.id] || "none";

  const normalSlots = mpNormalPsSlots(ovr);
  const plusSlots = mpPlusPsSlots(ovr);

  const otherNormalPs = mpCountOtherPlayStyles(
    data,
    playStyle.id,
    "normal"
  );

  const otherPlusPs = mpCountOtherPlayStyles(
    data,
    playStyle.id,
    "plus"
  );

  const normalAvailable =
    currentState === "normal" ||
    (
      normalSlots > 0 &&
      otherNormalPs < normalSlots
    );

  const plusAvailable =
    currentState === "plus" ||
    (
      plusSlots > 0 &&
      otherPlusPs < plusSlots
    );

  const category =
    MP_PS_CATEGORIES.find(
      item => item.id === playStyle.category
    );

  const categoryName = category
    ? category.title
    : "PLAYSTYLE";

  const normalText = mpPsSelectionText(
    "normal",
    currentState,
    ovr,
    otherNormalPs
  );

  const plusText = mpPsSelectionText(
    "plus",
    currentState,
    ovr,
    otherPlusPs
  );

  document.body.insertAdjacentHTML(
    "beforeend",
    `
      <div
        class="ps-selector-overlay"
        onclick="mpClosePsSelector()"
      >
        <div
          class="ps-selector-sheet"
          onclick="event.stopPropagation()"
        >
          <div class="ps-selector-handle"></div>

          <div class="ps-selector-title">

            <img
              src="${escapeHtml(playStyle.normalIcon)}"
              alt="${escapeHtml(playStyle.name)}"
            >

            <div>
              <span>${escapeHtml(categoryName)}</span>
              <h3>${escapeHtml(playStyle.name)}</h3>
            </div>

          </div>


          <div class="ps-selector-actions">

            <button
              type="button"
              class="
                ps-select-normal
                ${normalAvailable ? "" : "locked"}
                ${currentState === "normal" ? "selected" : ""}
              "
              onclick="
                mpSetPlayStyle(
                  '${playStyle.id}',
                  'normal'
                )
              "
            >
              <img
                src="${escapeHtml(playStyle.normalIcon)}"
                alt=""
              >

              <span>
                <strong>PS normale</strong>
                <small>${normalText}</small>
              </span>
            </button>


            <button
              type="button"
              class="
                ps-select-plus
                ${plusAvailable ? "" : "locked"}
                ${currentState === "plus" ? "selected" : ""}
              "
              onclick="
                mpSetPlayStyle(
                  '${playStyle.id}',
                  'plus'
                )
              "
            >
              <img
                src="${escapeHtml(playStyle.plusIcon)}"
                alt=""
              >

              <span>
                <strong>PlayStyle+</strong>
                <small>${plusText}</small>
              </span>
            </button>


            <button
              type="button"
              class="ps-select-remove"
              onclick="
                mpSetPlayStyle(
                  '${playStyle.id}',
                  'none'
                )
              "
            >
              Rimuovi PS
            </button>

          </div>
        </div>
      </div>
    `
  );
}

function mpClosePsSelector() {
  const overlay = document.querySelector(
    ".ps-selector-overlay"
  );

  if (overlay) {
    overlay.remove();
  }
}


/* =========================================================
   SELEZIONE GENERICA PLAYSTYLE
   ========================================================= */

function mpSetPlayStyle(playStyleId, nextState) {
  const validStates = [
    "none",
    "normal",
    "plus"
  ];

  if (!validStates.includes(nextState)) {
    return;
  }

  const playStyle = mpGetPlayStyle(playStyleId);

  if (!playStyle) {
    toast("PlayStyle non trovato");
    return;
  }

  const data = mpGetPsData();
  const ovr = mpCurrentCardOvr();
  const currentState = data[playStyle.id] || "none";

  if (currentState === nextState) {
    mpClosePsSelector();
    toast(`${playStyle.name} è già selezionato`);
    return;
  }

  if (nextState === "normal") {
    const availableSlots = mpNormalPsSlots(ovr);

    const otherNormalPs = mpCountOtherPlayStyles(
      data,
      playStyle.id,
      "normal"
    );

    if (availableSlots === 0) {
      toast(
        "Il primo PS normale si sblocca a 60 OVR"
      );
      return;
    }

    if (otherNormalPs >= availableSlots) {
      toast(
        "Non hai altri slot PS normali disponibili"
      );
      return;
    }
  }

  if (nextState === "plus") {
    const availableSlots = mpPlusPsSlots(ovr);

    const otherPlusPs = mpCountOtherPlayStyles(
      data,
      playStyle.id,
      "plus"
    );

    if (availableSlots === 0) {
      toast(
        "Il primo PS+ si sblocca a 70 OVR"
      );
      return;
    }

    if (otherPlusPs >= availableSlots) {
      toast(
        "Non hai altri slot PS+ disponibili"
      );
      return;
    }
  }

  data[playStyle.id] = nextState;

  mpSavePsData(data);
  mpClosePsSelector();
  renderPlayStyles();

  if (nextState === "normal") {
    toast(`${playStyle.name} selezionato`);
  } else if (nextState === "plus") {
    toast(`${playStyle.name} trasformato in PS+`);
  } else {
    toast(`${playStyle.name} rimosso`);
  }
}


/* =========================================================
   PS+ MOSTRATI SULLA CARTA
   Sovrascrive la vecchia funzione dedicata solo al Tiro a giro.
   ========================================================= */

mpGetCardPlusIcons = function () {
  const data = mpGetPsData();

  return MP_PLAYSTYLES
    .filter(
      playStyle => data[playStyle.id] === "plus"
    )
    .slice(0, 3)
    .map(playStyle => ({
      name: `${playStyle.name}+`,
      src: playStyle.plusIcon
    }));
};


/* =========================================================
   AGGIUNGE PLAYSTYLES ALLA HOME
   ========================================================= */

const mpOriginalRenderHomeForPs = renderHome;

renderHome = function () {
  mpOriginalRenderHomeForPs();

  const actionGrid = document.querySelector(
    ".home-action-grid"
  );

  if (!actionGrid) {
    return;
  }

  actionGrid.insertAdjacentHTML(
    "beforeend",
    `
      <button
        type="button"
        class="home-action-tile orange ps-home-tile"
        onclick="setRoute('playstyles')"
      >
        <div class="action-icon">◇</div>

        <div class="action-text">
          <strong>PLAYSTYLES</strong>
          <span>GESTISCI PS</span>
        </div>
      </button>
    `
  );
};


/* =========================================================
   AGGIUNGE LA ROUTE PLAYSTYLES
   ========================================================= */

const mpOriginalRenderForPs = render;

render = function () {
  if (route === "playstyles") {
    renderPlayStyles();
    return;
  }

  mpOriginalRenderForPs();
};


/* =========================================================
   FUNZIONI DISPONIBILI NEGLI ONCLICK HTML
   ========================================================= */

window.renderPlayStyles = renderPlayStyles;
window.mpOpenPsSelector = mpOpenPsSelector;
window.mpClosePsSelector = mpClosePsSelector;
window.mpSetPlayStyle = mpSetPlayStyle;


/* aggiorna subito la Home dopo il caricamento */

if (route === "home") {
  render();
}

setTimeout(() => {
  mpSyncTopProfileButton();
}, 0);

/* =========================================================
   MATCHPULSE
   CONSIGLI PLAYSTYLE + SCORRIMENTO FLUIDO
   ========================================================= */

const MP_PS_REC_IGNORED_KEY =
  "matchpulse_ps_recommendations_ignored_v1";

const MP_PS_RECENT_MATCH_LIMIT = 8;
const MP_PS_RECOMMENDATION_LIMIT = 4;


/* =========================================================
   REGOLE DEI PLAYSTYLE

   weights:
   caratteristiche che rendono il PS consigliabile.

   goalWeight:
   importanza dei gol per quel PS.

   assistWeight:
   importanza degli assist per quel PS.

   preferredRoles:
   ruoli con maggiore affinità.
   ========================================================= */

const MP_PS_RECOMMENDATION_RULES = {

  /* TIRO */

  finesseShot: {
    weights: {
      sho: 1.25,
      dri: 0.25
    },
    goalWeight: 1.00,
    assistWeight: 0.05,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC"
    ]
  },

  deadBall: {
    weights: {
      sho: 0.85,
      pas: 0.45
    },
    goalWeight: 0.40,
    assistWeight: 0.15,
    preferredRoles: [
      "ATT",
      "COC",
      "CC"
    ],
    confidence: 0.88
  },

  chipShot: {
    weights: {
      sho: 1.00,
      dri: 0.35
    },
    goalWeight: 0.75,
    assistWeight: 0.05,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC"
    ]
  },

  acrobatic: {
    weights: {
      sho: 0.90,
      phy: 0.45
    },
    goalWeight: 0.70,
    assistWeight: 0.00,
    preferredRoles: [
      "ATT"
    ]
  },

  gamechanger: {
    weights: {
      sho: 0.85,
      dri: 0.65
    },
    goalWeight: 0.70,
    assistWeight: 0.10,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC"
    ]
  },

  powerShot: {
    weights: {
      sho: 1.30,
      phy: 0.30
    },
    goalWeight: 1.10,
    assistWeight: 0.00,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC",
      "CC"
    ]
  },

  precisionHeader: {
    weights: {
      sho: 0.75,
      phy: 0.75
    },
    goalWeight: 0.75,
    assistWeight: 0.00,
    preferredRoles: [
      "ATT",
      "DC"
    ],
    confidence: 0.90
  },

  lowDriven: {
    weights: {
      sho: 1.30,
      dri: 0.15
    },
    goalWeight: 1.15,
    assistWeight: 0.00,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC"
    ]
  },


  /* PASSAGGIO */

  inventive: {
    weights: {
      pas: 1.20,
      dri: 0.55
    },
    goalWeight: 0.00,
    assistWeight: 1.05,
    preferredRoles: [
      "COC",
      "CC",
      "ALA"
    ]
  },

  incisivePass: {
    weights: {
      pas: 1.40,
      dri: 0.20
    },
    goalWeight: 0.00,
    assistWeight: 1.20,
    preferredRoles: [
      "COC",
      "CC",
      "CDC",
      "DC"
    ]
  },

  pingedPass: {
    weights: {
      pas: 1.25,
      phy: 0.15
    },
    goalWeight: 0.00,
    assistWeight: 0.75,
    preferredRoles: [
      "CC",
      "CDC",
      "DC",
      "TERZINO"
    ]
  },

  longBallPass: {
    weights: {
      pas: 1.25,
      def: 0.25
    },
    goalWeight: 0.00,
    assistWeight: 0.90,
    preferredRoles: [
      "CDC",
      "DC",
      "TERZINO"
    ]
  },

  tikiTaka: {
    weights: {
      pas: 1.05,
      dri: 0.55
    },
    goalWeight: 0.00,
    assistWeight: 0.90,
    preferredRoles: [
      "COC",
      "CC",
      "CDC",
      "ALA"
    ]
  },

  whippedPass: {
    weights: {
      pas: 1.05,
      pac: 0.35
    },
    goalWeight: 0.00,
    assistWeight: 0.75,
    preferredRoles: [
      "ALA",
      "TERZINO"
    ],
    confidence: 0.90
  },


  /* DIFESA */

  jockey: {
    weights: {
      def: 1.10,
      pac: 0.55
    },
    goalWeight: 0.00,
    assistWeight: 0.00,
    preferredRoles: [
      "CDC",
      "DC",
      "TERZINO"
    ]
  },

  block: {
    weights: {
      def: 1.30,
      phy: 0.25
    },
    goalWeight: 0.00,
    assistWeight: 0.00,
    preferredRoles: [
      "DC",
      "CDC"
    ]
  },

  intercept: {
    weights: {
      def: 1.30,
      pas: 0.25
    },
    goalWeight: 0.00,
    assistWeight: 0.10,
    preferredRoles: [
      "CDC",
      "DC",
      "CC"
    ]
  },

  anticipate: {
    weights: {
      def: 1.25,
      pac: 0.35
    },
    goalWeight: 0.00,
    assistWeight: 0.00,
    preferredRoles: [
      "DC",
      "CDC",
      "TERZINO"
    ]
  },

  slideTackle: {
    weights: {
      def: 1.00,
      phy: 0.45
    },
    goalWeight: 0.00,
    assistWeight: 0.00,
    preferredRoles: [
      "DC",
      "CDC",
      "TERZINO"
    ],
    confidence: 0.88
  },


  /* CONTROLLO PALLA */

  firstTouch: {
    weights: {
      dri: 1.20,
      pas: 0.30
    },
    goalWeight: 0.10,
    assistWeight: 0.25,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC",
      "CC"
    ]
  },

  pressProven: {
    weights: {
      dri: 0.90,
      phy: 0.85
    },
    goalWeight: 0.10,
    assistWeight: 0.10,
    preferredRoles: [
      "ATT",
      "COC",
      "CC",
      "CDC"
    ]
  },

  rapid: {
    weights: {
      pac: 1.05,
      dri: 0.85
    },
    goalWeight: 0.20,
    assistWeight: 0.15,
    preferredRoles: [
      "ATT",
      "ALA",
      "COC"
    ]
  },

  technical: {
    weights: {
      dri: 1.35,
      pas: 0.25
    },
    goalWeight: 0.10,
    assistWeight: 0.20,
    preferredRoles: [
      "ALA",
      "COC",
      "CC",
      "ATT"
    ]
  },

  trickster: {
    weights: {
      dri: 1.55
    },
    goalWeight: 0.10,
    assistWeight: 0.10,
    preferredRoles: [
      "ALA",
      "COC",
      "ATT"
    ]
  },


  /* FISICO */

  bruiser: {
    weights: {
      phy: 1.15,
      def: 0.65
    },
    goalWeight: 0.05,
    assistWeight: 0.00,
    preferredRoles: [
      "DC",
      "CDC",
      "ATT"
    ]
  },

  enforcer: {
    weights: {
      phy: 1.25,
      def: 0.55
    },
    goalWeight: 0.00,
    assistWeight: 0.00,
    preferredRoles: [
      "DC",
      "CDC",
      "CC"
    ]
  },

  quickStep: {
    weights: {
      pac: 1.35,
      dri: 0.30
    },
    goalWeight: 0.20,
    assistWeight: 0.10,
    preferredRoles: [
      "ATT",
      "ALA",
      "TERZINO"
    ]
  },

  relentless: {
    weights: {
      phy: 0.95,
      pac: 0.85
    },
    goalWeight: 0.05,
    assistWeight: 0.05,
    preferredRoles: [
      "ALA",
      "CC",
      "CDC",
      "TERZINO"
    ]
  }
};


/* =========================================================
   STRUMENTI GENERALI
   ========================================================= */

function mpPsRecNumber(value, fallback = 0) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return fallback;
  }

  const number = Number(
    String(value).replace(",", ".")
  );

  return Number.isFinite(number)
    ? number
    : fallback;
}


function mpPsRecClamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}


function mpPsRecFeatureLabel(key) {
  const labels = {
    pac: "velocità",
    sho: "finalizzazione",
    pas: "passaggi e visione",
    dri: "dribbling e controllo",
    def: "difesa e posizionamento",
    phy: "fisico e protezione palla"
  };

  return labels[key] || "prestazioni";
}


function mpPsRecFeatureValue(match, key) {
  const aliases = {
    pac: [
      "selfPac",
      "performancePac",
      "pacRating"
    ],

    sho: [
      "selfSho",
      "performanceSho",
      "shoRating"
    ],

    pas: [
      "selfPas",
      "performancePas",
      "pasRating"
    ],

    dri: [
      "selfDri",
      "performanceDri",
      "driRating"
    ],

    def: [
      "selfDef",
      "performanceDef",
      "defRating"
    ],

    phy: [
      "selfPhy",
      "performancePhy",
      "phyRating"
    ]
  };

  const possibleKeys = aliases[key] || [];

  for (const possibleKey of possibleKeys) {
    if (
      match[possibleKey] !== undefined &&
      match[possibleKey] !== null &&
      match[possibleKey] !== ""
    ) {
      const value = mpPsRecNumber(
        match[possibleKey],
        0
      );

      if (value >= 1 && value <= 10) {
        return value;
      }
    }
  }

  return null;
}


function mpPsRecHasSelfRatings(match) {
  const keys = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];

  const completed = keys.filter(key => {
    return mpPsRecFeatureValue(
      match,
      key
    ) !== null;
  });

  return completed.length >= 4;
}


function mpPsRecMatchTime(match) {
  if (match.createdAt) {
    const createdTime = new Date(
      match.createdAt
    ).getTime();

    if (Number.isFinite(createdTime)) {
      return createdTime;
    }
  }

  if (match.date) {
    const dateTime = new Date(
      `${match.date}T12:00:00`
    ).getTime();

    if (Number.isFinite(dateTime)) {
      return dateTime;
    }
  }

  return 0;
}


function mpPsRecQualityMultiplier(rating) {
  const value = mpPsRecNumber(
    rating,
    6
  );

  if (value < 5.5) return 0.52;
  if (value < 6.0) return 0.65;
  if (value < 6.5) return 0.78;
  if (value < 7.5) return 0.91;
  if (value < 8.5) return 1.02;
  if (value < 9.5) return 1.09;

  return 1.14;
}


/*
  Gol e assist hanno rendimento decrescente.

  1 evento: importante
  2-3 eventi: molto importanti
  Dal quarto in poi: incremento ridotto
*/

function mpPsRecDiminishingCount(count) {
  const value = Math.max(
    0,
    Math.floor(
      mpPsRecNumber(count, 0)
    )
  );

  if (value === 0) return 0;
  if (value === 1) return 0.65;
  if (value === 2) return 1.00;
  if (value === 3) return 1.25;

  return Math.min(
    1.75,
    1.25 + (value - 3) * 0.12
  );
}


function mpPsRecGoalRoleMultiplier(role) {
  const value = String(
    role || ""
  ).toUpperCase();

  const multipliers = {
    ATT: 1.00,
    ALA: 1.00,
    COC: 0.95,
    CC: 1.05,
    CDC: 1.15,
    DC: 1.25,
    TERZINO: 1.15
  };

  return multipliers[value] || 1;
}


function mpPsRecAssistRoleMultiplier(role) {
  const value = String(
    role || ""
  ).toUpperCase();

  const multipliers = {
    ATT: 0.90,
    ALA: 1.00,
    COC: 1.00,
    CC: 1.10,
    CDC: 1.15,
    DC: 1.25,
    TERZINO: 1.15
  };

  return multipliers[value] || 1;
}


/* =========================================================
   AFFINITÀ TRA RUOLO E CATEGORIA
   ========================================================= */

function mpPsRecRoleCategoryFactor(
  role,
  category
) {
  const value = String(
    role || ""
  ).toUpperCase();

  const tables = {

    shooting: {
      ATT: 1.25,
      ALA: 1.17,
      COC: 1.10,
      CC: 0.90,
      CDC: 0.68,
      DC: 0.58,
      TERZINO: 0.72
    },

    passing: {
      ATT: 0.86,
      ALA: 1.00,
      COC: 1.23,
      CC: 1.22,
      CDC: 1.16,
      DC: 1.12,
      TERZINO: 1.08
    },

    defending: {
      ATT: 0.52,
      ALA: 0.70,
      COC: 0.66,
      CC: 0.95,
      CDC: 1.22,
      DC: 1.27,
      TERZINO: 1.18
    },

    ballControl: {
      ATT: 1.07,
      ALA: 1.23,
      COC: 1.22,
      CC: 1.08,
      CDC: 0.82,
      DC: 0.72,
      TERZINO: 0.92
    },

    physical: {
      ATT: 1.05,
      ALA: 0.90,
      COC: 0.82,
      CC: 1.00,
      CDC: 1.17,
      DC: 1.22,
      TERZINO: 1.08
    }
  };

  const table = tables[category];

  if (!table) {
    return 1;
  }

  return table[value] || 1;
}


/* =========================================================
   PUNTEGGIO DI UN PS PER UNA PARTITA
   ========================================================= */

function mpPsRecScoreSingleMatch(
  playStyle,
  rule,
  match,
  profileRole
) {
  const featureEntries = Object.entries(
    rule.weights || {}
  );

  let weightedValue = 0;
  let totalWeight = 0;

  const contributions = [];

  featureEntries.forEach(
    ([feature, weight]) => {
      const value = mpPsRecFeatureValue(
        match,
        feature
      );

      if (value === null) {
        return;
      }

      weightedValue += value * weight;
      totalWeight += weight;

      contributions.push({
        feature,
        value,
        contribution: value * weight
      });
    }
  );

  if (totalWeight <= 0) {
    return null;
  }

  const featureAverage =
    weightedValue / totalWeight;

  const quality =
    mpPsRecQualityMultiplier(
      match.rating
    );

  const matchRole = String(
    match.role || profileRole || "CC"
  ).toUpperCase();

  const cardRole = String(
    profileRole || "CC"
  ).toUpperCase();

  const matchRoleFactor =
    mpPsRecRoleCategoryFactor(
      matchRole,
      playStyle.category
    );

  const cardRoleFactor =
    mpPsRecRoleCategoryFactor(
      cardRole,
      playStyle.category
    );

  /*
    Il ruolo della partita pesa il 75%.
    Il ruolo principale della carta pesa il 25%.
  */

  const blendedRoleFactor =
    matchRoleFactor * 0.75 +
    cardRoleFactor * 0.25;

  /*
    Evitiamo che il ruolo cancelli completamente
    una grande autovalutazione.
  */

  const roleMultiplier =
    0.72 +
    blendedRoleFactor * 0.28;

  const preferredRoleMultiplier =
    Array.isArray(rule.preferredRoles) &&
    rule.preferredRoles.includes(matchRole)
      ? 1.055
      : 1;

  const goals =
    mpPsRecNumber(match.goals, 0);

  const assists =
    mpPsRecNumber(match.assists, 0);

  const goalBonus =
    mpPsRecDiminishingCount(goals) *
    (rule.goalWeight || 0) *
    mpPsRecGoalRoleMultiplier(matchRole);

  const assistBonus =
    mpPsRecDiminishingCount(assists) *
    (rule.assistWeight || 0) *
    mpPsRecAssistRoleMultiplier(matchRole);

  const confidence =
    rule.confidence || 1;

  const score =
    (
      featureAverage *
      quality *
      roleMultiplier *
      preferredRoleMultiplier
    ) * confidence +
    goalBonus +
    assistBonus;

  contributions.sort(
    (a, b) =>
      b.contribution -
      a.contribution
  );

  return {
    score,
    featureAverage,
    dominantFeature:
      contributions[0]?.feature ||
      "pac",

    dominantValue:
      contributions[0]?.value ||
      featureAverage,

    goals,
    assists,
    matchRole
  };
}


/* =========================================================
   PLAYSTYLE IGNORATI
   ========================================================= */

function mpGetIgnoredPsRecommendations() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(
        MP_PS_REC_IGNORED_KEY
      ) || "[]"
    );

    return Array.isArray(saved)
      ? saved
      : [];
  } catch {
    return [];
  }
}


function mpSaveIgnoredPsRecommendations(ids) {
  localStorage.setItem(
    MP_PS_REC_IGNORED_KEY,
    JSON.stringify(
      [...new Set(ids)]
    )
  );
}


function mpIgnorePsRecommendation(
  playStyleId
) {
  const ignored =
    mpGetIgnoredPsRecommendations();

  if (!ignored.includes(playStyleId)) {
    ignored.push(playStyleId);
  }

  mpSaveIgnoredPsRecommendations(
    ignored
  );

  toast("Consiglio ignorato");

  if (route === "playstyles") {
    renderPlayStyles();
  } else if (route === "detail") {
    renderDetail();
  }
}


function mpRestorePsRecommendations() {
  localStorage.removeItem(
    MP_PS_REC_IGNORED_KEY
  );

  toast("Consigli ripristinati");

  if (route === "playstyles") {
    renderPlayStyles();
  } else if (route === "detail") {
    renderDetail();
  }
}


/* =========================================================
   COSTRUZIONE DEI CONSIGLI
   ========================================================= */

function mpBuildPsRecommendations(
  matches,
  options = {}
) {
  const limit =
    options.limit ||
    MP_PS_RECOMMENDATION_LIMIT;

  const mode =
    options.mode ||
    "profile";

  const profile =
    getPlayerProfile();

  const data =
    mpGetPsData();

  const ignored =
    mpGetIgnoredPsRecommendations();

  const sortedMatches = [
    ...(Array.isArray(matches)
      ? matches
      : [])
  ]
    .filter(mpPsRecHasSelfRatings)
    .sort(
      (a, b) =>
        mpPsRecMatchTime(b) -
        mpPsRecMatchTime(a)
    )
    .slice(
      0,
      mode === "latest"
        ? 1
        : MP_PS_RECENT_MATCH_LIMIT
    );

  if (!sortedMatches.length) {
    return [];
  }

  const recommendations =
    MP_PLAYSTYLES
      .map(playStyle => {
        const rule =
          MP_PS_RECOMMENDATION_RULES[
            playStyle.id
          ];

        if (!rule) {
          return null;
        }

        /*
          Se il PS è già normale o Plus,
          non può essere consigliato.
        */

        const currentState =
          data[playStyle.id] ||
          "none";

        if (
          currentState === "normal" ||
          currentState === "plus"
        ) {
          return null;
        }

        if (
          ignored.includes(
            playStyle.id
          )
        ) {
          return null;
        }

        let totalScore = 0;
        let totalRecencyWeight = 0;
        let strongMatches = 0;

        const featureTotals = {};
        const featureWeights = {};

        let totalGoals = 0;
        let totalAssists = 0;

        sortedMatches.forEach(
          (match, index) => {
            const result =
              mpPsRecScoreSingleMatch(
                playStyle,
                rule,
                match,
                profile.role
              );

            if (!result) {
              return;
            }

            /*
              Le partite recenti contano
              maggiormente.
            */

            const recencyWeight =
              Math.pow(
                0.86,
                index
              );

            totalScore +=
              result.score *
              recencyWeight;

            totalRecencyWeight +=
              recencyWeight;

            if (result.score >= 7.6) {
              strongMatches += 1;
            }

            totalGoals +=
              result.goals;

            totalAssists +=
              result.assists;

            Object.keys(
              rule.weights
            ).forEach(feature => {
              const value =
                mpPsRecFeatureValue(
                  match,
                  feature
                );

              if (value === null) {
                return;
              }

              featureTotals[feature] =
                (
                  featureTotals[
                    feature
                  ] || 0
                ) +
                value *
                recencyWeight;

              featureWeights[feature] =
                (
                  featureWeights[
                    feature
                  ] || 0
                ) +
                recencyWeight;
            });
          }
        );

        if (totalRecencyWeight <= 0) {
          return null;
        }

        let finalScore =
          totalScore /
          totalRecencyWeight;

        /*
          Piccolo bonus continuità:
          non domina il risultato.
        */

        finalScore += Math.min(
          0.35,
          strongMatches * 0.08
        );

        const dominantFeatures =
          Object.keys(featureTotals)
            .map(feature => ({
              feature,

              average:
                featureTotals[feature] /
                Math.max(
                  0.01,
                  featureWeights[feature]
                ),

              importance:
                (
                  featureTotals[feature] /
                  Math.max(
                    0.01,
                    featureWeights[feature]
                  )
                ) *
                (
                  rule.weights[
                    feature
                  ] || 1
                )
            }))
            .sort(
              (a, b) =>
                b.importance -
                a.importance
            );

        const dominant =
          dominantFeatures[0];

        const dominantLabel =
          mpPsRecFeatureLabel(
            dominant?.feature
          );

        const dominantValue =
          dominant
            ? dominant.average
            : 6;

        const latestMatch =
          sortedMatches[0];

        let reason;

        if (mode === "latest") {
          reason =
            `Prestazione da ${String(
              latestMatch.role ||
              profile.role ||
              "CC"
            ).toUpperCase()}: ` +
            `${dominantLabel} ` +
            `${dominantValue.toFixed(1)}/10.`;
        } else {
          reason =
            `${dominantLabel} media ` +
            `${dominantValue.toFixed(1)}/10 ` +
            `nelle ultime ` +
            `${sortedMatches.length} ` +
            `${sortedMatches.length === 1
              ? "partita"
              : "partite"}.`;
        }

        if (
          (rule.goalWeight || 0) >= 0.7 &&
          totalGoals > 0
        ) {
          reason +=
            ` ${totalGoals} ` +
            `${totalGoals === 1
              ? "gol"
              : "gol"} recente.`;
        } else if (
          (rule.assistWeight || 0) >= 0.7 &&
          totalAssists > 0
        ) {
          reason +=
            ` ${totalAssists} ` +
            `${totalAssists === 1
              ? "assist"
              : "assist"} recente.`;
        }

        return {
          id: playStyle.id,
          playStyle,
          category:
            playStyle.category,

          score:
            Number(
              finalScore.toFixed(3)
            ),

          reason
        };
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.score -
          a.score
      );

  /*
    Massimo due consigli della
    stessa categoria.
  */

  const selected = [];
  const categoryCounts = {};

  for (
    const recommendation
    of recommendations
  ) {
    const category =
      recommendation.category;

    const currentCount =
      categoryCounts[category] ||
      0;

    if (currentCount >= 2) {
      continue;
    }

    selected.push(
      recommendation
    );

    categoryCounts[category] =
      currentCount + 1;

    if (selected.length >= limit) {
      break;
    }
  }

  return selected;
}


/* =========================================================
   HTML DEI CONSIGLI
   ========================================================= */

function mpRenderPsRecommendationItem(
  recommendation
) {
  const playStyle =
    recommendation.playStyle;

  return `
    <article class="ps-recommendation-item">

      <div class="ps-recommendation-top">

        <div class="ps-recommendation-icon">
          <img
            src="${escapeHtml(
              playStyle.normalIcon
            )}"
            alt="${escapeHtml(
              playStyle.name
            )}"
          >
        </div>

        <div>
          <span>CONSIGLIATO</span>

          <strong>
            ${escapeHtml(
              playStyle.name
            )}
          </strong>
        </div>

      </div>

      <p>
        ${escapeHtml(
          recommendation.reason
        )}
      </p>

      <div class="ps-recommendation-actions">

        <button
          type="button"
          class="ps-recommendation-open"
          onclick="
            mpOpenPsSelector(
              '${escapeHtml(
                playStyle.id
              )}'
            )
          "
        >
          Visualizza
        </button>

        <button
          type="button"
          class="ps-recommendation-ignore"
          onclick="
            mpIgnorePsRecommendation(
              '${escapeHtml(
                playStyle.id
              )}'
            )
          "
        >
          Ignora
        </button>

      </div>

    </article>
  `;
}


function mpRenderProfilePsRecommendations() {
  const matches = getMatches();

  const recommendations =
    mpBuildPsRecommendations(
      matches,
      {
        mode: "profile",
        limit: 4
      }
    );

  const hasRatedMatches =
    matches.some(
      mpPsRecHasSelfRatings
    );

  return `
    <section class="ps-recommendations-card">

      <div class="ps-recommendations-header">

        <div>
          <span>ANALISI PRESTAZIONI</span>
          <h3>Consigliati per te</h3>
        </div>

        <strong>✦</strong>

      </div>

      <p class="ps-recommendations-description">
        Suggerimenti basati sulle tue partite
        recenti. La scelta finale rimane sempre tua.
      </p>

      ${
        recommendations.length
          ? `
            <div class="ps-recommendations-scroll">
              ${recommendations
                .map(
                  mpRenderPsRecommendationItem
                )
                .join("")}
            </div>
          `
          : `
            <div class="ps-recommendations-empty">

              <strong>
                ${
                  hasRatedMatches
                    ? "Nessun nuovo consiglio disponibile"
                    : "Servono nuove autovalutazioni"
                }
              </strong>

              <p>
                ${
                  hasRatedMatches
                    ? "I PlayStyle più adatti potrebbero essere già equipaggiati o ignorati."
                    : "Salva almeno una partita con le sei valutazioni della prestazione."
                }
              </p>

            </div>
          `
      }

      ${
        mpGetIgnoredPsRecommendations()
          .length
          ? `
            <button
              type="button"
              class="ps-restore-recommendations"
              onclick="
                mpRestorePsRecommendations()
              "
            >
              Ripristina consigli ignorati
            </button>
          `
          : ""
      }

    </section>
  `;
}


function mpRenderLatestMatchPsRecommendations(
  match
) {
  if (
    !match ||
    !mpPsRecHasSelfRatings(match)
  ) {
    return "";
  }

  const recommendations =
    mpBuildPsRecommendations(
      [match],
      {
        mode: "latest",
        limit: 3
      }
    );

  if (!recommendations.length) {
    return `
      <div class="card ps-match-recommendations">

        <div class="ps-match-rec-header">
          <div>
            <span>ANALISI PLAYSTYLE</span>
            <h3>Consigli della partita</h3>
          </div>

          <strong>✦</strong>
        </div>

        <p class="ps-match-rec-empty">
          Nessun nuovo PlayStyle consigliato:
          quelli più adatti potrebbero essere
          già equipaggiati o ignorati.
        </p>

      </div>
    `;
  }

  return `
    <div class="card ps-match-recommendations">

      <div class="ps-match-rec-header">

        <div>
          <span>ANALISI PLAYSTYLE</span>
          <h3>Consigli della partita</h3>
        </div>

        <strong>✦</strong>

      </div>

      <p class="ps-match-rec-intro">
        Questi consigli non vengono applicati
        automaticamente alla carta.
      </p>

      <div class="ps-match-rec-list">

        ${recommendations
          .map(recommendation => `
            <button
              type="button"
              class="ps-match-rec-item"
              onclick="
                mpOpenPsSelector(
                  '${escapeHtml(
                    recommendation.id
                  )}'
                )
              "
            >

              <img
                src="${escapeHtml(
                  recommendation.playStyle
                    .normalIcon
                )}"
                alt=""
              >

              <span>
                <strong>
                  ${escapeHtml(
                    recommendation.playStyle
                      .name
                  )}
                </strong>

                <small>
                  ${escapeHtml(
                    recommendation.reason
                  )}
                </small>
              </span>

              <b>›</b>

            </button>
          `)
          .join("")}

      </div>

    </div>
  `;
}


/* =========================================================
   SCORRIMENTO PLAYSTYLE MOLTO PIÙ FLUIDO
   ========================================================= */

function mpEnablePlayStyleSmoothScroll() {
  const scrollers =
    document.querySelectorAll(
      [
        ".ps-category-scroll",
        ".ps-recommendations-scroll"
      ].join(",")
    );

  scrollers.forEach(scroller => {
    if (
      scroller.dataset
        .mpSmoothScrollReady ===
      "true"
    ) {
      return;
    }

    scroller.dataset
      .mpSmoothScrollReady =
      "true";

    let pointerActive = false;
    let pointerId = null;

    let dragging = false;
    let blockClick = false;

    let startX = 0;
    let lastX = 0;
    let lastMoveTime = 0;

    let velocity = 0;
    let momentumFrame = 0;

    let wheelFrame = 0;
    let wheelTarget =
      scroller.scrollLeft;


    function maxScrollLeft() {
      return Math.max(
        0,
        scroller.scrollWidth -
        scroller.clientWidth
      );
    }


    function stopMomentum() {
      if (momentumFrame) {
        cancelAnimationFrame(
          momentumFrame
        );

        momentumFrame = 0;
      }

      velocity = 0;
    }


    function stopWheelAnimation() {
      if (wheelFrame) {
        cancelAnimationFrame(
          wheelFrame
        );

        wheelFrame = 0;
      }
    }


    function startMomentum() {
      stopMomentum();

      if (Math.abs(velocity) < 0.02) {
        return;
      }

      let previousTime =
        performance.now();

      function momentumStep(now) {
        const deltaTime = Math.min(
          32,
          now - previousTime
        );

        previousTime = now;

        const previousScroll =
          scroller.scrollLeft;

        scroller.scrollLeft +=
          velocity *
          deltaTime;

        const maximum =
          maxScrollLeft();

        if (
          scroller.scrollLeft <= 0 ||
          scroller.scrollLeft >= maximum ||
          scroller.scrollLeft ===
            previousScroll
        ) {
          stopMomentum();
          return;
        }

        velocity *= Math.pow(
          0.925,
          deltaTime / 16.67
        );

        if (Math.abs(velocity) < 0.018) {
          stopMomentum();
          return;
        }

        momentumFrame =
          requestAnimationFrame(
            momentumStep
          );
      }

      momentumFrame =
        requestAnimationFrame(
          momentumStep
        );
    }


    function animateWheel() {
      if (wheelFrame) {
        return;
      }

      function wheelStep() {
        const difference =
          wheelTarget -
          scroller.scrollLeft;

        if (
          Math.abs(difference) < 0.55
        ) {
          scroller.scrollLeft =
            wheelTarget;

          wheelFrame = 0;
          return;
        }

        scroller.scrollLeft +=
          difference * 0.20;

        wheelFrame =
          requestAnimationFrame(
            wheelStep
          );
      }

      wheelFrame =
        requestAnimationFrame(
          wheelStep
        );
    }


    scroller.addEventListener(
      "pointerdown",
      event => {
        /*
          Su telefono lasciamo lavorare
          lo scorrimento nativo.

          La gestione personalizzata serve
          soprattutto al mouse.
        */

        if (
          event.pointerType === "touch"
        ) {
          return;
        }

        if (
          event.pointerType === "mouse" &&
          event.button !== 0
        ) {
          return;
        }

        stopMomentum();
        stopWheelAnimation();

        pointerActive = true;
        pointerId = event.pointerId;

        dragging = false;
        blockClick = false;

        startX = event.clientX;
        lastX = event.clientX;
        lastMoveTime =
          performance.now();

        velocity = 0;

        
      }
    );


    scroller.addEventListener(
      "pointermove",
      event => {
        if (
          !pointerActive ||
          event.pointerId !== pointerId
        ) {
          return;
        }

        const totalDistance =
          event.clientX -
          startX;

        if (
          !dragging &&
          Math.abs(totalDistance) < 5
        ) {
          return;
        }

        dragging = true;
        blockClick = true;

/*
  Catturiamo il puntatore soltanto
  quando è iniziato un vero trascinamento.
  Un semplice clic resta libero.
*/

        try {
          if (
            !scroller.hasPointerCapture(
              event.pointerId
            )
          ) {
            scroller.setPointerCapture(
              event.pointerId
            );
          }
        } catch {
          /* niente */
        }

        scroller.classList.add(
          "is-dragging"
        );

        const now =
          performance.now();

        const elapsed = Math.max(
          1,
          now - lastMoveTime
        );

        const movement =
          event.clientX -
          lastX;

        scroller.scrollLeft -=
          movement;

        const instantVelocity =
          -movement /
          elapsed;

        velocity =
          velocity * 0.60 +
          instantVelocity * 0.40;

        lastX = event.clientX;
        lastMoveTime = now;

        event.preventDefault();
      },
      {
        passive: false
      }
    );


    function finishPointer(event) {
      if (
        !pointerActive ||
        (
          event &&
          event.pointerId !==
            pointerId
        )
      ) {
        return;
      }

      pointerActive = false;

      scroller.classList.remove(
        "is-dragging"
      );

      if (dragging) {
        startMomentum();

        /*
          Il click prodotto subito dopo
          il trascinamento viene bloccato.
        */

        setTimeout(() => {
          blockClick = false;
        }, 180);
      }

      dragging = false;
      pointerId = null;
    }


    scroller.addEventListener(
      "pointerup",
      finishPointer
    );

    scroller.addEventListener(
      "pointercancel",
      finishPointer
    );

    scroller.addEventListener(
      "lostpointercapture",
      finishPointer
    );


    scroller.addEventListener(
      "click",
      event => {
        if (!blockClick) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        blockClick = false;
      },
      true
    );


    /*
      Rotellina del mouse:
      lo scorrimento verticale viene
      trasformato in movimento orizzontale.
    */

    scroller.addEventListener(
      "wheel",
      event => {
        if (
          scroller.scrollWidth <=
          scroller.clientWidth
        ) {
          return;
        }

        const delta =
          Math.abs(event.deltaX) >
          Math.abs(event.deltaY)
            ? event.deltaX
            : event.deltaY;

        if (!delta) {
          return;
        }

        const maximum =
          maxScrollLeft();

        const nextTarget =
          mpPsRecClamp(
            wheelTarget + delta,
            0,
            maximum
          );

        const movingLeft =
          delta < 0 &&
          scroller.scrollLeft > 0;

        const movingRight =
          delta > 0 &&
          scroller.scrollLeft <
            maximum;

        if (
          !movingLeft &&
          !movingRight
        ) {
          return;
        }

        event.preventDefault();

        stopMomentum();

        wheelTarget =
          nextTarget;

        animateWheel();
      },
      {
        passive: false
      }
    );


    scroller.addEventListener(
      "dragstart",
      event => {
        event.preventDefault();
      }
    );
  });
}


/*
  Se esiste la vecchia funzione,
  la sostituiamo con quella nuova.
*/

if (
  typeof mpEnablePlayStyleDragScroll !==
  "undefined"
) {
  mpEnablePlayStyleDragScroll =
    mpEnablePlayStyleSmoothScroll;
}

window.mpEnablePlayStyleSmoothScroll =
  mpEnablePlayStyleSmoothScroll;

window.mpEnablePlayStyleDragScroll =
  mpEnablePlayStyleSmoothScroll;


/* =========================================================
   AGGIUNGE I CONSIGLI ALLA PAGINA PLAYSTYLE
   ========================================================= */

const mpRenderPlayStylesBeforeRecommendations =
  renderPlayStyles;

renderPlayStyles = function () {
  mpRenderPlayStylesBeforeRecommendations();

  const loadout =
    document.querySelector(
      ".ps-loadout-card"
    );

  if (
    loadout &&
    !document.querySelector(
      ".ps-recommendations-card"
    )
  ) {
    loadout.insertAdjacentHTML(
      "afterend",
      mpRenderProfilePsRecommendations()
    );
  }

  requestAnimationFrame(() => {
    mpEnablePlayStyleSmoothScroll();
  });
};

window.renderPlayStyles =
  renderPlayStyles;


/* =========================================================
   AGGIUNGE I CONSIGLI AL DETTAGLIO DELLA PARTITA
   ========================================================= */

const mpRenderDetailBeforePsRecommendations =
  renderDetail;

renderDetail = function () {
  mpRenderDetailBeforePsRecommendations();

  const match = getMatches().find(
    item =>
      item.id === selectedMatchId
  );

  if (!match) {
    return;
  }

  const actions =
    document.querySelector(
      ".detail-actions"
    );

  if (
    actions &&
    !document.querySelector(
      ".ps-match-recommendations"
    )
  ) {
    actions.insertAdjacentHTML(
      "beforebegin",
      mpRenderLatestMatchPsRecommendations(
        match
      )
    );
  }
};

window.renderDetail = renderDetail;


/* =========================================================
   FUNZIONI DISPONIBILI NEGLI ONCLICK
   ========================================================= */

window.mpIgnorePsRecommendation =
  mpIgnorePsRecommendation;

window.mpRestorePsRecommendations =
  mpRestorePsRecommendations;

window.mpBuildPsRecommendations =
  mpBuildPsRecommendations;


/* =========================================================
   AGGIORNAMENTO DELLA PAGINA CORRENTE
   ========================================================= */

requestAnimationFrame(() => {
  if (route === "playstyles") {
    renderPlayStyles();
  } else if (route === "detail") {
    renderDetail();
  }
});

/* =========================================================
   MATCHPULSE - STORICO NUOVO E PULITO
   Rimuove tutte le vecchie statistiche non più utilizzate
   ========================================================= */

function mpHistoryNumber(value, fallback = 0) {
  const number = Number(
    String(value ?? "").replace(",", ".")
  );

  return Number.isFinite(number)
    ? number
    : fallback;
}


function mpHistoryDisplayRating(value) {
  const number = mpHistoryNumber(value, 0);

  if (!number) {
    return "—";
  }

  return number
    .toFixed(1)
    .replace(".0", "");
}


function mpHistoryOutcomeClass(outcome) {
  const value = String(
    outcome || ""
  ).toLowerCase();

  if (value.includes("vittoria")) {
    return "win";
  }

  if (value.includes("sconfitta")) {
    return "loss";
  }

  return "draw";
}


function mpHistorySelfRatingRow(
  icon,
  label,
  value,
  statClass
) {
  const number = Math.max(
    0,
    Math.min(
      10,
      mpHistoryNumber(value, 0)
    )
  );

  const shownValue = number
    ? number.toFixed(1).replace(".0", "")
    : "—";

  return `
    <div class="history-self-rating">

      <span class="history-self-icon">
        ${icon}
      </span>

      <div class="history-self-content">

        <div class="history-self-head">
          <strong>${label}</strong>
          <b class="${statClass}">
            ${shownValue}
          </b>
        </div>

        <div class="history-self-track">
          <i style="width:${number * 10}%"></i>
        </div>

      </div>

    </div>
  `;
}


/* =========================================================
   CARD NELLA LISTA DELLO STORICO
   ========================================================= */

matchCard = function (match) {
  const outcomeClass =
    mpHistoryOutcomeClass(
      match.outcome
    );

  const result =
    match.result ||
    "Risultato non inserito";

  const field =
    match.field ||
    "Campo non specificato";

  return `
    <article
      class="card match-card history-match-card"
      onclick="
        setRoute(
          'detail',
          '${escapeHtml(match.id)}'
        )
      "
    >

      <div class="history-match-top">

        <div>
          <span class="history-match-date">
            ${formatDate(match.date)}
          </span>

          <h3>
            ${escapeHtml(result)}
          </h3>

          <small>
            ${escapeHtml(field)}
          </small>
        </div>

        <span
          class="
            history-outcome
            ${outcomeClass}
          "
        >
          ${escapeHtml(
            match.outcome || "—"
          )}
        </span>

      </div>

      <div class="history-match-summary">

        <div>
          <span>GOL</span>
          <strong>
            ${mpHistoryNumber(
              match.goals,
              0
            )}
          </strong>
        </div>

        <div>
          <span>ASSIST</span>
          <strong>
            ${mpHistoryNumber(
              match.assists,
              0
            )}
          </strong>
        </div>

        <div>
          <span>VOTO</span>
          <strong>
            ${mpHistoryDisplayRating(
              match.rating
            )}
          </strong>
        </div>

        <div>
          <span>RUOLO</span>
          <strong>
            ${escapeHtml(
              match.role || "—"
            )}
          </strong>
        </div>

      </div>

      <div class="history-match-open">
        <span>Apri analisi partita</span>
        <b>›</b>
      </div>

    </article>
  `;
};


/* =========================================================
   PAGINA STORICO
   ========================================================= */

renderHistory = function () {
  const matches = [
    ...getMatches()
  ].sort((a, b) => {
    const dateComparison =
      String(b.date || "")
        .localeCompare(
          String(a.date || "")
        );

    if (dateComparison !== 0) {
      return dateComparison;
    }

    return Number(b.createdAt || 0) -
      Number(a.createdAt || 0);
  });

  app.innerHTML = `
    <section class="section history-page">

      <div class="history-page-header">

        <div>
          <span>ARCHIVIO PRESTAZIONI</span>
          <h2>Storico partite</h2>

          <p>
            Rivedi risultati, ruolo,
            autovalutazioni e andamento
            delle tue partite.
          </p>
        </div>

        <strong>
          ${matches.length}
        </strong>

      </div>

      ${
        matches.length
          ? `
            <div class="grid history-match-list">
              ${matches
                .map(matchCard)
                .join("")}
            </div>
          `
          : `
            <div class="empty history-empty">
              <strong>
                Nessuna partita salvata
              </strong>

              <p>
                Aggiungi la prima partita
                dalla sezione Partita.
              </p>
            </div>
          `
      }

    </section>
  `;
};


/* =========================================================
   DETTAGLIO DELLA SINGOLA PARTITA
   ========================================================= */

renderDetail = function () {
  const match = getMatches().find(
    item =>
      String(item.id) ===
      String(selectedMatchId)
  );

  if (!match) {
    setRoute("history");
    return;
  }

  const outcomeClass =
    mpHistoryOutcomeClass(
      match.outcome
    );

  const recommendationsHtml =
    typeof mpRenderLatestMatchPsRecommendations ===
      "function"
      ? mpRenderLatestMatchPsRecommendations(
          match
        )
      : "";

  app.innerHTML = `
    <section class="section match-detail-page">

      <div class="history-detail-hero">

        <div class="history-detail-heading">

          <button
            type="button"
            class="history-back-btn"
            onclick="setRoute('history')"
          >
            ←
          </button>

          <div>
            <span>
              ${formatDate(match.date)}
            </span>

            <h2>
              ${escapeHtml(
                match.result ||
                "Partita"
              )}
            </h2>

            <small>
              ${escapeHtml(
                match.field ||
                "Campo non specificato"
              )}
            </small>
          </div>

        </div>

        <span
          class="
            history-outcome
            ${outcomeClass}
          "
        >
          ${escapeHtml(
            match.outcome || "—"
          )}
        </span>

      </div>


      <div class="history-detail-main-stats">

        <div>
          <span>GOL</span>
          <strong>
            ${mpHistoryNumber(
              match.goals,
              0
            )}
          </strong>
        </div>

        <div>
          <span>ASSIST</span>
          <strong>
            ${mpHistoryNumber(
              match.assists,
              0
            )}
          </strong>
        </div>

        <div>
          <span>VOTO</span>
          <strong>
            ${mpHistoryDisplayRating(
              match.rating
            )}
          </strong>
        </div>

        <div>
          <span>RUOLO</span>
          <strong>
            ${escapeHtml(
              match.role || "—"
            )}
          </strong>
        </div>

      </div>


      <div class="card history-self-card">

        <div class="history-section-title">

          <div>
            <span>AUTOVALUTAZIONE</span>
            <h3>Prestazione personale</h3>
          </div>

          <strong>📊</strong>

        </div>

        <div class="history-self-list">

          ${mpHistorySelfRatingRow(
            "⚡",
            "Velocità",
            match.selfPac,
            "pac"
          )}

          ${mpHistorySelfRatingRow(
            "🎯",
            "Finalizzazione",
            match.selfSho,
            "sho"
          )}

          ${mpHistorySelfRatingRow(
            "🧠",
            "Passaggi e visione",
            match.selfPas,
            "pas"
          )}

          ${mpHistorySelfRatingRow(
            "✨",
            "Dribbling e controllo",
            match.selfDri,
            "dri"
          )}

          ${mpHistorySelfRatingRow(
            "🛡️",
            "Difesa e posizionamento",
            match.selfDef,
            "def"
          )}

          ${mpHistorySelfRatingRow(
            "💪",
            "Fisico e protezione palla",
            match.selfPhy,
            "phy"
          )}

        </div>

      </div>


      ${
        match.notes
          ? `
            <div class="card history-notes-card">

              <div class="history-section-title">
                <div>
                  <span>COMMENTO</span>
                  <h3>Note della partita</h3>
                </div>

                <strong>✎</strong>
              </div>

              <p>
                ${escapeHtml(match.notes)}
              </p>

            </div>
          `
          : ""
      }


      ${recommendationsHtml}


      <div class="history-detail-actions">

        <button
          type="button"
          class="secondary-btn"
          onclick="setRoute('history')"
        >
          Torna allo storico
        </button>

        <button
          type="button"
          class="danger-btn"
          onclick="
            deleteMatch(
              '${escapeHtml(match.id)}'
            )
          "
        >
          Elimina partita
        </button>

      </div>

    </section>
  `;

  if (
    typeof mpEnablePlayStyleSmoothScroll ===
      "function"
  ) {
    requestAnimationFrame(() => {
      mpEnablePlayStyleSmoothScroll();
    });
  }
};


window.matchCard = matchCard;
window.renderHistory = renderHistory;
window.renderDetail = renderDetail;


/*
  Il vecchio pulsante non deve più
  pubblicare report nello Spogliatoio.
*/

publishMatchToLockerRoom = function () {
  toast(
    "I vecchi report Club sono stati rimossi"
  );
};

window.publishMatchToLockerRoom =
  publishMatchToLockerRoom;


/*
  Aggiorna la schermata aperta.
*/

requestAnimationFrame(() => {
  if (route === "history") {
    renderHistory();
  }

  if (route === "detail") {
    renderDetail();
  }
});

/* =========================================================
   MATCHPULSE
   BLOCCA IL GRUPPO DEI PLAYSTYLE CONSIGLIATI

   I consigli restano fissi fino alla prossima
   partita salvata. Ignorare o selezionare un PS
   non fa apparire nuovi sostituti.
   ========================================================= */

const MP_PS_FIXED_BATCH_KEY =
  "matchpulse_ps_fixed_recommendations_v1";


/*
  Conserviamo la funzione originale che
  calcola liberamente tutti i consigli.
*/

const mpDynamicBuildPsRecommendations =
  mpBuildPsRecommendations;


/* =========================================================
   LETTURA E SALVATAGGIO DEI GRUPPI
   ========================================================= */

function mpReadFixedPsBatches() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(
        MP_PS_FIXED_BATCH_KEY
      ) || "{}"
    );

    return (
      saved &&
      typeof saved === "object" &&
      !Array.isArray(saved)
    )
      ? saved
      : {};
  } catch {
    return {};
  }
}


function mpSaveFixedPsBatches(batches) {
  localStorage.setItem(
    MP_PS_FIXED_BATCH_KEY,
    JSON.stringify(batches)
  );
}


/* =========================================================
   FIRMA DELLE PARTITE

   Il gruppo cambia soltanto quando cambia
   lo storico delle partite o il ruolo principale.
   Non dipende dai PS selezionati o ignorati.
   ========================================================= */

function mpFixedPsHistorySignature(
  matches,
  mode
) {
  const profile =
    getPlayerProfile();

  const matchSignature = [
    ...(Array.isArray(matches)
      ? matches
      : [])
  ]
    .sort((a, b) => {
      return (
        mpPsRecMatchTime(a) -
        mpPsRecMatchTime(b)
      );
    })
    .map(match => {
      return [
        match.id || "",
        match.date || "",
        match.role || "",
        match.rating || "",
        match.goals || 0,
        match.assists || 0,
        match.selfPac ?? "",
        match.selfSho ?? "",
        match.selfPas ?? "",
        match.selfDri ?? "",
        match.selfDef ?? "",
        match.selfPhy ?? ""
      ].join(":");
    })
    .join("|");

  return [
    "versione-1",
    mode,
    profile.role || "CC",
    profile.playStyle || "Equilibrato",
    matchSignature
  ].join("::");
}


/* =========================================================
   CHIAVE DEL GRUPPO

   Profilo:
   un gruppo generale basato sulle ultime partite.

   Dettaglio:
   un gruppo separato per ogni partita.
   ========================================================= */

function mpFixedPsBatchId(
  matches,
  mode,
  limit
) {
  if (mode === "latest") {
    const match =
      Array.isArray(matches)
        ? matches[0]
        : null;

    const matchId =
      match?.id ||
      mpPsRecMatchTime(match || {}) ||
      "partita";

    return `latest:${matchId}:${limit}`;
  }

  return `profile:${limit}`;
}


/* =========================================================
   CREA O RECUPERA IL GRUPPO INIZIALE
   ========================================================= */

function mpGetFixedPsBatch(
  matches,
  options = {}
) {
  const mode =
    options.mode ||
    "profile";

  const limit =
    options.limit ||
    MP_PS_RECOMMENDATION_LIMIT;

  const batches =
    mpReadFixedPsBatches();

  const batchId =
    mpFixedPsBatchId(
      matches,
      mode,
      limit
    );

  const signature =
    mpFixedPsHistorySignature(
      matches,
      mode
    );

  let batch =
    batches[batchId];


  /*
    Generiamo un nuovo gruppo solamente
    quando cambia la firma delle partite.
  */

  if (
    !batch ||
    batch.signature !== signature ||
    !Array.isArray(batch.items)
  ) {
    const initialRecommendations =
      mpDynamicBuildPsRecommendations(
        matches,
        {
          ...options,
          mode,
          limit
        }
      );

    batch = {
      signature,

      createdAt:
        new Date().toISOString(),

      items:
        initialRecommendations.map(
          recommendation => ({
            id:
              recommendation.id,

            score:
              recommendation.score,

            reason:
              recommendation.reason
          })
        )
    };

    batches[batchId] = batch;

    mpSaveFixedPsBatches(
      batches
    );
  }


  /*
    Riprendiamo esclusivamente i PS
    presenti nel gruppo iniziale.

    Non cerchiamo mai dei sostituti.
  */

  const playStyleData =
    mpGetPsData();

  const ignored =
    mpGetIgnoredPsRecommendations();

  return batch.items
    .map(savedRecommendation => {
      const playStyle =
        MP_PLAYSTYLES.find(
          item =>
            item.id ===
            savedRecommendation.id
        );

      if (!playStyle) {
        return null;
      }

      const currentState =
        playStyleData[
          playStyle.id
        ] || "none";


      /*
        Se è stato equipaggiato,
        sparisce dai consigli.

        Ma non viene sostituito.
      */

      if (
        currentState === "normal" ||
        currentState === "plus"
      ) {
        return null;
      }


      /*
        Se è stato ignorato,
        sparisce dai consigli.

        Ma non viene sostituito.
      */

      if (
        ignored.includes(
          playStyle.id
        )
      ) {
        return null;
      }

      return {
        id:
          playStyle.id,

        playStyle,

        category:
          playStyle.category,

        score:
          savedRecommendation.score,

        reason:
          savedRecommendation.reason
      };
    })
    .filter(Boolean);
}


/* =========================================================
   SOVRASCRIVE IL CALCOLO USATO DALLA PAGINA
   ========================================================= */

mpBuildPsRecommendations =
  function (
    matches,
    options = {}
  ) {
    return mpGetFixedPsBatch(
      matches,
      options
    );
  };


window.mpBuildPsRecommendations =
  mpBuildPsRecommendations;


/* =========================================================
   RESET MANUALE DEL GRUPPO
   Utile solo per eventuali prove.
   ========================================================= */

function mpResetFixedPsRecommendations() {
  localStorage.removeItem(
    MP_PS_FIXED_BATCH_KEY
  );

  toast(
    "Consigli PlayStyle ricalcolati"
  );

  if (route === "playstyles") {
    renderPlayStyles();
  } else if (route === "detail") {
    renderDetail();
  }
}


window.mpResetFixedPsRecommendations =
  mpResetFixedPsRecommendations;


/*
  Ricrea immediatamente la schermata aperta
  usando il nuovo sistema fisso.
*/

requestAnimationFrame(() => {
  if (route === "playstyles") {
    renderPlayStyles();
  } else if (route === "detail") {
    renderDetail();
  }
});

/* =========================================================
   MATCHPULSE - AUTENTICAZIONE SUPABASE ANONIMA
   ========================================================= */

async function mpEnsureClubAuth() {
  if (!matchpulseSupabase) {
    throw new Error("Supabase non configurato");
  }

  const {
    data: sessionData,
    error: sessionError
  } = await matchpulseSupabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (sessionData?.session?.user) {
    return sessionData.session.user;
  }

  const {
    data,
    error
  } = await matchpulseSupabase.auth.signInAnonymously();

  if (error) {
    throw error;
  }

  if (!data?.user) {
    throw new Error("Impossibile creare l'utente Supabase");
  }

  return data.user;
}

window.mpEnsureClubAuth = mpEnsureClubAuth;


/* =========================================================
   TEST NUOVO PROGETTO SUPABASE
   ========================================================= */

async function mpTestClubSupabase() {
  try {
    const user = await mpEnsureClubAuth();

    const {
      data,
      error
    } = await matchpulseSupabase.rpc(
      "get_my_matchpulse_club"
    );

    if (error) {
      throw error;
    }

    console.log("UTENTE MATCHPULSE:", user.id);
    console.log("CLUB MATCHPULSE:", data);

    if (typeof toast === "function") {
      toast("Supabase MatchPulse collegato");
    }

    return {
      user,
      club: data
    };
  } catch (error) {
    console.error(
      "ERRORE SUPABASE MATCHPULSE:",
      error
    );

    if (typeof toast === "function") {
      toast("Errore collegamento Supabase");
    }

    throw error;
  }
}

window.mpTestClubSupabase = mpTestClubSupabase;

/* =========================================================
   MATCHPULSE CLUB ONLINE
   INCOLLA ALLA FINE DI app.js
   ========================================================= */

var MP_CLUB_MEMBERS_CACHE = [];
var MP_CLUB_CURRENT = null;


/* =========================================================
   FUNZIONI DI SUPPORTO
   ========================================================= */

function mpClubEscape(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function mpClubNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function mpClubClamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, mpClubNumber(value, min))
  );
}

function mpClubToast(message) {
  if (typeof toast === "function") {
    toast(message);
    return;
  }

  console.log(message);
}

function mpClubTierFromOvr(ovr) {
  const value = mpClubClamp(ovr, 0, 99);

  if (value <= 64) return "Bronzo";
  if (value <= 74) return "Argento";
  if (value <= 89) return "Oro";

  return "Icona";
}

function mpClubTierClass(ovr) {
  const value = mpClubClamp(ovr, 0, 99);

  if (value <= 64) return "mp-club-tier-bronze";
  if (value <= 74) return "mp-club-tier-silver";
  if (value <= 89) return "mp-club-tier-gold";

  return "mp-club-tier-icon";
}

function mpClubInitials(name) {
  const cleanName = String(name || "PLAYER")
    .trim()
    .replace(/\s+/g, " ");

  const words = cleanName.split(" ");

  if (words.length === 1) {
    return words[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    words[0].charAt(0) +
    words[words.length - 1].charAt(0)
  ).toUpperCase();
}

function mpClubStars(value) {
  const amount = Math.round(
    mpClubClamp(value, 1, 5)
  );

  return `
    <span class="mp-club-stars-active">
      ${"★".repeat(amount)}
    </span>
    <span class="mp-club-stars-empty">
      ${"★".repeat(5 - amount)}
    </span>
  `;
}

function mpClubFormatDate(value) {
  if (!value) {
    return "Mai";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function mpClubGetPlayStylesData() {
  if (typeof mpGetPsData === "function") {
    try {
      return mpGetPsData() || {};
    } catch (error) {
      console.warn(error);
    }
  }

  try {
    return JSON.parse(
      localStorage.getItem(
        "matchpulse_playstyles_v1"
      ) || "{}"
    );
  } catch (error) {
    return {};
  }
}

function mpClubGetProfile() {
  const profile =
    typeof getPlayerProfile === "function"
      ? getPlayerProfile()
      : {};

  return {
    name:
      String(profile.name || "PLAYER")
        .trim()
        .slice(0, 40) || "PLAYER",

    role:
      String(profile.role || "CC")
        .trim()
        .toUpperCase()
        .slice(0, 15) || "CC",

    shirtNumber:
      String(
        profile.shirtNumber || "10"
      ).slice(0, 4),

    foot:
      String(
        profile.foot || "Destro"
      ).slice(0, 20),

    playStyle:
      String(
        profile.playStyle || "Equilibrato"
      ).slice(0, 30),

    weakFoot: mpClubClamp(
      profile.weakFoot ?? 3,
      1,
      5
    ),

    skillMoves: mpClubClamp(
      profile.skillMoves ?? 3,
      1,
      5
    ),

    photoX: mpClubNumber(
      profile.photoX,
      50
    ),

    photoY: mpClubNumber(
      profile.photoY,
      8
    ),

    photoZoom: mpClubNumber(
      profile.photoZoom,
      1.02
    )
  };
}

function mpClubGetCardStats() {
  const source =
    typeof getCardStats === "function"
      ? getCardStats()
      : {};

  return {
    pac: Math.round(
      mpClubClamp(source.pac ?? 60, 0, 99)
    ),

    sho: Math.round(
      mpClubClamp(source.sho ?? 60, 0, 99)
    ),

    pas: Math.round(
      mpClubClamp(source.pas ?? 60, 0, 99)
    ),

    dri: Math.round(
      mpClubClamp(source.dri ?? 60, 0, 99)
    ),

    def: Math.round(
      mpClubClamp(source.def ?? 60, 0, 99)
    ),

    phy: Math.round(
      mpClubClamp(source.phy ?? 60, 0, 99)
    )
  };
}

function mpClubCalculateOvr(stats) {
  if (typeof calculateOVR === "function") {
    try {
      return Math.round(
        mpClubClamp(
          calculateOVR(stats),
          0,
          99
        )
      );
    } catch (error) {
      console.warn(error);
    }
  }

  return Math.round(
    (
      stats.pac +
      stats.sho +
      stats.pas +
      stats.dri +
      stats.def +
      stats.phy
    ) / 6
  );
}


/* =========================================================
   RECUPERA IL CLUB ATTUALE
   ========================================================= */

async function mpGetMyClub() {
  await mpEnsureClubAuth();

  const {
    data,
    error
  } = await matchpulseSupabase.rpc(
    "get_my_matchpulse_club"
  );

  if (error) {
    throw error;
  }

  return Array.isArray(data) && data.length
    ? data[0]
    : null;
}


/* =========================================================
   SINCRONIZZA IL PROFILO LOCALE
   ========================================================= */

async function mpSyncMyClubProfile(clubId) {
  const user = await mpEnsureClubAuth();

  const profile = mpClubGetProfile();
  const cardStats = mpClubGetCardStats();
  const ovr = mpClubCalculateOvr(cardStats);
  const playstyles = mpClubGetPlayStylesData();

  const memberUpdate = {
    player_name: profile.name,
    role: profile.role,
    ovr: ovr,
    tier: mpClubTierFromOvr(ovr),

    shirt_number:
      profile.shirtNumber,

    preferred_foot:
      profile.foot,

    profile_style:
      profile.playStyle,

    weak_foot:
      Math.round(profile.weakFoot),

    skill_moves:
      Math.round(profile.skillMoves),

    card_stats:
      cardStats,

    playstyles:
      playstyles,

    photo_x:
      profile.photoX,

    photo_y:
      profile.photoY,

    photo_zoom:
      profile.photoZoom,

    last_seen_at:
      new Date().toISOString()
  };

  const {
    error
  } = await matchpulseSupabase
    .from("matchpulse_club_members")
    .update(memberUpdate)
    .eq("club_id", clubId)
    .eq("user_id", user.id);

  if (error) {
    throw error;
  }

  return memberUpdate;
}


/* =========================================================
   RECUPERA I MEMBRI
   ========================================================= */

async function mpFetchClubMembers(clubId) {
  const {
    data,
    error
  } = await matchpulseSupabase
    .from("matchpulse_club_members")
    .select(`
      club_id,
      user_id,
      player_name,
      role,
      ovr,
      tier,
      shirt_number,
      preferred_foot,
      profile_style,
      weak_foot,
      skill_moves,
      card_stats,
      playstyles,
      avatar_path,
      joined_at,
      updated_at,
      last_seen_at
    `)
    .eq("club_id", clubId)
    .order("ovr", {
      ascending: false
    })
    .order("player_name", {
      ascending: true
    });

  if (error) {
    throw error;
  }

  return Array.isArray(data)
    ? data
    : [];
}


/* =========================================================
   CREA UN CLUB
   ========================================================= */

async function mpCreateClub(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector(
    'button[type="submit"]'
  );

  const clubName =
    String(
      form.elements.clubName?.value || ""
    ).trim();

  if (clubName.length < 2) {
    mpClubToast(
      "Inserisci un nome di almeno 2 caratteri"
    );
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "CREAZIONE...";
  }

  try {
    await mpEnsureClubAuth();

    const {
      data,
      error
    } = await matchpulseSupabase.rpc(
      "create_matchpulse_club",
      {
        p_name: clubName
      }
    );

    if (error) {
      throw error;
    }

    console.log(
      "CLUB CREATO:",
      data
    );

    mpClubToast(
      "Club creato correttamente"
    );

    await renderLockerRoom();
  } catch (error) {
    console.error(
      "ERRORE CREAZIONE CLUB:",
      error
    );

    mpClubToast(
      error?.message ||
      "Errore durante la creazione"
    );

    if (button) {
      button.disabled = false;
      button.textContent = "CREA CLUB";
    }
  }
}


/* =========================================================
   ENTRA IN UN CLUB
   ========================================================= */

async function mpJoinClub(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector(
    'button[type="submit"]'
  );

  const code = String(
    form.elements.clubCode?.value || ""
  )
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  if (code.length !== 6) {
    mpClubToast(
      "Il codice Club deve avere 6 caratteri"
    );
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "ACCESSO...";
  }

  try {
    await mpEnsureClubAuth();

    const {
      data,
      error
    } = await matchpulseSupabase.rpc(
      "join_matchpulse_club",
      {
        p_code: code
      }
    );

    if (error) {
      throw error;
    }

    console.log(
      "INGRESSO CLUB:",
      data
    );

    mpClubToast(
      "Sei entrato nel Club"
    );

    await renderLockerRoom();
  } catch (error) {
    console.error(
      "ERRORE INGRESSO CLUB:",
      error
    );

    mpClubToast(
      error?.message ||
      "Impossibile entrare nel Club"
    );

    if (button) {
      button.disabled = false;
      button.textContent = "ENTRA NEL CLUB";
    }
  }
}


/* =========================================================
   ESCI DAL CLUB
   ========================================================= */

async function mpLeaveClub() {
  if (!MP_CLUB_CURRENT?.club_id) {
    return;
  }

  const message = MP_CLUB_CURRENT.is_owner
    ? "Se sei rimasto da solo, il Club verrà eliminato. Continuare?"
    : "Vuoi davvero uscire dal Club?";

  const confirmed = confirm(message);

  if (!confirmed) {
    return;
  }

  try {
    const {
      error
    } = await matchpulseSupabase.rpc(
      "leave_matchpulse_club",
      {
        p_club_id:
          MP_CLUB_CURRENT.club_id
      }
    );

    if (error) {
      throw error;
    }

    MP_CLUB_CURRENT = null;
    MP_CLUB_MEMBERS_CACHE = [];

    mpClubToast(
      "Hai lasciato il Club"
    );

    await renderLockerRoom();
  } catch (error) {
    console.error(
      "ERRORE USCITA CLUB:",
      error
    );

    mpClubToast(
      error?.message ||
      "Impossibile uscire dal Club"
    );
  }
}


/* =========================================================
   COPIA CODICE CLUB
   ========================================================= */

async function mpCopyClubCode() {
  const code =
    MP_CLUB_CURRENT?.club_code;

  if (!code) {
    return;
  }

  try {
    await navigator.clipboard.writeText(
      code
    );

    mpClubToast(
      "Codice Club copiato"
    );
  } catch (error) {
    const input =
      document.createElement("textarea");

    input.value = code;
    input.setAttribute(
      "readonly",
      ""
    );

    input.style.position = "fixed";
    input.style.opacity = "0";

    document.body.appendChild(input);

    input.select();
    document.execCommand("copy");
    input.remove();

    mpClubToast(
      "Codice Club copiato"
    );
  }
}


/* =========================================================
   PLAYSTYLES DEL MEMBRO
   ========================================================= */

function mpClubGetMemberPlayStyles(member) {
  const saved =
    member?.playstyles &&
    typeof member.playstyles === "object"
      ? member.playstyles
      : {};

  const catalog =
    typeof MP_PLAYSTYLES !== "undefined" &&
    Array.isArray(MP_PLAYSTYLES)
      ? MP_PLAYSTYLES
      : [];

  return catalog
    .map(playStyle => {
      const state =
        saved[playStyle.id];

      const isPlus =
        state === "plus";

      const isNormal =
        state === "normal" ||
        state === "silver";

      if (!isPlus && !isNormal) {
        return null;
      }

      return {
        id: playStyle.id,
        name: playStyle.name,
        category: playStyle.category,
        state: isPlus
          ? "plus"
          : "normal",

        icon: isPlus
          ? playStyle.plusIcon
          : playStyle.normalIcon
      };
    })
    .filter(Boolean);
}

function mpClubPlayStyleItem(playStyle) {
  return `
    <div class="
      mp-club-ps-item
      ${playStyle.state === "plus"
        ? "mp-club-ps-plus"
        : "mp-club-ps-normal"}
    ">
      <img
        src="${mpClubEscape(playStyle.icon)}"
        alt="${mpClubEscape(playStyle.name)}"
      >

      <div>
        <strong>
          ${mpClubEscape(playStyle.name)}
        </strong>

        <span>
          ${playStyle.state === "plus"
            ? "PLAYSTYLE+"
            : "PLAYSTYLE"}
        </span>
      </div>
    </div>
  `;
}


/* =========================================================
   CARTA RIDOTTA DEL MEMBRO
   ========================================================= */

function mpClubMemberCard(
  member,
  ownerId
) {
  const stats =
    member.card_stats || {};

  const isOwner =
    member.user_id === ownerId;

  const ovr = mpClubClamp(
    member.ovr,
    0,
    99
  );

  return `
    <button
      type="button"
      class="
        mp-club-member-card
        ${mpClubTierClass(ovr)}
      "
      onclick="
        mpOpenClubMember(
          '${mpClubEscape(member.user_id)}'
        )
      "
    >
      <div class="mp-club-member-top">
        <div class="mp-club-member-ovr">
          <strong>${Math.round(ovr)}</strong>
          <span>OVERALL</span>
        </div>

        <div class="mp-club-member-role">
          ${mpClubEscape(
            member.role || "CC"
          )}
        </div>

        ${
          isOwner
            ? `
              <span class="mp-club-founder">
                FONDATORE
              </span>
            `
            : ""
        }
      </div>

      <div class="mp-club-member-avatar">
        ${mpClubEscape(
          mpClubInitials(
            member.player_name
          )
        )}
      </div>

      <div class="mp-club-member-name">
        ${mpClubEscape(
          member.player_name || "PLAYER"
        )}
      </div>

      <div class="mp-club-member-mini-stats">
        <span>
          <b>${Math.round(
            mpClubClamp(stats.pac ?? 60, 0, 99)
          )}</b>
          PAC
        </span>

        <span>
          <b>${Math.round(
            mpClubClamp(stats.sho ?? 60, 0, 99)
          )}</b>
          SHO
        </span>

        <span>
          <b>${Math.round(
            mpClubClamp(stats.pas ?? 60, 0, 99)
          )}</b>
          PAS
        </span>

        <span>
          <b>${Math.round(
            mpClubClamp(stats.dri ?? 60, 0, 99)
          )}</b>
          DRI
        </span>

        <span>
          <b>${Math.round(
            mpClubClamp(stats.def ?? 60, 0, 99)
          )}</b>
          DEF
        </span>

        <span>
          <b>${Math.round(
            mpClubClamp(stats.phy ?? 60, 0, 99)
          )}</b>
          PHY
        </span>
      </div>

      <div class="mp-club-member-open">
        APRI PROFILO
      </div>
    </button>
  `;
}


/* =========================================================
   PROFILO COMPLETO DEL MEMBRO
   ========================================================= */

function mpOpenClubMember(userId) {
  const member =
    MP_CLUB_MEMBERS_CACHE.find(
      item => item.user_id === userId
    );

  if (!member) {
    mpClubToast(
      "Profilo non trovato"
    );
    return;
  }

  mpCloseClubMember();

  const stats =
    member.card_stats || {};

  const playstyles =
    mpClubGetMemberPlayStyles(member);

  const normalPlayStyles =
    playstyles.filter(
      item => item.state === "normal"
    );

  const plusPlayStyles =
    playstyles.filter(
      item => item.state === "plus"
    );

  const isOwner =
    member.user_id ===
    MP_CLUB_CURRENT?.owner_id;

  const modal = document.createElement(
    "div"
  );

  modal.id = "mpClubMemberModal";
  modal.className =
    "mp-club-profile-backdrop";

  modal.onclick = function (event) {
    if (event.target === modal) {
      mpCloseClubMember();
    }
  };

  modal.innerHTML = `
    <section class="mp-club-profile-modal">
      <button
        type="button"
        class="mp-club-profile-close"
        onclick="mpCloseClubMember()"
        aria-label="Chiudi"
      >
        ×
      </button>

      <div class="mp-club-profile-head">
        <div class="
          mp-club-profile-card
          ${mpClubTierClass(member.ovr)}
        ">
          <div class="mp-club-profile-rating">
            <strong>
              ${Math.round(
                mpClubClamp(
                  member.ovr,
                  0,
                  99
                )
              )}
            </strong>

            <span>OVERALL</span>
          </div>

          <div class="mp-club-profile-role">
            ${mpClubEscape(
              member.role || "CC"
            )}
          </div>

          <div class="mp-club-profile-avatar">
            ${mpClubEscape(
              mpClubInitials(
                member.player_name
              )
            )}
          </div>

          <h3>
            ${mpClubEscape(
              member.player_name ||
              "PLAYER"
            )}
          </h3>

          <div class="mp-club-profile-stats">
            ${mpClubProfileStat(
              "PAC",
              stats.pac
            )}

            ${mpClubProfileStat(
              "SHO",
              stats.sho
            )}

            ${mpClubProfileStat(
              "PAS",
              stats.pas
            )}

            ${mpClubProfileStat(
              "DRI",
              stats.dri
            )}

            ${mpClubProfileStat(
              "DEF",
              stats.def
            )}

            ${mpClubProfileStat(
              "PHY",
              stats.phy
            )}
          </div>
        </div>

        <div class="mp-club-profile-info">
          <div class="mp-club-profile-title">
            <div>
              <span>PROFILO GIOCATORE</span>

              <h2>
                ${mpClubEscape(
                  member.player_name ||
                  "PLAYER"
                )}
              </h2>
            </div>

            ${
              isOwner
                ? `
                  <strong class="mp-club-founder-large">
                    FONDATORE
                  </strong>
                `
                : ""
            }
          </div>

          <div class="mp-club-profile-details">
            <div>
              <span>Ruolo</span>
              <strong>
                ${mpClubEscape(
                  member.role || "CC"
                )}
              </strong>
            </div>

            <div>
              <span>Numero</span>
              <strong>
                ${mpClubEscape(
                  member.shirt_number ||
                  "10"
                )}
              </strong>
            </div>

            <div>
              <span>Piede</span>
              <strong>
                ${mpClubEscape(
                  member.preferred_foot ||
                  "Destro"
                )}
              </strong>
            </div>

            <div>
              <span>Stile profilo</span>
              <strong>
                ${mpClubEscape(
                  member.profile_style ||
                  "Equilibrato"
                )}
              </strong>
            </div>
          </div>

          <div class="mp-club-star-details">
            <div>
              <span>Piede debole</span>

              <strong>
                ${mpClubStars(
                  member.weak_foot ?? 3
                )}
              </strong>
            </div>

            <div>
              <span>Mosse abilità</span>

              <strong>
                ${mpClubStars(
                  member.skill_moves ?? 3
                )}
              </strong>
            </div>
          </div>

          <div class="mp-club-last-update">
            Ultimo aggiornamento:
            <strong>
              ${mpClubEscape(
                mpClubFormatDate(
                  member.last_seen_at
                )
              )}
            </strong>
          </div>
        </div>
      </div>

      <section class="mp-club-profile-ps-section">
        <div class="mp-club-profile-section-title">
          <div>
            <span>EQUIPAGGIAMENTO</span>
            <h3>PlayStyles</h3>
          </div>

          <strong>
            ${playstyles.length}
          </strong>
        </div>

        <div class="mp-club-ps-group">
          <h4>
            PlayStyle normali
            <span>${normalPlayStyles.length}</span>
          </h4>

          <div class="mp-club-ps-grid">
            ${
              normalPlayStyles.length
                ? normalPlayStyles
                    .map(mpClubPlayStyleItem)
                    .join("")
                : `
                  <div class="mp-club-empty-small">
                    Nessun PlayStyle normale equipaggiato.
                  </div>
                `
            }
          </div>
        </div>

        <div class="mp-club-ps-group">
          <h4>
            PlayStyle+
            <span>${plusPlayStyles.length}</span>
          </h4>

          <div class="mp-club-ps-grid">
            ${
              plusPlayStyles.length
                ? plusPlayStyles
                    .map(mpClubPlayStyleItem)
                    .join("")
                : `
                  <div class="mp-club-empty-small">
                    Nessun PlayStyle+ equipaggiato.
                  </div>
                `
            }
          </div>
        </div>
      </section>
    </section>
  `;

  document.body.appendChild(modal);
  document.body.classList.add(
    "mp-club-modal-open"
  );
}

function mpClubProfileStat(label, value) {
  return `
    <div>
      <strong>
        ${Math.round(
          mpClubClamp(value ?? 60, 0, 99)
        )}
      </strong>

      <span>${label}</span>
    </div>
  `;
}

function mpCloseClubMember() {
  const modal = document.getElementById(
    "mpClubMemberModal"
  );

  if (modal) {
    modal.remove();
  }

  document.body.classList.remove(
    "mp-club-modal-open"
  );
}


/* =========================================================
   PAGINA SENZA CLUB
   ========================================================= */

function mpRenderNoClub() {
  MP_CLUB_CURRENT = null;
  MP_CLUB_MEMBERS_CACHE = [];

  app.innerHTML = `
    <section class="section mp-club-page">
      <div class="page-head mp-club-page-head">
        <div>
          <span class="mp-club-eyebrow">
            MATCHPULSE ONLINE
          </span>

          <h2>Club</h2>

          <p>
            Crea una squadra oppure entra
            usando il codice di un amico.
          </p>
        </div>

        <div class="mp-club-head-icon">
          MP
        </div>
      </div>

      <div class="mp-club-entry-grid">
        <section class="mp-club-entry-card">
          <div class="mp-club-entry-number">
            01
          </div>

          <div class="mp-club-entry-copy">
            <span>NUOVA SQUADRA</span>
            <h3>Crea un Club</h3>

            <p>
              Scegli il nome. MatchPulse
              genererà automaticamente il
              codice da condividere.
            </p>
          </div>

          <form
            class="mp-club-form"
            onsubmit="mpCreateClub(event)"
          >
            <label for="mpClubName">
              Nome del Club
            </label>

            <input
              id="mpClubName"
              name="clubName"
              type="text"
              minlength="2"
              maxlength="40"
              placeholder="Esempio: FC Angritudi"
              autocomplete="off"
              required
            >

            <button
              type="submit"
              class="primary-btn full-btn"
            >
              CREA CLUB
            </button>
          </form>
        </section>

        <section class="mp-club-entry-card">
          <div class="mp-club-entry-number">
            02
          </div>

          <div class="mp-club-entry-copy">
            <span>CODICE INVITO</span>
            <h3>Entra in un Club</h3>

            <p>
              Inserisci il codice di sei
              caratteri ricevuto dal
              fondatore.
            </p>
          </div>

          <form
            class="mp-club-form"
            onsubmit="mpJoinClub(event)"
          >
            <label for="mpClubCode">
              Codice Club
            </label>

            <input
              id="mpClubCode"
              name="clubCode"
              class="mp-club-code-input"
              type="text"
              minlength="6"
              maxlength="6"
              placeholder="ABC234"
              autocomplete="off"
              spellcheck="false"
              required
              oninput="
                this.value =
                  this.value
                    .toUpperCase()
                    .replace(
                      /[^A-Z0-9]/g,
                      ''
                    )
              "
            >

            <button
              type="submit"
              class="secondary-btn full-btn"
            >
              ENTRA NEL CLUB
            </button>
          </form>
        </section>
      </div>

      <section class="mp-club-info-strip">
        <div>
          <strong>1</strong>
          <span>Club per giocatore</span>
        </div>

        <div>
          <strong>6</strong>
          <span>Caratteri nel codice</span>
        </div>

        <div>
          <strong>LIVE</strong>
          <span>Profili sincronizzati</span>
        </div>
      </section>
    </section>
  `;
}


/* =========================================================
   PAGINA DEL CLUB
   ========================================================= */

function mpRenderClub(
  club,
  members
) {
  const updatedTimes = members
    .map(member =>
      new Date(
        member.last_seen_at
      ).getTime()
    )
    .filter(Number.isFinite);

  const latestUpdate =
    updatedTimes.length
      ? new Date(
          Math.max(...updatedTimes)
        ).toISOString()
      : null;

  app.innerHTML = `
    <section class="section mp-club-page">
      <section class="mp-club-dashboard-head">
        <div class="mp-club-dashboard-copy">
          <span class="mp-club-eyebrow">
            IL TUO CLUB
          </span>

          <h2>
            ${mpClubEscape(
              club.club_name
            )}
          </h2>

          <div class="mp-club-code-row">
            <span>CODICE</span>

            <strong>
              ${mpClubEscape(
                club.club_code
              )}
            </strong>

            <button
              type="button"
              onclick="mpCopyClubCode()"
            >
              COPIA
            </button>
          </div>
        </div>

        <div class="mp-club-dashboard-actions">
          <button
            type="button"
            class="mp-club-refresh-btn"
            onclick="renderLockerRoom()"
          >
            AGGIORNA
          </button>

          <button
            type="button"
            class="mp-club-leave-btn"
            onclick="mpLeaveClub()"
          >
            ESCI
          </button>
        </div>
      </section>

      <section class="mp-club-summary">
        <div>
          <span>MEMBRI</span>
          <strong>${members.length}</strong>
        </div>

        <div>
          <span>FONDATORE</span>
          <strong>
            ${
              club.is_owner
                ? "TU"
                : "MEMBRO"
            }
          </strong>
        </div>

        <div>
          <span>ULTIMO AGGIORNAMENTO</span>
          <strong>
            ${mpClubEscape(
              mpClubFormatDate(
                latestUpdate
              )
            )}
          </strong>
        </div>
      </section>

      <section class="mp-club-roster-section">
        <div class="mp-club-roster-head">
          <div>
            <span>ROSA ONLINE</span>
            <h3>Membri del Club</h3>
          </div>

          <p>
            Premi una carta per aprire
            il profilo completo.
          </p>
        </div>

        <div class="mp-club-members-grid">
          ${
            members.length
              ? members
                  .map(member =>
                    mpClubMemberCard(
                      member,
                      club.owner_id
                    )
                  )
                  .join("")
              : `
                <div class="mp-club-empty">
                  Nessun membro trovato.
                </div>
              `
          }
        </div>
      </section>
    </section>
  `;
}


/* =========================================================
   CARICAMENTO PAGINA CLUB
   ========================================================= */

async function mpRenderClubPage() {
  app.innerHTML = `
    <section class="section mp-club-page">
      <div class="mp-club-loading">
        <div class="mp-club-loading-ball"></div>

        <strong>
          CARICAMENTO CLUB
        </strong>

        <span>
          Sincronizzazione con MatchPulse...
        </span>
      </div>
    </section>
  `;

  try {
    await mpEnsureClubAuth();

    const club =
      await mpGetMyClub();

    if (!club) {
      mpRenderNoClub();
      return;
    }

    MP_CLUB_CURRENT = club;

    await mpSyncMyClubProfile(
      club.club_id
    );

    const members =
      await mpFetchClubMembers(
        club.club_id
      );

    MP_CLUB_MEMBERS_CACHE =
      members;

    mpRenderClub(
      club,
      members
    );
  } catch (error) {
    console.error(
      "ERRORE PAGINA CLUB:",
      error
    );

    app.innerHTML = `
      <section class="section mp-club-page">
        <div class="mp-club-error">
          <strong>
            Impossibile caricare il Club
          </strong>

          <p>
            ${mpClubEscape(
              error?.message ||
              "Errore sconosciuto"
            )}
          </p>

          <button
            type="button"
            class="primary-btn"
            onclick="renderLockerRoom()"
          >
            RIPROVA
          </button>
        </div>
      </section>
    `;
  }
}


/* =========================================================
   DISATTIVA IL VECCHIO SISTEMA REPORT
   ========================================================= */

async function publishMatchToLockerRoom() {
  mpClubToast(
    "Le partite non devono più essere pubblicate: il profilo Club si aggiorna automaticamente."
  );
}


/* =========================================================
   COLLEGAMENTI GLOBALI
   ========================================================= */

renderLockerRoom = mpRenderClubPage;

window.renderLockerRoom =
  mpRenderClubPage;

window.mpCreateClub =
  mpCreateClub;

window.mpJoinClub =
  mpJoinClub;

window.mpLeaveClub =
  mpLeaveClub;

window.mpCopyClubCode =
  mpCopyClubCode;

window.mpOpenClubMember =
  mpOpenClubMember;

window.mpCloseClubMember =
  mpCloseClubMember;

window.mpSyncMyClubProfile =
  mpSyncMyClubProfile;

window.publishMatchToLockerRoom =
  publishMatchToLockerRoom;


/* Chiusura profilo con ESC */

if (!window.MP_CLUB_ESCAPE_READY) {
  window.MP_CLUB_ESCAPE_READY = true;

  document.addEventListener(
    "keydown",
    event => {
      if (event.key === "Escape") {
        mpCloseClubMember();
      }
    }
  );
}

/* =========================================================
   MATCHPULSE PATCH
   FOTO CLUB + PIEDE DEBOLE + MOSSE ABILITÀ
   INCOLLA ALLA FINE DI app.js
   ========================================================= */

(function () {
  if (window.MP_AVATAR_STARS_PATCH_READY) {
    return;
  }

  window.MP_AVATAR_STARS_PATCH_READY = true;

  var MP_AVATAR_BUCKET =
    "matchpulse-avatars";

  var MP_AVATAR_CACHE_KEY =
    "matchpulse_avatar_sync_v1";


  /* =======================================================
     STELLE: FUNZIONI BASE
     ======================================================= */

  function mpAbilityClamp(value) {
    var number = Math.round(
      Number(value) || 3
    );

    return Math.max(
      1,
      Math.min(5, number)
    );
  }

  function mpAbilityStarsHtml(value) {
    var amount =
      mpAbilityClamp(value);

    return `
      <span class="mp-ability-stars-on">
        ${"★".repeat(amount)}
      </span>

      <span class="mp-ability-stars-off">
        ${"★".repeat(5 - amount)}
      </span>
    `;
  }


  /* =======================================================
     AGGIUNGE I VALORI AL PROFILO
     ======================================================= */

  var mpPreviousGetPlayerProfile =
    getPlayerProfile;

  getPlayerProfile = function () {
    var profile =
      mpPreviousGetPlayerProfile();

    var saved = {};

    try {
      saved = JSON.parse(
        localStorage.getItem(
          "matchpulse_player_profile"
        ) || "{}"
      );
    } catch (error) {
      saved = {};
    }

    return {
      ...profile,

      weakFoot: mpAbilityClamp(
        saved.weakFoot ??
        profile.weakFoot ??
        3
      ),

      skillMoves: mpAbilityClamp(
        saved.skillMoves ??
        profile.skillMoves ??
        3
      )
    };
  };

  window.getPlayerProfile =
    getPlayerProfile;


  /* =======================================================
     CONTROLLI STELLE NEL PROFILO
     ======================================================= */

  function mpProfileStarControl(
    fieldName,
    label,
    value
  ) {
    var selected =
      mpAbilityClamp(value);

    var buttons = "";

    for (
      var star = 1;
      star <= 5;
      star++
    ) {
      buttons += `
        <button
          type="button"
          class="
            mp-profile-star-button
            ${star <= selected
              ? "is-active"
              : ""}
          "
          data-value="${star}"
          aria-pressed="${
            star <= selected
              ? "true"
              : "false"
          }"
          onclick="
            mpSetProfileStars(
              '${fieldName}',
              ${star}
            )
          "
        >
          ★
        </button>
      `;
    }

    return `
      <div
        class="mp-profile-star-field"
        data-star-name="${fieldName}"
      >
        <div class="mp-profile-star-head">
          <label>${label}</label>

          <strong
            data-star-number="${fieldName}"
          >
            ${selected}/5
          </strong>
        </div>

        <input
          type="hidden"
          name="${fieldName}"
          value="${selected}"
        >

        <div class="mp-profile-star-buttons">
          ${buttons}
        </div>
      </div>
    `;
  }

  function mpSetProfileStars(
    fieldName,
    value
  ) {
    var form = document.querySelector(
      ".profile-setup-form"
    );

    if (!form) {
      return;
    }

    var selected =
      mpAbilityClamp(value);

    var field =
      form.querySelector(
        `[data-star-name="${fieldName}"]`
      );

    var input =
      form.elements[fieldName];

    if (input) {
      input.value = selected;
    }

    if (!field) {
      return;
    }

    var numberLabel =
      field.querySelector(
        `[data-star-number="${fieldName}"]`
      );

    if (numberLabel) {
      numberLabel.textContent =
        `${selected}/5`;
    }

    field
      .querySelectorAll(
        ".mp-profile-star-button"
      )
      .forEach(button => {
        var buttonValue =
          Number(
            button.dataset.value
          );

        var active =
          buttonValue <= selected;

        button.classList.toggle(
          "is-active",
          active
        );

        button.setAttribute(
          "aria-pressed",
          active ? "true" : "false"
        );
      });
  }

  window.mpSetProfileStars =
    mpSetProfileStars;


  function mpInsertProfileStarFields() {
    var form = document.querySelector(
      ".profile-setup-form"
    );

    if (
      !form ||
      form.querySelector(
        ".mp-profile-star-grid"
      )
    ) {
      return;
    }

    var profile =
      getPlayerProfile();

    var submitButton =
      form.querySelector(
        'button[type="submit"]'
      );

    if (!submitButton) {
      return;
    }

    submitButton.insertAdjacentHTML(
      "beforebegin",
      `
        <section class="mp-profile-star-section">
          <div class="mp-profile-star-title">
            <span>CARATTERISTICHE</span>
            <h3>Abilità giocatore</h3>
          </div>

          <div class="mp-profile-star-grid">
            ${mpProfileStarControl(
              "weakFoot",
              "Piede debole",
              profile.weakFoot
            )}

            ${mpProfileStarControl(
              "skillMoves",
              "Mosse abilità",
              profile.skillMoves
            )}
          </div>
        </section>
      `
    );
  }


  /* Avvolge la pagina profilo esistente */

  var mpPreviousRenderProfileSetup =
    renderProfileSetup;

  renderProfileSetup = function (
    editMode = false
  ) {
    mpPreviousRenderProfileSetup(
      editMode
    );

    mpInsertProfileStarFields();
  };

  window.renderProfileSetup =
    renderProfileSetup;


  /* =======================================================
     SALVATAGGIO PROFILO CON STELLE
     ======================================================= */

  function mpProfileFieldValue(
    form,
    fieldName,
    fallback
  ) {
    var field =
      form.elements[fieldName];

    if (!field) {
      return fallback;
    }

    return field.value;
  }

  savePlayerProfile = function (event) {
    event.preventDefault();

    var form =
      event.currentTarget ||
      event.target;

    var current =
      getPlayerProfile();

    var selectedPhoto =
      typeof pendingProfilePhoto !==
        "undefined" &&
      pendingProfilePhoto
        ? pendingProfilePhoto
        : current.photo;

    var profile = {
      ...current,

      name:
        String(
          mpProfileFieldValue(
            form,
            "name",
            current.name
          )
        ).trim() || "PLAYER",

      role:
        String(
          mpProfileFieldValue(
            form,
            "role",
            current.role
          )
        )
          .trim()
          .toUpperCase()
          .slice(0, 15) || "CC",

      shirtNumber:
        String(
          mpProfileFieldValue(
            form,
            "shirtNumber",
            current.shirtNumber
          )
        ).trim() || "10",

      foot:
        String(
          mpProfileFieldValue(
            form,
            "foot",
            current.foot
          )
        ),

      playStyle:
        String(
          mpProfileFieldValue(
            form,
            "playStyle",
            current.playStyle
          )
        ),

      team:
        String(
          mpProfileFieldValue(
            form,
            "team",
            current.team || ""
          )
        ).trim(),

      photo:
        selectedPhoto ||
        "profile.jpg",

      photoX:
        Number(
          mpProfileFieldValue(
            form,
            "photoX",
            current.photoX
          )
        ),

      photoY:
        Number(
          mpProfileFieldValue(
            form,
            "photoY",
            current.photoY
          )
        ),

      photoZoom:
        Number(
          mpProfileFieldValue(
            form,
            "photoZoom",
            current.photoZoom
          )
        ),

      weakFoot:
        mpAbilityClamp(
          mpProfileFieldValue(
            form,
            "weakFoot",
            current.weakFoot
          )
        ),

      skillMoves:
        mpAbilityClamp(
          mpProfileFieldValue(
            form,
            "skillMoves",
            current.skillMoves
          )
        ),

      completed: true
    };

    savePlayerProfileData(profile);

    if (
      typeof toast === "function"
    ) {
      toast("Profilo salvato");
    }

    setRoute("home");

    /*
      Se il giocatore è già dentro
      un Club, aggiorna anche Supabase.
    */

    setTimeout(async function () {
      try {
        if (
          typeof mpGetMyClub !==
          "function"
        ) {
          return;
        }

        var club =
          await mpGetMyClub();

        if (
          club &&
          club.club_id &&
          typeof mpSyncMyClubProfile ===
            "function"
        ) {
          await mpSyncMyClubProfile(
            club.club_id
          );
        }
      } catch (error) {
        console.warn(
          "Sincronizzazione profilo Club:",
          error
        );
      }
    }, 0);
  };

  window.savePlayerProfile =
    savePlayerProfile;


  /* =======================================================
     STELLE SULLA CARTA PRINCIPALE
     ======================================================= */

  var mpPreviousPlayerCard =
    playerCard;

  playerCard = function (rating) {
    var html =
      mpPreviousPlayerCard(rating);

    if (
      html.includes(
        "mp-card-ability-stars"
      )
    ) {
      return html;
    }

    var profile =
      getPlayerProfile();

    var abilityHtml = `
      <div class="mp-card-ability-stars">
        <div>
          <span>PIEDE DEBOLE</span>

          <strong>
            ${mpAbilityStarsHtml(
              profile.weakFoot
            )}
          </strong>
        </div>

        <div>
          <span>MOSSE ABILITÀ</span>

          <strong>
            ${mpAbilityStarsHtml(
              profile.skillMoves
            )}
          </strong>
        </div>
      </div>
    `;

    return html.replace(
  "</article>",
  `
    ${abilityHtml}
  </article>
  `
);
  };

  window.playerCard =
    playerCard;


  /* =======================================================
     CONVERSIONE FOTO LOCALE IN FILE
     ======================================================= */

  function mpAvatarHash(value) {
    var text =
      String(value || "");

    var hash = 2166136261;

    for (
      var index = 0;
      index < text.length;
      index++
    ) {
      hash ^= text.charCodeAt(index);

      hash = Math.imul(
        hash,
        16777619
      );
    }

    return (
      hash >>> 0
    ).toString(16);
  }

  function mpDataUrlToBlob(dataUrl) {
    var parts =
      String(dataUrl).split(",");

    if (parts.length !== 2) {
      throw new Error(
        "Formato foto non valido"
      );
    }

    var mimeMatch =
      parts[0].match(
        /data:(.*?);base64/
      );

    var mimeType =
      mimeMatch?.[1] ||
      "image/jpeg";

    var binary =
      atob(parts[1]);

    var bytes =
      new Uint8Array(
        binary.length
      );

    for (
      var index = 0;
      index < binary.length;
      index++
    ) {
      bytes[index] =
        binary.charCodeAt(index);
    }

    return new Blob(
      [bytes],
      {
        type: mimeType
      }
    );
  }

  function mpReadAvatarCache() {
    try {
      return JSON.parse(
        localStorage.getItem(
          MP_AVATAR_CACHE_KEY
        ) || "{}"
      );
    } catch (error) {
      return {};
    }
  }

  function mpSaveAvatarCache(data) {
    localStorage.setItem(
      MP_AVATAR_CACHE_KEY,
      JSON.stringify(data)
    );
  }

  function mpAvatarExtension(mimeType) {
    if (
      mimeType === "image/png"
    ) {
      return "png";
    }

    if (
      mimeType === "image/webp"
    ) {
      return "webp";
    }

    return "jpg";
  }


  /* =======================================================
     CARICA LA FOTO SU SUPABASE STORAGE
     ======================================================= */

  async function mpSyncClubAvatar(
    user
  ) {
    var profile =
      getPlayerProfile();

    var source =
      String(
        profile.photo || ""
      );

    var cache =
      mpReadAvatarCache();

    /*
      profile.jpg è la foto predefinita:
      non deve essere caricata.
    */

    if (
      !source.startsWith(
        "data:image/"
      )
    ) {
      if (
        cache.userId === user.id &&
        cache.path
      ) {
        return cache.path;
      }

      return null;
    }

    var signature =
      mpAvatarHash(source);

    if (
      cache.userId === user.id &&
      cache.signature === signature &&
      cache.path
    ) {
      return cache.path;
    }

    var blob =
      mpDataUrlToBlob(source);

    var extension =
      mpAvatarExtension(
        blob.type
      );

    var filePath =
      `${user.id}/avatar-${signature}.${extension}`;

    var uploadResult =
      await matchpulseSupabase
        .storage
        .from(MP_AVATAR_BUCKET)
        .upload(
          filePath,
          blob,
          {
            cacheControl: "3600",
            contentType:
              blob.type ||
              "image/jpeg",
            upsert: true
          }
        );

    if (uploadResult.error) {
      throw uploadResult.error;
    }

    /*
      Elimina la vecchia versione dopo
      che la nuova è stata caricata.
    */

    if (
      cache.userId === user.id &&
      cache.path &&
      cache.path !== filePath
    ) {
      try {
        await matchpulseSupabase
          .storage
          .from(MP_AVATAR_BUCKET)
          .remove([
            cache.path
          ]);
      } catch (error) {
        console.warn(
          "Vecchia foto non eliminata:",
          error
        );
      }
    }

    mpSaveAvatarCache({
      userId: user.id,
      signature: signature,
      path: filePath
    });

    return filePath;
  }


  /* =======================================================
     URL PUBBLICO DELLA FOTO
     ======================================================= */

  function mpClubAvatarPublicUrl(
    member
  ) {
    var path =
      String(
        member?.avatar_path || ""
      );

    if (
      !path ||
      !matchpulseSupabase
    ) {
      return "";
    }

    var result =
      matchpulseSupabase
        .storage
        .from(MP_AVATAR_BUCKET)
        .getPublicUrl(path);

    return (
      result?.data?.publicUrl ||
      ""
    );
  }

  window.mpClubAvatarPublicUrl =
    mpClubAvatarPublicUrl;

  /*
    getPublicUrl crea l'indirizzo della
    foto dentro il bucket pubblico.
  */


  /* =======================================================
     SINCRONIZZAZIONE PROFILO CLUB COMPLETA
     ======================================================= */

  mpSyncMyClubProfile =
    async function (clubId) {
      var user =
        await mpEnsureClubAuth();

      var profile =
        mpClubGetProfile();

      var cardStats =
        mpClubGetCardStats();

      var ovr =
        mpClubCalculateOvr(
          cardStats
        );

      var playstyles =
        mpClubGetPlayStylesData();

      var avatarPath = null;

      try {
        avatarPath =
          await mpSyncClubAvatar(
            user
          );
      } catch (error) {
        console.error(
          "ERRORE FOTO CLUB:",
          error
        );

        if (
          typeof mpClubToast ===
          "function"
        ) {
          mpClubToast(
            "Profilo aggiornato, ma foto non sincronizzata"
          );
        }
      }

      var memberUpdate = {
        player_name:
          profile.name,

        role:
          profile.role,

        ovr: ovr,

        tier:
          mpClubTierFromOvr(ovr),

        shirt_number:
          profile.shirtNumber,

        preferred_foot:
          profile.foot,

        profile_style:
          profile.playStyle,

        weak_foot:
          mpAbilityClamp(
            profile.weakFoot
          ),

        skill_moves:
          mpAbilityClamp(
            profile.skillMoves
          ),

        card_stats:
          cardStats,

        playstyles:
          playstyles,

        photo_x:
          profile.photoX,

        photo_y:
          profile.photoY,

        photo_zoom:
          profile.photoZoom,

        last_seen_at:
          new Date().toISOString()
      };

      /*
        Non cancella una foto esistente
        quando non c'è un nuovo upload.
      */

      if (
        typeof avatarPath ===
        "string"
      ) {
        memberUpdate.avatar_path =
          avatarPath;
      }

      var result =
        await matchpulseSupabase
          .from(
            "matchpulse_club_members"
          )
          .update(memberUpdate)
          .eq("club_id", clubId)
          .eq("user_id", user.id);

      if (result.error) {
        throw result.error;
      }

      return memberUpdate;
    };

  window.mpSyncMyClubProfile =
    mpSyncMyClubProfile;


  /* =======================================================
     RECUPERA ANCHE POSIZIONE E ZOOM FOTO
     ======================================================= */

  mpFetchClubMembers =
    async function (clubId) {
      var result =
        await matchpulseSupabase
          .from(
            "matchpulse_club_members"
          )
          .select(`
            club_id,
            user_id,
            player_name,
            role,
            ovr,
            tier,
            shirt_number,
            preferred_foot,
            profile_style,
            weak_foot,
            skill_moves,
            card_stats,
            playstyles,
            avatar_path,
            photo_x,
            photo_y,
            photo_zoom,
            joined_at,
            updated_at,
            last_seen_at
          `)
          .eq("club_id", clubId)
          .order(
            "ovr",
            {
              ascending: false
            }
          )
          .order(
            "player_name",
            {
              ascending: true
            }
          );

      if (result.error) {
        throw result.error;
      }

      return Array.isArray(
        result.data
      )
        ? result.data
        : [];
    };

  window.mpFetchClubMembers =
    mpFetchClubMembers;


  /* =======================================================
     FOTO NELLA CARTA RIDOTTA DEL CLUB
     ======================================================= */

  var mpPreviousClubMemberCard =
    mpClubMemberCard;

  mpClubMemberCard = function (
    member,
    ownerId
  ) {
    var html =
      mpPreviousClubMemberCard(
        member,
        ownerId
      );

    var photoUrl =
      mpClubAvatarPublicUrl(
        member
      );

    if (!photoUrl) {
      return html;
    }

    var initials =
      mpClubInitials(
        member.player_name
      );

    var photoX =
      Number(
        member.photo_x ?? 50
      );

    var photoY =
      Number(
        member.photo_y ?? 8
      );

    var photoZoom =
      Number(
        member.photo_zoom ?? 1.02
      );

    var replacement = `
      <div class="mp-club-member-avatar">
        <img
          src="${mpClubEscape(
            photoUrl
          )}"
          alt="${mpClubEscape(
            member.player_name ||
            "Giocatore"
          )}"
          style="
            object-position:
              ${photoX}% ${photoY}%;
            transform:
              scale(${photoZoom});
          "
          onerror="
            this.remove();
            this.parentElement.textContent =
              '${mpClubEscape(initials)}';
          "
        >
      </div>
    `;

    return html.replace(
      /<div class="mp-club-member-avatar">[\s\S]*?<\/div>/,
      replacement
    );
  };

  window.mpClubMemberCard =
    mpClubMemberCard;


  /* =======================================================
     FOTO NEL PROFILO COMPLETO DEL MEMBRO
     ======================================================= */

  var mpPreviousOpenClubMember =
    mpOpenClubMember;

  mpOpenClubMember = function (
    userId
  ) {
    mpPreviousOpenClubMember(
      userId
    );

    var member =
      MP_CLUB_MEMBERS_CACHE.find(
        item =>
          item.user_id === userId
      );

    if (!member) {
      return;
    }

    var photoUrl =
      mpClubAvatarPublicUrl(
        member
      );

    if (!photoUrl) {
      return;
    }

    var avatar =
      document.querySelector(
        "#mpClubMemberModal " +
        ".mp-club-profile-avatar"
      );

    if (!avatar) {
      return;
    }

    var initials =
      mpClubInitials(
        member.player_name
      );

    var photoX =
      Number(
        member.photo_x ?? 50
      );

    var photoY =
      Number(
        member.photo_y ?? 8
      );

    var photoZoom =
      Number(
        member.photo_zoom ?? 1.02
      );

    avatar.innerHTML = `
      <img
        src="${mpClubEscape(
          photoUrl
        )}"
        alt="${mpClubEscape(
          member.player_name ||
          "Giocatore"
        )}"
        style="
          object-position:
            ${photoX}% ${photoY}%;
          transform:
            scale(${photoZoom});
        "
        onerror="
          this.remove();
          this.parentElement.textContent =
            '${mpClubEscape(initials)}';
        "
      >
    `;
  };

  window.mpOpenClubMember =
    mpOpenClubMember;
})();

/* =========================================================
   MATCHPULSE PATCH V2
   BADGE ABILITÀ PREMIUM + FIX FOTO CLUB
   INCOLLA ALLA FINE DI app.js
   ========================================================= */

(function () {
  if (window.MP_CLUB_VISUAL_FIX_V2) {
    return;
  }

  window.MP_CLUB_VISUAL_FIX_V2 = true;

  const MP_AVATAR_BUCKET_V2 =
    "matchpulse-avatars";


  /* =======================================================
     VALORI ABILITÀ
     ======================================================= */

  function mpPolishAbilityValue(value) {
    const number = Math.round(
      Number(value) || 3
    );

    return Math.max(
      1,
      Math.min(5, number)
    );
  }


  /* =======================================================
     CINQUE STELLE UNITE NEL PROFILO CLUB
     ======================================================= */

  function mpPolishClubStars(value) {
    const amount =
      mpPolishAbilityValue(value);

    let stars = "";

    for (
      let index = 1;
      index <= 5;
      index++
    ) {
      stars += `
        <span class="
          mp-club-single-star
          ${index <= amount
            ? "is-active"
            : ""}
        ">
          ★
        </span>
      `;
    }

    return `
      <span
        class="mp-club-unified-stars"
        aria-label="${amount} stelle su 5"
      >
        ${stars}
      </span>
    `;
  }

  mpClubStars =
    mpPolishClubStars;

  window.mpClubStars =
    mpPolishClubStars;


  /* =======================================================
     INDICATORE A CINQUE LIVELLI DELLA CARTA
     ======================================================= */

  function mpCardAbilityMeter(value) {
    const amount =
      mpPolishAbilityValue(value);

    let segments = "";

    for (
      let index = 1;
      index <= 5;
      index++
    ) {
      segments += `
        <i class="${
          index <= amount
            ? "is-active"
            : ""
        }"></i>
      `;
    }

    return segments;
  }

  function mpCardAbilityFeature(
    code,
    label,
    value
  ) {
    const amount =
      mpPolishAbilityValue(value);

    return `
      <div class="mp-card-feature">
        <div class="mp-card-feature-code">
          ${code}
        </div>

        <div class="mp-card-feature-main">
          <span>${label}</span>

          <div class="mp-card-feature-value">
            <strong>${amount}</strong>
            <b>★</b>
          </div>

          <div class="mp-card-feature-meter">
            ${mpCardAbilityMeter(amount)}
          </div>
        </div>
      </div>
    `;
  }


  /* =======================================================
     NUOVI BADGE SULLA CARTA
     ======================================================= */

  if (
    typeof playerCard === "function"
  ) {
    const mpCardBeforePolish =
      playerCard;

    playerCard = function (rating) {
      let html =
        mpCardBeforePolish(rating);

      if (
        html.includes(
          "mp-card-premium-features"
        )
      ) {
        return html;
      }

      const profile =
        getPlayerProfile();

      const features = `
        <div class="mp-card-premium-features">
          ${mpCardAbilityFeature(
            "WF",
            "PIEDE DEBOLE",
            profile.weakFoot
          )}

          ${mpCardAbilityFeature(
            "SM",
            "MOSSE ABILITÀ",
            profile.skillMoves
          )}
        </div>
      `;

      if (
        html.includes(
          '<div class="player-stats">'
        )
      ) {
        return html.replace(
          '<div class="player-stats">',
          `
            ${features}
            <div class="player-stats">
          `
        );
      }

      return html.replace(
        "</article>",
        `
          ${features}
        </article>
        `
      );
    };

    window.playerCard =
      playerCard;
  }


  /* =======================================================
     HASH DELLA FOTO
     ======================================================= */

  function mpClubPhotoHash(value) {
    const text =
      String(value || "");

    let hash = 2166136261;

    /*
      Per foto molto grandi legge dei
      campioni senza rallentare l'app.
    */

    const step = Math.max(
      1,
      Math.floor(
        text.length / 25000
      )
    );

    for (
      let index = 0;
      index < text.length;
      index += step
    ) {
      hash ^= text.charCodeAt(index);

      hash = Math.imul(
        hash,
        16777619
      );
    }

    hash ^= text.length;

    return (
      hash >>> 0
    ).toString(16);
  }


  /* =======================================================
     DATA URL → BLOB
     ======================================================= */

  function mpClubDataUrlToBlob(
    dataUrl
  ) {
    const parts =
      String(dataUrl).split(",");

    if (parts.length < 2) {
      throw new Error(
        "Formato della foto non valido"
      );
    }

    const header = parts[0];
    const content =
      parts.slice(1).join(",");

    const mimeMatch =
      header.match(
        /data:(.*?)(;|$)/
      );

    const mimeType =
      mimeMatch?.[1] ||
      "image/jpeg";

    let bytes;

    if (
      header.includes(";base64")
    ) {
      const binary =
        atob(content);

      bytes =
        new Uint8Array(
          binary.length
        );

      for (
        let index = 0;
        index < binary.length;
        index++
      ) {
        bytes[index] =
          binary.charCodeAt(index);
      }
    } else {
      const decoded =
        decodeURIComponent(content);

      bytes =
        new TextEncoder()
          .encode(decoded);
    }

    return new Blob(
      [bytes],
      {
        type: mimeType
      }
    );
  }


  /* =======================================================
     QUALSIASI SORGENTE FOTO → BLOB
     ======================================================= */

  async function mpClubPhotoToBlob(
    source
  ) {
    const value =
      String(source || "").trim();

    if (!value) {
      return null;
    }

    const cleanValue =
      value
        .split("?")[0]
        .toLowerCase();

    /*
      Non carica la foto predefinita.
    */

    if (
      cleanValue === "profile.jpg" ||
      cleanValue.endsWith(
        "/profile.jpg"
      )
    ) {
      return null;
    }

    if (
      value.startsWith(
        "data:image/"
      )
    ) {
      return mpClubDataUrlToBlob(
        value
      );
    }

    /*
      Supporta anche blob URL,
      indirizzi HTTP e file locali
      appartenenti alla web app.
    */

    const response =
      await fetch(value);

    if (!response.ok) {
      throw new Error(
        `Foto non leggibile: ${response.status}`
      );
    }

    const blob =
      await response.blob();

    if (
      !String(blob.type)
        .startsWith("image/")
    ) {
      throw new Error(
        "Il file selezionato non è un'immagine"
      );
    }

    return blob;
  }

  function mpClubPhotoExtension(
    mimeType
  ) {
    const type =
      String(mimeType || "")
        .toLowerCase();

    if (
      type.includes("png")
    ) {
      return "png";
    }

    if (
      type.includes("webp")
    ) {
      return "webp";
    }

    return "jpg";
  }


  /* =======================================================
     UPLOAD FORZATO FOTO
     ======================================================= */

  async function mpUploadMyClubPhoto(
    user
  ) {
    const profile =
      getPlayerProfile();

    const source =
      String(
        profile.photo || ""
      );

    const blob =
      await mpClubPhotoToBlob(
        source
      );

    if (!blob) {
      return "";
    }

    const extension =
      mpClubPhotoExtension(
        blob.type
      );

    const signature =
      mpClubPhotoHash(source);

    const path =
      `${user.id}/avatar-${signature}.${extension}`;

    const {
  data,
  error
} =
  await matchpulseSupabase
    .storage
    .from(
      MP_AVATAR_BUCKET_V2
    )
    .upload(
      path,
      blob,
      {
        cacheControl: "3600",

        contentType:
          blob.type ||
          "image/jpeg",

        /*
          IMPORTANTE:
          niente upsert.

          Se la stessa foto esiste già,
          usiamo semplicemente il file
          esistente invece di tentare
          di sovrascriverlo.
        */
        upsert: false
      }
    );


if (error) {
  const errorText =
    String(
      error?.message ||
      error?.error ||
      ""
    ).toLowerCase();


  const errorStatus =
    Number(
      error?.statusCode ||
      error?.status ||
      0
    );


  const alreadyExists =
    errorStatus === 409 ||
    errorText.includes(
      "already exists"
    ) ||
    errorText.includes(
      "resource already exists"
    ) ||
    errorText.includes(
      "duplicate"
    );


  /*
    Se il file esiste già è PERFETTO:
    non dobbiamo ricaricarlo.

    Restituiamo comunque il path,
    così avatar_path viene salvato
    nella riga del Club.
  */
  if (alreadyExists) {
    return path;
  }


  console.error(
    "UPLOAD AVATAR COMPLETO:",
    error
  );

  throw error;
}


return (
  data?.path ||
  path
);
  }


  /* =======================================================
     SINCRONIZZAZIONE COMPLETA PROFILO
     ======================================================= */

  mpSyncMyClubProfile =
    async function (clubId) {
      const user =
        await mpEnsureClubAuth();

      const profile =
        mpClubGetProfile();

      const cardStats =
        mpClubGetCardStats();

      const ovr =
        mpClubCalculateOvr(
          cardStats
        );

      const playstyles =
        mpClubGetPlayStylesData();

      let avatarPath = "";
      let avatarError = null;

      try {
        avatarPath =
          await mpUploadMyClubPhoto(
            user
          );
      } catch (error) {
        avatarError = error;

        console.error(
          "ERRORE SINCRONIZZAZIONE FOTO:",
          error
        );
      }

      const updateData = {
        player_name:
          profile.name,

        role:
          profile.role,

        ovr: ovr,

        tier:
          mpClubTierFromOvr(ovr),

        shirt_number:
          profile.shirtNumber,

        preferred_foot:
          profile.foot,

        profile_style:
          profile.playStyle,

        weak_foot:
          mpPolishAbilityValue(
            profile.weakFoot
          ),

        skill_moves:
          mpPolishAbilityValue(
            profile.skillMoves
          ),

        card_stats:
          cardStats,

        playstyles:
          playstyles,

        photo_x:
          profile.photoX,

        photo_y:
          profile.photoY,

        photo_zoom:
          profile.photoZoom,

        last_seen_at:
          new Date().toISOString()
      };

      /*
        Non cancella la vecchia foto
        quando non ne è stata scelta una.
      */

      if (avatarPath) {
        updateData.avatar_path =
          avatarPath;
      }

      const {
        error
      } =
        await matchpulseSupabase
          .from(
            "matchpulse_club_members"
          )
          .update(updateData)
          .eq(
            "club_id",
            clubId
          )
          .eq(
            "user_id",
            user.id
          );

      if (error) {
        throw error;
      }

      if (avatarError) {
        mpClubToast(
          `Profilo aggiornato, foto non caricata: ${
            avatarError.message ||
            "errore Storage"
          }`
        );
      }

      return updateData;
    };

  window.mpSyncMyClubProfile =
    mpSyncMyClubProfile;


  /* =======================================================
     RIPARAZIONE MANUALE FOTO
     ======================================================= */

  async function mpRepairClubPhoto() {
    try {
      const club =
        await mpGetMyClub();

      if (!club?.club_id) {
        mpClubToast(
          "Non sei ancora dentro un Club"
        );
        return;
      }

      mpClubToast(
        "Caricamento foto in corso..."
      );

      await mpSyncMyClubProfile(
        club.club_id
      );

      await renderLockerRoom();

      mpClubToast(
        "Foto Club aggiornata"
      );
    } catch (error) {
      console.error(
        "RIPARAZIONE FOTO CLUB:",
        error
      );

      mpClubToast(
        error?.message ||
        "Errore caricamento foto"
      );

      throw error;
    }
  }

  window.mpRepairClubPhoto =
    mpRepairClubPhoto;
})();

/* =========================================================
   MATCHPULSE - FIX FOTO CLUB V3
   FOTO AFFIDABILE + STELLE PROFILO UNITE
   ========================================================= */

(function () {
  if (window.MP_CLUB_FIX_V3_READY) {
    return;
  }

  window.MP_CLUB_FIX_V3_READY = true;

  const MP_CLUB_AVATAR_BUCKET =
    "matchpulse-avatars";


  /* =======================================================
     SUPPORTO STELLE
     ======================================================= */

  function mpV3StarValue(value) {
    const number = Math.round(
      Number(value) || 3
    );

    return Math.max(
      1,
      Math.min(5, number)
    );
  }

  function mpV3Stars(value) {
    const amount =
      mpV3StarValue(value);

    let html = "";

    for (
      let index = 1;
      index <= 5;
      index++
    ) {
      html += `
        <span class="
          mp-club-single-star
          ${index <= amount
            ? "is-active"
            : ""}
        ">★</span>
      `;
    }

    return `
      <span class="mp-club-unified-stars">
        ${html}
      </span>
    `;
  }

  mpClubStars = mpV3Stars;
  window.mpClubStars = mpV3Stars;


  /* =======================================================
     TIMEOUT PER EVITARE PROMISE INFINITA
     ======================================================= */

  function mpV3Timeout(
    promise,
    milliseconds,
    message
  ) {
    return Promise.race([
      promise,

      new Promise((resolve, reject) => {
        setTimeout(() => {
          reject(
            new Error(message)
          );
        }, milliseconds);
      })
    ]);
  }


  /* =======================================================
     DATA URL IN BLOB
     ======================================================= */

  function mpV3DataUrlToBlob(dataUrl) {
    const parts =
      String(dataUrl).split(",");

    if (parts.length < 2) {
      throw new Error(
        "Formato della foto non valido"
      );
    }

    const header = parts[0];

    const content =
      parts.slice(1).join(",");

    const mimeMatch =
      header.match(
        /data:(.*?)(;|$)/
      );

    const mimeType =
      mimeMatch?.[1] ||
      "image/jpeg";

    const binary =
      atob(content);

    const bytes =
      new Uint8Array(
        binary.length
      );

    for (
      let index = 0;
      index < binary.length;
      index++
    ) {
      bytes[index] =
        binary.charCodeAt(index);
    }

    return new Blob(
      [bytes],
      {
        type: mimeType
      }
    );
  }


  /* =======================================================
     RECUPERA IL FILE DELLA FOTO
     ======================================================= */

  async function mpV3PhotoBlob(source) {
    const value =
      String(source || "").trim();

    if (
      !value ||
      value === "profile.jpg" ||
      value.endsWith("/profile.jpg")
    ) {
      throw new Error(
        "Nel profilo è ancora impostata la foto predefinita"
      );
    }

    if (
      value.startsWith(
        "data:image/"
      )
    ) {
      return mpV3DataUrlToBlob(
        value
      );
    }

    const response =
      await mpV3Timeout(
        fetch(value),
        15000,
        "Lettura della foto scaduta"
      );

    if (!response.ok) {
      throw new Error(
        `Foto non leggibile: ${response.status}`
      );
    }

    const blob =
      await response.blob();

    if (
      !String(blob.type)
        .startsWith("image/")
    ) {
      throw new Error(
        "Il file del profilo non è un'immagine"
      );
    }

    return blob;
  }

  function mpV3Extension(type) {
    const mime =
      String(type || "")
        .toLowerCase();

    if (mime.includes("png")) {
      return "png";
    }

    if (mime.includes("webp")) {
      return "webp";
    }

    return "jpg";
  }


  /* =======================================================
     URL PUBBLICO
     ======================================================= */

  function mpV3PublicAvatarUrl(
    member
  ) {
    const path =
      String(
        member?.avatar_path || ""
      );

    if (!path) {
      return "";
    }

    const result =
      matchpulseSupabase
        .storage
        .from(
          MP_CLUB_AVATAR_BUCKET
        )
        .getPublicUrl(path);

    const url =
      result?.data?.publicUrl || "";

    if (!url) {
      return "";
    }

    return `${url}?v=${
      encodeURIComponent(
        member.updated_at ||
        member.last_seen_at ||
        Date.now()
      )
    }`;
  }

  window.mpV3PublicAvatarUrl =
    mpV3PublicAvatarUrl;


  /* =======================================================
     CARICA E SALVA LA FOTO
     ======================================================= */

  async function mpRepairClubPhotoNow() {
    const user =
      await mpEnsureClubAuth();

    const club =
      await mpGetMyClub();

    if (!club?.club_id) {
      throw new Error(
        "Non sei ancora dentro un Club"
      );
    }

    const profile =
      getPlayerProfile();

    console.log(
      "FOTO LOCALE PROFILO:",
      profile.photo
        ? String(profile.photo)
            .slice(0, 80)
        : "vuota"
    );

    const blob =
      await mpV3PhotoBlob(
        profile.photo
      );

    console.log(
      "DIMENSIONE FOTO:",
      Math.round(
        blob.size / 1024
      ),
      "KB"
    );

    const extension =
      mpV3Extension(blob.type);

    /*
      Nome sempre nuovo:
      non dipende dall'upsert e non resta
      bloccato su una versione precedente.
    */

    const avatarPath =
      `${user.id}/avatar-${Date.now()}.${extension}`;

    const uploadResult =
      await mpV3Timeout(
        matchpulseSupabase
          .storage
          .from(
            MP_CLUB_AVATAR_BUCKET
          )
          .upload(
            avatarPath,
            blob,
            {
              cacheControl: "3600",
              contentType:
                blob.type ||
                "image/jpeg",
              upsert: false
            }
          ),
        20000,
        "Upload della foto scaduto dopo 20 secondi"
      );

    if (uploadResult.error) {
      throw uploadResult.error;
    }

    console.log(
      "FOTO CARICATA:",
      uploadResult.data
    );

    const updateResult =
      await mpV3Timeout(
        matchpulseSupabase
          .from(
            "matchpulse_club_members"
          )
          .update({
            avatar_path:
              avatarPath,

            photo_x:
              Number(
                profile.photoX ?? 50
              ),

            photo_y:
              Number(
                profile.photoY ?? 8
              ),

            photo_zoom:
              Number(
                profile.photoZoom ??
                1.02
              ),

            weak_foot:
              mpV3StarValue(
                profile.weakFoot
              ),

            skill_moves:
              mpV3StarValue(
                profile.skillMoves
              ),

            last_seen_at:
              new Date().toISOString()
          })
          .eq(
            "club_id",
            club.club_id
          )
          .eq(
            "user_id",
            user.id
          )
          .select(`
            avatar_path,
            photo_x,
            photo_y,
            photo_zoom,
            weak_foot,
            skill_moves,
            updated_at
          `)
          .single(),
        20000,
        "Aggiornamento profilo scaduto dopo 20 secondi"
      );

    if (updateResult.error) {
      throw updateResult.error;
    }

    console.log(
      "RIGA AGGIORNATA:",
      updateResult.data
    );

    /*
      Elimina la cache del vecchio sistema.
    */

    localStorage.removeItem(
      "matchpulse_avatar_sync_v1"
    );

    await renderLockerRoom();

    if (
      typeof toast === "function"
    ) {
      toast(
        "Foto Club caricata correttamente"
      );
    }

    return {
      success: true,
      avatarPath:
        avatarPath,

      row:
        updateResult.data
    };
  }

  window.mpRepairClubPhotoNow =
    mpRepairClubPhotoNow;


  /* =======================================================
     FOTO NELLA CARTA DELLA ROSA
     ======================================================= */

  const mpV3PreviousMemberCard =
    mpClubMemberCard;

  mpClubMemberCard = function (
    member,
    ownerId
  ) {
    let html =
      mpV3PreviousMemberCard(
        member,
        ownerId
      );

    const photoUrl =
      mpV3PublicAvatarUrl(
        member
      );

    if (!photoUrl) {
      return html;
    }

    const initials =
      mpClubInitials(
        member.player_name
      );

    const photoX =
      Number(
        member.photo_x ?? 50
      );

    const photoY =
      Number(
        member.photo_y ?? 8
      );

    const photoZoom =
      Number(
        member.photo_zoom ?? 1.02
      );

    const avatarHtml = `
      <div class="mp-club-member-avatar">
        <img
          src="${mpClubEscape(
            photoUrl
          )}"
          alt="${mpClubEscape(
            member.player_name ||
            "Giocatore"
          )}"
          style="
            object-position:
              ${photoX}% ${photoY}%;
            transform:
              scale(${photoZoom});
          "
          onerror="
            this.remove();
            this.parentElement.textContent =
              '${mpClubEscape(initials)}';
          "
        >
      </div>
    `;

    return html.replace(
      /<div class="mp-club-member-avatar">[\s\S]*?<\/div>/,
      avatarHtml
    );
  };

  window.mpClubMemberCard =
    mpClubMemberCard;


  /* =======================================================
     FOTO E STELLE NEL PROFILO APERTO
     ======================================================= */

  const mpV3PreviousOpenMember =
    mpOpenClubMember;

  mpOpenClubMember = function (
    userId
  ) {
    mpV3PreviousOpenMember(
      userId
    );

    const member =
      MP_CLUB_MEMBERS_CACHE.find(
        item =>
          item.user_id === userId
      );

    if (!member) {
      return;
    }

    const modal =
      document.getElementById(
        "mpClubMemberModal"
      );

    if (!modal) {
      return;
    }

    const starBoxes =
      modal.querySelectorAll(
        ".mp-club-star-details > div"
      );

    const weakFootTarget =
      starBoxes[0]?.querySelector(
        "strong"
      );

    const skillMovesTarget =
      starBoxes[1]?.querySelector(
        "strong"
      );

    if (weakFootTarget) {
      weakFootTarget.innerHTML =
        mpV3Stars(
          member.weak_foot
        );
    }

    if (skillMovesTarget) {
      skillMovesTarget.innerHTML =
        mpV3Stars(
          member.skill_moves
        );
    }

    const photoUrl =
      mpV3PublicAvatarUrl(
        member
      );

    const avatar =
      modal.querySelector(
        ".mp-club-profile-avatar"
      );

    if (!photoUrl || !avatar) {
      return;
    }

    const initials =
      mpClubInitials(
        member.player_name
      );

    avatar.innerHTML = `
      <img
        src="${mpClubEscape(
          photoUrl
        )}"
        alt="${mpClubEscape(
          member.player_name ||
          "Giocatore"
        )}"
        style="
          object-position:
            ${Number(
              member.photo_x ?? 50
            )}%
            ${Number(
              member.photo_y ?? 8
            )}%;

          transform:
            scale(
              ${Number(
                member.photo_zoom ??
                1.02
              )}
            );
        "
        onerror="
          this.remove();
          this.parentElement.textContent =
            '${mpClubEscape(initials)}';
        "
      >
    `;
  };

  window.mpOpenClubMember =
    mpOpenClubMember;
})();

/* =========================================================
   MATCHPULSE
   RIMOZIONE MEMBRI DA PARTE DEL FONDATORE
   ========================================================= */

(function () {
  if (window.MP_CLUB_KICK_READY) {
    return;
  }

  window.MP_CLUB_KICK_READY = true;


  /* =======================================================
     ELIMINA MEMBRO
     ======================================================= */

  async function mpKickClubMember(userId) {
    const club = MP_CLUB_CURRENT;

    if (!club?.club_id) {
      mpClubToast("Club non trovato");
      return;
    }

    if (!club.is_owner) {
      mpClubToast(
        "Solo il fondatore può rimuovere i membri"
      );
      return;
    }

    if (userId === club.owner_id) {
      mpClubToast(
        "Il fondatore non può rimuovere se stesso"
      );
      return;
    }

    const member =
      MP_CLUB_MEMBERS_CACHE.find(
        item => item.user_id === userId
      );

    if (!member) {
      mpClubToast("Membro non trovato");
      return;
    }

    const memberName =
      member.player_name || "questo membro";

    const confirmed = confirm(
      `Vuoi rimuovere ${memberName} dal Club?`
    );

    if (!confirmed) {
      return;
    }

    try {
      mpClubToast(
        `Rimozione di ${memberName}...`
      );

      const {
        error
      } = await matchpulseSupabase.rpc(
        "kick_matchpulse_member",
        {
          p_club_id: club.club_id,
          p_user_id: userId
        }
      );

      if (error) {
        throw error;
      }

      MP_CLUB_MEMBERS_CACHE =
        MP_CLUB_MEMBERS_CACHE.filter(
          item => item.user_id !== userId
        );

      mpClubToast(
        `${memberName} è stato rimosso`
      );

      await renderLockerRoom();
    } catch (error) {
      console.error(
        "ERRORE RIMOZIONE MEMBRO:",
        error
      );

      mpClubToast(
        error?.message ||
        "Impossibile rimuovere il membro"
      );
    }
  }

  window.mpKickClubMember =
    mpKickClubMember;


  /* =======================================================
     AGGIUNGE IL PULSANTE ALLA CARTA DEL MEMBRO
     ======================================================= */

  const mpClubCardBeforeKick =
    mpClubMemberCard;

  mpClubMemberCard = function (
    member,
    ownerId
  ) {
    let html =
      mpClubCardBeforeKick(
        member,
        ownerId
      );

    const founderLogged =
      MP_CLUB_CURRENT?.is_owner === true;

    const isFounderCard =
      member.user_id === ownerId;

    /*
      Il pulsante appare soltanto:
      - al fondatore;
      - sulle carte degli altri membri.
    */

    if (
      !founderLogged ||
      isFounderCard
    ) {
      return html;
    }

    const removeControl = `
      <span
        class="mp-club-kick-member"
        role="button"
        tabindex="0"
        title="Rimuovi dal Club"
        onclick="
          event.preventDefault();
          event.stopPropagation();
          mpKickClubMember(
            '${member.user_id}'
          );
        "
      >
        <span class="mp-club-kick-icon">
          ×
        </span>

        <span>RIMUOVI</span>
      </span>
    `;

    return html.replace(
      '<div class="mp-club-member-avatar">',
      `
        ${removeControl}
        <div class="mp-club-member-avatar">
      `
    );
  };

  window.mpClubMemberCard =
    mpClubMemberCard;
})();

/* =========================================================
   MATCHPULSE CLUB
   NUOVA CARTA + STATISTICHE PUBBLICHE FACOLTATIVE
   ========================================================= */

(function () {
  if (window.MP_CLUB_CAREER_CARD_READY) {
    return;
  }

  window.MP_CLUB_CAREER_CARD_READY = true;

  const MP_CAREER_PUBLIC_KEY =
    "matchpulse_club_career_public_v1";


  /* =======================================================
     FUNZIONI GENERALI
     ======================================================= */

  function mpCareerEscape(value) {
    if (
      typeof mpClubEscape === "function"
    ) {
      return mpClubEscape(value);
    }

    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function mpCareerNumber(
    value,
    fallback = 0
  ) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpCareerClamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpCareerNumber(value, min)
      )
    );
  }

  function mpCareerIsPublic() {
    return (
      localStorage.getItem(
        MP_CAREER_PUBLIC_KEY
      ) === "true"
    );
  }

  function mpCareerSetPublic(value) {
    localStorage.setItem(
      MP_CAREER_PUBLIC_KEY,
      value ? "true" : "false"
    );
  }


  /* =======================================================
     CALCOLO GOL, ASSIST E VALUTAZIONE MEDIA
     ======================================================= */

  function mpCareerGetMatches() {
    if (
      typeof getMatches === "function"
    ) {
      try {
        const matches = getMatches();

        return Array.isArray(matches)
          ? matches
          : [];
      } catch (error) {
        console.warn(error);
      }
    }

    try {
      return JSON.parse(
        localStorage.getItem(
          "matchpulse.matches.v1"
        ) || "[]"
      );
    } catch (error) {
      return [];
    }
  }

  function mpCareerSummary() {
    const matches =
      mpCareerGetMatches();

    const goals =
      matches.reduce(
        (total, match) =>
          total +
          mpCareerNumber(
            match?.goals,
            0
          ),
        0
      );

    const assists =
      matches.reduce(
        (total, match) =>
          total +
          mpCareerNumber(
            match?.assists,
            0
          ),
        0
      );

    const ratings =
      matches
        .map(match =>
          mpCareerNumber(
            match?.rating,
            0
          )
        )
        .filter(rating =>
          rating > 0
        );

    const ratingTotal =
      ratings.reduce(
        (total, rating) =>
          total + rating,
        0
      );

    const averageRating =
      ratings.length
        ? Number(
            (
              ratingTotal /
              ratings.length
            ).toFixed(1)
          )
        : null;

    return {
      played: matches.length,
      goals: Math.round(goals),
      assists: Math.round(assists),
      averageRating
    };
  }


  /* =======================================================
     DATI DA INVIARE AL CLUB
     ======================================================= */

  function mpCareerSharedCardStats() {
    let baseStats = {};

    if (
      typeof mpClubGetCardStats ===
      "function"
    ) {
      baseStats =
        mpClubGetCardStats();
    } else if (
      typeof getCardStats ===
      "function"
    ) {
      baseStats =
        getCardStats();
    }

    const isPublic =
      mpCareerIsPublic();

    const career =
      mpCareerSummary();

    return {
      ...baseStats,

      careerStatsVisible:
        isPublic,

      careerMatches:
        isPublic
          ? career.played
          : 0,

      careerGoals:
        isPublic
          ? career.goals
          : null,

      careerAssists:
        isPublic
          ? career.assists
          : null,

      careerAvgRating:
        isPublic
          ? career.averageRating
          : null
    };
  }


  /* =======================================================
     ESTENDE LA SINCRONIZZAZIONE ESISTENTE
     SENZA ROMPERE FOTO, PLAYSTYLES O PROFILO
     ======================================================= */

  const mpCareerPreviousSync =
    window.mpSyncMyClubProfile;

  async function mpSyncClubCareerStats(
    clubId
  ) {
    let previousResult = null;

    if (
      typeof mpCareerPreviousSync ===
      "function"
    ) {
      previousResult =
        await mpCareerPreviousSync(
          clubId
        );
    }

    const user =
      await mpEnsureClubAuth();

    const sharedCardStats =
      mpCareerSharedCardStats();

    const {
      error
    } = await matchpulseSupabase
      .from(
        "matchpulse_club_members"
      )
      .update({
        card_stats:
          sharedCardStats,

        last_seen_at:
          new Date().toISOString()
      })
      .eq(
        "club_id",
        clubId
      )
      .eq(
        "user_id",
        user.id
      );

    if (error) {
      throw error;
    }

    return {
      ...(previousResult || {}),
      card_stats:
        sharedCardStats
    };
  }

  mpSyncMyClubProfile =
    mpSyncClubCareerStats;

  window.mpSyncMyClubProfile =
    mpSyncClubCareerStats;


  /* =======================================================
     ATTIVA / DISATTIVA LA CONDIVISIONE
     ======================================================= */

  async function mpToggleClubCareerStats() {
    const club =
      MP_CLUB_CURRENT;

    if (!club?.club_id) {
      mpClubToast(
        "Club non disponibile"
      );
      return;
    }

    const oldValue =
      mpCareerIsPublic();

    const newValue =
      !oldValue;

    const button =
      document.querySelector(
        "#mpClubCareerPrivacyButton"
      );

    if (button) {
      button.disabled = true;
      button.textContent =
        "SALVATAGGIO...";
    }

    mpCareerSetPublic(
      newValue
    );

    try {
      await mpSyncMyClubProfile(
        club.club_id
      );

      mpClubToast(
        newValue
          ? "Statistiche visibili nel Club"
          : "Statistiche rese private"
      );

      await renderLockerRoom();
    } catch (error) {
      mpCareerSetPublic(
        oldValue
      );

      console.error(
        "ERRORE PRIVACY STATISTICHE:",
        error
      );

      mpClubToast(
        error?.message ||
        "Impossibile modificare la privacy"
      );

      if (button) {
        button.disabled = false;
        button.textContent =
          oldValue
            ? "STATISTICHE VISIBILI"
            : "STATISTICHE PRIVATE";
      }
    }
  }

  window.mpToggleClubCareerStats =
    mpToggleClubCareerStats;


  /* =======================================================
     PULSANTE NELLA PAGINA CLUB
     ======================================================= */

  const mpCareerPreviousRenderClub =
    typeof mpRenderClub === "function"
      ? mpRenderClub
      : window.mpRenderClub;

  function mpRenderClubWithPrivacy(
    club,
    members
  ) {
    mpCareerPreviousRenderClub(
      club,
      members
    );

    const actions =
      document.querySelector(
        ".mp-club-dashboard-actions"
      );

    if (
      !actions ||
      actions.querySelector(
        "#mpClubCareerPrivacyButton"
      )
    ) {
      return;
    }

    const isPublic =
      mpCareerIsPublic();

    actions.insertAdjacentHTML(
      "afterbegin",
      `
        <button
          id="mpClubCareerPrivacyButton"
          type="button"
          class="
            mp-club-career-privacy
            ${isPublic
              ? "is-public"
              : "is-private"}
          "
          onclick="
            mpToggleClubCareerStats()
          "
        >
          <span>
            ${isPublic ? "●" : "○"}
          </span>

          ${
            isPublic
              ? "STATISTICHE VISIBILI"
              : "STATISTICHE PRIVATE"
          }
        </button>
      `
    );
  }

  mpRenderClub =
    mpRenderClubWithPrivacy;

  window.mpRenderClub =
    mpRenderClubWithPrivacy;


  /* =======================================================
     RARITÀ DELLA CARTA
     ======================================================= */

  function mpCareerRarity(ovr) {
    const value =
      mpCareerClamp(
        ovr,
        0,
        99
      );

    if (value <= 64) {
      return "bronze";
    }

    if (value <= 74) {
      return "silver";
    }

    if (value <= 89) {
      return "gold";
    }

    return "icon";
  }


  /* =======================================================
     FOTO DEL MEMBRO
     ======================================================= */

  function mpCareerPhotoUrl(member) {
    if (
      typeof window
        .mpV3PublicAvatarUrl ===
      "function"
    ) {
      const url =
        window.mpV3PublicAvatarUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    if (
      typeof window
        .mpClubAvatarPublicUrl ===
      "function"
    ) {
      const url =
        window.mpClubAvatarPublicUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    const path =
      String(
        member?.avatar_path || ""
      );

    if (
      !path ||
      !matchpulseSupabase
    ) {
      return "";
    }

    const result =
      matchpulseSupabase
        .storage
        .from(
          "matchpulse-avatars"
        )
        .getPublicUrl(path);

    return (
      result?.data?.publicUrl ||
      ""
    );
  }

  function mpCareerPhotoHtml(member) {
    const url =
      mpCareerPhotoUrl(member);

    const initials =
      typeof mpClubInitials ===
      "function"
        ? mpClubInitials(
            member.player_name
          )
        : "MP";

    if (!url) {
      return `
        <div class="mp-club-showcase-initials">
          ${mpCareerEscape(initials)}
        </div>
      `;
    }

    const photoX =
      mpCareerNumber(
        member.photo_x,
        50
      );

    const photoY =
      mpCareerNumber(
        member.photo_y,
        50
      );

    const photoZoom =
      mpCareerNumber(
        member.photo_zoom,
        1
      );

    return `
      <img
        src="${mpCareerEscape(url)}"
        alt="${mpCareerEscape(
          member.player_name ||
          "Giocatore"
        )}"
        style="
          object-position:
            ${photoX}% ${photoY}%;

          transform:
            scale(${photoZoom});
        "
        onerror="
          this.remove();

          this.parentElement.innerHTML =
            '<div class=&quot;mp-club-showcase-initials&quot;>${mpCareerEscape(
              initials
            )}</div>';
        "
      >
    `;
  }


  /* =======================================================
     STATISTICHE PUBBLICHE DEL MEMBRO
     ======================================================= */

  function mpCareerMemberRecord(
    member
  ) {
    const stats =
      member?.card_stats || {};

    const visible =
      stats.careerStatsVisible ===
      true;

    if (!visible) {
      return {
        visible: false,
        goals: "—",
        assists: "—",
        averageRating: "—"
      };
    }

    const rating =
      mpCareerNumber(
        stats.careerAvgRating,
        0
      );

    return {
      visible: true,

      goals:
        Math.round(
          mpCareerNumber(
            stats.careerGoals,
            0
          )
        ),

      assists:
        Math.round(
          mpCareerNumber(
            stats.careerAssists,
            0
          )
        ),

      averageRating:
        rating > 0
          ? rating.toFixed(1)
          : "—"
    };
  }

  function mpCareerCoreStat(
    label,
    value
  ) {
    return `
      <div class="mp-club-showcase-stat">
        <strong>
          ${Math.round(
            mpCareerClamp(
              value,
              0,
              99
            )
          )}
        </strong>

        <span>${label}</span>
      </div>
    `;
  }


  /* =======================================================
     NUOVA CARTA DEL CLUB
     ======================================================= */

  function mpCareerClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      member.card_stats || {};

    const record =
      mpCareerMemberRecord(
        member
      );

    const ovr =
      Math.round(
        mpCareerClamp(
          member.ovr,
          0,
          99
        )
      );

    const rarity =
      mpCareerRarity(ovr);

    const isFounder =
      member.user_id === ownerId;

    const canKick =
      MP_CLUB_CURRENT?.is_owner ===
        true &&
      !isFounder &&
      typeof window
        .mpKickClubMember ===
        "function";

    const weakFoot =
      Math.round(
        mpCareerClamp(
          member.weak_foot ?? 3,
          1,
          5
        )
      );

    const skillMoves =
      Math.round(
        mpCareerClamp(
          member.skill_moves ?? 3,
          1,
          5
        )
      );

    return `
      <article
        class="
          mp-club-showcase-card
          mp-club-showcase-${rarity}
        "
        tabindex="0"
        role="button"

        onclick="
          mpOpenClubMember(
            '${member.user_id}'
          )
        "

        onkeydown="
          if (
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault();

            mpOpenClubMember(
              '${member.user_id}'
            );
          }
        "
      >
        <div class="mp-club-showcase-shine"></div>

        <header class="mp-club-showcase-top">
          <div class="mp-club-showcase-rating">
            <strong>${ovr}</strong>
            <span>OVERALL</span>
          </div>

          <div class="mp-club-showcase-role">
            ${mpCareerEscape(
              member.role || "CC"
            )}
          </div>

          <div class="mp-club-showcase-tools">
            ${
              isFounder
                ? `
                  <span class="mp-club-showcase-founder">
                    FONDATORE
                  </span>
                `
                : ""
            }

            ${
              canKick
                ? `
                  <button
                    type="button"
                    class="mp-club-showcase-kick"
                    title="Rimuovi dal Club"

                    onclick="
                      event.preventDefault();
                      event.stopPropagation();

                      mpKickClubMember(
                        '${member.user_id}'
                      );
                    "

                    onkeydown="
                      event.stopPropagation();
                    "
                  >
                    ×
                  </button>
                `
                : ""
            }
          </div>
        </header>

        <section class="mp-club-showcase-hero">
          <div class="
            mp-club-showcase-wing
            mp-club-showcase-wing-left
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "GOL"
                  : "RECORD"
              }
            </span>

            <strong>
              ${
                record.visible
                  ? record.goals
                  : "—"
              }
            </strong>
          </div>

          <div class="mp-club-showcase-photo">
            ${mpCareerPhotoHtml(member)}
          </div>

          <div class="
            mp-club-showcase-wing
            mp-club-showcase-wing-right
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "ASSIST"
                  : "PRIVATO"
              }
            </span>

            <strong>
              ${
                record.visible
                  ? record.assists
                  : "—"
              }
            </strong>
          </div>

          <div class="
            mp-club-showcase-average
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "VALUTAZIONE MEDIA"
                  : "STATISTICHE NON CONDIVISE"
              }
            </span>

            ${
              record.visible
                ? `
                  <strong>
                    ${record.averageRating}
                  </strong>

                  <small>/10</small>
                `
                : `
                  <strong>PRIVATE</strong>
                `
            }
          </div>
        </section>

        <h3 class="mp-club-showcase-name">
          ${mpCareerEscape(
            member.player_name ||
            "PLAYER"
          )}
        </h3>

        <div class="mp-club-showcase-abilities">
          <span>
            PIEDE DEBOLE
            <strong>${weakFoot}★</strong>
          </span>

          <span>
            MOSSE ABILITÀ
            <strong>${skillMoves}★</strong>
          </span>
        </div>

        <section class="mp-club-showcase-stats">
          ${mpCareerCoreStat(
            "PAC",
            stats.pac ?? 60
          )}

          ${mpCareerCoreStat(
            "SHO",
            stats.sho ?? 60
          )}

          ${mpCareerCoreStat(
            "PAS",
            stats.pas ?? 60
          )}

          ${mpCareerCoreStat(
            "DRI",
            stats.dri ?? 60
          )}

          ${mpCareerCoreStat(
            "DEF",
            stats.def ?? 60
          )}

          ${mpCareerCoreStat(
            "PHY",
            stats.phy ?? 60
          )}
        </section>

        <footer class="mp-club-showcase-open">
          <span>PROFILO GIOCATORE</span>
          <strong>APRI</strong>
        </footer>
      </article>
    `;
  }

  mpClubMemberCard =
    mpCareerClubMemberCard;

  window.mpClubMemberCard =
    mpCareerClubMemberCard;
})();

/* =========================================================
   MATCHPULSE
   CARTA FIFA NEL CLUB + NUOVA PAGINA STATISTICHE
   ========================================================= */

(function () {
  if (window.MP_FIFA_CLUB_STATS_V3) {
    return;
  }

  window.MP_FIFA_CLUB_STATS_V3 = true;


  /* =======================================================
     FUNZIONI GENERALI
     ======================================================= */

  function mpFifaEscape(value) {
    if (typeof mpClubEscape === "function") {
      return mpClubEscape(value);
    }

    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function mpFifaNumber(value, fallback = 0) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpFifaClamp(value, min, max) {
    return Math.max(
      min,
      Math.min(
        max,
        mpFifaNumber(value, min)
      )
    );
  }

  function mpFifaRarity(ovr) {
    const value = mpFifaClamp(
      ovr,
      0,
      99
    );

    if (value <= 64) return "bronze";
    if (value <= 74) return "silver";
    if (value <= 89) return "gold";

    return "icon";
  }

  function mpFifaTierLabel(rarity) {
    return {
      bronze: "Bronzo",
      silver: "Argento",
      gold: "Oro",
      icon: "Icona"
    }[rarity] || "Bronzo";
  }

  function mpFifaInitials(name) {
    const words = String(name || "MP")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!words.length) {
      return "MP";
    }

    if (words.length === 1) {
      return words[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return (
      words[0][0] +
      words[words.length - 1][0]
    ).toUpperCase();
  }


  /* =======================================================
     FOTO ONLINE DEL MEMBRO
     ======================================================= */

  function mpFifaMemberPhotoUrl(member) {
    if (
      typeof window.mpV3PublicAvatarUrl ===
      "function"
    ) {
      const url =
        window.mpV3PublicAvatarUrl(member);

      if (url) {
        return url;
      }
    }

    if (
      typeof window.mpClubAvatarPublicUrl ===
      "function"
    ) {
      const url =
        window.mpClubAvatarPublicUrl(member);

      if (url) {
        return url;
      }
    }

    const path = String(
      member?.avatar_path || ""
    );

    if (!path || !matchpulseSupabase) {
      return "";
    }

    const result =
      matchpulseSupabase
        .storage
        .from("matchpulse-avatars")
        .getPublicUrl(path);

    return (
      result?.data?.publicUrl ||
      ""
    );
  }


  /* =======================================================
     PLAYSTYLE+ DEL MEMBRO
     ======================================================= */

  function mpFifaMemberPlusIcons(member) {
    const saved =
      member?.playstyles &&
      typeof member.playstyles === "object"
        ? member.playstyles
        : {};

    const catalog =
      typeof MP_PLAYSTYLES !== "undefined" &&
      Array.isArray(MP_PLAYSTYLES)
        ? MP_PLAYSTYLES
        : [];

    return catalog
      .filter(playStyle =>
        saved[playStyle.id] === "plus"
      )
      .slice(0, 3);
  }

  function mpFifaPlusIcon(playStyle) {
    if (!playStyle?.plusIcon) {
      return "";
    }

    return `
      <img
        class="card-ps-plus-icon"
        src="${mpFifaEscape(
          playStyle.plusIcon
        )}"
        alt="${mpFifaEscape(
          playStyle.name
        )}"
      >
    `;
  }


  /* =======================================================
     STELLE PIEDE DEBOLE E MOSSE ABILITÀ
     ======================================================= */

  function mpFifaStars(value) {
    const amount = Math.round(
      mpFifaClamp(value, 1, 5)
    );

    let html = "";

    for (
      let index = 1;
      index <= 5;
      index++
    ) {
      html += `
        <span class="
          mp-club-fifa-star
          ${index <= amount
            ? "is-active"
            : ""}
        ">★</span>
      `;
    }

    return html;
  }


  /* =======================================================
     STATISTICHE PUBBLICHE DEL CLUB
     ======================================================= */

  function mpFifaCareerRecord(member) {
    const stats =
      member?.card_stats || {};

    const visible =
      stats.careerStatsVisible === true;

    return {
      visible,

      goals: visible
        ? Math.round(
            mpFifaNumber(
              stats.careerGoals,
              0
            )
          )
        : "—",

      assists: visible
        ? Math.round(
            mpFifaNumber(
              stats.careerAssists,
              0
            )
          )
        : "—",

      rating:
        visible &&
        mpFifaNumber(
          stats.careerAvgRating,
          0
        ) > 0
          ? mpFifaNumber(
              stats.careerAvgRating,
              0
            ).toFixed(1)
          : "—"
    };
  }

  function mpFifaCardStat(label, value) {
    return `
      <div>
        <strong>
          ${Math.round(
            mpFifaClamp(
              value,
              0,
              99
            )
          )}
        </strong>

        <span>${label}</span>
      </div>
    `;
  }


  /* =======================================================
     CARTA CLUB IDENTICA ALLA HOME
     ======================================================= */

  function mpFifaClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      member.card_stats || {};

    const ovr = Math.round(
      mpFifaClamp(
        member.ovr,
        0,
        99
      )
    );

    const rarity =
      mpFifaRarity(ovr);

    const tierLabel =
      mpFifaTierLabel(rarity);

    const plusIcons =
      mpFifaMemberPlusIcons(member);

    const record =
      mpFifaCareerRecord(member);

    const photoUrl =
      mpFifaMemberPhotoUrl(member);

    const initials =
      mpFifaInitials(
        member.player_name
      );

    const isFounder =
      member.user_id === ownerId;

    const canKick =
      MP_CLUB_CURRENT?.is_owner ===
        true &&
      !isFounder &&
      typeof window.mpKickClubMember ===
        "function";

    const photoX =
      mpFifaNumber(
        member.photo_x,
        50
      );

    const photoY =
      mpFifaNumber(
        member.photo_y,
        8
      );

    const photoZoom =
      mpFifaNumber(
        member.photo_zoom,
        1.02
      );

    return `
      <div
        class="
          featured-card-wrap
          mp-club-fifa-wrap
        "
      >
        <article
          class="
            player-card
            card-${rarity}
            tier-${rarity}
            mp-club-home-card
          "

          aria-label="Carta di ${
            mpFifaEscape(
              member.player_name
            )
          }"

          tabindex="0"

          onclick="
            mpOpenClubMember(
              '${member.user_id}'
            )
          "

          onkeydown="
            if (
              event.key === 'Enter' ||
              event.key === ' '
            ) {
              event.preventDefault();

              mpOpenClubMember(
                '${member.user_id}'
              );
            }
          "

          style="
            --photo-x: ${photoX}%;
            --photo-y: ${photoY}%;
            --photo-zoom: ${photoZoom};
          "
        >
          <div class="player-card-glow"></div>

          <div class="
            mp-card-ability-stars
            mp-club-fifa-abilities
          ">
            <div>
              <span>PIEDE DEBOLE</span>

              <strong>
                ${mpFifaStars(
                  member.weak_foot ?? 3
                )}
              </strong>
            </div>

            <div>
              <span>MOSSE ABILITÀ</span>

              <strong>
                ${mpFifaStars(
                  member.skill_moves ?? 3
                )}
              </strong>
            </div>
          </div>

          <div class="player-top">
  <div>
    <strong class="card-ovr">
      ${ovr}
    </strong>

    <span class="card-overall-label">
      ${mpFifaEscape(
        member.role ||
        "CC"
      )}
    </span>
  </div>
</div>

          <div class="player-card-side-info">
            <div>
              ${mpFifaPlusIcon(
                plusIcons[0]
              )}

              <span>MAGLIA</span>

              <strong>
                #${mpFifaEscape(
                  member.shirt_number ||
                  "10"
                )}
              </strong>
            </div>

            <div>
              ${mpFifaPlusIcon(
                plusIcons[1]
              )}

              <span>PIEDE</span>

              <strong>
                ${mpFifaEscape(
                  String(
                    member.preferred_foot ||
                    "Destro"
                  ).toUpperCase()
                )}
              </strong>
            </div>

            <div>
              ${mpFifaPlusIcon(
                plusIcons[2]
              )}

              <span>STILE</span>

              <strong>
                ${mpFifaEscape(
                  String(
                    member.profile_style ||
                    "Equilibrato"
                  ).toUpperCase()
                )}
              </strong>
            </div>
          </div>

          <div class="
            mp-club-fifa-career
            ${record.visible
              ? "is-visible"
              : "is-private"}
          ">
            <div>
              <span>GOL</span>
              <strong>${record.goals}</strong>
            </div>

            <div>
              <span>ASSIST</span>
              <strong>${record.assists}</strong>
            </div>

            <div>
              <span>MEDIA</span>
              <strong>${record.rating}</strong>
            </div>
          </div>

          <div class="player-photo-wrap">
            ${
              photoUrl
                ? `
                  <img
                    class="player-photo"
                    src="${mpFifaEscape(
                      photoUrl
                    )}"
                    alt="Foto di ${mpFifaEscape(
                      member.player_name ||
                      "giocatore"
                    )}"

                    style="
                      object-position:
                        ${photoX}% ${photoY}%;

                      transform:
                        scale(${photoZoom});
                    "

                    onerror="
                      this.style.display =
                        'none';

                      this.nextElementSibling
                        .style.display =
                        'grid';
                    "
                  >

                  <div
                    class="mp-club-fifa-initials"
                  >
                    ${mpFifaEscape(
                      initials
                    )}
                  </div>
                `
                : `
                  <div
                    class="
                      mp-club-fifa-initials
                      is-visible
                    "
                  >
                    ${mpFifaEscape(
                      initials
                    )}
                  </div>
                `
            }
          </div>

          <h3>
            ${mpFifaEscape(
              member.player_name ||
              "PLAYER"
            )}
          </h3>

          <div class="player-stats">
            ${mpFifaCardStat(
              "PAC",
              stats.pac ?? 60
            )}

            ${mpFifaCardStat(
              "SHO",
              stats.sho ?? 60
            )}

            ${mpFifaCardStat(
              "PAS",
              stats.pas ?? 60
            )}

            ${mpFifaCardStat(
              "DRI",
              stats.dri ?? 60
            )}

            ${mpFifaCardStat(
              "DEF",
              stats.def ?? 60
            )}

            ${mpFifaCardStat(
              "PHY",
              stats.phy ?? 60
            )}
          </div>

          ${
            isFounder
              ? `
                <span class="
                  mp-club-fifa-founder
                ">
                  FONDATORE
                </span>
              `
              : ""
          }

          ${
            canKick
              ? `
                <button
                  type="button"
                  class="
                    mp-club-fifa-kick
                  "
                  title="Rimuovi dal Club"

                  onclick="
                    event.preventDefault();
                    event.stopPropagation();

                    mpKickClubMember(
                      '${member.user_id}'
                    );
                  "
                >
                  ×
                </button>
              `
              : ""
          }
        </article>

        <button
          type="button"
          class="mp-club-fifa-open"
          onclick="
            mpOpenClubMember(
              '${member.user_id}'
            )
          "
        >
          APRI PROFILO
        </button>
      </div>
    `;
  }

  mpClubMemberCard =
    mpFifaClubMemberCard;

  window.mpClubMemberCard =
    mpFifaClubMemberCard;


  /* =======================================================
     NUOVA PAGINA STATISTICHE
     ======================================================= */

  function mpStatsDate(value) {
    if (!value) {
      return "Senza data";
    }

    const date = new Date(
      `${value}T12:00:00`
    );

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString(
      "it-IT",
      {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }
    );
  }

  function mpStatsOutcomeType(value) {
    const outcome = String(
      value || ""
    ).toLowerCase();

    if (
      outcome.includes("vitt")
    ) {
      return "win";
    }

    if (
      outcome.includes("sconf")
    ) {
      return "loss";
    }

    if (
      outcome.includes("pare")
    ) {
      return "draw";
    }

    return "neutral";
  }

  function mpStatsOutcomeLabel(value) {
    return String(value || "Partita")
      .toUpperCase();
  }

  function mpStatsKpi(
    label,
    value,
    sublabel,
    accent = ""
  ) {
    return `
      <article class="
        mp-stats-kpi
        ${accent}
      ">
        <span>${label}</span>

        <strong>${value}</strong>

        <small>${sublabel}</small>
      </article>
    `;
  }

  function mpStatsTrendSection(matches) {
    const ordered = [...matches]
      .sort(
        (a, b) =>
          String(a.date || "")
            .localeCompare(
              String(b.date || "")
            )
      );

    if (ordered.length < 2) {
      return `
        <section class="
          mp-stats-panel
          mp-stats-trend-empty
        ">
          <div class="mp-stats-panel-head">
            <div>
              <span>PERFORMANCE TRACKER</span>
              <h3>Andamento</h3>
            </div>

            <strong>0${ordered.length}</strong>
          </div>

          <div class="mp-stats-empty-graph">
            <div class="mp-stats-empty-line"></div>

            <p>
              Salva almeno 2 partite
              per vedere i grafici
              dell’andamento.
            </p>
          </div>
        </section>
      `;
    }

    const charts = [
      {
        key: "rating",
        title: "Valutazione",
        suffix: "/10"
      },
      {
        key: "goals",
        title: "Gol",
        suffix: ""
      },
      {
        key: "assists",
        title: "Assist",
        suffix: ""
      }
    ];

    return `
      <section class="mp-stats-trend-zone">
        <div class="mp-stats-section-head">
          <div>
            <span>PERFORMANCE TRACKER</span>
            <h3>Andamento</h3>
          </div>

          <p>
            Solo le statistiche principali,
            partita dopo partita.
          </p>
        </div>

        <div class="
          grid
          trend-grid
          mp-stats-trend-grid
        ">
          ${charts
            .map(config =>
              trendCard(
                ordered,
                config
              )
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function mpStatsRecentMatch(match) {
    const outcomeType =
      mpStatsOutcomeType(
        match.outcome
      );

    return `
      <article class="mp-stats-match">
        <div class="mp-stats-match-main">
          <span>
            ${mpStatsDate(
              match.date
            )}
          </span>

          <strong>
            ${mpFifaEscape(
              match.result ||
              "Risultato non inserito"
            )}
          </strong>
        </div>

        <span class="
          mp-stats-outcome
          ${outcomeType}
        ">
          ${mpFifaEscape(
            mpStatsOutcomeLabel(
              match.outcome
            )
          )}
        </span>

        <div class="mp-stats-match-role">
          ${mpFifaEscape(
            match.role || "—"
          )}
        </div>

        <div class="mp-stats-match-numbers">
          <span>
            <strong>
              ${Math.round(
                mpFifaNumber(
                  match.goals,
                  0
                )
              )}
            </strong>
            GOL
          </span>

          <span>
            <strong>
              ${Math.round(
                mpFifaNumber(
                  match.assists,
                  0
                )
              )}
            </strong>
            ASSIST
          </span>

          <span>
            <strong>
              ${
                mpFifaNumber(
                  match.rating,
                  0
                ) > 0
                  ? mpFifaNumber(
                      match.rating,
                      0
                    ).toFixed(1)
                  : "—"
              }
            </strong>
            VOTO
          </span>
        </div>
      </article>
    `;
  }

  function mpRenderStatsFifa() {
    const matches =
      typeof getMatches === "function"
        ? getMatches()
        : [];

    const ordered = [...matches]
      .sort(
        (a, b) =>
          String(b.date || "")
            .localeCompare(
              String(a.date || "")
            )
      );

    const played =
      matches.length;

    const goals =
      matches.reduce(
        (total, match) =>
          total +
          mpFifaNumber(
            match.goals,
            0
          ),
        0
      );

    const assists =
      matches.reduce(
        (total, match) =>
          total +
          mpFifaNumber(
            match.assists,
            0
          ),
        0
      );

    const ratings =
      matches
        .map(match =>
          mpFifaNumber(
            match.rating,
            0
          )
        )
        .filter(value =>
          value > 0
        );

    const averageRating =
      ratings.length
        ? (
            ratings.reduce(
              (total, rating) =>
                total + rating,
              0
            ) /
            ratings.length
          ).toFixed(1)
        : "—";

    const bestRating =
      ratings.length
        ? Math.max(
            ...ratings
          ).toFixed(1)
        : "—";

    const recentRatings =
      ordered
        .slice(0, 5)
        .map(match =>
          mpFifaNumber(
            match.rating,
            0
          )
        )
        .filter(value =>
          value > 0
        );

    const recentAverage =
      recentRatings.length
        ? (
            recentRatings.reduce(
              (total, rating) =>
                total + rating,
              0
            ) /
            recentRatings.length
          ).toFixed(1)
        : "—";

    const wins =
      matches.filter(
        match =>
          mpStatsOutcomeType(
            match.outcome
          ) === "win"
      ).length;

    const draws =
      matches.filter(
        match =>
          mpStatsOutcomeType(
            match.outcome
          ) === "draw"
      ).length;

    const losses =
      matches.filter(
        match =>
          mpStatsOutcomeType(
            match.outcome
          ) === "loss"
      ).length;

    const contributions =
      goals + assists;

    const contributionsPerMatch =
      played
        ? (
            contributions /
            played
          ).toFixed(2)
        : "—";

    const winRate =
      played
        ? Math.round(
            wins /
            played *
            100
          )
        : 0;

    app.innerHTML = `
      <section class="
        section
        mp-stats-page
      ">
        <header class="mp-stats-hero">
          <div class="mp-stats-hero-copy">
            <span>
              MATCHPULSE ANALYTICS
            </span>

            <h2>
              Le tue statistiche
            </h2>

            <p>
              Forma, gol, assist e
              valutazioni. 
            </p>
          </div>

          <div class="mp-stats-hero-rating">
            <span>MEDIA</span>

            <strong>
              ${averageRating}
            </strong>

            <small>
              ${ratings.length}
              ${
                ratings.length === 1
                  ? "partita valutata"
                  : "partite valutate"
              }
            </small>
          </div>
        </header>

        <div class="mp-stats-kpi-grid">
          ${mpStatsKpi(
            "PARTITE",
            played,
            "Totale registrate",
            "is-green"
          )}

          ${mpStatsKpi(
            "GOL",
            Math.round(goals),
            played
              ? `${(
                  goals /
                  played
                ).toFixed(2)} a partita`
              : "Nessuna partita",
            "is-orange"
          )}

          ${mpStatsKpi(
            "ASSIST",
            Math.round(assists),
            played
              ? `${(
                  assists /
                  played
                ).toFixed(2)} a partita`
              : "Nessuna partita",
            "is-blue"
          )}

          ${mpStatsKpi(
            "CONTRIBUTI",
            Math.round(
              contributions
            ),
            `${contributionsPerMatch} a partita`,
            "is-purple"
          )}
        </div>

        ${mpStatsTrendSection(
          matches
        )}

        ${
          played
            ? `
              <div class="mp-stats-dashboard-grid">
                <section class="mp-stats-panel">
                  <div class="mp-stats-panel-head">
                    <div>
                      <span>FORMA GENERALE</span>
                      <h3>Rendimento</h3>
                    </div>

                    <strong>
                      ${averageRating}
                    </strong>
                  </div>

                  <div class="mp-stats-performance-grid">
                    <div>
                      <span>Miglior voto</span>
                      <strong>
                        ${bestRating}
                      </strong>
                    </div>

                    <div>
                      <span>Media ultime 5</span>
                      <strong>
                        ${recentAverage}
                      </strong>
                    </div>

                    <div>
                      <span>Contributi</span>
                      <strong>
                        ${contributionsPerMatch}
                      </strong>
                    </div>

                    <div>
                      <span>Percentuale vittorie</span>
                      <strong>
                        ${winRate}%
                      </strong>
                    </div>
                  </div>
                </section>

                <section class="mp-stats-panel">
                  <div class="mp-stats-panel-head">
                    <div>
                      <span>RISULTATI</span>
                      <h3>Esiti partite</h3>
                    </div>

                    <strong>
                      ${played}
                    </strong>
                  </div>

                  <div class="mp-stats-results">
                    <div class="win">
                      <span>VITTORIE</span>
                      <strong>${wins}</strong>
                    </div>

                    <div class="draw">
                      <span>PAREGGI</span>
                      <strong>${draws}</strong>
                    </div>

                    <div class="loss">
                      <span>SCONFITTE</span>
                      <strong>${losses}</strong>
                    </div>
                  </div>

                  <div class="mp-stats-win-bar">
                    <i
                      style="
                        width: ${winRate}%;
                      "
                    ></i>
                  </div>

                  <p class="mp-stats-win-copy">
                    Hai vinto il
                    <strong>${winRate}%</strong>
                    delle partite registrate.
                  </p>
                </section>
              </div>

              <section class="mp-stats-recent">
                <div class="mp-stats-section-head">
                  <div>
                    <span>ULTIME PRESTAZIONI</span>
                    <h3>Forma recente</h3>
                  </div>

                  <p>
                    Le ultime cinque partite.
                  </p>
                </div>

                <div class="mp-stats-recent-list">
                  ${ordered
                    .slice(0, 5)
                    .map(
                      mpStatsRecentMatch
                    )
                    .join("")}
                </div>
              </section>
            `
            : `
              <section class="mp-stats-no-matches">
                <div>
                  <span>NESSUN DATO</span>

                  <h3>
                    Registra la prima partita
                  </h3>

                  <p>
                    Gol, assist, valutazione
                    e grafici compariranno qui.
                  </p>
                </div>

                <button
                  type="button"
                  class="primary-btn"
                  onclick="setRoute('new')"
                >
                  NUOVA PARTITA
                </button>
              </section>
            `
        }

        ${
          played
            ? `
              <section class="mp-stats-data-control">
                <div>
                  <span>GESTIONE DATI</span>

                  <strong>
                    ${played}
                    ${
                      played === 1
                        ? "partita salvata"
                        : "partite salvate"
                    }
                  </strong>
                </div>

                <button
                  type="button"
                  class="danger-btn"
                  onclick="deleteAllMatches()"
                >
                  ELIMINA STORICO
                </button>
              </section>
            `
            : ""
        }
      </section>
    `;
  }

  renderStats =
    mpRenderStatsFifa;

  window.renderStats =
    mpRenderStatsFifa;
})();

/* =========================================================
   MATCHPULSE
   RIPRISTINO CARTA CLUB PERSONALIZZATA
   ========================================================= */

(function () {
  if (window.MP_RESTORE_SHOWCASE_CLUB_CARD) {
    return;
  }

  window.MP_RESTORE_SHOWCASE_CLUB_CARD = true;


  function mpRestoreEscape(value) {
    if (typeof mpClubEscape === "function") {
      return mpClubEscape(value);
    }

    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  function mpRestoreNumber(value, fallback = 0) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpRestoreClamp(value, min, max) {
    return Math.max(
      min,
      Math.min(
        max,
        mpRestoreNumber(value, min)
      )
    );
  }


  function mpRestoreRarity(ovr) {
    const value = mpRestoreClamp(
      ovr,
      0,
      99
    );

    if (value <= 64) return "bronze";
    if (value <= 74) return "silver";
    if (value <= 89) return "gold";

    return "icon";
  }


  function mpRestoreInitials(name) {
    if (typeof mpClubInitials === "function") {
      return mpClubInitials(name);
    }

    const words = String(name || "MP")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!words.length) {
      return "MP";
    }

    if (words.length === 1) {
      return words[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return (
      words[0][0] +
      words[words.length - 1][0]
    ).toUpperCase();
  }


  /* =======================================================
     FOTO DEL MEMBRO
     ======================================================= */

  function mpRestorePhotoUrl(member) {
    if (
      typeof window.mpV3PublicAvatarUrl ===
      "function"
    ) {
      const url =
        window.mpV3PublicAvatarUrl(member);

      if (url) {
        return url;
      }
    }

    if (
      typeof window.mpClubAvatarPublicUrl ===
      "function"
    ) {
      const url =
        window.mpClubAvatarPublicUrl(member);

      if (url) {
        return url;
      }
    }

    const path = String(
      member?.avatar_path || ""
    );

    if (!path || !matchpulseSupabase) {
      return "";
    }

    const result =
      matchpulseSupabase
        .storage
        .from("matchpulse-avatars")
        .getPublicUrl(path);

    return (
      result?.data?.publicUrl ||
      ""
    );
  }


  function mpRestorePhotoHtml(member) {
    const url =
      mpRestorePhotoUrl(member);

    const initials =
      mpRestoreInitials(
        member.player_name
      );

    if (!url) {
      return `
        <div class="mp-club-showcase-initials">
          ${mpRestoreEscape(initials)}
        </div>
      `;
    }

    const photoX =
      mpRestoreNumber(
        member.photo_x,
        50
      );

    const photoY =
      mpRestoreNumber(
        member.photo_y,
        50
      );

    const photoZoom =
      mpRestoreNumber(
        member.photo_zoom,
        1
      );

    return `
      <img
        src="${mpRestoreEscape(url)}"
        alt="${mpRestoreEscape(
          member.player_name ||
          "Giocatore"
        )}"

        style="
          object-position:
            ${photoX}% ${photoY}%;

          transform:
            scale(${photoZoom});
        "

        onerror="
          this.remove();

          this.parentElement.innerHTML =
            '<div class=&quot;mp-club-showcase-initials&quot;>${mpRestoreEscape(
              initials
            )}</div>';
        "
      >
    `;
  }


  /* =======================================================
     STATISTICHE PUBBLICHE
     ======================================================= */

  function mpRestoreCareerRecord(member) {
    const stats =
      member?.card_stats || {};

    const visible =
      stats.careerStatsVisible === true;

    const rating =
      mpRestoreNumber(
        stats.careerAvgRating,
        0
      );

    return {
      visible,

      goals: visible
        ? Math.round(
            mpRestoreNumber(
              stats.careerGoals,
              0
            )
          )
        : "—",

      assists: visible
        ? Math.round(
            mpRestoreNumber(
              stats.careerAssists,
              0
            )
          )
        : "—",

      rating:
        visible && rating > 0
          ? rating.toFixed(1)
          : "—"
    };
  }


  function mpRestoreCoreStat(
    label,
    value
  ) {
    return `
      <div class="mp-club-showcase-stat">
        <strong>
          ${Math.round(
            mpRestoreClamp(
              value,
              0,
              99
            )
          )}
        </strong>

        <span>${label}</span>
      </div>
    `;
  }


  /* =======================================================
     CARTA CLUB RIPRISTINATA
     ======================================================= */

  function mpRestoredClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      member.card_stats || {};

    const record =
      mpRestoreCareerRecord(member);

    const ovr = Math.round(
      mpRestoreClamp(
        member.ovr,
        0,
        99
      )
    );

    const rarity =
      mpRestoreRarity(ovr);

    const isFounder =
      member.user_id === ownerId;

    const canKick =
      MP_CLUB_CURRENT?.is_owner ===
        true &&
      !isFounder &&
      typeof window.mpKickClubMember ===
        "function";

    const weakFoot =
      Math.round(
        mpRestoreClamp(
          member.weak_foot ?? 3,
          1,
          5
        )
      );

    const skillMoves =
      Math.round(
        mpRestoreClamp(
          member.skill_moves ?? 3,
          1,
          5
        )
      );

    return `
      <article
        class="
          mp-club-showcase-card
          mp-club-showcase-${rarity}
        "

        tabindex="0"
        role="button"

        onclick="
          mpOpenClubMember(
            '${member.user_id}'
          )
        "

        onkeydown="
          if (
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault();

            mpOpenClubMember(
              '${member.user_id}'
            );
          }
        "
      >
        <div class="mp-club-showcase-shine"></div>

        <header class="mp-club-showcase-top">
          <div class="mp-club-showcase-rating">
            <strong>${ovr}</strong>
            <span>OVERALL</span>
          </div>

          <div class="mp-club-showcase-role">
            ${mpRestoreEscape(
              member.role || "CC"
            )}
          </div>

          <div class="mp-club-showcase-tools">
            ${
              isFounder
                ? `
                  <span class="mp-club-showcase-founder">
                    FONDATORE
                  </span>
                `
                : ""
            }

            ${
              canKick
                ? `
                  <button
                    type="button"
                    class="mp-club-showcase-kick"
                    title="Rimuovi dal Club"

                    onclick="
                      event.preventDefault();
                      event.stopPropagation();

                      mpKickClubMember(
                        '${member.user_id}'
                      );
                    "
                  >
                    ×
                  </button>
                `
                : ""
            }
          </div>
        </header>

        <section class="mp-club-showcase-hero">
          <div class="
            mp-club-showcase-wing
            mp-club-showcase-wing-left
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "GOL"
                  : "RECORD"
              }
            </span>

            <strong>
              ${record.goals}
            </strong>
          </div>

          <div class="mp-club-showcase-photo">
            ${mpRestorePhotoHtml(member)}
          </div>

          <div class="
            mp-club-showcase-wing
            mp-club-showcase-wing-right
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "ASSIST"
                  : "PRIVATO"
              }
            </span>

            <strong>
              ${record.assists}
            </strong>
          </div>

          <div class="
            mp-club-showcase-average
            ${record.visible
              ? ""
              : "is-private"}
          ">
            <span>
              ${
                record.visible
                  ? "VALUTAZIONE MEDIA"
                  : "STATISTICHE NON CONDIVISE"
              }
            </span>

            ${
              record.visible
                ? `
                  <strong>
                    ${record.rating}
                  </strong>

                  <small>/10</small>
                `
                : `
                  <strong>PRIVATE</strong>
                `
            }
          </div>
        </section>

        <h3 class="mp-club-showcase-name">
          ${mpRestoreEscape(
            member.player_name ||
            "PLAYER"
          )}
        </h3>

        <div class="mp-club-showcase-abilities">
          <span>
            PIEDE DEBOLE

            <strong>
              ${weakFoot}★
            </strong>
          </span>

          <span>
            MOSSE ABILITÀ

            <strong>
              ${skillMoves}★
            </strong>
          </span>
        </div>

        <section class="mp-club-showcase-stats">
          ${mpRestoreCoreStat(
            "PAC",
            stats.pac ?? 60
          )}

          ${mpRestoreCoreStat(
            "SHO",
            stats.sho ?? 60
          )}

          ${mpRestoreCoreStat(
            "PAS",
            stats.pas ?? 60
          )}

          ${mpRestoreCoreStat(
            "DRI",
            stats.dri ?? 60
          )}

          ${mpRestoreCoreStat(
            "DEF",
            stats.def ?? 60
          )}

          ${mpRestoreCoreStat(
            "PHY",
            stats.phy ?? 60
          )}
        </section>

        <footer class="mp-club-showcase-open">
          <span>PROFILO GIOCATORE</span>
          <strong>APRI</strong>
        </footer>
      </article>
    `;
  }
})();

/* =========================================================
   MATCHPULSE
   FIX ULTIMA PARTITA NELLA HOME
   ========================================================= */

(function () {
  if (window.MP_HOME_LAST_MATCH_FIX_READY) {
    return;
  }

  window.MP_HOME_LAST_MATCH_FIX_READY = true;

  const mpPreviousRenderHomeLastMatch =
    renderHome;

  function mpHomeLastMatchDate(value) {
    if (!value) {
      return "ULTIMA REGISTRATA";
    }

    const date = new Date(
      `${value}T12:00:00`
    );

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString(
      "it-IT",
      {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit"
      }
    );
  }

  function mpRenderHomeWithLastMatch() {
    mpPreviousRenderHomeLastMatch();

    const matches =
      typeof getMatches === "function"
        ? getMatches()
        : [];

    if (!Array.isArray(matches) || !matches.length) {
      return;
    }

    const lastMatch = [...matches].sort(
      (a, b) =>
        String(b.date || "")
          .localeCompare(
            String(a.date || "")
          )
    )[0];

    const lastCard = [
      ...document.querySelectorAll(
        ".home-mini-card"
      )
    ].find(card => {
      const label =
        card.querySelector(
          ".mini-label"
        );

      return (
        label?.textContent
          ?.trim()
          .toUpperCase() ===
        "ULTIMA PARTITA"
      );
    });

    if (!lastCard || !lastMatch) {
      return;
    }

    const valueElement =
      lastCard.querySelector(
        ".mini-value"
      );

    const subElement =
      lastCard.querySelector(
        ".mini-sub"
      );

    const goals = Math.round(
      Number(lastMatch.goals) || 0
    );

    const assists = Math.round(
      Number(lastMatch.assists) || 0
    );

    const rating =
      Number(lastMatch.rating) || 0;

    const mainValue =
      String(lastMatch.result || "")
        .trim() ||
      mpHomeLastMatchDate(
        lastMatch.date
      );

    const details = [];

    if (
      String(lastMatch.outcome || "")
        .trim()
    ) {
      details.push(
        String(lastMatch.outcome)
          .trim()
      );
    }

    details.push(
      `G ${goals} · A ${assists}`
    );

    if (rating > 0) {
      details.push(
        `V ${rating.toFixed(1)}`
      );
    }

    if (valueElement) {
      valueElement.textContent =
        mainValue;
    }

    if (subElement) {
      subElement.textContent =
        details.join(" · ");
    }
  }

  renderHome =
    mpRenderHomeWithLastMatch;

  window.renderHome =
    mpRenderHomeWithLastMatch;
})();

/* =========================================================
   MATCHPULSE
   CRESCITA CARTA V5 + GRAFICI ULTIME 5 PARTITE
   ========================================================= */

(function () {
  if (window.MP_CARD_GROWTH_V5_READY) {
    return;
  }

  window.MP_CARD_GROWTH_V5_READY = true;

  const MP_GROWTH_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     FUNZIONI NUMERICHE
     ======================================================= */

  function mpGrowthNumber(
    value,
    fallback = 0
  ) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpGrowthClamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpGrowthNumber(value, min)
      )
    );
  }

  function mpGrowthRead(
    match,
    keys,
    fallback = 0
  ) {
    for (const key of keys) {
      if (
        match?.[key] !== undefined &&
        match?.[key] !== null &&
        match?.[key] !== ""
      ) {
        return mpGrowthNumber(
          match[key],
          fallback
        );
      }
    }

    return fallback;
  }


  /* =======================================================
     STATISTICHE INIZIALI DELLA CARTA
     ======================================================= */

  function mpGrowthFallbackBase() {
    let role = "CC";

    try {
      role = String(
        getPlayerProfile()?.role || "CC"
      ).toUpperCase();
    } catch (error) {
      role = "CC";
    }

    const bases = {
      ATT: {
        pac: 65,
        sho: 68,
        pas: 56,
        dri: 63,
        def: 43,
        phy: 65
      },

      ALA: {
        pac: 68,
        sho: 62,
        pas: 61,
        dri: 67,
        def: 45,
        phy: 57
      },

      COC: {
        pac: 62,
        sho: 61,
        pas: 68,
        dri: 67,
        def: 45,
        phy: 57
      },

      CC: {
        pac: 60,
        sho: 56,
        pas: 66,
        dri: 63,
        def: 58,
        phy: 57
      },

      CDC: {
        pac: 55,
        sho: 48,
        pas: 64,
        dri: 58,
        def: 68,
        phy: 67
      },

      DC: {
        pac: 62,
        sho: 43,
        pas: 65,
        dri: 52,
        def: 73,
        phy: 65
      },

      TERZINO: {
        pac: 68,
        sho: 48,
        pas: 62,
        dri: 61,
        def: 66,
        phy: 55
      }
    };

    return {
      ...(bases[role] || bases.CC)
    };
  }

  function mpGrowthBaseStats() {
    /*
      Usa il sistema iniziale già presente
      nell'app, compreso stile e ruolo.
    */

    try {
      if (
        typeof mpFinalBaseStats ===
        "function"
      ) {
        const result =
          mpFinalBaseStats();

        if (
          result &&
          MP_GROWTH_STATS.every(
            stat =>
              Number.isFinite(
                Number(result[stat])
              )
          )
        ) {
          return {
            pac: Number(result.pac),
            sho: Number(result.sho),
            pas: Number(result.pas),
            dri: Number(result.dri),
            def: Number(result.def),
            phy: Number(result.phy)
          };
        }
      }
    } catch (error) {
      console.warn(
        "Base carta personalizzata non disponibile:",
        error
      );
    }

    return mpGrowthFallbackBase();
  }


  /* =======================================================
     PESI DEL RUOLO GIOCATO NELLA PARTITA
     ======================================================= */

  function mpGrowthRoleWeights(role) {
    const normalized =
      String(role || "CC")
        .trim()
        .toUpperCase();

    const weights = {
      ATT: {
        pac: 1.07,
        sho: 1.12,
        pas: 0.96,
        dri: 1.07,
        def: 0.88,
        phy: 1.01
      },

      ALA: {
        pac: 1.10,
        sho: 1.04,
        pas: 1.01,
        dri: 1.10,
        def: 0.90,
        phy: 0.95
      },

      COC: {
        pac: 1.00,
        sho: 1.02,
        pas: 1.10,
        dri: 1.09,
        def: 0.90,
        phy: 0.93
      },

      CC: {
        pac: 0.98,
        sho: 0.96,
        pas: 1.08,
        dri: 1.04,
        def: 1.00,
        phy: 0.98
      },

      CDC: {
        pac: 0.95,
        sho: 0.88,
        pas: 1.05,
        dri: 0.96,
        def: 1.10,
        phy: 1.08
      },

      DC: {
        pac: 0.98,
        sho: 0.88,
        pas: 1.04,
        dri: 0.95,
        def: 1.10,
        phy: 1.08
      },

      TERZINO: {
        pac: 1.08,
        sho: 0.90,
        pas: 1.03,
        dri: 1.02,
        def: 1.07,
        phy: 1.02
      }
    };

    return (
      weights[normalized] ||
      weights.CC
    );
  }


  /* =======================================================
     VALUTAZIONE GENERALE
     ======================================================= */

  function mpGrowthQuality(rating) {
    const value =
      mpGrowthClamp(
        rating,
        1,
        10
      );

    if (value >= 9.75) return 1.35;
    if (value >= 9) return 1.20;
    if (value >= 8) return 1.00;
    if (value >= 7) return 0.72;
    if (value >= 6) return 0.35;
    if (value >= 5.5) return 0.12;

    return 0;
  }


  /* =======================================================
     VALUTAZIONE DELLA SINGOLA STATISTICA
     ======================================================= */

  function mpGrowthSelfDelta(value) {
    const rating =
      mpGrowthClamp(
        value,
        1,
        10
      );

    /*
      10 = crescita molto buona
       9 = crescita buona
       8 = crescita visibile
       7 = crescita discreta
       6 = quasi neutrale
      <6 = possibile diminuzione
    */

    if (rating >= 6) {
      return (
        0.08 +
        (rating - 6) * 0.22
      );
    }

    return (
      -(6 - rating) * 0.20
    );
  }


  /* =======================================================
     LEGGE LE SEI AUTOVALUTAZIONI
     ======================================================= */

  function mpGrowthSelfRatings(match) {
    const generalRating =
      mpGrowthRead(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        6
      );

    return {
      pac: mpGrowthRead(
        match,
        [
          "selfPac",
          "pacRating",
          "ratingPac"
        ],
        generalRating
      ),

      sho: mpGrowthRead(
        match,
        [
          "selfSho",
          "shoRating",
          "ratingSho"
        ],
        generalRating
      ),

      pas: mpGrowthRead(
        match,
        [
          "selfPas",
          "pasRating",
          "ratingPas"
        ],
        generalRating
      ),

      dri: mpGrowthRead(
        match,
        [
          "selfDri",
          "driRating",
          "ratingDri"
        ],
        generalRating
      ),

      def: mpGrowthRead(
        match,
        [
          "selfDef",
          "defRating",
          "ratingDef"
        ],
        generalRating
      ),

      phy: mpGrowthRead(
        match,
        [
          "selfPhy",
          "phyRating",
          "ratingPhy"
        ],
        generalRating
      )
    };
  }


  /* =======================================================
     APPLICA UNA PARTITA ALLE STATISTICHE
     ======================================================= */

  function mpGrowthCalculateMatch(
    oldStats,
    match
  ) {
    const self =
      mpGrowthSelfRatings(match);

    const selfAverage =
      MP_GROWTH_STATS.reduce(
        (total, stat) =>
          total +
          mpGrowthClamp(
            self[stat],
            1,
            10
          ),
        0
      ) / MP_GROWTH_STATS.length;

    let overallRating =
      mpGrowthRead(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        0
      );

    if (overallRating <= 0) {
      overallRating =
        selfAverage;
    }

    overallRating =
      mpGrowthClamp(
        overallRating,
        1,
        10
      );

    const matchRole =
      match?.role ||
      match?.matchRole ||
      "CC";

    const roleWeights =
      mpGrowthRoleWeights(
        matchRole
      );

    const quality =
      mpGrowthQuality(
        overallRating
      );

    const goals =
      Math.max(
        0,
        mpGrowthRead(
          match,
          [
            "goals",
            "goal",
            "gol"
          ],
          0
        )
      );

    const assists =
      Math.max(
        0,
        mpGrowthRead(
          match,
          [
            "assists",
            "assist"
          ],
          0
        )
      );

    const deltas = {};

    for (
      const stat of MP_GROWTH_STATS
    ) {
      deltas[stat] =
        mpGrowthSelfDelta(
          self[stat]
        ) *
        quality *
        roleWeights[stat];
    }


    /*
      Bonus reali piccoli.

      Non comandano la crescita:
      servono soltanto a premiare
      gol e assist senza creare
      un passaggio da 99 in poche gare.
    */

    deltas.sho += Math.min(
      goals * 0.16,
      0.50
    );

    deltas.pac += Math.min(
      goals * 0.04,
      0.12
    );

    deltas.pas += Math.min(
      assists * 0.16,
      0.50
    );

    deltas.dri += Math.min(
      assists * 0.03,
      0.10
    );


    /*
      Una valutazione generale bassa
      applica un malus a tutte le stats.
    */

    if (overallRating < 6) {
      const penalty =
        (6 - overallRating) *
        0.20;

      for (
        const stat of MP_GROWTH_STATS
      ) {
        deltas[stat] -=
          penalty *
          roleWeights[stat];
      }
    }


    /*
      Limiti per una singola partita.

      Impediscono crescite assurde,
      ma un 10 resta ben visibile.
    */

    for (
      const stat of MP_GROWTH_STATS
    ) {
      deltas[stat] =
        mpGrowthClamp(
          deltas[stat],
          -1.20,
          1.55
        );
    }

    const updated = {};

    for (
      const stat of MP_GROWTH_STATS
    ) {
      updated[stat] =
        mpGrowthClamp(
          mpGrowthNumber(
            oldStats[stat],
            60
          ) +
          deltas[stat],
          20,
          99
        );
    }

    console.log(
      "MATCHPULSE_GROWTH_V5",
      {
        matchId:
          match?.id,

        overallRating,
        matchRole,
        selfRatings: self,
        goals,
        assists,
        oldStats,
        deltas,
        updated
      }
    );

    return updated;
  }


  /* =======================================================
     SOSTITUISCE LA CRESCITA DELLA SINGOLA PARTITA
     ======================================================= */

  function mpApplyMatchGrowthV5(match) {
    const currentStats =
      typeof getCardStats === "function"
        ? getCardStats()
        : mpGrowthBaseStats();

    const updatedStats =
      mpGrowthCalculateMatch(
        currentStats,
        match || {}
      );

    if (
      typeof saveCardStats ===
      "function"
    ) {
      saveCardStats(
        updatedStats
      );
    }

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return updatedStats;
  }

  applyMatchUpgrades =
    mpApplyMatchGrowthV5;

  window.applyMatchUpgrades =
    mpApplyMatchGrowthV5;


  /* =======================================================
     RICALCOLA TUTTA LA CARTA DALLO STORICO
     ======================================================= */

  function mpRebuildCardGrowthV5() {
    let stats =
      mpGrowthBaseStats();

    const matches =
      typeof getMatches === "function"
        ? getMatches()
        : [];

    const ordered =
      Array.isArray(matches)
        ? [...matches].sort(
            (a, b) =>
              String(a.date || "")
                .localeCompare(
                  String(b.date || "")
                )
          )
        : [];

    for (
      const match of ordered
    ) {
      stats =
        mpGrowthCalculateMatch(
          stats,
          match
        );
    }

    if (
      typeof saveCardStats ===
      "function"
    ) {
      saveCardStats(stats);
    }

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return stats;
  }

  rebuildCardStatsFromHistory =
    mpRebuildCardGrowthV5;

  window.rebuildCardStatsFromHistory =
    mpRebuildCardGrowthV5;

  window.mpRebuildCardGrowthV5 =
    mpRebuildCardGrowthV5;


  /* =======================================================
     GRAFICI: SOLO LE ULTIME 5 PARTITE
     ======================================================= */

  const mpOriginalTrendCardV5 =
    typeof trendCard === "function"
      ? trendCard
      : window.trendCard;

  if (
    typeof mpOriginalTrendCardV5 ===
    "function"
  ) {
    function mpTrendCardLastFive(
      matches,
      config
    ) {
      const ordered =
        Array.isArray(matches)
          ? [...matches].sort(
              (a, b) =>
                String(a.date || "")
                  .localeCompare(
                    String(b.date || "")
                  )
            )
          : [];

      const latestFive =
        ordered.slice(-5);

      return mpOriginalTrendCardV5(
        latestFive,
        config
      );
    }

    trendCard =
      mpTrendCardLastFive;

    window.trendCard =
      mpTrendCardLastFive;
  }


  /* =======================================================
     RICALCOLO IMMEDIATO DELLE PARTITE GIÀ SALVATE
     ======================================================= */

  setTimeout(() => {
    if (window.MP_CARD_EVOLUTION_V8_READY) return;

    try {
      mpRebuildCardGrowthV5();
    } catch (error) {
      console.error(
        "ERRORE RICALCOLO CARTA V5:",
        error
      );
    }
  }, 0);
})();

/* =========================================================
   MATCHPULSE
   SISTEMA CARTA DEFINITIVO V6

   - Base diversa per ogni ruolo
   - Stile profilo modifica la carta iniziale
   - Totale iniziale sempre 360 = OVR 60
   - Ogni autovalutazione modifica soltanto la sua statistica
   - Voto generale controlla la forza della crescita
   - Gol e assist danno bonus mirati
   - Ruolo della partita influenza la crescita
   ========================================================= */

(function () {
  if (window.MP_CARD_SYSTEM_V6_READY) {
    return;
  }

  window.MP_CARD_SYSTEM_V6_READY = true;

  const MP_V6_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     FUNZIONI NUMERICHE
     ======================================================= */

  function mpV6Number(value, fallback = 0) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpV6Clamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpV6Number(value, min)
      )
    );
  }

  function mpV6Read(
    object,
    keys,
    fallback = 0
  ) {
    for (const key of keys) {
      if (
        object?.[key] !== undefined &&
        object?.[key] !== null &&
        object?.[key] !== ""
      ) {
        return mpV6Number(
          object[key],
          fallback
        );
      }
    }

    return fallback;
  }

  function mpV6NormalizeRole(value) {
    const role = String(
      value || "CC"
    )
      .trim()
      .toUpperCase();

    const validRoles = [
      "ATT",
      "ALA",
      "COC",
      "CC",
      "CDC",
      "DC",
      "TERZINO"
    ];

    return validRoles.includes(role)
      ? role
      : "CC";
  }

  function mpV6NormalizeStyle(value) {
    const style = String(
      value || "Equilibrato"
    )
      .trim()
      .toLowerCase();

    const styles = {
      equilibrato: "Equilibrato",
      finalizzatore: "Finalizzatore",
      regista: "Regista",
      dribblatore: "Dribblatore",
      difensore: "Difensore",
      motore: "Motore",
      velocista: "Velocista",
      boa: "Boa"
    };

    return (
      styles[style] ||
      "Equilibrato"
    );
  }


  /* =======================================================
     CARTE INIZIALI PER RUOLO

     Ogni riga totalizza esattamente 360.
     L'OVR iniziale resta quindi 60,
     ma le statistiche sono molto diverse.
     ======================================================= */

  const MP_V6_ROLE_BASES = {
    ATT: {
      pac: 65,
      sho: 67,
      pas: 58,
      dri: 64,
      def: 46,
      phy: 60
    },

    ALA: {
      pac: 70,
      sho: 62,
      pas: 62,
      dri: 68,
      def: 45,
      phy: 53
    },

    COC: {
      pac: 62,
      sho: 61,
      pas: 70,
      dri: 68,
      def: 45,
      phy: 54
    },

    CC: {
      pac: 61,
      sho: 57,
      pas: 68,
      dri: 64,
      def: 55,
      phy: 55
    },

    CDC: {
      pac: 57,
      sho: 48,
      pas: 65,
      dri: 58,
      def: 68,
      phy: 64
    },

    DC: {
      pac: 63,
      sho: 46,
      pas: 63,
      dri: 54,
      def: 70,
      phy: 64
    },

    TERZINO: {
      pac: 68,
      sho: 49,
      pas: 64,
      dri: 63,
      def: 65,
      phy: 51
    }
  };


  /* =======================================================
     MODIFICATORI DELLO STILE

     Ogni stile sposta punti fra le statistiche,
     ma la somma dei modificatori è sempre zero.
     L'OVR iniziale rimane quindi 60.
     ======================================================= */

  const MP_V6_STYLE_MODIFIERS = {
    Equilibrato: {
      pac: 0,
      sho: 0,
      pas: 0,
      dri: 0,
      def: 0,
      phy: 0
    },

    Finalizzatore: {
      pac: -1,
      sho: 5,
      pas: -1,
      dri: 1,
      def: -3,
      phy: -1
    },

    Regista: {
      pac: -1,
      sho: -2,
      pas: 5,
      dri: 1,
      def: -2,
      phy: -1
    },

    Dribblatore: {
      pac: 1,
      sho: -1,
      pas: -1,
      dri: 5,
      def: -3,
      phy: -1
    },

    Difensore: {
      pac: -1,
      sho: -3,
      pas: 2,
      dri: -2,
      def: 3,
      phy: 1
    },

    Motore: {
      pac: 2,
      sho: -2,
      pas: 1,
      dri: 1,
      def: -1,
      phy: -1
    },

    Velocista: {
      pac: 5,
      sho: -1,
      pas: -1,
      dri: 1,
      def: -2,
      phy: -2
    },

    Boa: {
      pac: -2,
      sho: 2,
      pas: -2,
      dri: -1,
      def: -2,
      phy: 5
    }
  };


  /* =======================================================
     GENERA LA CARTA INIZIALE RUOLO + STILE
     ======================================================= */

  function mpV6BaseStats() {
    const profile =
      typeof getPlayerProfile === "function"
        ? getPlayerProfile()
        : {};

    const role =
      mpV6NormalizeRole(
        profile.role
      );

    const style =
      mpV6NormalizeStyle(
        profile.playStyle
      );

    const roleBase =
      MP_V6_ROLE_BASES[role];

    const styleModifier =
      MP_V6_STYLE_MODIFIERS[style];

    const result = {};

    for (const stat of MP_V6_STATS) {
      result[stat] =
        roleBase[stat] +
        styleModifier[stat];
    }

    /*
      Protezione matematica:
      la somma iniziale deve essere
      sempre esattamente 360.
    */

    const total =
      MP_V6_STATS.reduce(
        (sum, stat) =>
          sum + result[stat],
        0
      );

    result.pas +=
      360 - total;

    return result;
  }


  /*
    Esempi risultanti:

    DC + Difensore:
    62 PAC
    43 SHO
    65 PAS
    52 DRI
    73 DEF
    65 PHY

    ATT + Finalizzatore:
    64 PAC
    72 SHO
    57 PAS
    65 DRI
    43 DEF
    59 PHY

    ATT + Boa:
    63 PAC
    69 SHO
    56 PAS
    63 DRI
    44 DEF
    65 PHY
  */


  /* =======================================================
     SALVATAGGIO E LETTURA CARTA
     ======================================================= */

  function mpV6SaveCardStats(stats) {
    const cleanStats = {};

    for (const stat of MP_V6_STATS) {
      cleanStats[stat] =
        mpV6Clamp(
          stats?.[stat],
          20,
          99
        );
    }

    localStorage.setItem(
      "matchpulse_card_stats",
      JSON.stringify(cleanStats)
    );

    return cleanStats;
  }

  function mpV6GetCardStats() {
    const saved =
      localStorage.getItem(
        "matchpulse_card_stats"
      );

    if (!saved) {
      const base =
        mpV6BaseStats();

      mpV6SaveCardStats(base);

      return base;
    }

    try {
      const parsed =
        JSON.parse(saved);

      const result = {};

      for (const stat of MP_V6_STATS) {
        const value =
          Number(parsed?.[stat]);

        result[stat] =
          Number.isFinite(value)
            ? value
            : mpV6BaseStats()[stat];
      }

      return result;
    } catch (error) {
      const base =
        mpV6BaseStats();

      mpV6SaveCardStats(base);

      return base;
    }
  }


  /* =======================================================
     PESI DEL RUOLO GIOCATO NELLA SINGOLA PARTITA

     Il ruolo della carta non cambia.
     Questi valori influenzano soltanto
     la crescita ottenuta in quella partita.
     ======================================================= */

  const MP_V6_MATCH_ROLE_WEIGHTS = {
    ATT: {
      pac: 1.07,
      sho: 1.15,
      pas: 0.95,
      dri: 1.07,
      def: 0.85,
      phy: 1.05
    },

    ALA: {
      pac: 1.13,
      sho: 1.04,
      pas: 1.01,
      dri: 1.12,
      def: 0.87,
      phy: 0.95
    },

    COC: {
      pac: 1.00,
      sho: 1.03,
      pas: 1.13,
      dri: 1.10,
      def: 0.88,
      phy: 0.92
    },

    CC: {
      pac: 0.99,
      sho: 0.96,
      pas: 1.10,
      dri: 1.05,
      def: 1.00,
      phy: 0.98
    },

    CDC: {
      pac: 0.94,
      sho: 0.86,
      pas: 1.06,
      dri: 0.96,
      def: 1.14,
      phy: 1.11
    },

    DC: {
      pac: 0.96,
      sho: 0.84,
      pas: 1.03,
      dri: 0.91,
      def: 1.15,
      phy: 1.12
    },

    TERZINO: {
      pac: 1.12,
      sho: 0.89,
      pas: 1.04,
      dri: 1.05,
      def: 1.10,
      phy: 1.02
    }
  };


  /* =======================================================
     PESI DELLO STILE SULLA CRESCITA
     ======================================================= */

  const MP_V6_STYLE_GROWTH = {
    Equilibrato: {
      pac: 1,
      sho: 1,
      pas: 1,
      dri: 1,
      def: 1,
      phy: 1
    },

    Finalizzatore: {
      pac: 0.99,
      sho: 1.15,
      pas: 0.96,
      dri: 1.03,
      def: 0.90,
      phy: 0.97
    },

    Regista: {
      pac: 0.96,
      sho: 0.94,
      pas: 1.15,
      dri: 1.04,
      def: 0.95,
      phy: 0.96
    },

    Dribblatore: {
      pac: 1.03,
      sho: 0.98,
      pas: 0.97,
      dri: 1.16,
      def: 0.90,
      phy: 0.96
    },

    Difensore: {
      pac: 0.97,
      sho: 0.88,
      pas: 1.04,
      dri: 0.94,
      def: 1.15,
      phy: 1.07
    },

    Motore: {
      pac: 1.08,
      sho: 0.96,
      pas: 1.05,
      dri: 1.05,
      def: 1.02,
      phy: 1.08
    },

    Velocista: {
      pac: 1.18,
      sho: 0.99,
      pas: 0.96,
      dri: 1.07,
      def: 0.90,
      phy: 0.95
    },

    Boa: {
      pac: 0.92,
      sho: 1.05,
      pas: 0.96,
      dri: 0.95,
      def: 0.90,
      phy: 1.18
    }
  };


  /* =======================================================
     IL VOTO GENERALE NON AUMENTA TUTTE LE STATISTICHE

     Serve soltanto da moltiplicatore
     della crescita specifica.
     ======================================================= */

  function mpV6OverallFactor(rating) {
    const value =
      mpV6Clamp(
        rating,
        1,
        10
      );

    if (value >= 9.5) return 1.25;
    if (value >= 8.5) return 1.12;
    if (value >= 7.5) return 1.00;
    if (value >= 6.5) return 0.82;
    if (value >= 5.5) return 0.58;
    if (value >= 4.5) return 0.30;

    return 0.12;
  }


  /* =======================================================
     AUTOVALUTAZIONE SPECIFICA

     10 DRI aumenta DRI.
     4 DRI può diminuire DRI.
     Non modifica automaticamente le altre statistiche.
     ======================================================= */

  function mpV6SelfDelta(value) {
    const rating =
      mpV6Clamp(
        value,
        1,
        10
      );

    if (rating >= 6) {
      return (
        rating - 5.5
      ) * 0.18;
    }

    return -(
      6 - rating
    ) * 0.15;
  }

  function mpV6SelfRatings(match) {
    const generalRating =
      mpV6Read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        6
      );

    return {
      pac: mpV6Read(
        match,
        [
          "selfPac",
          "pacRating",
          "ratingPac"
        ],
        generalRating
      ),

      sho: mpV6Read(
        match,
        [
          "selfSho",
          "shoRating",
          "ratingSho"
        ],
        generalRating
      ),

      pas: mpV6Read(
        match,
        [
          "selfPas",
          "pasRating",
          "ratingPas"
        ],
        generalRating
      ),

      dri: mpV6Read(
        match,
        [
          "selfDri",
          "driRating",
          "ratingDri"
        ],
        generalRating
      ),

      def: mpV6Read(
        match,
        [
          "selfDef",
          "defRating",
          "ratingDef"
        ],
        generalRating
      ),

      phy: mpV6Read(
        match,
        [
          "selfPhy",
          "phyRating",
          "ratingPhy"
        ],
        generalRating
      )
    };
  }


  /* =======================================================
     RESISTENZA DELLE STATISTICHE ALTE

     Una statistica a 50 cresce normalmente.
     Una statistica sopra 90 cresce più lentamente.
     ======================================================= */

  function mpV6HighStatResistance(value) {
    const stat =
      mpV6Number(value, 60);

    if (stat >= 95) return 0.30;
    if (stat >= 90) return 0.48;
    if (stat >= 85) return 0.63;
    if (stat >= 80) return 0.76;
    if (stat >= 70) return 0.90;

    return 1;
  }


  /* =======================================================
     CALCOLO DELLA SINGOLA PARTITA
     ======================================================= */

  function mpV6ApplyMatchToStats(
    oldStats,
    match
  ) {
    const profile =
      typeof getPlayerProfile === "function"
        ? getPlayerProfile()
        : {};

    const permanentRole =
      mpV6NormalizeRole(
        profile.role
      );

    const profileStyle =
      mpV6NormalizeStyle(
        profile.playStyle
      );

    const matchRole =
      mpV6NormalizeRole(
        match?.role ||
        match?.matchRole ||
        permanentRole
      );

    const roleWeights =
      MP_V6_MATCH_ROLE_WEIGHTS[
        matchRole
      ];

    const styleWeights =
      MP_V6_STYLE_GROWTH[
        profileStyle
      ];

    const selfRatings =
      mpV6SelfRatings(match);

    let generalRating =
      mpV6Read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        0
      );

    if (generalRating <= 0) {
      generalRating =
        MP_V6_STATS.reduce(
          (total, stat) =>
            total +
            selfRatings[stat],
          0
        ) / MP_V6_STATS.length;
    }

    generalRating =
      mpV6Clamp(
        generalRating,
        1,
        10
      );

    const generalFactor =
      mpV6OverallFactor(
        generalRating
      );

    const goals =
      Math.max(
        0,
        mpV6Read(
          match,
          [
            "goals",
            "goal",
            "gol"
          ],
          0
        )
      );

    const assists =
      Math.max(
        0,
        mpV6Read(
          match,
          [
            "assists",
            "assist"
          ],
          0
        )
      );

    const deltas = {};

    for (const stat of MP_V6_STATS) {
      const specificDelta =
        mpV6SelfDelta(
          selfRatings[stat]
        );

      let delta;

      if (specificDelta >= 0) {
        delta =
          specificDelta *
          generalFactor *
          roleWeights[stat] *
          styleWeights[stat];
      } else {
        /*
          Un voto specifico basso
          abbassa soltanto quella statistica.

          Un brutto voto generale
          rende il calo un po' più forte,
          ma non abbassa tutto allo stesso modo.
        */

        const negativeFactor =
          generalRating < 6
            ? 1 +
              (6 - generalRating) *
              0.12
            : 0.72;

        delta =
          specificDelta *
          negativeFactor;
      }

      deltas[stat] = delta;
    }


    /* =====================================================
       BONUS GOL E ASSIST

       Importanti, ma mirati:
       non fanno salire tutte le statistiche.
       ===================================================== */

    const performanceBonusFactor =
      mpV6Clamp(
        0.40 +
        generalFactor * 0.60,
        0.35,
        1.15
      );

    deltas.sho +=
      Math.min(
        goals,
        4
      ) *
      0.13 *
      performanceBonusFactor;

    deltas.pac +=
      Math.min(
        goals,
        3
      ) *
      0.025 *
      performanceBonusFactor;

    deltas.phy +=
      Math.min(
        goals,
        3
      ) *
      0.018 *
      performanceBonusFactor;

    deltas.pas +=
      Math.min(
        assists,
        4
      ) *
      0.13 *
      performanceBonusFactor;

    deltas.dri +=
      Math.min(
        assists,
        3
      ) *
      0.03 *
      performanceBonusFactor;


    /* =====================================================
       APPLICA I DELTA CON LIMITI
       ===================================================== */

    const updatedStats = {};

    for (const stat of MP_V6_STATS) {
      let delta =
        mpV6Clamp(
          deltas[stat],
          -0.90,
          1.55
        );

      if (delta > 0) {
        delta *=
          mpV6HighStatResistance(
            oldStats[stat]
          );
      }

      updatedStats[stat] =
        mpV6Clamp(
          mpV6Number(
            oldStats[stat],
            mpV6BaseStats()[stat]
          ) +
          delta,
          20,
          99
        );
    }

    console.log(
      "MATCHPULSE_CARD_V6",
      {
        permanentRole,
        matchRole,
        profileStyle,
        generalRating,
        selfRatings,
        goals,
        assists,
        oldStats,
        deltas,
        updatedStats
      }
    );

    return updatedStats;
  }


  /* =======================================================
     APPLICA UNA NUOVA PARTITA
     ======================================================= */

  function mpV6ApplyMatchUpgrades(match) {
    const currentStats =
      mpV6GetCardStats();

    const updatedStats =
      mpV6ApplyMatchToStats(
        currentStats,
        match || {}
      );

    mpV6SaveCardStats(
      updatedStats
    );

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return updatedStats;
  }


  /* =======================================================
     RICOSTRUISCE DALLO STORICO

     Parte sempre dalla carta iniziale
     determinata da ruolo + stile.
     ======================================================= */

  function mpRebuildCardStatsFromHistoryV6() {
    let stats =
      mpV6BaseStats();

    const matches =
      typeof getMatches === "function"
        ? getMatches()
        : [];

    const orderedMatches =
      Array.isArray(matches)
        ? [...matches].sort(
            (a, b) => {
              const dateCompare =
                String(a.date || "")
                  .localeCompare(
                    String(b.date || "")
                  );

              if (dateCompare !== 0) {
                return dateCompare;
              }

              return String(
                a.createdAt ||
                a.id ||
                ""
              ).localeCompare(
                String(
                  b.createdAt ||
                  b.id ||
                  ""
                )
              );
            }
          )
        : [];

    for (
      const match of orderedMatches
    ) {
      stats =
        mpV6ApplyMatchToStats(
          stats,
          match
        );
    }

    mpV6SaveCardStats(stats);

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return stats;
  }


  /* =======================================================
     RESET CORRETTO
     ======================================================= */

  function mpV6ResetCardStats() {
    const base =
      mpV6BaseStats();

    mpV6SaveCardStats(base);

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return base;
  }


  /* =======================================================
     SOSTITUISCE COMPLETAMENTE IL SISTEMA V5
     ======================================================= */

  getCardStats =
    mpV6GetCardStats;

  saveCardStats =
    mpV6SaveCardStats;

  applyMatchUpgrades =
    mpV6ApplyMatchUpgrades;

  rebuildCardStatsFromHistory =
    mpRebuildCardStatsFromHistoryV6;

  resetCardStats =
    mpV6ResetCardStats;

  mpFinalBaseStats =
    mpV6BaseStats;


  window.getCardStats =
    mpV6GetCardStats;

  window.saveCardStats =
    mpV6SaveCardStats;

  window.applyMatchUpgrades =
    mpV6ApplyMatchUpgrades;

  window.rebuildCardStatsFromHistory =
    mpRebuildCardStatsFromHistoryV6;

  window.resetCardStats =
    mpV6ResetCardStats;

  window.mpFinalBaseStats =
    mpV6BaseStats;

  window.mpV6BaseStats =
    mpV6BaseStats;

  window.mpRebuildCardStatsFromHistoryV6 =
    mpRebuildCardStatsFromHistoryV6;


  /*
    Aggiorna anche la vecchia variabile globale,
    così eventuali funzioni precedenti non
    possono più usare sei valori a 60.
  */

  try {
    MP_FINAL_BASE_CARD_STATS =
      mpV6BaseStats();
  } catch (error) {
    console.warn(
      "Variabile base precedente non aggiornata",
      error
    );
  }


  /* =======================================================
     QUANDO CAMBI RUOLO O STILE,
     RICOSTRUISCE LA CARTA
     ======================================================= */

  const previousSavePlayerProfileV6 =
    window.savePlayerProfile;

  if (
    typeof previousSavePlayerProfileV6 ===
    "function"
  ) {
    function mpV6SavePlayerProfile(
      event
    ) {
      const result =
        previousSavePlayerProfileV6(
          event
        );

      
setTimeout(() => {
  if (window.MP_CARD_EVOLUTION_V8_READY) return;

  mpRebuildCardStatsFromHistoryV6();


        if (
          typeof render === "function"
        ) {
          render();
        }

        if (
          typeof renderPlayerCardStats ===
          "function"
        ) {
          renderPlayerCardStats();
        }
      }, 30);

      return result;
    }

    savePlayerProfile =
      mpV6SavePlayerProfile;

    window.savePlayerProfile =
      mpV6SavePlayerProfile;
  }


  /* =======================================================
     RIPARA SUBITO LA CARTA ATTUALE

     Ricalcola anche le nove partite già salvate.
     ======================================================= */

  setTimeout(() => {
  if (window.MP_CARD_EVOLUTION_V8_READY) return;

  try {
    const correctedStats =
      mpRebuildCardStatsFromHistoryV6();

      console.log(
        "CARTA MATCHPULSE RIPARATA:",
        {
          base:
            mpV6BaseStats(),

          final:
            correctedStats
        }
      );

      if (
        typeof render === "function"
      ) {
        render();
      }

      if (
        typeof renderPlayerCardStats ===
        "function"
      ) {
        renderPlayerCardStats();
      }
    } catch (error) {
      console.error(
        "ERRORE RIPARAZIONE CARTA V6:",
        error
      );
    }
  }, 100);
})();

/* =========================================================
   MATCHPULSE
   SISTEMA CRESCITA CARTA DEFINITIVO V7

   - Carta iniziale diversa per ruolo
   - Stile modifica realmente l'archetipo
   - Boa parte con fisico molto alto
   - Le autovalutazioni specifiche comandano la crescita
   - Le statistiche basse recuperano più velocemente
   - Le statistiche alte rallentano
   - Gol e assist danno bonus mirati
   - Grafici limitati alle ultime 5 partite
   ========================================================= */

(function () {
  if (window.MP_CARD_SYSTEM_V7_READY) {
    return;
  }

  window.MP_CARD_SYSTEM_V7_READY = true;

  const MP_V7_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     SUPPORTO NUMERICO
     ======================================================= */

  function mpV7Number(value, fallback = 0) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpV7Clamp(value, min, max) {
    return Math.max(
      min,
      Math.min(
        max,
        mpV7Number(value, min)
      )
    );
  }

  function mpV7Read(object, keys, fallback = 0) {
    for (const key of keys) {
      const value = object?.[key];

      if (
        value !== undefined &&
        value !== null &&
        value !== ""
      ) {
        return mpV7Number(
          value,
          fallback
        );
      }
    }

    return fallback;
  }


  /* =======================================================
     RUOLI E STILI
     ======================================================= */

  function mpV7Role(value) {
    const normalized = String(
      value || "CC"
    )
      .trim()
      .toUpperCase();

    const roles = [
      "ATT",
      "ALA",
      "COC",
      "CC",
      "CDC",
      "DC",
      "TERZINO"
    ];

    return roles.includes(normalized)
      ? normalized
      : "CC";
  }

  function mpV7Style(value) {
    const normalized = String(
      value || "Equilibrato"
    )
      .trim()
      .toLowerCase();

    const styles = {
      equilibrato: "Equilibrato",
      finalizzatore: "Finalizzatore",
      regista: "Regista",
      dribblatore: "Dribblatore",
      difensore: "Difensore",
      motore: "Motore",
      velocista: "Velocista",
      boa: "Boa"
    };

    return (
      styles[normalized] ||
      "Equilibrato"
    );
  }


  /* =======================================================
     CARTE BASE PER RUOLO

     Ogni ruolo totalizza 360:
     la carta parte sempre da OVR 60,
     ma con statistiche differenti.
     ======================================================= */

  const MP_V7_ROLE_BASES = {
    ATT: {
      pac: 65,
      sho: 67,
      pas: 58,
      dri: 64,
      def: 46,
      phy: 60
    },

    ALA: {
      pac: 70,
      sho: 62,
      pas: 62,
      dri: 68,
      def: 45,
      phy: 53
    },

    COC: {
      pac: 62,
      sho: 61,
      pas: 70,
      dri: 68,
      def: 45,
      phy: 54
    },

    CC: {
      pac: 61,
      sho: 57,
      pas: 68,
      dri: 64,
      def: 55,
      phy: 55
    },

    CDC: {
      pac: 57,
      sho: 48,
      pas: 65,
      dri: 58,
      def: 68,
      phy: 64
    },

    DC: {
      pac: 63,
      sho: 46,
      pas: 63,
      dri: 54,
      def: 70,
      phy: 64
    },

    TERZINO: {
      pac: 68,
      sho: 49,
      pas: 64,
      dri: 63,
      def: 65,
      phy: 51
    }
  };


  /* =======================================================
     MODIFICATORI DELLO STILE

     La somma di ogni stile è zero:
     cambia l'archetipo ma non l'OVR iniziale.
     ======================================================= */

  const MP_V7_STYLE_BASE = {
    Equilibrato: {
      pac: 0,
      sho: 0,
      pas: 0,
      dri: 0,
      def: 0,
      phy: 0
    },

    Finalizzatore: {
      pac: -1,
      sho: 6,
      pas: -1,
      dri: 1,
      def: -4,
      phy: -1
    },

    Regista: {
      pac: -1,
      sho: -2,
      pas: 6,
      dri: 1,
      def: -2,
      phy: -2
    },

    Dribblatore: {
      pac: 1,
      sho: -1,
      pas: -1,
      dri: 6,
      def: -4,
      phy: -1
    },

    Difensore: {
      pac: -1,
      sho: -3,
      pas: 2,
      dri: -2,
      def: 3,
      phy: 1
    },

    Motore: {
      pac: 3,
      sho: -2,
      pas: 1,
      dri: 2,
      def: -2,
      phy: -2
    },

    Velocista: {
      pac: 7,
      sho: -2,
      pas: -2,
      dri: 2,
      def: -3,
      phy: -2
    },

    /*
      ATT + Boa:

      59 PAC
      68 SHO
      58 PAS
      61 DRI
      41 DEF
      73 PHY

      Totale 360, OVR 60.
    */

    Boa: {
      pac: -6,
      sho: 1,
      pas: 0,
      dri: -3,
      def: -5,
      phy: 13
    }
  };


  /* =======================================================
     CARTA INIZIALE
     ======================================================= */

  function mpV7BaseStats() {
    const profile =
      typeof getPlayerProfile === "function"
        ? getPlayerProfile()
        : {};

    const role =
      mpV7Role(profile.role);

    const style =
      mpV7Style(profile.playStyle);

    const roleStats =
      MP_V7_ROLE_BASES[role];

    const styleStats =
      MP_V7_STYLE_BASE[style];

    const result = {};

    for (const stat of MP_V7_STATS) {
      result[stat] =
        roleStats[stat] +
        styleStats[stat];
    }

    /*
      Protezione:
      corregge eventuali errori di somma
      mantenendo il totale a 360.
    */

    const total =
      MP_V7_STATS.reduce(
        (sum, stat) =>
          sum + result[stat],
        0
      );

    result.pas += 360 - total;

    return result;
  }


  /* =======================================================
     SALVATAGGIO CARTA
     ======================================================= */

  function mpV7SaveStats(stats) {
    const clean = {};

    for (const stat of MP_V7_STATS) {
      clean[stat] = Number(
        mpV7Clamp(
          stats?.[stat],
          20,
          99
        ).toFixed(3)
      );
    }

    localStorage.setItem(
      "matchpulse_card_stats",
      JSON.stringify(clean)
    );

    return clean;
  }

  function mpV7GetStats() {
    const saved =
      localStorage.getItem(
        "matchpulse_card_stats"
      );

    if (!saved) {
      const base = mpV7BaseStats();

      mpV7SaveStats(base);

      return base;
    }

    try {
      const parsed =
        JSON.parse(saved);

      const base =
        mpV7BaseStats();

      const result = {};

      for (const stat of MP_V7_STATS) {
        const value =
          Number(parsed?.[stat]);

        result[stat] =
          Number.isFinite(value)
            ? value
            : base[stat];
      }

      return result;
    } catch (error) {
      const base = mpV7BaseStats();

      mpV7SaveStats(base);

      return base;
    }
  }


  /* =======================================================
     PESO DEL RUOLO GIOCATO NELLA PARTITA

     Influenza leggermente la crescita,
     ma non blocca le statistiche fuori ruolo.
     ======================================================= */

  const MP_V7_ROLE_GROWTH = {
    ATT: {
      pac: 1.04,
      sho: 1.08,
      pas: 0.98,
      dri: 1.04,
      def: 0.95,
      phy: 1.02
    },

    ALA: {
      pac: 1.07,
      sho: 1.03,
      pas: 1.01,
      dri: 1.07,
      def: 0.95,
      phy: 0.98
    },

    COC: {
      pac: 1.00,
      sho: 1.01,
      pas: 1.07,
      dri: 1.06,
      def: 0.95,
      phy: 0.97
    },

    CC: {
      pac: 1.00,
      sho: 0.98,
      pas: 1.06,
      dri: 1.03,
      def: 1.00,
      phy: 1.00
    },

    CDC: {
      pac: 0.97,
      sho: 0.95,
      pas: 1.03,
      dri: 0.98,
      def: 1.07,
      phy: 1.05
    },

    DC: {
      pac: 0.95,
      sho: 0.96,
      pas: 0.98,
      dri: 0.95,
      def: 1.08,
      phy: 1.03
    },

    TERZINO: {
      pac: 1.07,
      sho: 0.95,
      pas: 1.02,
      dri: 1.03,
      def: 1.05,
      phy: 1.00
    }
  };


  /* =======================================================
     PESO DELLO STILE SULLA CRESCITA
     ======================================================= */

  const MP_V7_STYLE_GROWTH = {
    Equilibrato: {
      pac: 1,
      sho: 1,
      pas: 1,
      dri: 1,
      def: 1,
      phy: 1
    },

    Finalizzatore: {
      pac: 0.99,
      sho: 1.10,
      pas: 0.97,
      dri: 1.02,
      def: 0.95,
      phy: 0.98
    },

    Regista: {
      pac: 0.97,
      sho: 0.96,
      pas: 1.10,
      dri: 1.03,
      def: 0.97,
      phy: 0.97
    },

    Dribblatore: {
      pac: 1.02,
      sho: 0.98,
      pas: 0.98,
      dri: 1.11,
      def: 0.95,
      phy: 0.96
    },

    Difensore: {
      pac: 0.98,
      sho: 0.95,
      pas: 1.02,
      dri: 0.96,
      def: 1.10,
      phy: 1.05
    },

    Motore: {
      pac: 1.06,
      sho: 0.98,
      pas: 1.03,
      dri: 1.04,
      def: 1.02,
      phy: 1.06
    },

    Velocista: {
      pac: 1.12,
      sho: 0.98,
      pas: 0.97,
      dri: 1.05,
      def: 0.95,
      phy: 0.97
    },

    Boa: {
      pac: 0.95,
      sho: 1.04,
      pas: 0.98,
      dri: 0.96,
      def: 0.95,
      phy: 1.12
    }
  };


  /* =======================================================
     INCREMENTO PER AUTOVALUTAZIONE

     È il valore principale del sistema.
     ======================================================= */

  function mpV7SpecificDelta(rating) {
    const value =
      mpV7Clamp(rating, 1, 10);

    const deltas = {
      10: 1.55,
      9: 1.15,
      8: 0.78,
      7: 0.38,
      6: 0,
      5: -0.18,
      4: -0.42,
      3: -0.70,
      2: -0.95,
      1: -1.20
    };

    const rounded =
      Math.round(value);

    return deltas[rounded];
  }


  /* =======================================================
     MOLTIPLICATORE DEL VOTO GENERALE

     Non aggiunge punti direttamente:
     amplifica o riduce la prestazione specifica.
     ======================================================= */

  function mpV7GeneralGrowthFactor(rating) {
    const value =
      mpV7Clamp(rating, 1, 10);

    if (value >= 9.5) return 1.15;
    if (value >= 8.5) return 1.08;
    if (value >= 7.5) return 1.00;
    if (value >= 6.5) return 0.88;
    if (value >= 5.5) return 0.65;
    if (value >= 4.5) return 0.40;

    return 0.22;
  }

  function mpV7GeneralLossFactor(rating) {
    const value =
      mpV7Clamp(rating, 1, 10);

    if (value >= 9) return 0.70;
    if (value >= 7) return 0.82;
    if (value >= 6) return 0.95;
    if (value >= 5) return 1.05;
    if (value >= 4) return 1.15;
    if (value >= 3) return 1.24;

    return 1.35;
  }


  /* =======================================================
     RECUPERO DELLE STATISTICHE BASSE

     È il punto che permette a un DC
     di migliorare davvero tiro e dribbling.
     ======================================================= */

  function mpV7RecoveryMultiplier(statValue) {
    const value =
      mpV7Number(statValue, 60);

    if (value < 50) return 1.80;
    if (value < 60) return 1.35;
    if (value < 70) return 1.10;
    if (value < 80) return 0.88;
    if (value < 90) return 0.65;
    if (value < 95) return 0.42;

    return 0.20;
  }


  /* =======================================================
     LEGGE LE AUTOVALUTAZIONI
     ======================================================= */

  function mpV7SelfRatings(match) {
    const generalRating =
      mpV7Read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        6
      );

    return {
      pac: mpV7Read(
        match,
        [
          "selfPac",
          "pacRating",
          "ratingPac"
        ],
        generalRating
      ),

      sho: mpV7Read(
        match,
        [
          "selfSho",
          "shoRating",
          "ratingSho"
        ],
        generalRating
      ),

      pas: mpV7Read(
        match,
        [
          "selfPas",
          "pasRating",
          "ratingPas"
        ],
        generalRating
      ),

      dri: mpV7Read(
        match,
        [
          "selfDri",
          "driRating",
          "ratingDri"
        ],
        generalRating
      ),

      def: mpV7Read(
        match,
        [
          "selfDef",
          "defRating",
          "ratingDef"
        ],
        generalRating
      ),

      phy: mpV7Read(
        match,
        [
          "selfPhy",
          "phyRating",
          "ratingPhy"
        ],
        generalRating
      )
    };
  }


  /* =======================================================
     APPLICA UNA PARTITA
     ======================================================= */

  function mpV7ApplyMatch(oldStats, match) {
    const profile =
      typeof getPlayerProfile === "function"
        ? getPlayerProfile()
        : {};

    const permanentRole =
      mpV7Role(profile.role);

    const profileStyle =
      mpV7Style(profile.playStyle);

    const matchRole =
      mpV7Role(
        match?.role ||
        match?.matchRole ||
        permanentRole
      );

    const roleGrowth =
      MP_V7_ROLE_GROWTH[matchRole];

    const styleGrowth =
      MP_V7_STYLE_GROWTH[
        profileStyle
      ];

    const selfRatings =
      mpV7SelfRatings(match);

    let generalRating =
      mpV7Read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        0
      );

    if (generalRating <= 0) {
      generalRating =
        MP_V7_STATS.reduce(
          (total, stat) =>
            total +
            selfRatings[stat],
          0
        ) / MP_V7_STATS.length;
    }

    generalRating =
      mpV7Clamp(
        generalRating,
        1,
        10
      );

    const growthFactor =
      mpV7GeneralGrowthFactor(
        generalRating
      );

    const lossFactor =
      mpV7GeneralLossFactor(
        generalRating
      );

    const updated = {};
    const deltas = {};

    for (const stat of MP_V7_STATS) {
      const specificDelta =
        mpV7SpecificDelta(
          selfRatings[stat]
        );

      let delta;

      if (specificDelta > 0) {
        delta =
          specificDelta *
          growthFactor *
          mpV7RecoveryMultiplier(
            oldStats[stat]
          ) *
          roleGrowth[stat] *
          styleGrowth[stat];
      } else if (specificDelta < 0) {
        /*
          Le statistiche negative non ricevono
          il moltiplicatore di recupero.

          Una statistica bassa quindi cresce
          rapidamente, ma non crolla rapidamente.
        */

        delta =
          specificDelta *
          lossFactor;
      } else {
        delta = 0;
      }

      deltas[stat] = delta;
    }


    /* =====================================================
       BONUS GOL E ASSIST

       Mirati, non distribuiti su tutta la carta.
       ===================================================== */

    const goals = Math.max(
      0,
      mpV7Read(
        match,
        ["goals", "goal", "gol"],
        0
      )
    );

    const assists = Math.max(
      0,
      mpV7Read(
        match,
        ["assists", "assist"],
        0
      )
    );

    const performanceFactor =
      0.55 +
      growthFactor * 0.45;

    deltas.sho +=
      Math.min(goals, 4) *
      0.28 *
      performanceFactor;

    deltas.pac +=
      Math.min(goals, 3) *
      0.04 *
      performanceFactor;

    deltas.phy +=
      Math.min(goals, 3) *
      0.04 *
      performanceFactor;

    deltas.pas +=
      Math.min(assists, 4) *
      0.28 *
      performanceFactor;

    deltas.dri +=
      Math.min(assists, 3) *
      0.07 *
      performanceFactor;


    /* =====================================================
       SALVATAGGIO DEI NUOVI VALORI
       ===================================================== */

    for (const stat of MP_V7_STATS) {
      const safeDelta =
        mpV7Clamp(
          deltas[stat],
          -1.65,
          3.20
        );

      updated[stat] =
        Number(
          mpV7Clamp(
            mpV7Number(
              oldStats[stat],
              mpV7BaseStats()[stat]
            ) +
            safeDelta,
            20,
            99
          ).toFixed(3)
        );
    }

    console.log(
      "MATCHPULSE_CARD_V7",
      {
        permanentRole,
        matchRole,
        profileStyle,
        generalRating,
        selfRatings,
        goals,
        assists,
        oldStats,
        deltas,
        updated
      }
    );

    return updated;
  }


  /* =======================================================
     APPLICA UNA NUOVA PARTITA
     ======================================================= */

  function mpV7ApplyMatchUpgrades(match) {
    const current =
      mpV7GetStats();

    const updated =
      mpV7ApplyMatch(
        current,
        match || {}
      );

    mpV7SaveStats(updated);

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return updated;
  }


  /* =======================================================
     RICOSTRUISCE DALLO STORICO
     ======================================================= */

  function mpV7RebuildFromHistory() {
    let stats =
      mpV7BaseStats();

    const matches =
      typeof getMatches === "function"
        ? getMatches()
        : [];

    const ordered =
      Array.isArray(matches)
        ? [...matches].sort(
            (a, b) => {
              const dateDifference =
                String(a.date || "")
                  .localeCompare(
                    String(b.date || "")
                  );

              if (dateDifference !== 0) {
                return dateDifference;
              }

              return String(
                a.createdAt ||
                a.id ||
                ""
              ).localeCompare(
                String(
                  b.createdAt ||
                  b.id ||
                  ""
                )
              );
            }
          )
        : [];

    for (const match of ordered) {
      stats =
        mpV7ApplyMatch(
          stats,
          match
        );
    }

    mpV7SaveStats(stats);

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return stats;
  }


  /* =======================================================
     RESET CORRETTO
     ======================================================= */

  function mpV7ResetStats() {
    const base =
      mpV7BaseStats();

    mpV7SaveStats(base);

    if (
      typeof renderPlayerCardStats ===
      "function"
    ) {
      renderPlayerCardStats();
    }

    return base;
  }


  /* =======================================================
     SOSTITUISCE I SISTEMI PRECEDENTI
     ======================================================= */

  getCardStats =
    mpV7GetStats;

  saveCardStats =
    mpV7SaveStats;

  applyMatchUpgrades =
    mpV7ApplyMatchUpgrades;

  rebuildCardStatsFromHistory =
    mpV7RebuildFromHistory;

  resetCardStats =
    mpV7ResetStats;

  mpFinalBaseStats =
    mpV7BaseStats;


  window.getCardStats =
    mpV7GetStats;

  window.saveCardStats =
    mpV7SaveStats;

  window.applyMatchUpgrades =
    mpV7ApplyMatchUpgrades;

  window.rebuildCardStatsFromHistory =
    mpV7RebuildFromHistory;

  window.resetCardStats =
    mpV7ResetStats;

  window.mpFinalBaseStats =
    mpV7BaseStats;

  window.mpV7BaseStats =
    mpV7BaseStats;

  window.mpV7RebuildFromHistory =
    mpV7RebuildFromHistory;


  /*
    Compatibilità con eventuali vecchie
    funzioni rimaste nel file.
  */

  try {
    MP_FINAL_BASE_CARD_STATS =
      mpV7BaseStats();
  } catch (error) {
    console.warn(
      "Base precedente non modificabile",
      error
    );
  }


  /* =======================================================
     CAMBIO RUOLO O STILE
     ======================================================= */

  const mpV7PreviousSaveProfile =
    window.savePlayerProfile;

  if (
    typeof mpV7PreviousSaveProfile ===
    "function"
  ) {
    function mpV7SaveProfile(event) {
      const result =
        mpV7PreviousSaveProfile(event);

      
setTimeout(() => {
  if (window.MP_CARD_EVOLUTION_V8_READY) return;

  mpV7RebuildFromHistory();


        if (
          typeof render === "function"
        ) {
          render();
        }

        if (
          typeof renderPlayerCardStats ===
          "function"
        ) {
          renderPlayerCardStats();
        }
      }, 100);

      return result;
    }

    savePlayerProfile =
      mpV7SaveProfile;

    window.savePlayerProfile =
      mpV7SaveProfile;
  }


  /* =======================================================
     GRAFICI: ULTIME CINQUE PARTITE
     ======================================================= */

  const mpV7PreviousTrendCard =
    typeof window.trendCard === "function"
      ? window.trendCard
      : typeof trendCard === "function"
        ? trendCard
        : null;

  if (
    typeof mpV7PreviousTrendCard ===
    "function"
  ) {
    function mpV7TrendCardLastFive(
      matches,
      config
    ) {
      const ordered =
        Array.isArray(matches)
          ? [...matches].sort(
              (a, b) =>
                String(a.date || "")
                  .localeCompare(
                    String(b.date || "")
                  )
            )
          : [];

      const latestFive =
        ordered.slice(-5);

      return mpV7PreviousTrendCard(
        latestFive,
        config
      );
    }

    trendCard =
      mpV7TrendCardLastFive;

    window.trendCard =
      mpV7TrendCardLastFive;
  }


  /* =======================================================
     RICALCOLO AUTOMATICO
     ======================================================= */

  setTimeout(() => {
  if (window.MP_CARD_EVOLUTION_V8_READY) return;

  try {
    const base =
      mpV7BaseStats();

      const finalStats =
        mpV7RebuildFromHistory();

      console.log(
        "MATCHPULSE V7 ATTIVO",
        {
          base,
          finalStats
        }
      );

      if (
        typeof render === "function"
      ) {
        render();
      }

      if (
        typeof renderPlayerCardStats ===
        "function"
      ) {
        renderPlayerCardStats();
      }
    } catch (error) {
      console.error(
        "ERRORE SISTEMA CARTA V7:",
        error
      );
    }
  }, 250);
})();

/* =========================================================
   MATCHPULSE
   SISTEMA COMPLETO CARTE PROMO V1
   ========================================================= */

(function () {
  if (window.MP_PROMO_SYSTEM_V1_READY) {
    return;
  }

  window.MP_PROMO_SYSTEM_V1_READY = true;


  /* =======================================================
     CHIAVI DI SALVATAGGIO
     ======================================================= */

  const MP_PROMO_CARDS_KEY =
    "matchpulse_promo_cards_v1";

  const MP_PROMO_SELECTED_KEY =
    "matchpulse_selected_card_v1";

  const MP_PROMO_PHOTOS_KEY =
    "matchpulse_promo_photos_v1";

  const MP_PROMO_ADMIN_KEY =
    "matchpulse_promo_admin_v1";

  const MP_PROMO_SEASON =
    "2026-27";

  const MP_PROMO_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     CATALOGO DELLE PROMO
     ======================================================= */

  const MP_PROMOS = {
    otw: {
      id: "otw",
      name: "Ones to Watch",
      shortName: "OTW",
      order: 1,
      template:
        "assets-promos/otw.png",
      plusCount: 1,
      type: "otw"
    },

    ultimateScream: {
      id: "ultimateScream",
      name: "Ultimate Scream",
      shortName: "SCREAM",
      order: 2,
      template:
        "assets-promos/ultimate-scream.png",
      plusCount: 1,
      type: "scream"
    },

    thunderstruck: {
      id: "thunderstruck",
      name: "Thunderstruck",
      shortName: "THUNDERSTRUCK",
      order: 3,
      template:
        "assets-promos/thunderstruck.png",
      plusCount: 2,
      type: "thunderstruck"
    },

    futmas: {
      id: "futmas",
      name: "FUTMAS",
      shortName: "FUTMAS",
      order: 4,
      template:
        "assets-promos/futmas.png",
      plusCount: 2,
      type: "futmas"
    },

    toty: {
      id: "toty",
      name: "Team of the Year",
      shortName: "TOTY",
      order: 5,
      template:
        "assets-promos/toty.png",
      plusCount: 3,
      type: "toty"
    },

    futureStars: {
      id: "futureStars",
      name: "Future Stars",
      shortName: "FUTURE STARS",
      order: 6,
      template:
        "assets-promos/future-stars.png",
      plusCount: 3,
      type: "futureStars"
    },

    futBirthday: {
      id: "futBirthday",
      name: "FUT Birthday",
      shortName: "FUT BIRTHDAY",
      order: 7,
      template:
        "assets-promos/fut-birthday.png",
      plusCount: 3,
      type: "birthday"
    },

    timeWarp: {
      id: "timeWarp",
      name: "Time Warp",
      shortName: "TIME WARP",
      order: 8,
      template:
        "assets-promos/time-warp.png",
      plusCount: 3,
      type: "timeWarp"
    },

    tots: {
      id: "tots",
      name: "Team of the Season",
      shortName: "TOTS",
      order: 9,
      template:
        "assets-promos/tots.png",
      plusCount: 4,
      type: "tots"
    },

    summerHeat: {
      id: "summerHeat",
      name: "Summer Heat",
      shortName: "SUMMER HEAT",
      order: 10,
      template:
        "assets-promos/summer-heat.png",
      plusCount: 4,
      type: "summerHeat"
    },

    futties: {
      id: "futties",
      name: "FUTTIES",
      shortName: "FUTTIES",
      order: 11,
      template:
        "assets-promos/futties.png",
      plusCount: 5,
      type: "futties"
    }
  };


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpPromoNumber(
    value,
    fallback = 0
  ) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }

  function mpPromoClamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpPromoNumber(value, min)
      )
    );
  }

  function mpPromoEscape(value) {
    if (
      typeof escapeHtml ===
      "function"
    ) {
      return escapeHtml(value);
    }

    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function mpPromoHash(value) {
    const text =
      String(value ?? "");

    let hash = 2166136261;

    for (
      let index = 0;
      index < text.length;
      index += 1
    ) {
      hash ^= text.charCodeAt(index);

      hash = Math.imul(
        hash,
        16777619
      );
    }

    return hash >>> 0;
  }

  function mpPromoCleanStats(source) {
    const result = {};

    for (const stat of MP_PROMO_STATS) {
      result[stat] =
        Math.round(
          mpPromoClamp(
            source?.[stat] ?? 60,
            20,
            99
          )
        );
    }

    return result;
  }

  function mpPromoOvr(stats) {
    const total =
      MP_PROMO_STATS.reduce(
        (sum, stat) =>
          sum +
          mpPromoNumber(
            stats?.[stat],
            60
          ),
        0
      );

    return Math.round(
      total /
      MP_PROMO_STATS.length
    );
  }

  function mpPromoInitials(name) {
    const words =
      String(name || "MP")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!words.length) {
      return "MP";
    }

    if (words.length === 1) {
      return words[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return (
      words[0][0] +
      words[words.length - 1][0]
    ).toUpperCase();
  }


  /* =======================================================
     PRIORITÀ PER RUOLO
     ======================================================= */

  function mpPromoRoleOrder(role) {
    const normalized =
      String(role || "CC")
        .trim()
        .toUpperCase();

    const orders = {
      ATT: [
        "sho",
        "pac",
        "dri",
        "phy",
        "pas",
        "def"
      ],

      ALA: [
        "pac",
        "dri",
        "sho",
        "pas",
        "phy",
        "def"
      ],

      COC: [
        "pas",
        "dri",
        "sho",
        "pac",
        "phy",
        "def"
      ],

      CC: [
        "pas",
        "dri",
        "phy",
        "def",
        "pac",
        "sho"
      ],

      CDC: [
        "def",
        "phy",
        "pas",
        "dri",
        "pac",
        "sho"
      ],

      DC: [
        "def",
        "phy",
        "pas",
        "pac",
        "dri",
        "sho"
      ],

      TERZINO: [
        "pac",
        "def",
        "pas",
        "dri",
        "phy",
        "sho"
      ]
    };

    return (
      orders[normalized] ||
      orders.CC
    );
  }

  function mpPromoRoleWeights(role) {
    const order =
      mpPromoRoleOrder(role);

    const weights = {};

    order.forEach(
      (stat, index) => {
        weights[stat] =
          7 - index;
      }
    );

    return weights;
  }

  function mpPromoRankStats(
    stats,
    ascending = false
  ) {
    return [...MP_PROMO_STATS]
      .sort((a, b) => {
        const difference =
          mpPromoNumber(
            stats[a],
            60
          ) -
          mpPromoNumber(
            stats[b],
            60
          );

        return ascending
          ? difference
          : -difference;
      });
  }


  /* =======================================================
     BOOST DIRETTI BASATI SUL RUOLO
     ======================================================= */

  function mpPromoApplyRoleBoosts(
    baseStats,
    role,
    boosts,
    excludedStats = []
  ) {
    const result =
      mpPromoCleanStats(
        baseStats
      );

    const order =
      mpPromoRoleOrder(role)
        .filter(
          stat =>
            !excludedStats.includes(
              stat
            )
        );

    order.forEach(
      (stat, index) => {
        const boost =
          boosts[index] ?? 0;

        result[stat] =
          Math.round(
            mpPromoClamp(
              result[stat] +
              boost,
              20,
              99
            )
          );
      }
    );

    return result;
  }


  /* =======================================================
     PORTA UNA CARTA VERSO UN OVR OBIETTIVO
     ======================================================= */

  function mpPromoRaiseToTarget(
    baseStats,
    targetOvr,
    weights,
    seed
  ) {
    const result =
      mpPromoCleanStats(
        baseStats
      );

    const targetTotal =
      Math.min(
        594,
        Math.round(
          targetOvr * 6
        )
      );

    let currentTotal =
      MP_PROMO_STATS.reduce(
        (sum, stat) =>
          sum + result[stat],
        0
      );

    let safety = 0;

    while (
      currentTotal < targetTotal &&
      safety < 3000
    ) {
      safety += 1;

      const candidates =
        MP_PROMO_STATS
          .filter(
            stat =>
              result[stat] < 99
          )
          .map(stat => {
            const headroom =
              99 - result[stat];

            const tie =
              (
                mpPromoHash(
                  `${seed}:${stat}:${result[stat]}`
                ) %
                1000
              ) /
              100000;

            return {
              stat,

              score:
                mpPromoNumber(
                  weights[stat],
                  1
                ) *
                (
                  1 +
                  headroom / 150
                ) +
                tie
            };
          })
          .sort(
            (a, b) =>
              b.score -
              a.score
          );

      if (!candidates.length) {
        break;
      }

      result[
        candidates[0].stat
      ] += 1;

      currentTotal += 1;
    }

    return result;
  }

  function mpPromoTargetOvr(
    baseOvr,
    minimum,
    maximum,
    ordinaryIncrease,
    seed
  ) {
    const randomTarget =
      minimum +
      (
        seed %
        (
          maximum -
          minimum +
          1
        )
      );

    if (baseOvr < minimum) {
      return randomTarget;
    }

    if (baseOvr <= maximum) {
      return Math.min(
        99,
        Math.max(
          randomTarget,
          baseOvr +
          ordinaryIncrease
        )
      );
    }

    return Math.min(
      99,
      baseOvr +
      Math.max(
        1,
        Math.round(
          ordinaryIncrease / 2
        )
      )
    );
  }


  /* =======================================================
     ALGORITMI DELLE UNDICI PROMO
     ======================================================= */

  function mpPromoBuildStats(
    definition,
    baseStats,
    profile,
    seed
  ) {
    const base =
      mpPromoCleanStats(
        baseStats
      );

    const role =
      profile.role || "CC";

    const baseOvr =
      mpPromoOvr(base);

    let stats = {
      ...base
    };

    let focusStats = [];

    let specialText = "";

    switch (definition.type) {
      case "otw": {
        stats =
          mpPromoApplyRoleBoosts(
            base,
            role,
            [5, 4, 3, 2, 1, 0]
          );

        focusStats =
          mpPromoRoleOrder(role)
            .slice(0, 3);

        specialText =
          "Boost moderato basato sul ruolo";

        break;
      }


      case "scream": {
        const strongest =
          mpPromoRankStats(
            base,
            false
          ).slice(0, 2);

        const weakest =
          mpPromoRankStats(
            base,
            true
          ).slice(0, 2);

        const useStrongest =
          seed % 100 < 75;

        const pool =
          useStrongest
            ? strongest
            : weakest;

        const screamStat =
          pool[
            seed %
            pool.length
          ];

        stats =
          mpPromoApplyRoleBoosts(
            base,
            role,
            [7, 6, 5, 4, 3],
            [screamStat]
          );

        stats[screamStat] = 99;

        focusStats = [
          screamStat,
          ...mpPromoRoleOrder(role)
            .filter(
              stat =>
                stat !== screamStat
            )
            .slice(0, 2)
        ];

        specialText =
          `${screamStat.toUpperCase()} portata a 99`;

        break;
      }


      case "thunderstruck": {
        stats =
          mpPromoApplyRoleBoosts(
            base,
            role,
            [8, 5, 4, 3, 2, 1]
          );

        focusStats =
          mpPromoRoleOrder(role)
            .slice(0, 3);

        specialText =
          `${focusStats[0].toUpperCase()} riceve il boost principale`;

        break;
      }


      case "futmas": {
        stats =
          mpPromoApplyRoleBoosts(
            base,
            role,
            [8, 7, 6, 5, 4, 3]
          );

        focusStats =
          mpPromoRoleOrder(role)
            .slice(0, 3);

        specialText =
          "Boost completo legato al ruolo";

        break;
      }


      case "toty": {
        const weights =
          mpPromoRoleWeights(role);

        const strongest =
          mpPromoRankStats(
            base,
            false
          );

        strongest
          .slice(0, 3)
          .forEach(
            (stat, index) => {
              weights[stat] +=
                [7, 5, 3][index];
            }
          );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            90,
            93,
            8,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          strongest.slice(0, 3);

        specialText =
          `Carta élite da ${mpPromoOvr(stats)} OVR`;

        break;
      }


      case "futureStars": {
        const weights =
          mpPromoRoleWeights(role);

        let identityBase = {};

        if (
          typeof window.mpV7BaseStats ===
          "function"
        ) {
          try {
            identityBase =
              window.mpV7BaseStats();
          } catch {
            identityBase = {};
          }
        }

        const growthOrder =
          [...MP_PROMO_STATS]
            .sort((a, b) => {
              const growthA =
                base[a] -
                mpPromoNumber(
                  identityBase[a],
                  base[a]
                );

              const growthB =
                base[b] -
                mpPromoNumber(
                  identityBase[b],
                  base[b]
                );

              return (
                growthB -
                growthA
              );
            });

        growthOrder
          .slice(0, 3)
          .forEach(
            (stat, index) => {
              weights[stat] +=
                [8, 5, 3][index];
            }
          );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            86,
            90,
            4,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          growthOrder.slice(0, 3);

        specialText =
          "Boost sulle statistiche con maggiore crescita";

        break;
      }


      case "birthday": {
        const weights =
          mpPromoRoleWeights(role);

        const weakest =
          mpPromoRankStats(
            base,
            true
          );

        weakest
          .slice(0, 3)
          .forEach(
            (stat, index) => {
              weights[stat] +=
                [12, 9, 6][index];
            }
          );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            88,
            91,
            5,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          weakest.slice(0, 3);

        specialText =
          "Trasforma le caratteristiche più deboli";

        break;
      }


      case "timeWarp": {
        const weights = {};

        const weakest =
          mpPromoRankStats(
            base,
            true
          );

        MP_PROMO_STATS.forEach(
          stat => {
            weights[stat] = 2;
          }
        );

        weakest.forEach(
          (stat, index) => {
            weights[stat] +=
              [17, 13, 8, 5, 3, 1][index];
          }
        );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            89,
            92,
            6,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          weakest.slice(0, 3);

        specialText =
          "Le statistiche più basse vengono trasformate";

        break;
      }


      case "tots": {
        const weights =
          mpPromoRoleWeights(role);

        const strongest =
          mpPromoRankStats(
            base,
            false
          );

        strongest
          .slice(0, 4)
          .forEach(
            (stat, index) => {
              weights[stat] +=
                [8, 6, 4, 2][index];
            }
          );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            92,
            95,
            9,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          strongest.slice(0, 4);

        specialText =
          "Versione definitiva della stagione";

        break;
      }


      case "summerHeat": {
        const weights =
          mpPromoRoleWeights(role);

        weights.pac += 9;
        weights.dri += 9;

        const rolePrimary =
          mpPromoRoleOrder(role)[0];

        weights[rolePrimary] += 6;

        const target =
          mpPromoTargetOvr(
            baseOvr,
            94,
            96,
            9,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats = [
          "pac",
          "dri",
          rolePrimary
        ];

        specialText =
          "Boost estivo a velocità e dribbling";

        break;
      }


      case "futties": {
        const weights =
          mpPromoRoleWeights(role);

        const weakest =
          mpPromoRankStats(
            base,
            true
          );

        weakest
          .slice(0, 3)
          .forEach(
            (stat, index) => {
              weights[stat] +=
                [8, 6, 4][index];
            }
          );

        const target =
          mpPromoTargetOvr(
            baseOvr,
            97,
            99,
            10,
            seed
          );

        stats =
          mpPromoRaiseToTarget(
            base,
            target,
            weights,
            seed
          );

        focusStats =
          mpPromoRoleOrder(role)
            .slice(0, 3);

        specialText =
          "Carta finale quasi definitiva";

        break;
      }
    }

    return {
      stats:
        mpPromoCleanStats(stats),

      focusStats,

      specialText
    };
  }


  /* =======================================================
     PLAYSTYLE DELLE PROMO
     ======================================================= */

  function mpPromoRelevantStat(
    playStyle
  ) {
    const directStats = {
      finesseShot: "sho",
      deadBall: "sho",
      chipShot: "sho",
      acrobatic: "sho",
      gamechanger: "sho",
      powerShot: "sho",
      precisionHeader: "sho",
      lowDriven: "sho",

      inventive: "pas",
      incisivePass: "pas",
      pingedPass: "pas",
      longBallPass: "pas",
      tikiTaka: "pas",
      whippedPass: "pas",

      jockey: "def",
      block: "def",
      intercept: "def",
      anticipate: "def",
      slideTackle: "def",

      firstTouch: "dri",
      pressProven: "dri",
      rapid: "pac",
      technical: "dri",
      trickster: "dri",

      bruiser: "phy",
      enforcer: "phy",
      quickStep: "pac",
      relentless: "phy"
    };

    if (directStats[playStyle.id]) {
      return directStats[
        playStyle.id
      ];
    }

    const categoryStats = {
  shooting: "sho",
  passing: "pas",
  defending: "def",
  ballControl: "dri",
  physical: "phy"
};

    return (
      categoryStats[
        playStyle.category
      ] ||
      "pas"
    );
  }

  function mpPromoRoleCategoryScores(
    role
  ) {
    const normalized =
      String(role || "CC")
        .toUpperCase();

    const scores = {
      ATT: {
        shooting: 9,
        ballControl: 7,
        physical: 5,
        passing: 4,
        defense: 1
      },

      ALA: {
        ballControl: 9,
        physical: 7,
        passing: 6,
        shooting: 6,
        defense: 1
      },

      COC: {
        passing: 9,
        ballControl: 8,
        shooting: 6,
        physical: 3,
        defense: 1
      },

      CC: {
        passing: 9,
        ballControl: 7,
        physical: 5,
        defense: 5,
        shooting: 4
      },

      CDC: {
        defense: 9,
        physical: 8,
        passing: 7,
        ballControl: 4,
        shooting: 1
      },

      DC: {
        defense: 10,
        physical: 8,
        passing: 5,
        ballControl: 3,
        shooting: 1
      },

      TERZINO: {
        defense: 8,
        physical: 7,
        passing: 6,
        ballControl: 6,
        shooting: 2
      }
    };

    return (
      scores[normalized] ||
      scores.CC
    );
  }

  function mpPromoStyleCategoryBonus(
    style
  ) {
    const normalized =
      String(
        style || "Equilibrato"
      );

    const bonuses = {
      Equilibrato: {},

      Finalizzatore: {
        shooting: 7
      },

      Regista: {
        passing: 7
      },

      Dribblatore: {
        ballControl: 7
      },

      Difensore: {
        defending: 7,
        physical: 3
      },
      

      Motore: {
        physical: 5,
        ballControl: 3,
        passing: 2
      },

      Velocista: {
        ballControl: 4,
        physical: 4
      },

      Boa: {
        physical: 7,
        shooting: 3
      }
    };

    return (
      bonuses[normalized] ||
      {}
    );
  }

  function mpPromoSelectWithCaps(
    candidates,
    amount,
    excludedIds,
    categoryCap
  ) {
    const selected = [];

    const categoryCounts = {};

    for (const item of candidates) {
      if (
        selected.length >= amount
      ) {
        break;
      }

      if (
        excludedIds.includes(
          item.playStyle.id
        )
      ) {
        continue;
      }

      const category =
        item.playStyle.category;

      const currentCount =
        categoryCounts[category] || 0;

      if (
        currentCount >= categoryCap
      ) {
        continue;
      }

      selected.push(
        item.playStyle
      );

      categoryCounts[category] =
        currentCount + 1;
    }

    if (
      selected.length < amount
    ) {
      for (const item of candidates) {
        if (
          selected.length >= amount
        ) {
          break;
        }

        if (
          excludedIds.includes(
            item.playStyle.id
          ) ||
          selected.some(
            selectedPlayStyle =>
              selectedPlayStyle.id ===
              item.playStyle.id
          )
        ) {
          continue;
        }

        selected.push(
          item.playStyle
        );
      }
    }

    return selected;
  }

  /* =========================================================
   MATCHPULSE
   PROMO PLAYSTYLE INTELLIGENCE V2

   Recupera i PlayStyle consigliati.

   TEST:
   usa i consigli attuali.

   PROMO REALE:
   usa i consigli congelati nello snapshot.
   ========================================================= */

function mpPromoGetRecommendationContext() {

  let raw =
    [];


  /*
    Se stiamo generando una promo reale,
    questo valore viene impostato dal
    Real Release Engine usando lo snapshot.
  */

  if (
    Array.isArray(
      window
        .MP_PROMO_FROZEN_RECOMMENDATIONS
    )
  ) {

    raw =
      window
        .MP_PROMO_FROZEN_RECOMMENDATIONS;

  } else {

    /*
      Laboratorio Founder / test:
      usa i consigli DEL MOMENTO.
    */

    try {

      const builder =
        typeof window
          .mpBuildPsRecommendations ===
          "function"

          ? window
              .mpBuildPsRecommendations

          : typeof
              mpBuildPsRecommendations ===
              "function"

            ? mpBuildPsRecommendations

            : null;


      const matches =
        typeof getMatches ===
          "function"

          ? getMatches()

          : [];


      if (builder) {

        raw =
          builder(
            matches,
            {
              mode:
                "profile",

              limit:
                4
            }
          ) || [];

      }

    } catch (
      error
    ) {

      console.warn(
        "Promo recommendation context:",
        error
      );

      raw =
        [];

    }

  }


  /*
    Salviamo soltanto dati semplici.
    Niente riferimenti DOM o funzioni.
  */

  return raw

    .map(
      (
        recommendation,
        index
      ) => {

        const id =
          String(
            recommendation?.id ||
            recommendation
              ?.playStyle
              ?.id ||
            ""
          );


        const category =
          String(
            recommendation
              ?.category ||

            recommendation
              ?.playStyle
              ?.category ||

            ""
          );


        const numericScore =
          Number(
            recommendation
              ?.score
          );


        return {

          id,

          category,

          score:
            Number.isFinite(
              numericScore
            )
              ? numericScore
              : 0,

          reason:
            String(
              recommendation
                ?.reason ||
              ""
            ),

          rank:
            index + 1

        };

      }
    )

    .filter(
      recommendation =>
        Boolean(
          recommendation.id
        )
    );

}

  function mpPromoGeneratePlayStyles(
  definition,
  cardStats,
  profile,
  focusStats,
  seed
) {

  const catalog =
    typeof MP_PLAYSTYLES !==
      "undefined" &&
    Array.isArray(MP_PLAYSTYLES)
      ? MP_PLAYSTYLES
      : [];


  /* =====================================================
   PLAYSTYLE BASE

   Nelle promo reali usiamo quelli congelati
   nello snapshot.

   Nel Laboratorio usiamo quelli attuali.
   ===================================================== */

const frozenEquipped =
  window
    .MP_PROMO_FROZEN_EQUIPPED_PLAYSTYLES;


const baseData =

  frozenEquipped &&
  typeof frozenEquipped ===
    "object" &&
  !Array.isArray(
    frozenEquipped
  )

    ? frozenEquipped

    : typeof mpGetPsData ===
        "function"

      ? mpGetPsData()

      : {};


/* =====================================================
   CONSIGLI PLAYSTYLE

   Sono il collegamento tra:
   PARTITE → STILE REALE → PROMO
   ===================================================== */

const recommendations =
  mpPromoGetRecommendationContext();


const recommendationById =
  new Map(

    recommendations.map(
      recommendation => [

        recommendation.id,

        recommendation

      ]
    )

  );


const recommendationSource =
  Array.isArray(
    window
      .MP_PROMO_FROZEN_RECOMMENDATIONS
  )

    ? "snapshot"

    : "live";


  const role =
    String(
      profile?.role || "CC"
    )
      .trim()
      .toUpperCase();


  /* =====================================================
     IDENTITÀ PLAYSTYLE PER RUOLO

     plusPlan:
     ordine delle categorie per i PS+

     normalPlan:
     ordine delle categorie per i PS normali

     allowed:
     categorie che quel ruolo può ricevere

     boost:
     peso usato per scegliere IL PLAYSTYLE
     all'interno della categoria
     ===================================================== */

  const roleRules = {

    /* ===================================================
       ATTACCANTE
       Tiro nettamente dominante.
       Nessun PlayStyle difensivo.
       =================================================== */

    ATT: {

      allowed: [
        "shooting",
        "ballControl",
        "physical",
        "passing"
      ],

      boost: {
        shooting: 60,
        ballControl: 42,
        physical: 30,
        passing: 22
      },

      plusPlan: [
        "shooting",
        "ballControl",
        "shooting",
        "physical",
        "passing"
      ],

      normalPlan: [
        "shooting",
        "ballControl",
        "physical",
        "shooting",
        "passing",
        "ballControl",
        "physical",
        "shooting"
      ]

    },


    /* ===================================================
       ALA
       Dribbling/controllo + tiro + passaggio.
       =================================================== */

    ALA: {

      allowed: [
        "ballControl",
        "shooting",
        "passing",
        "physical"
      ],

      boost: {
        ballControl: 58,
        shooting: 46,
        passing: 40,
        physical: 27
      },

      plusPlan: [
        "ballControl",
        "shooting",
        "passing",
        "ballControl",
        "physical"
      ],

      normalPlan: [
        "ballControl",
        "shooting",
        "passing",
        "ballControl",
        "physical",
        "shooting",
        "passing",
        "ballControl"
      ]

    },


    /* ===================================================
       TREQUARTISTA / COC
       Passaggio e tecnica prima di tutto,
       tiro come terza arma.
       =================================================== */

    COC: {

      allowed: [
        "passing",
        "ballControl",
        "shooting",
        "physical"
      ],

      boost: {
        passing: 60,
        ballControl: 54,
        shooting: 40,
        physical: 18
      },

      plusPlan: [
        "passing",
        "ballControl",
        "shooting",
        "passing",
        "ballControl"
      ],

      normalPlan: [
        "passing",
        "ballControl",
        "shooting",
        "passing",
        "ballControl",
        "shooting",
        "physical",
        "passing"
      ]

    },


    /* ===================================================
       CENTROCAMPISTA
       Regia + controllo.
       Nelle promo più ricche può avere
       anche tiro e difesa.
       =================================================== */

    CC: {

      allowed: [
        "passing",
        "ballControl",
        "physical",
        "shooting",
        "defending"
      ],

      boost: {
        passing: 60,
        ballControl: 48,
        physical: 34,
        defending: 28,
        shooting: 27
      },

      plusPlan: [
        "passing",
        "ballControl",
        "physical",
        "shooting",
        "defending"
      ],

      normalPlan: [
        "passing",
        "ballControl",
        "physical",
        "passing",
        "shooting",
        "defending",
        "ballControl",
        "physical"
      ]

    },


    /* ===================================================
       MEDIANO / CDC
       Difesa + fisico + distribuzione.
       NIENTE Shooting.
       =================================================== */

    CDC: {

      allowed: [
        "defending",
        "physical",
        "passing",
        "ballControl"
      ],

      boost: {
        defending: 65,
        physical: 56,
        passing: 43,
        ballControl: 18
      },

      plusPlan: [
        "defending",
        "physical",
        "passing",
        "defending",
        "physical"
      ],

      normalPlan: [
        "defending",
        "physical",
        "passing",
        "defending",
        "physical",
        "passing",
        "ballControl",
        "defending"
      ]

    },


    /* ===================================================
       DIFENSORE CENTRALE
       Difesa e fisico quasi assoluti.
       Un po' di passaggio.
       NIENTE tiro e niente dribbling.
       =================================================== */

    DC: {

      allowed: [
        "defending",
        "physical",
        "passing"
      ],

      boost: {
        defending: 70,
        physical: 58,
        passing: 32
      },

      plusPlan: [
        "defending",
        "physical",
        "defending",
        "passing",
        "physical"
      ],

      normalPlan: [
        "defending",
        "physical",
        "defending",
        "passing",
        "physical",
        "defending",
        "passing",
        "physical"
      ]

    },


    /* ===================================================
       TERZINO
       Difesa, corsa/fisico, passaggio
       e controllo palla.
       NIENTE Shooting.
       =================================================== */

    TERZINO: {

      allowed: [
        "defending",
        "physical",
        "passing",
        "ballControl"
      ],

      boost: {
        defending: 57,
        passing: 46,
        physical: 45,
        ballControl: 35
      },

      plusPlan: [
        "defending",
        "passing",
        "physical",
        "ballControl",
        "defending"
      ],

      normalPlan: [
        "defending",
        "passing",
        "physical",
        "ballControl",
        "defending",
        "passing",
        "ballControl",
        "physical"
      ]

    }

  };


  const rule =
    roleRules[role] ||
    roleRules.CC;


  const styleScores =
    mpPromoStyleCategoryBonus(
      profile.playStyle
    );


  /* =====================================================
     CREA I CANDIDATI

     PRIMA FILTRIAMO LE CATEGORIE.

     Quindi un DC non avrà proprio
     PlayStyle shooting nella lista.
     ===================================================== */

  const candidates =
    catalog

      .filter(
        playStyle =>
          rule.allowed.includes(
            playStyle.category
          )
      )

      .map(
        playStyle => {

          const relevantStat =
            mpPromoRelevantStat(
              playStyle
            );


          let score =
            mpPromoNumber(
              rule.boost[
                playStyle.category
              ],
              0
            );


          /* ===========================================
             STILE DEL GIOCATORE
             =========================================== */

          score +=
            mpPromoNumber(
              styleScores[
                playStyle.category
              ],
              0
            ) *
            2;


          /* ===========================================
             STATISTICA REALE DELLA CARTA
             =========================================== */

          score +=
            mpPromoNumber(
              cardStats[
                relevantStat
              ],
              60
            ) /
            4;


          /* ===========================================
             STATISTICA FOCUS DELLA PROMO
             =========================================== */

          if (
            focusStats.includes(
              relevantStat
            )
          ) {

            score += 14;

          }


          /* ===========================================
             PLAYSTYLE GIÀ PRESENTE NELLA CARTA BASE

             Mantiene parte dell'identità
             del giocatore.
             =========================================== */

          if (
            baseData[
              playStyle.id
            ] === "plus"
          ) {

            score += 16;

          }


          if (
            baseData[
              playStyle.id
            ] === "normal"
          ) {

            score += 9;

          }

          /* ===========================================
   PLAYSTYLE CONSIGLIATO DALLE PARTITE

   È un bonus molto forte.

   IMPORTANTE:
   non può scavalcare il filtro del ruolo,
   perché il PlayStyle è già passato da:

   rule.allowed.includes(category)

   Quindi:
   - DC resta DC
   - ATT resta ATT
   - CC resta CC

   ma dentro le categorie corrette
   privilegiamo COME GIOCA DAVVERO
   il giocatore.
   =========================================== */

const recommendation =
  recommendationById.get(
    playStyle.id
  );


if (recommendation) {

  /*
    Priorità del consiglio:

    #1 = +64
    #2 = +54
    #3 = +44
    #4 = +34
  */

  const rankBonus =
    Math.max(
      34,

      64 -
      (
        Math.max(
          1,
          recommendation.rank
        ) -
        1
      ) *
      10
    );


  /*
    Anche il punteggio reale
    calcolato dalle partite conta.

    Evitiamo però numeri assurdi.
  */

  const recommendationScore =
    Math.max(
      0,

      Math.min(
        12,

        Number(
          recommendation.score
        ) ||
        0
      )
    );


  score +=
    rankBonus +
    recommendationScore *
    2;

}


          /* ===========================================
             SUMMER HEAT
             =========================================== */

          if (
            definition.type ===
              "summerHeat" &&
            (
              relevantStat === "pac" ||
              relevantStat === "dri"
            )
          ) {

            score += 10;

          }


          /* ===========================================
             BIRTHDAY / TIME WARP
             aiutano caratteristiche più basse,
             MA NON cambiano categoria consentita.
             =========================================== */

          if (
            definition.type ===
              "birthday" ||
            definition.type ===
              "timeWarp"
          ) {

            const weakest =
              mpPromoRankStats(
                cardStats,
                true
              )
                .slice(
                  0,
                  3
                );


            if (
              weakest.includes(
                relevantStat
              )
            ) {

              score += 8;

            }

          }


          /*
            Piccolissima variazione
            deterministica.

            Serve solo a non produrre
            sempre lo stesso ordine in
            caso di punteggio identico.
          */

          score +=
            (
              mpPromoHash(
                `${seed}:${playStyle.id}`
              ) %
              1000
            ) /
            10000;


          return {
            playStyle,
            score
          };

        }
      )

      .sort(
        (a, b) =>
          b.score -
          a.score
      );


  /* =====================================================
     SELEZIONE A PIANO DI RUOLO

     Prima decide LA CATEGORIA,
     poi prende il miglior PlayStyle
     disponibile di quella categoria.
     ===================================================== */

  function selectByPlan(
    plan,
    amount,
    excludedIds = []
  ) {

    const selected = [];


    const usedIds =
      new Set(
        excludedIds
      );


    for (
      const category of plan
    ) {

      if (
        selected.length >=
        amount
      ) {
        break;
      }


      const candidate =
        candidates.find(
          item =>

            item.playStyle.category ===
              category &&

            !usedIds.has(
              item.playStyle.id
            )
        );


      if (!candidate) {
        continue;
      }


      selected.push(
        candidate.playStyle
      );


      usedIds.add(
        candidate.playStyle.id
      );

    }


    /*
      Sicurezza:
      se un piano non riesce a riempire
      tutti gli slot, completa usando
      SOLO le categorie consentite.
    */

    if (
      selected.length <
      amount
    ) {

      for (
        const item of candidates
      ) {

        if (
          selected.length >=
          amount
        ) {
          break;
        }


        if (
          usedIds.has(
            item.playStyle.id
          )
        ) {
          continue;
        }


        selected.push(
          item.playStyle
        );


        usedIds.add(
          item.playStyle.id
        );

      }

    }


    return selected;

  }


  /* =====================================================
     PLAYSTYLE+
     ===================================================== */

  const plusPlayStyles =
    selectByPlan(

      rule.plusPlan,

      definition.plusCount,

      []

    );


  const plusIds =
    plusPlayStyles.map(
      playStyle =>
        playStyle.id
    );


  /* =====================================================
     NUMERO PLAYSTYLE NORMALI PER PROMO
     ===================================================== */

  const normalPlayStyleCounts = {

    otw:
      2,

    ultimateScream:
      2,

    thunderstruck:
      3,

    futmas:
      4,

    toty:
      6,

    futureStars:
      5,

    futBirthday:
      5,

    timeWarp:
      6,

    tots:
      7,

    summerHeat:
      7,

    futties:
      8

  };


  const normalPlayStyleCount =
    normalPlayStyleCounts[
      definition.id
    ] ?? 8;


  /* =====================================================
     PLAYSTYLE NORMALI
     ===================================================== */

  const normalPlayStyles =
    selectByPlan(

      rule.normalPlan,

      normalPlayStyleCount,

      plusIds

    );


  return {

  normal:
    normalPlayStyles.map(
      playStyle =>
        playStyle.id
    ),

  plus:
    plusIds,


  /*
    Metadati utili anche per
    controllare in futuro perché
    una carta ha ricevuto certi PS.
  */

  recommendations:
    recommendations.map(
      recommendation => ({
        id:
          recommendation.id,

        category:
          recommendation.category,

        score:
          recommendation.score,

        reason:
          recommendation.reason,

        rank:
          recommendation.rank
      })
    ),

  recommendationSource

};

}


  /* =======================================================
     FOTO SALVATA UNA SOLA VOLTA
     ======================================================= */

  function mpPromoReadPhotoLibrary() {
    try {
      const saved =
        JSON.parse(
          localStorage.getItem(
            MP_PROMO_PHOTOS_KEY
          ) || "{}"
        );

      return (
        saved &&
        typeof saved === "object"
      )
        ? saved
        : {};
    } catch {
      return {};
    }
  }

  function mpPromoStorePhoto(source) {
    const photo =
      String(source || "");

    if (!photo) {
      return "";
    }

    const reference =
      `photo-${mpPromoHash(
        `${photo.length}:${photo.slice(0, 1200)}`
      )}`;

    const library =
      mpPromoReadPhotoLibrary();

    if (!library[reference]) {
      library[reference] = photo;

      try {
        localStorage.setItem(
          MP_PROMO_PHOTOS_KEY,
          JSON.stringify(library)
        );
      } catch (error) {
        console.warn(
          "Foto promo non duplicata:",
          error
        );

        return "";
      }
    }

    return reference;
  }

  function mpPromoResolvePhoto(card) {
    const library =
      mpPromoReadPhotoLibrary();

    if (
      card?.photoRef &&
      library[card.photoRef]
    ) {
      return library[
        card.photoRef
      ];
    }

    const profile =
      typeof getPlayerProfile ===
      "function"
        ? getPlayerProfile()
        : {};

    return (
      profile.photo ||
      "profile.jpg"
    );
  }


  /* =======================================================
     LETTURA E SALVATAGGIO DELLA COLLEZIONE
     ======================================================= */

  function mpPromoGetCards() {
    try {
      const saved =
        JSON.parse(
          localStorage.getItem(
            MP_PROMO_CARDS_KEY
          ) || "[]"
        );

      return Array.isArray(saved)
        ? saved
        : [];
    } catch {
      return [];
    }
  }

  function mpPromoSaveCards(cards) {
    localStorage.setItem(
      MP_PROMO_CARDS_KEY,
      JSON.stringify(cards)
    );
  }

  function mpPromoSelectedId() {
    return (
      localStorage.getItem(
        MP_PROMO_SELECTED_KEY
      ) ||
      "base"
    );
  }

  function mpPromoSelectedCard() {
    const selectedId =
      mpPromoSelectedId();

    if (
      selectedId === "base"
    ) {
      return null;
    }

    return (
      mpPromoGetCards()
        .find(
          card =>
            card.id === selectedId
        ) ||
      null
    );
  }


  /* =======================================================
     STELLE DELLA CARTA PROMO
     ======================================================= */

  function mpPromoBuildAbilities(
    definition,
    profile,
    seed
  ) {
    let weakFoot =
      Math.round(
        mpPromoClamp(
          profile.weakFoot ?? 3,
          1,
          5
        )
      );

    let skillMoves =
      Math.round(
        mpPromoClamp(
          profile.skillMoves ?? 3,
          1,
          5
        )
      );

    if (
      definition.type ===
      "birthday"
    ) {
      if (
        (
          seed % 2 === 0 &&
          weakFoot < 5
        ) ||
        skillMoves >= 5
      ) {
        weakFoot += 1;
      } else {
        skillMoves += 1;
      }
    }

    if (
      definition.type ===
      "tots"
    ) {
      if (
        weakFoot <= skillMoves &&
        weakFoot < 5
      ) {
        weakFoot += 1;
      } else if (
        skillMoves < 5
      ) {
        skillMoves += 1;
      }
    }

    if (
      definition.type ===
      "futties"
    ) {
      weakFoot = 5;
      skillMoves = 5;
    }

    return {
      weakFoot:
        mpPromoClamp(
          weakFoot,
          1,
          5
        ),

      skillMoves:
        mpPromoClamp(
          skillMoves,
          1,
          5
        )
    };
  }


  /* =======================================================
     GENERAZIONE DI UNA CARTA
     ======================================================= */

  function mpPromoGenerateCard(
    promoId,
    force = false,
    silent = false
  ) {
    const definition =
      MP_PROMOS[promoId];

    if (!definition) {
      toast("Promo non trovata");
      return null;
    }

    const oldCards =
      mpPromoGetCards();

    const existingIndex =
      oldCards.findIndex(
        card =>
          card.promoId ===
            promoId &&
          card.season ===
            MP_PROMO_SEASON
      );

    if (
      existingIndex >= 0 &&
      !force
    ) {
      const replace =
        confirm(
          `${definition.name} esiste già. Vuoi rigenerarla?`
        );

      if (!replace) {
        return oldCards[
          existingIndex
        ];
      }
    }

    const profile =
      typeof getPlayerProfile ===
      "function"
        ? getPlayerProfile()
        : {};

    const baseStats =
      typeof getCardStats ===
      "function"
        ? mpPromoCleanStats(
            getCardStats()
          )
        : mpPromoCleanStats({});

    const seed =
      mpPromoHash(
        [
          MP_PROMO_SEASON,
          promoId,
          profile.name,
          profile.role,
          profile.playStyle,
          ...MP_PROMO_STATS.map(
            stat =>
              baseStats[stat]
          )
        ].join(":")
      );

    const generated =
      mpPromoBuildStats(
        definition,
        baseStats,
        profile,
        seed
      );

    const playstyles =
      mpPromoGeneratePlayStyles(
        definition,
        generated.stats,
        profile,
        generated.focusStats,
        seed
      );

    const abilities =
      mpPromoBuildAbilities(
        definition,
        profile,
        seed
      );

    const card = {
      id:
        `${MP_PROMO_SEASON}-${promoId}`,

      season:
        MP_PROMO_SEASON,

      promoId:
        definition.id,

      promoName:
        definition.name,

      shortName:
        definition.shortName,

      order:
        definition.order,

      template:
        definition.template,

      createdAt:
        new Date()
          .toISOString(),

      baseStats:
        {...baseStats},

      stats:
        {...generated.stats},

      baseOvr:
        mpPromoOvr(baseStats),

      ovr:
        mpPromoOvr(
          generated.stats
        ),

      role:
        profile.role || "CC",

      playStyle:
        profile.playStyle ||
        "Equilibrato",

      playerName:
        profile.name ||
        "PLAYER",

      shirtNumber:
        profile.shirtNumber ||
        "10",

      preferredFoot:
        profile.foot ||
        "Destro",

      weakFoot:
        abilities.weakFoot,

      skillMoves:
        abilities.skillMoves,

      normalPlayStyles:
  playstyles.normal,

plusPlayStyles:
  playstyles.plus,


/*
  Consigli che hanno influenzato
  QUESTA specifica carta.
*/

recommendedPlayStyles:
  Array.isArray(
    playstyles.recommendations
  )
    ? playstyles.recommendations
    : [],


playStyleRecommendationSource:
  playstyles
    .recommendationSource ||
  "live",


playStyleGenerationVersion:
  2,


plusCount:
  definition.plusCount,

      focusStats:
        generated.focusStats,

      specialText:
        generated.specialText,

      photoRef:
        mpPromoStorePhoto(
          profile.photo
        ),

      photoX:
        mpPromoNumber(
          profile.photoX,
          50
        ),

      photoY:
        mpPromoNumber(
          profile.photoY,
          8
        ),

      photoZoom:
        mpPromoNumber(
          profile.photoZoom,
          1.02
        )
    };

    const cards =
      [...oldCards];

    if (existingIndex >= 0) {
      cards[existingIndex] =
        card;
    } else {
      cards.push(card);
    }

    cards.sort(
      (a, b) =>
        mpPromoNumber(
          a.order,
          99
        ) -
        mpPromoNumber(
          b.order,
          99
        )
    );

    mpPromoSaveCards(cards);

    if (!silent) {
      toast(
        `${definition.name} generata`
      );
    }

    if (
      route === "promos"
    ) {
      renderPromos();
    }

    return card;
  }

  function mpPromoGenerateAllCards() {
    Object.keys(MP_PROMOS)
      .forEach(promoId => {
        mpPromoGenerateCard(
          promoId,
          true,
          true
        );
      });

    toast(
      "Tutte le promo sono state generate"
    );

    renderPromos();
  }


  /* =======================================================
     ICONA PLAYSTYLE
     ======================================================= */

  function mpPromoGetPlayStyle(
    playStyleId
  ) {
    if (
      typeof MP_PLAYSTYLES ===
        "undefined" ||
      !Array.isArray(MP_PLAYSTYLES)
    ) {
      return null;
    }

    return (
      MP_PLAYSTYLES.find(
        playStyle =>
          playStyle.id ===
          playStyleId
      ) ||
      null
    );
  }

  function mpPromoIconsHtml(
    ids,
    kind
  ) {
    return (ids || [])
      .map(id => {
        const playStyle =
          mpPromoGetPlayStyle(id);

        if (!playStyle) {
          return "";
        }

        const icon =
          kind === "plus"
            ? playStyle.plusIcon
            : playStyle.normalIcon;

        return `
          <img
            src="${mpPromoEscape(icon)}"
            alt="${mpPromoEscape(playStyle.name)}"
            title="${mpPromoEscape(
              playStyle.name +
              (
                kind === "plus"
                  ? "+"
                  : ""
              )
            )}"
          >
        `;
      })
      .join("");
  }


  /* =======================================================
     HTML DELLA CARTA
     ======================================================= */

  function mpPromoCardCanvas(
    card,
    extraClass = ""
  ) {
    const photo =
      mpPromoResolvePhoto(card);

    return `
      <div
        class="
          mp-promo-card-canvas
          ${extraClass}
        "
        data-promo-card="${mpPromoEscape(card.id)}"

        style="
          --promo-photo-x:${mpPromoNumber(card.photoX, 50)}%;
          --promo-photo-y:${mpPromoNumber(card.photoY, 8)}%;
          --promo-photo-zoom:${mpPromoNumber(card.photoZoom, 1.02)};
        "
      >
        <img
          class="mp-promo-template"
          src="${mpPromoEscape(card.template)}"
          alt="${mpPromoEscape(card.promoName)}"
        >

        <div class="mp-promo-player-photo">
          <img
            src="${mpPromoEscape(photo)}"
            alt="${mpPromoEscape(card.playerName)}"
          >
        </div>

        <div class="mp-promo-rating">
          <strong>${card.ovr}</strong>
          <span>${mpPromoEscape(card.role)}</span>
        </div>

        <div class="mp-promo-plus-icons">
          ${mpPromoIconsHtml(
            card.plusPlayStyles,
            "plus"
          )}
        </div>

        <div class="mp-promo-player-name">
          ${mpPromoEscape(card.playerName)}
        </div>

        <div class="mp-promo-card-abilities">
          <span>
            WF ${card.weakFoot}★
          </span>

          <span>
            SM ${card.skillMoves}★
          </span>
        </div>

        <div class="mp-promo-card-stats">
          ${MP_PROMO_STATS
            .map(stat => `
              <div>
                <strong>
                  ${Math.round(
                    card.stats[stat]
                  )}
                </strong>

                <span>
                  ${stat.toUpperCase()}
                </span>
              </div>
            `)
            .join("")}
        </div>

        <div class="mp-promo-normal-icons">
          ${mpPromoIconsHtml(
            card.normalPlayStyles,
            "normal"
          )}
        </div>
      </div>
    `;
  }


  /* =======================================================
     SELEZIONE DELLA CARTA MOSTRATA NEL CLUB
     ======================================================= */

  async function mpPromoSyncSelectedToClub() {
    try {
      let club =
        typeof MP_CLUB_CURRENT !==
          "undefined"
          ? MP_CLUB_CURRENT
          : null;

      if (
        !club?.club_id &&
        typeof mpGetMyClub ===
          "function"
      ) {
        club =
          await mpGetMyClub();
      }

      if (
        club?.club_id &&
        typeof window
          .mpSyncMyClubProfile ===
          "function"
      ) {
        await window
          .mpSyncMyClubProfile(
            club.club_id
          );
      }
    } catch (error) {
      console.warn(
        "Sincronizzazione carta selezionata:",
        error
      );
    }
  }

  async function mpSelectPromoCard(
    cardId
  ) {
    const card =
      mpPromoGetCards()
        .find(
          item =>
            item.id === cardId
        );

    if (!card) {
      toast("Carta non trovata");
      return;
    }

    localStorage.setItem(
      MP_PROMO_SELECTED_KEY,
      card.id
    );

    toast(
      `${card.shortName} selezionata`
    );

    window.mpM7PromoSelected?.();
    if (typeof route !== "undefined" && route === "promos") {
      (window.renderPromos || renderPromos)();
    }

    await mpPromoSyncSelectedToClub();
  }

  async function mpSelectBaseCard() {
    localStorage.setItem(
      MP_PROMO_SELECTED_KEY,
      "base"
    );

    toast(
      "Carta base selezionata"
    );

    renderPromos();

    await mpPromoSyncSelectedToClub();
  }


  /* =======================================================
     MODIFICA POSIZIONE FOTO
     ======================================================= */

  function mpOpenPromoPhotoEditor(
    cardId
  ) {
    const card =
      mpPromoGetCards()
        .find(
          item =>
            item.id === cardId
        );

    if (!card) {
      return;
    }

    const oldOverlay =
      document.querySelector(
        ".mp-promo-photo-overlay"
      );

    if (oldOverlay) {
      oldOverlay.remove();
    }

    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="mp-promo-photo-overlay">
          <div class="mp-promo-photo-modal">
            <header>
              <div>
                <span>SISTEMA FOTO</span>
                <h3>
                  ${mpPromoEscape(card.promoName)}
                </h3>
              </div>

              <button
                type="button"
                onclick="mpClosePromoPhotoEditor()"
              >
                ×
              </button>
            </header>

            <div class="mp-promo-photo-preview">
              ${mpPromoCardCanvas(
                card,
                "mp-promo-editor-card"
              )}
            </div>

            <div class="mp-promo-photo-controls">
              <label>
                <span>
                  Destra / sinistra
                  <b id="mpPromoPhotoXLabel">
                    ${Math.round(card.photoX)}%
                  </b>
                </span>

                <input
                  id="mpPromoPhotoX"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value="${card.photoX}"

                  oninput="
                    mpUpdatePromoPhotoPreview()
                  "
                >
              </label>

              <label>
                <span>
                  Alto / basso
                  <b id="mpPromoPhotoYLabel">
                    ${Math.round(card.photoY)}%
                  </b>
                </span>

                <input
                  id="mpPromoPhotoY"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value="${card.photoY}"

                  oninput="
                    mpUpdatePromoPhotoPreview()
                  "
                >
              </label>

              <label>
                <span>
                  Zoom
                  <b id="mpPromoPhotoZoomLabel">
                    ${Number(card.photoZoom).toFixed(2)}x
                  </b>
                </span>

                <input
                  id="mpPromoPhotoZoom"
                  type="range"
                  min="0.70"
                  max="1.90"
                  step="0.01"
                  value="${card.photoZoom}"

                  oninput="
                    mpUpdatePromoPhotoPreview()
                  "
                >
              </label>
            </div>

            <div class="mp-promo-photo-actions">
              <button
                type="button"
                class="secondary-btn"
                onclick="
                  mpResetPromoPhotoPreview(
                    '${mpPromoEscape(card.id)}'
                  )
                "
              >
                RIPRISTINA
              </button>

              <button
                type="button"
                class="primary-btn"
                onclick="
                  mpSavePromoPhoto(
                    '${mpPromoEscape(card.id)}'
                  )
                "
              >
                SALVA FOTO
              </button>
            </div>
          </div>
        </div>
      `
    );
  }

  function mpUpdatePromoPhotoPreview() {
    const card =
      document.querySelector(
        ".mp-promo-editor-card"
      );

    const x =
      mpPromoNumber(
        document.getElementById(
          "mpPromoPhotoX"
        )?.value,
        50
      );

    const y =
      mpPromoNumber(
        document.getElementById(
          "mpPromoPhotoY"
        )?.value,
        8
      );

    const zoom =
      mpPromoNumber(
        document.getElementById(
          "mpPromoPhotoZoom"
        )?.value,
        1.02
      );

    if (card) {
      card.style.setProperty(
        "--promo-photo-x",
        `${x}%`
      );

      card.style.setProperty(
        "--promo-photo-y",
        `${y}%`
      );

      card.style.setProperty(
        "--promo-photo-zoom",
        zoom
      );
    }

    const xLabel =
      document.getElementById(
        "mpPromoPhotoXLabel"
      );

    const yLabel =
      document.getElementById(
        "mpPromoPhotoYLabel"
      );

    const zoomLabel =
      document.getElementById(
        "mpPromoPhotoZoomLabel"
      );

    if (xLabel) {
      xLabel.textContent =
        `${Math.round(x)}%`;
    }

    if (yLabel) {
      yLabel.textContent =
        `${Math.round(y)}%`;
    }

    if (zoomLabel) {
      zoomLabel.textContent =
        `${zoom.toFixed(2)}x`;
    }
  }

  function mpResetPromoPhotoPreview(
    cardId
  ) {
    const card =
      mpPromoGetCards()
        .find(
          item =>
            item.id === cardId
        );

    const profile =
      typeof getPlayerProfile ===
      "function"
        ? getPlayerProfile()
        : {};

    if (!card) {
      return;
    }

    document.getElementById(
      "mpPromoPhotoX"
    ).value =
      profile.photoX ?? 50;

    document.getElementById(
      "mpPromoPhotoY"
    ).value =
      profile.photoY ?? 8;

    document.getElementById(
      "mpPromoPhotoZoom"
    ).value =
      profile.photoZoom ?? 1.02;

    mpUpdatePromoPhotoPreview();
  }

  async function mpSavePromoPhoto(
    cardId
  ) {
    const cards =
      mpPromoGetCards();

    const index =
      cards.findIndex(
        item =>
          item.id === cardId
      );

    if (index < 0) {
      return;
    }

    cards[index] = {
      ...cards[index],

      photoX:
        mpPromoNumber(
          document.getElementById(
            "mpPromoPhotoX"
          )?.value,
          50
        ),

      photoY:
        mpPromoNumber(
          document.getElementById(
            "mpPromoPhotoY"
          )?.value,
          8
        ),

      photoZoom:
        mpPromoNumber(
          document.getElementById(
            "mpPromoPhotoZoom"
          )?.value,
          1.02
        )
    };

    mpPromoSaveCards(cards);

    mpClosePromoPhotoEditor();

    toast("Foto promo salvata");

    renderPromos();

    if (
      mpPromoSelectedId() ===
      cardId
    ) {
      await mpPromoSyncSelectedToClub();
    }
  }

  function mpClosePromoPhotoEditor() {
    document.querySelector(
      ".mp-promo-photo-overlay"
    )?.remove();
  }


  /* =======================================================
     LABORATORIO PRIVATO
     ======================================================= */

  function mpPromoAdminEnabled() {
    return (
      localStorage.getItem(
        MP_PROMO_ADMIN_KEY
      ) === "true"
    );
  }

  function mpEnablePromoAdmin() {
    localStorage.setItem(
      MP_PROMO_ADMIN_KEY,
      "true"
    );

    toast(
      "Laboratorio promo attivato"
    );

    if (
      route === "promos"
    ) {
      renderPromos();
    }
  }

  function mpDisablePromoAdmin() {
    localStorage.removeItem(
      MP_PROMO_ADMIN_KEY
    );

    toast(
      "Laboratorio promo nascosto"
    );

    if (
      route === "promos"
    ) {
      renderPromos();
    }
  }

  function mpPromoDeleteAllCards() {
    const confirmed =
      confirm(
        "Eliminare tutte le carte promo di prova?"
      );

    if (!confirmed) {
      return;
    }

    localStorage.removeItem(
      MP_PROMO_CARDS_KEY
    );

    localStorage.setItem(
      MP_PROMO_SELECTED_KEY,
      "base"
    );

    toast(
      "Collezione promo eliminata"
    );

    renderPromos();
  }


  /* =======================================================
     PAGINA PROMO
     ======================================================= */

  function mpPromoFormatDate(value) {
    const date =
      new Date(value);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "—";
    }

    return date.toLocaleDateString(
      "it-IT",
      {
        day: "2-digit",
        month: "long",
        year: "numeric"
      }
    );
  }

  function renderPromos() {
    const cards =
      mpPromoGetCards();

    const selectedId =
      mpPromoSelectedId();

    // Keep V8 metadata: the live base card is not a frozen promo.
    const baseStats =
      typeof getCardStats === "function"
        ? getCardStats()
        : null;

    const baseOvr =
      baseStats && typeof calculateOVR === "function"
        ? calculateOVR(baseStats)
        : null;

    const profile =
      typeof getPlayerProfile ===
      "function"
        ? getPlayerProfile()
        : {};

    const admin =
      mpPromoAdminEnabled();

    app.innerHTML = `
      <section class="mp-promos-page">

        <header class="mp-promos-hero">
          <div>
            <span>COLLEZIONE MATCHPULSE</span>

            <h2>Le tue carte promo</h2>

            <p>
              Ogni carta è una fotografia congelata
              della carta base nel momento del rilascio.
            </p>
          </div>

          <div class="mp-promos-count">
            <strong>${cards.length}</strong>
            <span>CARTE</span>
          </div>
        </header>


        <section class="
          mp-base-card-selection
          ${(window.mpM7View?.("home") || (selectedId === "base" ? "career" : "promo")) === "career"
            ? "is-selected"
            : ""}
        ">
          <div>
            <span>CARRIERA · INDIPENDENTE DALLA PROMO</span>

            <h3>Carta base</h3>

            <p>
              ${mpPromoEscape(
                profile.name || "PLAYER"
              )}
              ·
              ${mpPromoEscape(
                profile.role || "CC"
              )}
              ·
              ${Number.isFinite(baseOvr) ? baseOvr : "—"} OVR
            </p>
          </div>

          <button
            type="button"
            class="
              primary-btn
            "
            onclick="window.mpM7ShowCareer ? window.mpM7ShowCareer() : mpSelectBaseCard()"
          >
            MOSTRA CARRIERA
          </button>
        </section>


        ${
          cards.length
            ? `
              <section class="mp-promo-collection-grid">
                ${cards
                  .map(card => {
                    const selected =
                      selectedId ===
                      card.id;

                    return `
                      <article class="
                        mp-promo-collection-item
                        ${selected
                          ? "is-selected"
                          : ""}
                      ">
                        <div class="mp-promo-card-label">
                          <span>
                            ${mpPromoEscape(card.shortName)}
                          </span>

                          ${
                            selected
                              ? `
                                <strong>
                                  CARTA ATTIVA
                                </strong>
                              `
                              : ""
                          }
                        </div>

                        ${mpPromoCardCanvas(card)}

                        <div class="mp-promo-card-info">
                          <div>
                            <span>
                              ${mpPromoEscape(card.promoName)}
                            </span>

                            <strong>
                              ${card.baseOvr}
                              →
                              ${card.ovr}
                              OVR
                            </strong>

                            <small>
                              ${mpPromoEscape(card.specialText)}
                            </small>
                          </div>

                          <time>
                            ${mpPromoFormatDate(card.createdAt)}
                          </time>
                        </div>

                        <div class="mp-promo-card-actions">
                          <button
                            type="button"
                            class="secondary-btn"

                            onclick="
                              mpOpenPromoPhotoEditor(
                                '${mpPromoEscape(card.id)}'
                              )
                            "
                          >
                            SISTEMA FOTO
                          </button>

                          <button
                            type="button"
                            class="
                              ${selected
                                ? "secondary-btn"
                                : "primary-btn"}
                            "

                            onclick="
                              mpSelectPromoCard(
                                '${mpPromoEscape(card.id)}'
                              )
                            "
                          >
                            ${selected
                              ? "SELEZIONATA"
                              : "MOSTRA IN HOME E CLUB"}
                          </button>
                        </div>
                      </article>
                    `;
                  })
                  .join("")}
              </section>
            `
            : `
              <section class="mp-promos-empty">
                <span>COLLEZIONE VUOTA</span>

                <h3>
                  Nessuna promo è stata ancora rilasciata
                </h3>

                <p>
                  Le carte compariranno qui
                  quando il sistema pubblicherà una nuova promo.
                </p>
              </section>
            `
        }


        ${
          admin
            ? `
              <section class="mp-promo-admin-lab">
                <div class="mp-promo-admin-head">
                  <div>
                    <span>SOLO AMMINISTRATORE</span>

                    <h3>Laboratorio promo</h3>

                    <p>
                      Serve per provare tutte le carte.
                      Verrà nascosto prima della pubblicazione definitiva.
                    </p>
                  </div>

                  <button
                    type="button"
                    class="secondary-btn"
                    onclick="mpDisablePromoAdmin()"
                  >
                    NASCONDI LAB
                  </button>
                </div>

                <div class="mp-promo-admin-grid">
                  ${Object.values(
                    MP_PROMOS
                  )
                    .sort(
                      (a, b) =>
                        a.order -
                        b.order
                    )
                    .map(definition => `
                      <button
                        type="button"

                        onclick="
                          mpPromoGenerateCard(
                            '${definition.id}'
                          )
                        "
                      >
                        <span>
                          ${definition.order
                            .toString()
                            .padStart(2, "0")}
                        </span>

                        <strong>
                          ${mpPromoEscape(
                            definition.name
                          )}
                        </strong>

                        <small>
                          ${definition.plusCount}
                          PS+
                        </small>
                      </button>
                    `)
                    .join("")}
                </div>

                <div class="mp-promo-admin-actions">
                  <button
                    type="button"
                    class="primary-btn"
                    onclick="mpPromoGenerateAllCards()"
                  >
                    GENERA TUTTE LE PROMO
                  </button>

                  <button
                    type="button"
                    class="danger-btn"
                    onclick="mpPromoDeleteAllCards()"
                  >
                    ELIMINA CARTE DI PROVA
                  </button>
                </div>
              </section>
            `
            : ""
        }

      </section>
    `;
  }


  /* =======================================================
     DATI DELLA CARTA SELEZIONATA INVIATI AL CLUB
     ======================================================= */

  const mpPromoPreviousClubStats =
    typeof mpClubGetCardStats ===
      "function"
      ? mpClubGetCardStats
      : null;

  if (mpPromoPreviousClubStats) {
    mpClubGetCardStats =
      function () {
        const selected =
          mpPromoSelectedCard();

        if (!selected) {
          return mpPromoPreviousClubStats();
        }

        return {
          ...mpPromoCleanStats(
            selected.stats
          ),

          promoCard: true,

          promoId:
            selected.promoId,

          promoName:
            selected.promoName,

          promoShortName:
            selected.shortName,

          promoTemplate:
            selected.template,

          promoPhotoX:
            selected.photoX,

          promoPhotoY:
            selected.photoY,

          promoPhotoZoom:
            selected.photoZoom,

          promoPlusCount:
            selected.plusCount,

          promoSeason:
            selected.season
        };
      };

    window.mpClubGetCardStats =
      mpClubGetCardStats;
  }


  const mpPromoPreviousClubProfile =
    typeof mpClubGetProfile ===
      "function"
      ? mpClubGetProfile
      : null;

  if (mpPromoPreviousClubProfile) {
    mpClubGetProfile =
      function () {
        const profile =
          mpPromoPreviousClubProfile();

        const selected =
          mpPromoSelectedCard();

        if (!selected) {
          return profile;
        }

        return {
          ...profile,

          role:
            selected.role,

          playStyle:
            selected.playStyle,

          weakFoot:
            selected.weakFoot,

          skillMoves:
            selected.skillMoves,

          photoX:
            selected.photoX,

          photoY:
            selected.photoY,

          photoZoom:
            selected.photoZoom
        };
      };

    window.mpClubGetProfile =
      mpClubGetProfile;
  }


  const mpPromoPreviousClubPs =
    typeof mpClubGetPlayStylesData ===
      "function"
      ? mpClubGetPlayStylesData
      : null;

  if (mpPromoPreviousClubPs) {
    mpClubGetPlayStylesData =
      function () {
        const selected =
          mpPromoSelectedCard();

        if (!selected) {
          return mpPromoPreviousClubPs();
        }

        const data = {};

        if (
          typeof MP_PLAYSTYLES !==
            "undefined"
        ) {
          MP_PLAYSTYLES.forEach(
            playStyle => {
              data[playStyle.id] =
                "none";
            }
          );
        }

        selected.normalPlayStyles
          .forEach(id => {
            data[id] = "normal";
          });

        selected.plusPlayStyles
          .forEach(id => {
            data[id] = "plus";
          });

        return data;
      };

    window.mpClubGetPlayStylesData =
      mpClubGetPlayStylesData;
  }


  /* =======================================================
     CARTA PROMO NEL CLUB
     ======================================================= */

  const mpPromoPreviousClubCard =
    typeof mpClubMemberCard ===
      "function"
      ? mpClubMemberCard
      : window.mpClubMemberCard;

  function mpPromoClubPhotoUrl(member) {
    if (
      typeof window
        .mpV3PublicAvatarUrl ===
        "function"
    ) {
      const url =
        window.mpV3PublicAvatarUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    if (
      typeof window
        .mpClubAvatarPublicUrl ===
        "function"
    ) {
      const url =
        window.mpClubAvatarPublicUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    const path =
      String(
        member?.avatar_path || ""
      );

    if (
      path &&
      typeof matchpulseSupabase !==
        "undefined" &&
      matchpulseSupabase
    ) {
      const result =
        matchpulseSupabase
          .storage
          .from(
            "matchpulse-avatars"
          )
          .getPublicUrl(path);

      return (
        result?.data?.publicUrl ||
        ""
      );
    }

    return "";
  }

  function mpPromoParseMemberPs(member) {
    const raw =
      member?.playstyles;

    if (
      raw &&
      typeof raw === "object"
    ) {
      return raw;
    }

    try {
      return JSON.parse(
        raw || "{}"
      );
    } catch {
      return {};
    }
  }

  function mpPromoClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      member.card_stats || {};

    if (
      !stats.promoCard ||
      !stats.promoTemplate
    ) {
      return (
        typeof mpPromoPreviousClubCard ===
          "function"
          ? mpPromoPreviousClubCard(
              member,
              ownerId
            )
          : ""
      );
    }

    const playstyles =
      mpPromoParseMemberPs(
        member
      );

    const normalIds =
      Object.keys(playstyles)
        .filter(
          id =>
            playstyles[id] ===
            "normal"
        )
        .slice(0, 8);

    const plusIds =
      Object.keys(playstyles)
        .filter(
          id =>
            playstyles[id] ===
            "plus"
        )
        .slice(
          0,
          mpPromoNumber(
            stats.promoPlusCount,
            1
          )
        );

    const photoUrl =
      mpPromoClubPhotoUrl(
        member
      );

    const isFounder =
      member.user_id === ownerId;

    const canKick =
      typeof MP_CLUB_CURRENT !==
        "undefined" &&
      MP_CLUB_CURRENT?.is_owner ===
        true &&
      !isFounder &&
      typeof window
        .mpKickClubMember ===
        "function";

    const weakFoot =
      Math.round(
        mpPromoClamp(
          member.weak_foot ?? 3,
          1,
          5
        )
      );

    const skillMoves =
      Math.round(
        mpPromoClamp(
          member.skill_moves ?? 3,
          1,
          5
        )
      );

    return `
      <article
        class="mp-club-promo-card"

        tabindex="0"
        role="button"

        onclick="
          mpOpenClubMember(
            '${member.user_id}'
          )
        "
      >
        <div class="mp-club-promo-tools">
          ${
            isFounder
              ? `
                <span>
                  FONDATORE
                </span>
              `
              : ""
          }

          ${
            canKick
              ? `
                <button
                  type="button"

                  onclick="
                    event.preventDefault();
                    event.stopPropagation();

                    mpKickClubMember(
                      '${member.user_id}'
                    );
                  "
                >
                  ×
                </button>
              `
              : ""
          }
        </div>

        <div
          class="
            mp-promo-card-canvas
            mp-promo-card-club
          "

          style="
            --promo-photo-x:${mpPromoNumber(
              stats.promoPhotoX,
              50
            )}%;

            --promo-photo-y:${mpPromoNumber(
              stats.promoPhotoY,
              8
            )}%;

            --promo-photo-zoom:${mpPromoNumber(
              stats.promoPhotoZoom,
              1.02
            )};
          "
        >
          <img
            class="mp-promo-template"

            src="${mpPromoEscape(
              stats.promoTemplate
            )}"

            alt="${mpPromoEscape(
              stats.promoName ||
              "Carta promo"
            )}"
          >

          <div class="mp-promo-player-photo">
            ${
              photoUrl
                ? `
                  <img
                    src="${mpPromoEscape(photoUrl)}"
                    alt="${mpPromoEscape(
                      member.player_name
                    )}"
                  >
                `
                : `
                  <div class="mp-promo-photo-initials">
                    ${mpPromoEscape(
                      mpPromoInitials(
                        member.player_name
                      )
                    )}
                  </div>
                `
            }
          </div>

          <div class="mp-promo-rating">
            <strong>
              ${Math.round(
                mpPromoNumber(
                  member.ovr,
                  60
                )
              )}
            </strong>

            <span>
              ${mpPromoEscape(
                member.role || "CC"
              )}
            </span>
          </div>

          <div class="mp-promo-plus-icons">
            ${mpPromoIconsHtml(
              plusIds,
              "plus"
            )}
          </div>

          <div class="mp-promo-player-name">
            ${mpPromoEscape(
              member.player_name ||
              "PLAYER"
            )}
          </div>

          <div class="mp-promo-card-abilities">
            <span>
              WF ${weakFoot}★
            </span>

            <span>
              SM ${skillMoves}★
            </span>
          </div>

          <div class="mp-promo-card-stats">
            ${MP_PROMO_STATS
              .map(stat => `
                <div>
                  <strong>
                    ${Math.round(
                      mpPromoNumber(
                        stats[stat],
                        60
                      )
                    )}
                  </strong>

                  <span>
                    ${stat.toUpperCase()}
                  </span>
                </div>
              `)
              .join("")}
          </div>

          <div class="mp-promo-normal-icons">
            ${mpPromoIconsHtml(
              normalIds,
              "normal"
            )}
          </div>
        </div>

        <footer>
          <span>
            ${mpPromoEscape(
              stats.promoShortName ||
              stats.promoName ||
              "PROMO"
            )}
          </span>

          <strong>
            APRI PROFILO
          </strong>
        </footer>
      </article>
    `;
  }

  if (
    typeof mpPromoPreviousClubCard ===
    "function"
  ) {
    mpClubMemberCard =
      mpPromoClubMemberCard;

    window.mpClubMemberCard =
      mpPromoClubMemberCard;
  }


  /* =======================================================
     PULSANTE PROMO NELLA HOME
     ======================================================= */

  const mpPromoPreviousRenderHome =
    renderHome;

  renderHome = function () {
    mpPromoPreviousRenderHome();

    const actionGrid =
      document.querySelector(
        ".home-action-grid"
      ) ||
      document.querySelector(
        ".action-grid-premium"
      );

    if (
      !actionGrid ||
      actionGrid.querySelector(
        ".mp-promo-home-tile"
      )
    ) {
      return;
    }

    actionGrid.insertAdjacentHTML(
      "beforeend",
      `
        <button
          type="button"

          class="
            home-action-tile
            purple
            mp-promo-home-tile
          "

          onclick="
            setRoute('promos')
          "
        >
          <div class="action-icon">
            ✦
          </div>

          <div class="action-text">
            <strong>PROMO</strong>
            <span>COLLEZIONE</span>
          </div>
        </button>
      `
    );
  };

  window.renderHome =
    renderHome;


  /* =======================================================
     ROUTE PROMO
     ======================================================= */

  const mpPromoPreviousRender =
    render;

  render = function () {
    if (
      route === "promos"
    ) {
      renderPromos();
      return;
    }

    mpPromoPreviousRender();
  };

  window.render =
    render;


  /* =======================================================
     FUNZIONI GLOBALI
     ======================================================= */

  window.renderPromos =
    renderPromos;

  window.mpPromoGenerateCard =
    mpPromoGenerateCard;

  window.mpPromoGenerateAllCards =
    mpPromoGenerateAllCards;

  window.mpSelectPromoCard =
    mpSelectPromoCard;

  window.mpSelectBaseCard =
    mpSelectBaseCard;

  window.mpOpenPromoPhotoEditor =
    mpOpenPromoPhotoEditor;

  window.mpUpdatePromoPhotoPreview =
    mpUpdatePromoPhotoPreview;

  window.mpResetPromoPhotoPreview =
    mpResetPromoPhotoPreview;

  window.mpSavePromoPhoto =
    mpSavePromoPhoto;

  window.mpClosePromoPhotoEditor =
    mpClosePromoPhotoEditor;

  window.mpEnablePromoAdmin =
    mpEnablePromoAdmin;

  window.mpDisablePromoAdmin =
    mpDisablePromoAdmin;

  window.mpPromoDeleteAllCards =
    mpPromoDeleteAllCards;

  window.mpPromoGetCards =
    mpPromoGetCards;

  window.mpPromoSelectedCard =
    mpPromoSelectedCard;
})();

/* =========================================================
   MATCHPULSE
   CORREZIONE VISIVA CARTE PROMO V2
   ========================================================= */

(function () {
  if (window.MP_PROMO_VISUAL_V2_READY) {
    return;
  }

  window.MP_PROMO_VISUAL_V2_READY = true;

  const MP_PV2_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     FUNZIONI DI SUPPORTO
     ======================================================= */

  function mpPV2Number(
    value,
    fallback = 0
  ) {
    const number = Number(
      String(value ?? "")
        .replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpPV2Clamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpPV2Number(value, min)
      )
    );
  }


  function mpPV2Escape(value) {
    if (
      typeof escapeHtml ===
      "function"
    ) {
      return escapeHtml(value);
    }

    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  function mpPV2Object(value) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return value;
    }

    try {
      const parsed =
        JSON.parse(value || "{}");

      return (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      )
        ? parsed
        : {};
    } catch {
      return {};
    }
  }


  function mpPV2SafeClass(value) {
    return String(value || "promo")
      .replace(
        /[^a-z0-9_-]/gi,
        "-"
      );
  }


  function mpPV2Initials(name) {
    const words =
      String(name || "MP")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!words.length) {
      return "MP";
    }

    if (words.length === 1) {
      return words[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return (
      words[0][0] +
      words[words.length - 1][0]
    ).toUpperCase();
  }


  /* =======================================================
     PLAYSTYLE
     ======================================================= */

  function mpPV2GetPlayStyle(id) {
    if (
      typeof MP_PLAYSTYLES ===
        "undefined" ||
      !Array.isArray(MP_PLAYSTYLES)
    ) {
      return null;
    }

    return (
      MP_PLAYSTYLES.find(
        playStyle =>
          playStyle.id === id
      ) ||
      null
    );
  }


  function mpPV2PlusIcons(ids) {
    return (ids || [])
      .map(id => {
        const playStyle =
          mpPV2GetPlayStyle(id);

        if (!playStyle) {
          return "";
        }

        return `
          <img
            src="${mpPV2Escape(
              playStyle.plusIcon
            )}"

            alt="${mpPV2Escape(
              playStyle.name
            )}+"

            title="${mpPV2Escape(
              playStyle.name
            )}+"
          >
        `;
      })
      .join("");
  }


  function mpPV2PlayStyleItem(
    id,
    type
  ) {
    const playStyle =
      mpPV2GetPlayStyle(id);

    if (!playStyle) {
      return "";
    }

    const isPlus =
      type === "plus";

    return `
      <div class="
        mp-pv2-ps-item
        ${isPlus
          ? "is-plus"
          : "is-normal"}
      ">
        <img
          src="${mpPV2Escape(
            isPlus
              ? playStyle.plusIcon
              : playStyle.normalIcon
          )}"

          alt="${mpPV2Escape(
            playStyle.name
          )}"
        >

        <div>
          <strong>
            ${mpPV2Escape(
              playStyle.name
            )}
          </strong>

          <span>
            ${isPlus
              ? "PLAYSTYLE+"
              : "PLAYSTYLE"}
          </span>
        </div>
      </div>
    `;
  }


  /* =======================================================
     FOTO LOCALE DELLA PROMO
     ======================================================= */

  function mpPV2PromoPhoto(card) {
    let library = {};

    try {
      library =
        JSON.parse(
          localStorage.getItem(
            "matchpulse_promo_photos_v1"
          ) || "{}"
        );
    } catch {
      library = {};
    }

    if (
      card?.photoRef &&
      library[card.photoRef]
    ) {
      return library[
        card.photoRef
      ];
    }

    const profile =
      typeof getPlayerProfile ===
      "function"
        ? getPlayerProfile()
        : {};

    return (
      profile.photo ||
      "profile.jpg"
    );
  }


  /* =======================================================
     FOTO ONLINE DEL MEMBRO
     ======================================================= */

  function mpPV2MemberPhoto(member) {
    if (
      typeof window
        .mpV3PublicAvatarUrl ===
        "function"
    ) {
      const url =
        window.mpV3PublicAvatarUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    if (
      typeof window
        .mpClubAvatarPublicUrl ===
        "function"
    ) {
      const url =
        window.mpClubAvatarPublicUrl(
          member
        );

      if (url) {
        return url;
      }
    }

    const path =
      String(
        member?.avatar_path || ""
      );

    if (
      path &&
      typeof matchpulseSupabase !==
        "undefined" &&
      matchpulseSupabase
    ) {
      const result =
        matchpulseSupabase
          .storage
          .from(
            "matchpulse-avatars"
          )
          .getPublicUrl(path);

      return (
        result?.data?.publicUrl ||
        ""
      );
    }

    return "";
  }


  /* =======================================================
     DATI DEL MEMBRO CLUB
     ======================================================= */

  function mpPV2MemberCardData(member) {
    const stats =
      mpPV2Object(
        member?.card_stats
      );

    const playstyles =
      mpPV2Object(
        member?.playstyles
      );

    const plusIds =
      Object.keys(playstyles)
        .filter(
          id =>
            playstyles[id] ===
            "plus"
        )
        .slice(
          0,
          mpPV2Number(
            stats.promoPlusCount,
            5
          )
        );

    return {
      id:
        member.user_id,

      promoId:
        stats.promoId ||
        "promo",

      promoName:
        stats.promoName ||
        "Carta promo",

      shortName:
        stats.promoShortName ||
        stats.promoName ||
        "PROMO",

      template:
        stats.promoTemplate ||
        "",

      playerName:
        member.player_name ||
        "PLAYER",

      role:
        member.role ||
        "CC",

      ovr:
        Math.round(
          mpPV2Clamp(
            member.ovr,
            0,
            99
          )
        ),

      stats: {
        pac:
          stats.pac ?? 60,

        sho:
          stats.sho ?? 60,

        pas:
          stats.pas ?? 60,

        dri:
          stats.dri ?? 60,

        def:
          stats.def ?? 60,

        phy:
          stats.phy ?? 60
      },

      plusPlayStyles:
        plusIds,

      photo:
        mpPV2MemberPhoto(
          member
        ),

      photoX:
        stats.promoPhotoX ??
        member.photo_x ??
        50,

      photoY:
        stats.promoPhotoY ??
        member.photo_y ??
        8,

      photoZoom:
        stats.promoPhotoZoom ??
        member.photo_zoom ??
        1.02
    };
  }


  /* =======================================================
     CARTA PROMO PULITA

     Nessun PlayStyle normale.
     Nessuna stella nella versione ridotta.
     ======================================================= */

  function mpPV2CardCanvas(
    card,
    mode
  ) {
    const promoClass =
      mpPV2SafeClass(
        card.promoId
      );

    const photo =
      card.photo ||
      mpPV2PromoPhoto(card);

    return `
      <div
        class="
          mp-promo-v2-card
          mp-promo-v2-${mode}
          mp-promo-v2-theme-${promoClass}
        "

        data-promo-v2-card="${mpPV2Escape(
          card.id || ""
        )}"

        style="
          --mp-pv2-photo-x:
            ${mpPV2Number(
              card.photoX,
              50
            )}%;

          --mp-pv2-photo-y:
            ${mpPV2Number(
              card.photoY,
              8
            )}%;

          --mp-pv2-photo-zoom:
            ${mpPV2Number(
              card.photoZoom,
              1.02
            )};
        "
      >
        <img
          class="mp-promo-v2-template"

          src="${mpPV2Escape(
            card.template
          )}"

          alt="${mpPV2Escape(
            card.promoName ||
            "Carta promo"
          )}"
        >


        <div class="mp-promo-v2-photo">
          ${
            photo
              ? `
                <img
                  src="${mpPV2Escape(photo)}"

                  alt="${mpPV2Escape(
                    card.playerName
                  )}"
                >
              `
              : `
                <div class="mp-promo-v2-initials">
                  ${mpPV2Escape(
                    mpPV2Initials(
                      card.playerName
                    )
                  )}
                </div>
              `
          }
        </div>


        <div class="mp-promo-v2-rating">
          <strong>
            ${Math.round(
              mpPV2Number(
                card.ovr,
                60
              )
            )}
          </strong>

          <span>
            ${mpPV2Escape(
              card.role ||
              "CC"
            )}
          </span>
        </div>


        <div class="mp-promo-v2-plus">
          ${mpPV2PlusIcons(
            card.plusPlayStyles
          )}
        </div>


        <div class="mp-promo-v2-name">
          ${mpPV2Escape(
            card.playerName ||
            "PLAYER"
          )}
        </div>


        <div class="mp-promo-v2-stats">
          ${MP_PV2_STATS
            .map(stat => `
              <div>
                <strong>
                  ${Math.round(
                    mpPV2Number(
                      card.stats?.[stat],
                      60
                    )
                  )}
                </strong>

                <span>
                  ${stat.toUpperCase()}
                </span>
              </div>
            `)
            .join("")}
        </div>
      </div>
    `;
  }


  /* =======================================================
     CORREGGE LE CARTE NELLA PAGINA PROMO
     ======================================================= */

  function mpPV2PatchCollection() {
    if (
      typeof route !==
        "undefined" &&
      route !== "promos"
    ) {
      return;
    }

    const cards =
      typeof window
        .mpPromoGetCards ===
        "function"
        ? window
            .mpPromoGetCards()
        : [];

    const oldCards =
      document.querySelectorAll(
        `
          .mp-promo-collection-item
          .mp-promo-card-canvas[
            data-promo-card
          ]
        `
      );

    oldCards.forEach(oldCard => {
      const cardId =
        oldCard.dataset
          .promoCard;

      const card =
        cards.find(
          item =>
            item.id === cardId
        );

      if (!card) {
        return;
      }

      const openButton =
        document.createElement(
          "button"
        );

      openButton.type =
        "button";

      openButton.className =
        "mp-promo-v2-open-button";

      openButton.setAttribute(
        "aria-label",
        `Apri ${card.promoName}`
      );

      openButton.innerHTML =
        mpPV2CardCanvas(
          card,
          "preview"
        );

      openButton.addEventListener(
        "click",
        () => {
          mpOpenPromoCardDetailV2(
            card.id
          );
        }
      );

      oldCard.replaceWith(
        openButton
      );
    });
  }


  /* =======================================================
     DETTAGLIO DELLA CARTA NELLA COLLEZIONE
     ======================================================= */

  function mpOpenPromoCardDetailV2(
    cardId
  ) {
    const cards =
      typeof window
        .mpPromoGetCards ===
        "function"
        ? window
            .mpPromoGetCards()
        : [];

    const card =
      cards.find(
        item =>
          item.id === cardId
      );

    if (!card) {
      return;
    }

    mpClosePromoCardDetailV2();

    const overlay =
      document.createElement(
        "div"
      );

    overlay.id =
      "mpPromoDetailV2";

    overlay.className =
      "mp-promo-v2-detail-backdrop";

    overlay.addEventListener(
      "click",
      event => {
        if (
          event.target === overlay
        ) {
          mpClosePromoCardDetailV2();
        }
      }
    );

    overlay.innerHTML = `
      <section class="mp-promo-v2-detail-modal">

        <button
          type="button"
          class="mp-promo-v2-detail-close"
          onclick="
            mpClosePromoCardDetailV2()
          "
        >
          ×
        </button>


        <div class="mp-promo-v2-detail-head">

          <div class="mp-promo-v2-detail-card">
            ${mpPV2CardCanvas(
              card,
              "detail"
            )}
          </div>


          <div class="mp-promo-v2-detail-info">

            <span>
              ${mpPV2Escape(
                card.shortName ||
                card.promoName
              )}
            </span>

            <h2>
              ${mpPV2Escape(
                card.playerName
              )}
            </h2>

            <p>
              ${mpPV2Escape(
                card.promoName
              )}
              ·
              ${mpPV2Escape(
                card.role
              )}
              ·
              ${card.ovr} OVR
            </p>


            <div class="mp-promo-v2-ability-grid">
              <div>
                <span>
                  Piede debole
                </span>

                <strong>
                  ${card.weakFoot ?? 3}★
                </strong>
              </div>

              <div>
                <span>
                  Mosse abilità
                </span>

                <strong>
                  ${card.skillMoves ?? 3}★
                </strong>
              </div>
            </div>

          </div>
        </div>


        <section class="mp-promo-v2-ps-section">

          <div class="mp-promo-v2-ps-group">
            <header>
              <span>PLAYSTYLE NORMALI</span>

              <strong>
                ${
                  card.normalPlayStyles
                    ?.length || 0
                }
              </strong>
            </header>

            <div class="mp-promo-v2-ps-grid">
              ${
                card.normalPlayStyles
                  ?.length
                  ? card
                      .normalPlayStyles
                      .map(id =>
                        mpPV2PlayStyleItem(
                          id,
                          "normal"
                        )
                      )
                      .join("")
                  : `
                    <p>
                      Nessun PlayStyle normale.
                    </p>
                  `
              }
            </div>
          </div>


          <div class="mp-promo-v2-ps-group">
            <header>
              <span>PLAYSTYLE+</span>

              <strong>
                ${
                  card.plusPlayStyles
                    ?.length || 0
                }
              </strong>
            </header>

            <div class="mp-promo-v2-ps-grid">
              ${
                card.plusPlayStyles
                  ?.length
                  ? card
                      .plusPlayStyles
                      .map(id =>
                        mpPV2PlayStyleItem(
                          id,
                          "plus"
                        )
                      )
                      .join("")
                  : `
                    <p>
                      Nessun PlayStyle+.
                    </p>
                  `
              }
            </div>
          </div>

        </section>

      </section>
    `;

    document.body.appendChild(
      overlay
    );

    document.body.classList.add(
      "mp-promo-v2-modal-open"
    );
  }


  function mpClosePromoCardDetailV2() {
    document.getElementById(
      "mpPromoDetailV2"
    )?.remove();

    document.body.classList.remove(
      "mp-promo-v2-modal-open"
    );
  }


  /* =======================================================
     NUOVA CARTA PROMO NEL CLUB
     ======================================================= */

  const mpPV2PreviousClubCard =
    typeof window
      .mpClubMemberCard ===
      "function"
      ? window.mpClubMemberCard
      : null;


  function mpPV2ClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      mpPV2Object(
        member?.card_stats
      );

    if (
      !stats.promoCard ||
      !stats.promoTemplate
    ) {
      return mpPV2PreviousClubCard
        ? mpPV2PreviousClubCard(
            member,
            ownerId
          )
        : "";
    }

    const card =
      mpPV2MemberCardData(
        member
      );

    const isFounder =
      member.user_id ===
      ownerId;

    const canKick =
      typeof MP_CLUB_CURRENT !==
        "undefined" &&
      MP_CLUB_CURRENT?.is_owner ===
        true &&
      !isFounder &&
      typeof window
        .mpKickClubMember ===
        "function";

    return `
      <article
        class="mp-club-promo-v2"

        tabindex="0"
        role="button"

        onclick="
          mpOpenClubMember(
            '${mpPV2Escape(
              member.user_id
            )}'
          )
        "

        onkeydown="
          if (
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault();

            mpOpenClubMember(
              '${mpPV2Escape(
                member.user_id
              )}'
            );
          }
        "
      >

        <div class="mp-club-promo-v2-tools">
          ${
            isFounder
              ? `
                <span>
                  FONDATORE
                </span>
              `
              : ""
          }

          ${
            canKick
              ? `
                <button
                  type="button"

                  onclick="
                    event.preventDefault();
                    event.stopPropagation();

                    mpKickClubMember(
                      '${mpPV2Escape(
                        member.user_id
                      )}'
                    );
                  "
                >
                  ×
                </button>
              `
              : ""
          }
        </div>


        ${mpPV2CardCanvas(
          card,
          "club"
        )}


        <footer>
          <span>
            ${mpPV2Escape(
              card.shortName
            )}
          </span>

          <strong>
            APRI PROFILO
          </strong>
        </footer>

      </article>
    `;
  }


  if (
    typeof mpPV2PreviousClubCard ===
    "function"
  ) {
    try {
      mpClubMemberCard =
        mpPV2ClubMemberCard;
    } catch {}

    window.mpClubMemberCard =
      mpPV2ClubMemberCard;
  }


  /* =======================================================
     SOSTITUISCE LA CARTA MARRONE NEL PROFILO APERTO
     ======================================================= */

  const mpPV2PreviousOpenMember =
    typeof window
      .mpOpenClubMember ===
      "function"
      ? window.mpOpenClubMember
      : null;


  function mpPV2PatchOpenClubMember(
    member
  ) {
    const stats =
      mpPV2Object(
        member?.card_stats
      );

    if (
      !stats.promoCard ||
      !stats.promoTemplate
    ) {
      return;
    }

    const modal =
      document.getElementById(
        "mpClubMemberModal"
      );

    if (!modal) {
      return;
    }

    const oldCard =
      modal.querySelector(
        ".mp-club-profile-card"
      );

    if (!oldCard) {
      return;
    }

    const card =
      mpPV2MemberCardData(
        member
      );

    oldCard.className =
      `
        mp-club-profile-card
        mp-club-profile-card-promo-v2
      `;

    oldCard.innerHTML =
      mpPV2CardCanvas(
        card,
        "detail"
      );

    const kicker =
      modal.querySelector(
        ".mp-club-profile-title span"
      );

    if (kicker) {
      kicker.textContent =
        card.promoName
          .toUpperCase();
    }
  }


  if (mpPV2PreviousOpenMember) {
    function mpPV2OpenClubMember(
      userId
    ) {
      mpPV2PreviousOpenMember(
        userId
      );

      const member =
        typeof MP_CLUB_MEMBERS_CACHE !==
          "undefined"
          ? MP_CLUB_MEMBERS_CACHE.find(
              item =>
                item.user_id ===
                userId
            )
          : null;

      if (!member) {
        return;
      }

      /*
        Le vecchie correzioni della foto
        vengono completate prima.
      */

      setTimeout(() => {
        mpPV2PatchOpenClubMember(
          member
        );
      }, 0);
    }

    try {
      mpOpenClubMember =
        mpPV2OpenClubMember;
    } catch {}

    window.mpOpenClubMember =
      mpPV2OpenClubMember;
  }


  /* =======================================================
     OSSERVA I CAMBI DELLA PAGINA PROMO
     ======================================================= */

  if (
    typeof app !==
      "undefined" &&
    app
  ) {
    const observer =
      new MutationObserver(() => {
        requestAnimationFrame(
          mpPV2PatchCollection
        );
      });

    observer.observe(
      app,
      {
        childList: true,
        subtree: true
      }
    );
  }


  /* =======================================================
     FUNZIONI GLOBALI
     ======================================================= */

  window.mpOpenPromoCardDetailV2 =
    mpOpenPromoCardDetailV2;

  window.mpClosePromoCardDetailV2 =
    mpClosePromoCardDetailV2;

  window.mpPV2PatchCollection =
    mpPV2PatchCollection;


  requestAnimationFrame(
    mpPV2PatchCollection
  );
})();

/* =========================================================
   MATCHPULSE
   PROMO BALANCE V3
   Fix statistiche 99 + distribuzione bilanciata
   ========================================================= */

(function () {
  if (window.MP_PROMO_BALANCE_V3_READY) {
    return;
  }

  window.MP_PROMO_BALANCE_V3_READY = true;

  const MP_PB3_KEY =
    "matchpulse_promo_cards_v1";

  const MP_PB3_SELECTED_KEY =
    "matchpulse_selected_card_v1";

  const MP_PB3_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     CONFIGURAZIONE PROMO

     cap = massimo che la promo può GENERARE.
     Non abbassa una stat base già superiore.
     ======================================================= */

  const MP_PB3_CONFIG = {
    toty: {
      min: 90,
      max: 93,
      cap: 96,
      highIncrease: 4
    },

    futureStars: {
      min: 86,
      max: 90,
      cap: 94,
      highIncrease: 3
    },

    futBirthday: {
      min: 88,
      max: 91,
      cap: 95,
      highIncrease: 4
    },

    timeWarp: {
      min: 89,
      max: 92,
      cap: 95,
      highIncrease: 4
    },

    tots: {
      min: 92,
      max: 95,
      cap: 97,
      highIncrease: 5
    },

    summerHeat: {
      min: 94,
      max: 96,
      cap: 98,
      highIncrease: 5
    },

    /*
      Da carta base molto bassa,
      FUTTIES arriva 97/98.

      Il 99 OVR resta possibile
      soltanto partendo da una carta
      già molto forte.
    */
    futties: {
      min: 97,
      max: 98,
      cap: 99,
      highIncrease: 6
    }
  };


  /* =======================================================
     RUOLI
     ======================================================= */

  const MP_PB3_ROLE_ORDER = {
    ATT: [
      "sho",
      "pac",
      "dri",
      "phy",
      "pas",
      "def"
    ],

    ALA: [
      "pac",
      "dri",
      "sho",
      "pas",
      "phy",
      "def"
    ],

    COC: [
      "pas",
      "dri",
      "sho",
      "pac",
      "phy",
      "def"
    ],

    CC: [
      "pas",
      "dri",
      "phy",
      "def",
      "pac",
      "sho"
    ],

    CDC: [
      "def",
      "phy",
      "pas",
      "dri",
      "pac",
      "sho"
    ],

    DC: [
      "def",
      "phy",
      "pas",
      "pac",
      "dri",
      "sho"
    ],

    TERZINO: [
      "pac",
      "def",
      "pas",
      "dri",
      "phy",
      "sho"
    ]
  };


  function mpPB3Number(
    value,
    fallback = 0
  ) {
    const number = Number(value);

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpPB3Clamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(max, value)
    );
  }


  function mpPB3Hash(value) {
    const text =
      String(value || "");

    let hash = 2166136261;

    for (
      let i = 0;
      i < text.length;
      i += 1
    ) {
      hash ^= text.charCodeAt(i);

      hash = Math.imul(
        hash,
        16777619
      );
    }

    return hash >>> 0;
  }


  function mpPB3CleanStats(source) {
    const stats = {};

    MP_PB3_STATS.forEach(stat => {
      stats[stat] =
        Math.round(
          mpPB3Clamp(
            mpPB3Number(
              source?.[stat],
              60
            ),
            20,
            99
          )
        );
    });

    return stats;
  }


  function mpPB3Ovr(stats) {
    const total =
      MP_PB3_STATS.reduce(
        (sum, stat) =>
          sum +
          mpPB3Number(
            stats[stat],
            60
          ),
        0
      );

    return Math.round(
      total / 6
    );
  }


  function mpPB3RoleOrder(role) {
    const key =
      String(role || "CC")
        .trim()
        .toUpperCase();

    return (
      MP_PB3_ROLE_ORDER[key] ||
      MP_PB3_ROLE_ORDER.CC
    );
  }


  function mpPB3RankStats(
    stats,
    weakestFirst = false
  ) {
    return [...MP_PB3_STATS]
      .sort((a, b) => {
        const difference =
          stats[a] - stats[b];

        return weakestFirst
          ? difference
          : -difference;
      });
  }


  /* =======================================================
     OVR OBIETTIVO
     ======================================================= */

  function mpPB3TargetOvr(
    card,
    config
  ) {
    const base =
      mpPB3CleanStats(
        card.baseStats ||
        card.stats
      );

    const baseOvr =
      mpPB3Ovr(base);

    const randomTarget =
      config.min +
      (
        mpPB3Hash(
          [
            card.id,
            card.playerName,
            card.role,
            "balance-v3"
          ].join(":")
        ) %
        (
          config.max -
          config.min +
          1
        )
      );

    /*
      Carta ancora sotto il livello
      previsto dalla promo.
    */

    if (baseOvr < config.min) {
      return randomTarget;
    }

    /*
      Carta già nella fascia promo.
    */

    if (baseOvr <= config.max) {
      return Math.min(
        99,
        Math.max(
          randomTarget,
          baseOvr + 1
        )
      );
    }

    /*
      Carta base già fortissima:
      non viene mai indebolita.
    */

    return Math.min(
      99,
      baseOvr +
      Math.max(
        1,
        Math.round(
          config.highIncrease / 2
        )
      )
    );
  }


  /* =======================================================
     IDENTITÀ DELLA PROMO
     ======================================================= */

  function mpPB3Biases(
    card,
    base
  ) {
    const biases = {
      pac: 0,
      sho: 0,
      pas: 0,
      dri: 0,
      def: 0,
      phy: 0
    };

    const roleOrder =
      mpPB3RoleOrder(
        card.role
      );

    /*
      Mantiene sempre l'identità
      del ruolo.
    */

    const roleBias =
      card.promoId === "futties"
        ? [1, 0.6, 0.3, 0, -0.4, -0.8]
        : [3, 2, 1, 0, -1, -2];

    roleOrder.forEach(
      (stat, index) => {
        biases[stat] +=
          roleBias[index] || 0;
      }
    );


    const focus =
      Array.isArray(card.focusStats)
        ? card.focusStats
        : [];


    /* TOTY:
       amplifica l'identità forte */

    if (card.promoId === "toty") {
      focus
        .slice(0, 3)
        .forEach(
          (stat, index) => {
            biases[stat] +=
              [3, 2, 1][index];
          }
        );
    }


    /* FUTURE STARS:
       premia le stats cresciute */

    if (
      card.promoId ===
      "futureStars"
    ) {
      focus
        .slice(0, 3)
        .forEach(
          (stat, index) => {
            biases[stat] +=
              [4, 3, 2][index];
          }
        );
    }


    /* BIRTHDAY:
       aumenta soprattutto
       le statistiche deboli */

    if (
      card.promoId ===
      "futBirthday"
    ) {
      const weakest =
        mpPB3RankStats(
          base,
          true
        );

      weakest
        .slice(0, 3)
        .forEach(
          (stat, index) => {
            biases[stat] +=
              [6, 4, 3][index];
          }
        );
    }


    /* TIME WARP:
       trasformazione delle
       statistiche più basse */

    if (
      card.promoId ===
      "timeWarp"
    ) {
      const weakest =
        mpPB3RankStats(
          base,
          true
        );

      weakest.forEach(
        (stat, index) => {
          biases[stat] +=
            [8, 6, 4, 2, 0, -1][index];
        }
      );
    }


    /* TOTS:
       identità stagionale forte */

    if (card.promoId === "tots") {
      focus
        .slice(0, 4)
        .forEach(
          (stat, index) => {
            biases[stat] +=
              [4, 3, 2, 1][index];
          }
        );
    }


    /* SUMMER HEAT:
       PAC + DRI protagoniste */

    if (
      card.promoId ===
      "summerHeat"
    ) {
      biases.pac += 5;
      biases.dri += 5;

      const primary =
        roleOrder[0];

      biases[primary] += 3;
    }


    /* FUTTIES:
       fortissima ma senza
       trasformare automaticamente
       tutto in 99 */

    if (
      card.promoId ===
      "futties"
    ) {
      const weakest =
        mpPB3RankStats(
          base,
          true
        );

      weakest
        .slice(0, 3)
        .forEach(
          (stat, index) => {
            biases[stat] +=
              [2, 1.5, 1][index];
          }
        );
    }


    return biases;
  }


  /* =======================================================
     NUOVA DISTRIBUZIONE BILANCIATA
     ======================================================= */

  function mpPB3BuildStats(card) {
    const config =
      MP_PB3_CONFIG[
        card.promoId
      ];

    if (!config) {
      return null;
    }

    const base =
      mpPB3CleanStats(
        card.baseStats ||
        card.stats
      );

    const targetOvr =
      mpPB3TargetOvr(
        card,
        config
      );

    const biases =
      mpPB3Biases(
        card,
        base
      );

    const meanBias =
      MP_PB3_STATS.reduce(
        (sum, stat) =>
          sum + biases[stat],
        0
      ) / 6;

    const desired = {};
    const result = {};
    const caps = {};

    MP_PB3_STATS.forEach(stat => {
      /*
        Se la base era già sopra il
        limite della promo non viene
        abbassata.
      */

      caps[stat] =
        Math.max(
          config.cap,
          base[stat]
        );

      desired[stat] =
        targetOvr +
        biases[stat] -
        meanBias;

      result[stat] =
        Math.round(
          mpPB3Clamp(
            Math.max(
              base[stat],
              desired[stat]
            ),
            base[stat],
            caps[stat]
          )
        );
    });


    const targetTotal =
      targetOvr * 6;

    let total =
      MP_PB3_STATS.reduce(
        (sum, stat) =>
          sum + result[stat],
        0
      );

    let safety = 0;


    /*
      Se mancano punti li distribuisce
      sulle stats più lontane dalla loro
      posizione ideale.

      Non riempie più sempre la stessa
      statistica fino a 99.
    */

    while (
      total < targetTotal &&
      safety < 2000
    ) {
      safety += 1;

      const candidates =
        MP_PB3_STATS
          .filter(
            stat =>
              result[stat] <
              caps[stat]
          )
          .sort(
            (a, b) => {
              const distanceA =
                result[a] -
                desired[a];

              const distanceB =
                result[b] -
                desired[b];

              if (
                distanceA !==
                distanceB
              ) {
                return (
                  distanceA -
                  distanceB
                );
              }

              return (
                mpPB3RoleOrder(
                  card.role
                ).indexOf(a) -
                mpPB3RoleOrder(
                  card.role
                ).indexOf(b)
              );
            }
          );

      if (!candidates.length) {
        break;
      }

      result[
        candidates[0]
      ] += 1;

      total += 1;
    }


    /*
      Se per arrotondamenti abbiamo
      superato il totale, rimuove
      punti senza scendere sotto
      la carta base.
    */

    safety = 0;

    while (
      total > targetTotal &&
      safety < 2000
    ) {
      safety += 1;

      const candidates =
        MP_PB3_STATS
          .filter(
            stat =>
              result[stat] >
              base[stat]
          )
          .sort(
            (a, b) => {
              const excessA =
                result[a] -
                desired[a];

              const excessB =
                result[b] -
                desired[b];

              return (
                excessB -
                excessA
              );
            }
          );

      if (!candidates.length) {
        break;
      }

      result[
        candidates[0]
      ] -= 1;

      total -= 1;
    }


    return {
      stats:
        mpPB3CleanStats(result),

      ovr:
        mpPB3Ovr(result)
    };
  }


  /* =======================================================
     LETTURA / SCRITTURA
     ======================================================= */

  function mpPB3ReadCards() {
    try {
      const cards =
        JSON.parse(
          localStorage.getItem(
            MP_PB3_KEY
          ) || "[]"
        );

      return Array.isArray(cards)
        ? cards
        : [];
    } catch {
      return [];
    }
  }


  function mpPB3SaveCards(cards) {
    localStorage.setItem(
      MP_PB3_KEY,
      JSON.stringify(cards)
    );
  }


  /* =======================================================
     RIPARA ANCHE LE CARTE DI PROVA GIÀ GENERATE
     ======================================================= */

  function mpPromoRepairCardsV3(
    rerender = true
  ) {
    const cards =
      mpPB3ReadCards();

    let changed = false;

    const repaired =
      cards.map(card => {
        const balanced =
          mpPB3BuildStats(card);

        if (!balanced) {
          return card;
        }

        // V8.2: never downgrade an already balanced or frozen release.
        if (card.frozen || card.realPromo || Number(card.promoBalanceVersion) >= 3) {
          return card;
        }

        changed = true;

        return {
          ...card,

          stats:
            balanced.stats,

          ovr:
            balanced.ovr,

          promoBalanceVersion:
            3
        };
      });

    if (changed) {
      mpPB3SaveCards(repaired);
    }

    if (
      rerender &&
      typeof window.renderPromos ===
        "function" &&
      typeof route !==
        "undefined" &&
      route === "promos"
    ) {
      window.renderPromos();
    }

    return repaired;
  }


  /* =======================================================
     NUOVE GENERAZIONI
     ======================================================= */

  const mpPB3OldGenerate =
    typeof window
      .mpPromoGenerateCard ===
      "function"
      ? window.mpPromoGenerateCard
      : null;


  if (mpPB3OldGenerate) {
    window.mpPromoGenerateCard =
      function (...args) {
        const generated =
          mpPB3OldGenerate.apply(
            this,
            args
          );

        const cards =
          mpPromoRepairCardsV3(
            false
          );

        if (
          typeof window
            .renderPromos ===
            "function" &&
          typeof route !==
            "undefined" &&
          route === "promos"
        ) {
          window.renderPromos();
        }

        if (!generated?.id) {
          return generated;
        }

        return (
          cards.find(
            card =>
              card.id ===
              generated.id
          ) ||
          generated
        );
      };
  }


  const mpPB3OldGenerateAll =
    typeof window
      .mpPromoGenerateAllCards ===
      "function"
      ? window
          .mpPromoGenerateAllCards
      : null;


  if (mpPB3OldGenerateAll) {
    window.mpPromoGenerateAllCards =
      function (...args) {
        const result =
          mpPB3OldGenerateAll.apply(
            this,
            args
          );

        mpPromoRepairCardsV3(
          true
        );

        return result;
      };
  }


  window.mpPromoRepairCardsV3 =
    mpPromoRepairCardsV3;


  /*
    Sistema automaticamente
    le carte test già presenti.
  */

  setTimeout(() => {
    mpPromoRepairCardsV3(
      true
    );
  }, 150);
})();

/* =========================================================
   MATCHPULSE
   PROMO BALANCE V4
   OVR INDIPENDENTE DALLE 6 STATISTICHE
   ========================================================= */

(function () {
  if (window.MP_PROMO_BALANCE_V4_READY) {
    return;
  }

  window.MP_PROMO_BALANCE_V4_READY = true;


  /* =======================================================
     CHIAVI E STATISTICHE
     ======================================================= */

  const MP_PB4_KEY =
    "matchpulse_promo_cards_v1";

  const MP_PB4_SELECTED_KEY =
    "matchpulse_selected_card_v1";

  const MP_PB4_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     CURVE OVR

     IMPORTANTE:
     l'OVR mostrato NON è più la media delle sei stats.

     Indice della prima riga:
     BASE 60,65,70,75,80,85,90,95,99
     ======================================================= */

  const MP_PB4_BASE_POINTS = [
    60,
    65,
    70,
    75,
    80,
    85,
    90,
    95,
    99
  ];


  const MP_PB4_OVR_CURVES = {

    /*
      Ones to Watch
      Upgrade iniziale leggero.
    */
    otw: [
      65,
      69,
      74,
      79,
      84,
      89,
      93,
      96,
      99
    ],


    /*
      Ultimate Scream
    */
    ultimateScream: [
      68,
      72,
      77,
      82,
      86,
      90,
      94,
      97,
      99
    ],


    /*
      Thunderstruck
    */
    thunderstruck: [
      70,
      74,
      79,
      83,
      87,
      91,
      95,
      98,
      99
    ],


    /*
      FUTMAS
    */
    futmas: [
      72,
      76,
      81,
      85,
      89,
      92,
      95,
      98,
      99
    ],


    /*
      TOTY

      Base 60 -> 82
      Base 75 -> 90
      Base 80 -> 93
      Base 85 -> 95
      Base 90 -> 97
    */
    toty: [
      82,
      85,
      88,
      90,
      93,
      95,
      97,
      98,
      99
    ],


    /*
      Future Stars
      volutamente sotto TOTY.
    */
    futureStars: [
      76,
      79,
      83,
      86,
      89,
      92,
      94,
      97,
      99
    ],


    /*
      FUT Birthday
      sotto TOTY.
    */
    futBirthday: [
      78,
      81,
      84,
      87,
      90,
      93,
      95,
      97,
      99
    ],


    /*
      Time Warp
      sotto TOTY.
    */
    timeWarp: [
      80,
      83,
      86,
      89,
      91,
      93,
      95,
      97,
      99
    ],


    /*
      TOTS
      quasi uguale al TOTY,
      ma leggermente superiore.
    */
    tots: [
      83,
      86,
      89,
      91,
      94,
      96,
      98,
      99,
      99
    ],


    /*
      Summer Heat
      endgame, sopra TOTY/TOTS.
    */
    summerHeat: [
      86,
      89,
      92,
      94,
      96,
      97,
      98,
      99,
      99
    ],


    /*
      FUTTIES
      promo finale più forte.
    */
    futties: [
      89,
      92,
      94,
      96,
      97,
      98,
      99,
      99,
      99
    ]
  };


  /* =======================================================
     BOOST DELLE SEI STATISTICHE

     vector segue l'ordine delle stats
     più importanti per il ruolo.

     cap = limite normale della promo.

     Se la carta base ha già una stat
     superiore al cap, NON viene abbassata.
     ======================================================= */

  const MP_PB4_CONFIG = {

    otw: {
      vector: [
        5,
        4,
        3,
        2,
        1,
        1
      ],

      cap: 92,

      referenceDelta: 5,

      minScale: 0.75
    },


    ultimateScream: {
      vector: [
        7,
        6,
        5,
        4,
        3,
        2
      ],

      /*
        Questo cap vale per le ALTRE stats.
        La stat speciale viene portata a 99.
      */
      cap: 93,

      referenceDelta: 8,

      minScale: 0.70
    },


    thunderstruck: {
      vector: [
        8,
        6,
        5,
        4,
        3,
        2
      ],

      cap: 94,

      referenceDelta: 10,

      minScale: 0.65
    },


    futmas: {
      vector: [
        9,
        8,
        7,
        6,
        5,
        4
      ],

      cap: 94,

      referenceDelta: 12,

      minScale: 0.65
    },


    toty: {
      vector: [
        24,
        21,
        18,
        15,
        12,
        10
      ],

      /*
        Nessun 99 automatico.
      */
      cap: 96,

      referenceDelta: 22,

      minScale: 0.50
    },


    futureStars: {
      vector: [
        17,
        15,
        13,
        11,
        9,
        7
      ],

      cap: 94,

      referenceDelta: 16,

      minScale: 0.50
    },


    futBirthday: {
      vector: [
        15,
        14,
        13,
        12,
        11,
        10
      ],

      cap: 95,

      referenceDelta: 18,

      minScale: 0.50
    },


    timeWarp: {
      vector: [
        13,
        13,
        12,
        11,
        10,
        9
      ],

      cap: 95,

      referenceDelta: 20,

      minScale: 0.50
    },


    tots: {
      vector: [
        26,
        23,
        20,
        17,
        14,
        12
      ],

      cap: 97,

      referenceDelta: 23,

      minScale: 0.50
    },


    summerHeat: {
      vector: [
        28,
        25,
        22,
        20,
        18,
        16
      ],

      cap: 98,

      referenceDelta: 26,

      minScale: 0.50
    },


    futties: {
      vector: [
        30,
        27,
        24,
        22,
        20,
        18
      ],

      /*
        Qui il 99 è permesso.
      */
      cap: 99,

      referenceDelta: 29,

      minScale: 0.50
    }
  };

/* =======================================================
   MASSIMO DISTACCO TRA OVR PROMO E SINGOLA STAT

   Evita casi assurdi tipo:
   82 OVR -> 96 DEF

   Ultimate Scream mantiene la sua
   singola statistica speciale a 99.
   ======================================================= */

const MP_PB4_MAX_ABOVE_OVR = {
  otw: 5,
  ultimateScream: 5,
  thunderstruck: 6,
  futmas: 6,
  toty: 6,
  futureStars: 6,
  futBirthday: 6,
  timeWarp: 6,
  tots: 6,
  summerHeat: 6,
  futties: 6
};

  /* =======================================================
     PRIORITÀ PER RUOLO
     ======================================================= */

  const MP_PB4_ROLE_ORDER = {

    ATT: [
      "sho",
      "pac",
      "dri",
      "phy",
      "pas",
      "def"
    ],

    ALA: [
      "pac",
      "dri",
      "sho",
      "pas",
      "phy",
      "def"
    ],

    COC: [
      "pas",
      "dri",
      "sho",
      "pac",
      "phy",
      "def"
    ],

    CC: [
      "pas",
      "dri",
      "phy",
      "def",
      "pac",
      "sho"
    ],

    CDC: [
      "def",
      "phy",
      "pas",
      "dri",
      "pac",
      "sho"
    ],

    DC: [
      "def",
      "phy",
      "pas",
      "pac",
      "dri",
      "sho"
    ],

    TERZINO: [
      "pac",
      "def",
      "pas",
      "dri",
      "phy",
      "sho"
    ]
  };


  /* =======================================================
     FUNZIONI BASE
     ======================================================= */

  function mpPB4Number(
    value,
    fallback = 0
  ) {
    const number =
      Number(value);

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpPB4Clamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        value
      )
    );
  }


  function mpPB4CleanStats(
    source
  ) {
    const result = {};

    MP_PB4_STATS.forEach(
      stat => {
        result[stat] =
          Math.round(
            mpPB4Clamp(
              mpPB4Number(
                source?.[stat],
                60
              ),
              20,
              99
            )
          );
      }
    );

    return result;
  }


  /*
    Questa serve SOLO a mostrare
    quanto fa la media matematica.

    NON determina più l'OVR promo.
  */

  function mpPB4StatsAverage(
    stats
  ) {
    const total =
      MP_PB4_STATS.reduce(
        (sum, stat) =>
          sum +
          mpPB4Number(
            stats?.[stat],
            60
          ),
        0
      );

    return Math.round(
      total /
      MP_PB4_STATS.length
    );
  }


  function mpPB4BaseOvr(
    card,
    baseStats
  ) {
    const frozenOvr =
      mpPB4Number(
        card?.baseOvr,
        NaN
      );

    /*
      Per una carta già congelata
      usa l'OVR base salvato al rilascio.
    */

    if (
      Number.isFinite(
        frozenOvr
      )
    ) {
      return Math.round(
        mpPB4Clamp(
          frozenOvr,
          0,
          99
        )
      );
    }


    /*
      Fallback.
    */

    if (
      typeof calculateOVR ===
      "function"
    ) {
      try {
        return Math.round(
          mpPB4Clamp(
            calculateOVR(
              baseStats
            ),
            0,
            99
          )
        );
      } catch {}
    }


    return mpPB4StatsAverage(
      baseStats
    );
  }


  function mpPB4RoleOrder(
    role
  ) {
    const normalized =
      String(
        role || "CC"
      )
        .trim()
        .toUpperCase();

    return (
      MP_PB4_ROLE_ORDER[
        normalized
      ] ||
      MP_PB4_ROLE_ORDER.CC
    );
  }


  function mpPB4RankStats(
    stats,
    weakestFirst = false
  ) {
    return [
      ...MP_PB4_STATS
    ].sort(
      (a, b) => {
        const difference =
          mpPB4Number(
            stats[a],
            60
          ) -
          mpPB4Number(
            stats[b],
            60
          );

        return weakestFirst
          ? difference
          : -difference;
      }
    );
  }


  /* =======================================================
     INTERPOLAZIONE OVR

     Se, ad esempio, la base è 79,
     viene calcolato un valore tra
     la riga 75 e la riga 80.
     ======================================================= */

  function mpPB4CurveValue(
    baseOvr,
    values
  ) {
    const lastIndex =
      MP_PB4_BASE_POINTS.length -
      1;

    const base =
      mpPB4Clamp(
        mpPB4Number(
          baseOvr,
          60
        ),
        MP_PB4_BASE_POINTS[0],
        MP_PB4_BASE_POINTS[
          lastIndex
        ]
      );


    if (
      base <=
      MP_PB4_BASE_POINTS[0]
    ) {
      return values[0];
    }


    if (
      base >=
      MP_PB4_BASE_POINTS[
        lastIndex
      ]
    ) {
      return values[
        values.length - 1
      ];
    }


    for (
      let index = 0;
      index <
        MP_PB4_BASE_POINTS.length -
        1;
      index += 1
    ) {
      const left =
        MP_PB4_BASE_POINTS[
          index
        ];

      const right =
        MP_PB4_BASE_POINTS[
          index + 1
        ];


      if (
        base >= left &&
        base <= right
      ) {
        const progress =
          (
            base - left
          ) /
          (
            right - left
          );

        return Math.round(
          values[index] +
          (
            values[
              index + 1
            ] -
            values[index]
          ) *
          progress
        );
      }
    }


    return Math.round(base);
  }


  function mpPB4PromoOvr(
    card,
    baseOvr
  ) {
    const curve =
      MP_PB4_OVR_CURVES[
        card.promoId
      ];


    if (!curve) {
      return Math.round(
        baseOvr
      );
    }


    const target =
      mpPB4CurveValue(
        baseOvr,
        curve
      );


    /*
      Una promo non può abbassare
      l'OVR della carta base.
    */

    return Math.round(
      mpPB4Clamp(
        Math.max(
          baseOvr,
          target
        ),
        0,
        99
      )
    );
  }


  function mpPB4AddBoost(
    boosts,
    stat,
    amount
  ) {
    if (
      !MP_PB4_STATS.includes(
        stat
      )
    ) {
      return;
    }

    boosts[stat] =
      mpPB4Number(
        boosts[stat],
        0
      ) +
      amount;
  }


  /* =======================================================
     COSTRUZIONE DELLE SEI STATISTICHE

     QUESTE NON DEVONO PIÙ RAGGIUNGERE
     UNA MEDIA UGUALE ALL'OVR.
     ======================================================= */

  function mpPB4BuildStats(
    card
  ) {
    const config =
      MP_PB4_CONFIG[
        card.promoId
      ];


    if (!config) {
      return null;
    }


    /*
      Usa SEMPRE le statistiche
      della carta base congelata.

      Non usa le vecchie stats promo
      eventualmente già rotte.
    */

    const base =
      mpPB4CleanStats(
        card.baseStats ||
        card.stats ||
        {}
      );


    const baseOvr =
      mpPB4BaseOvr(
        card,
        base
      );


    const promoOvr =
      mpPB4PromoOvr(
        card,
        baseOvr
      );


    const ovrDifference =
      Math.max(
        0,
        promoOvr -
        baseOvr
      );


    /*
      Più alta è già la carta base,
      meno enorme deve essere il boost
      numerico delle singole stats.
    */

    const scale =
      mpPB4Clamp(
        ovrDifference /
        Math.max(
          1,
          config.referenceDelta
        ),
        config.minScale,
        1
      );


    const roleOrder =
      mpPB4RoleOrder(
        card.role
      );


    const boosts = {
      pac: 0,
      sho: 0,
      pas: 0,
      dri: 0,
      def: 0,
      phy: 0
    };


    /*
      Primo boost:
      identità del ruolo.
    */

    roleOrder.forEach(
      (stat, index) => {
        mpPB4AddBoost(
          boosts,
          stat,
          Math.round(
            mpPB4Number(
              config.vector[
                index
              ],
              0
            ) *
            scale
          )
        );
      }
    );


    const strongest =
      mpPB4RankStats(
        base,
        false
      );


    const weakest =
      mpPB4RankStats(
        base,
        true
      );


    const focus =
      Array.isArray(
        card.focusStats
      )
        ? card.focusStats
            .filter(
              stat =>
                MP_PB4_STATS
                  .includes(
                    stat
                  )
            )
        : [];


    /* =====================================================
       IDENTITÀ DELLE SINGOLE PROMO
       ===================================================== */

    switch (
      card.promoId
    ) {

      /*
        THUNDERSTRUCK:
        prima statistica del ruolo
        leggermente più forte.
      */

      case "thunderstruck": {
        mpPB4AddBoost(
          boosts,
          roleOrder[0],
          Math.max(
            1,
            Math.round(
              2 * scale
            )
          )
        );

        break;
      }


      /*
        TOTY:
        premia ulteriormente
        le caratteristiche più forti.
      */

      case "toty": {
        strongest
          .slice(
            0,
            3
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    3,
                    2,
                    1
                  ][index] *
                  scale
                )
              );
            }
          );

        break;
      }


      /*
        FUTURE STARS:
        usa le caratteristiche
        che il vecchio sistema
        aveva identificato come
        maggiormente cresciute.
      */

      case "futureStars": {
        const growthStats =
          focus.length
            ? focus
            : strongest;

        growthStats
          .slice(
            0,
            3
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    4,
                    3,
                    2
                  ][index] *
                  scale
                )
              );
            }
          );

        break;
      }


      /*
        FUT BIRTHDAY:
        rende migliori soprattutto
        le caratteristiche deboli.
      */

      case "futBirthday": {
        weakest
          .slice(
            0,
            3
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    6,
                    5,
                    4
                  ][index] *
                  scale
                )
              );
            }
          );

        break;
      }


      /*
        TIME WARP:
        ancora più aggressivo
        sulle statistiche basse.
      */

      case "timeWarp": {
        weakest
          .slice(
            0,
            4
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    9,
                    7,
                    5,
                    3
                  ][index] *
                  scale
                )
              );
            }
          );

        break;
      }


      /*
        TOTS:
        stesso concetto TOTY,
        leggermente più forte.
      */

      case "tots": {
        strongest
          .slice(
            0,
            4
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    4,
                    3,
                    2,
                    1
                  ][index] *
                  scale
                )
              );
            }
          );

        break;
      }


      /*
        SUMMER HEAT:
        PAC + DRI protagoniste.
      */

      case "summerHeat": {
        mpPB4AddBoost(
          boosts,
          "pac",
          Math.max(
            2,
            Math.round(
              5 * scale
            )
          )
        );

        mpPB4AddBoost(
          boosts,
          "dri",
          Math.max(
            2,
            Math.round(
              5 * scale
            )
          )
        );

        mpPB4AddBoost(
          boosts,
          roleOrder[0],
          Math.max(
            1,
            Math.round(
              2 * scale
            )
          )
        );

        break;
      }


      /*
        FUTTIES:
        fortissima e più completa,
        ma NON forza ogni stat a 99.
      */

      case "futties": {
        weakest
          .slice(
            0,
            3
          )
          .forEach(
            (
              stat,
              index
            ) => {
              mpPB4AddBoost(
                boosts,
                stat,
                Math.round(
                  [
                    3,
                    2,
                    1
                  ][index] *
                  scale
                )
              );
            }
          );

        mpPB4AddBoost(
          boosts,
          strongest[0],
          Math.max(
            1,
            Math.round(
              2 * scale
            )
          )
        );

        break;
      }
    }


    /* =====================================================
       APPLICA I BOOST
       ===================================================== */

    const result = {};


    MP_PB4_STATS.forEach(
      stat => {

        /*
          Se la carta base è già sopra
          il cap, non viene abbassata.
        */

        const maxAboveOvr =
  mpPB4Number(
    MP_PB4_MAX_ABOVE_OVR[
      card.promoId
    ],
    6
  );


/*
  Primo limite:
  OVR della promo + margine.

  Esempio:
  TOTY 82 OVR -> massimo 88.
*/

const relativeCap =
  promoOvr +
  maxAboveOvr;


/*
  Secondo limite:
  cap assoluto della promo.

  TOTY rimane massimo 96,
  TOTS 97,
  Summer Heat 98,
  FUTTIES 99.
*/

const promoStatCap =
  Math.min(
    config.cap,
    relativeCap
  );


/*
  Se la carta base possedeva già
  una statistica superiore,
  NON la abbassiamo.
*/

const statCap =
  Math.max(
    base[stat],
    promoStatCap
  );


        result[stat] =
          Math.round(
            mpPB4Clamp(
              base[stat] +
              mpPB4Number(
                boosts[stat],
                0
              ),
              base[stat],
              statCap
            )
          );
      }
    );


    /* =====================================================
       ULTIMATE SCREAM

       Una sola statistica viene
       FORZATA a 99.

       Tutte le altre restano sotto
       il limite normale Scream,
       salvo che la base fosse già sopra.
       ===================================================== */

    if (
      card.promoId ===
      "ultimateScream"
    ) {
      const screamStat =
        (
          focus.length &&
          MP_PB4_STATS.includes(
            focus[0]
          )
        )
          ? focus[0]
          : strongest[0];


      MP_PB4_STATS.forEach(
        stat => {
          if (
            stat ===
            screamStat
          ) {
            return;
          }

          const otherCap =
            Math.max(
              93,
              base[stat]
            );

          result[stat] =
            Math.min(
              result[stat],
              otherCap
            );
        }
      );


      result[
        screamStat
      ] = 99;
    }


    return {
      stats:
        mpPB4CleanStats(
          result
        ),

      baseOvr,

      promoOvr
    };
  }


  /* =======================================================
     TESTO DELLA PROMO
     ======================================================= */

  function mpPB4SpecialText(
    card,
    built
  ) {
    const descriptions = {

      otw:
        "Upgrade moderato basato sulla carta base",

      ultimateScream:
        "Una statistica speciale portata a 99",

      thunderstruck:
        "Boost moderato con una statistica principale potenziata",

      futmas:
        "Upgrade completo e bilanciato",

      toty:
        "Carta élite con caratteristiche modellate sul ruolo",

      futureStars:
        "Premia soprattutto le caratteristiche in crescita",

      futBirthday:
        "Potenzia maggiormente le caratteristiche deboli",

      timeWarp:
        "Trasforma soprattutto le statistiche più basse",

      tots:
        "Carta élite stagionale, leggermente sopra il TOTY",

      summerHeat:
        "Carta endgame con forte spinta a velocità e dribbling",

      futties:
        "Carta endgame finale"
    };


    const description =
      descriptions[
        card.promoId
      ] ||
      card.specialText ||
      "";


    return (
      `${description} · ` +
      `${built.promoOvr} OVR`
    );
  }


  /* =======================================================
     CARTE SALVATE
     ======================================================= */

  function mpPB4ReadCards() {
    try {
      const cards =
        JSON.parse(
          localStorage.getItem(
            MP_PB4_KEY
          ) ||
          "[]"
        );

      return Array.isArray(
        cards
      )
        ? cards
        : [];

    } catch {
      return [];
    }
  }


  function mpPB4SaveCards(
    cards
  ) {
    localStorage.setItem(
      MP_PB4_KEY,
      JSON.stringify(
        cards
      )
    );
  }


  /* =======================================================
     RIPARA UNA CARTA
     ======================================================= */

  function mpPB4RepairCard(
    card
  ) {
    const built =
      mpPB4BuildStats(
        card
      );


    if (!built) {
      return card;
    }


    return {
      ...card,


      /*
        Carta base al momento
        del rilascio.
      */

      baseOvr:
        built.baseOvr,


      /*
        Sei statistiche REALI.
      */

      stats:
        built.stats,


      /*
        OVR VISIVO DELLA PROMO.

        NON È PIÙ LA MEDIA.
      */

      ovr:
        built.promoOvr,


      /*
        Salviamo anche questi dati
        per debugging.
      */

      promoDisplayedOvr:
        built.promoOvr,

      promoStatsAverage:
        mpPB4StatsAverage(
          built.stats
        ),


      specialText:
        mpPB4SpecialText(
          card,
          built
        ),


      promoBalanceVersion:
        4
    };
  }


  /* =======================================================
     RIPARA TUTTE LE CARTE GIÀ ESISTENTI
     ======================================================= */

  function mpPromoRepairCardsV4(
    rerender = true,
    forceId = null
  ) {
    const cards =
      mpPB4ReadCards();


    // Frozen real releases and completed V4 cards are immutable.
    // Only the just-generated candidate may be explicitly recalculated.
    const repaired = cards.map(card => {
      if (card.frozen || card.realPromo) return card;
      if (card.id !== forceId && Number(card.promoBalanceVersion) >= 4) return card;
      return mpPB4RepairCard(card);
    });
    if (JSON.stringify(repaired) !== JSON.stringify(cards)) mpPB4SaveCards(repaired);


    if (
      rerender &&
      typeof route !==
        "undefined" &&
      route === "promos" &&
      typeof window
        .renderPromos ===
        "function"
    ) {
      window.renderPromos();
    }


    return repaired;
  }


  /* =======================================================
     QUANDO GENERI UNA NUOVA PROMO
     LA V4 VIENE APPLICATA SUBITO
     ======================================================= */

  const mpPB4PreviousGenerate =
    typeof window
      .mpPromoGenerateCard ===
      "function"
      ? window.mpPromoGenerateCard
      : null;


  if (
    mpPB4PreviousGenerate
  ) {
    window.mpPromoGenerateCard =
      function (
        ...args
      ) {
        const generated =
          mpPB4PreviousGenerate
            .apply(
              this,
              args
            );


        const cards =
          mpPromoRepairCardsV4(
            false
          );


        if (
          typeof route !==
            "undefined" &&
          route === "promos" &&
          typeof window
            .renderPromos ===
            "function"
        ) {
          window.renderPromos();
        }


        if (
          !generated?.id
        ) {
          return generated;
        }


        return (
          cards.find(
            card =>
              card.id ===
              generated.id
          ) ||
          generated
        );
      };
  }


  /* =======================================================
     GENERA TUTTE
     ======================================================= */

  const mpPB4PreviousGenerateAll =
    typeof window
      .mpPromoGenerateAllCards ===
      "function"
      ? window
          .mpPromoGenerateAllCards
      : null;


  if (
    mpPB4PreviousGenerateAll
  ) {
    window.mpPromoGenerateAllCards =
      function (
        ...args
      ) {
        const result =
          mpPB4PreviousGenerateAll
            .apply(
              this,
              args
            );


        mpPromoRepairCardsV4(
          true
        );


        return result;
      };
  }


  /* =======================================================
     IMPORTANTE:
     OVR PROMO ANCHE NEL CLUB

     La V1 mandava solo le 6 stats.
     Adesso aggiungiamo promoOvr.
     ======================================================= */

  const mpPB4PreviousClubStats =
    typeof window
      .mpClubGetCardStats ===
      "function"
      ? window
          .mpClubGetCardStats
      : null;


  if (
    mpPB4PreviousClubStats
  ) {

    function mpPB4ClubStats() {
      const stats =
        mpPB4PreviousClubStats();


      const selected =
        typeof window
          .mpPromoSelectedCard ===
          "function"
          ? window
              .mpPromoSelectedCard()
          : null;


      if (!selected) {
        return stats;
      }


      return {
        ...stats,

        promoOvr:
          Math.round(
            mpPB4Number(
              selected.ovr,
              60
            )
          ),

        promoBaseOvr:
          Math.round(
            mpPB4Number(
              selected.baseOvr,
              60
            )
          ),

        promoBalanceVersion:
          4
      };
    }


    try {
      mpClubGetCardStats =
        mpPB4ClubStats;
    } catch {}


    window.mpClubGetCardStats =
      mpPB4ClubStats;
  }


  /* =======================================================
     NON RICALCOLARE L'OVR PROMO
     FACENDO LA MEDIA NEL CLUB
     ======================================================= */

  const mpPB4PreviousClubOvr =
    typeof mpClubCalculateOvr ===
      "function"
      ? mpClubCalculateOvr
      : (
          typeof window
            .mpClubCalculateOvr ===
            "function"
            ? window
                .mpClubCalculateOvr
            : null
        );


  if (
    mpPB4PreviousClubOvr
  ) {

    function mpPB4ClubOvr(
      stats
    ) {

      /*
        CARTA PROMO:
        usa l'OVR ufficiale
        salvato nella promo.
      */

      if (
        stats?.promoCard ===
          true &&
        Number.isFinite(
          Number(
            stats?.promoOvr
          )
        )
      ) {
        return Math.round(
          mpPB4Clamp(
            Number(
              stats.promoOvr
            ),
            0,
            99
          )
        );
      }


      /*
        CARTA BASE:
        tutto continua come prima.
      */

      return mpPB4PreviousClubOvr(
        stats
      );
    }


    try {
      mpClubCalculateOvr =
        mpPB4ClubOvr;
    } catch {}


    window.mpClubCalculateOvr =
      mpPB4ClubOvr;
  }


  /* =======================================================
     RISINCRONIZZA LA PROMO SE È
     ATTUALMENTE SELEZIONATA NEL CLUB
     ======================================================= */

  async function mpPromoSyncBalanceV4() {
    try {

      const selectedId =
        localStorage.getItem(
          MP_PB4_SELECTED_KEY
        ) ||
        "base";


      if (
        selectedId ===
        "base"
      ) {
        return;
      }


      if (
        typeof window
          .mpSyncMyClubProfile !==
          "function"
      ) {
        return;
      }


      if (
        typeof mpGetMyClub !==
        "function"
      ) {
        return;
      }


      const club =
        await mpGetMyClub();


      if (
        club?.club_id
      ) {
        await window
          .mpSyncMyClubProfile(
            club.club_id
          );
      }

    } catch (
      error
    ) {
      console.warn(
        "Sync Promo Balance V4:",
        error
      );
    }
  }


  /* =======================================================
     FUNZIONI GLOBALI DI TEST
     ======================================================= */

  window.mpPromoRepairCardsV4 =
    mpPromoRepairCardsV4;

  window.mpPromoSyncBalanceV4 =
    mpPromoSyncBalanceV4;


  /* =======================================================
     APPLICA AUTOMATICAMENTE
     ======================================================= */

  setTimeout(
    () => {

      mpPromoRepairCardsV4(
        true
      );


      mpPromoSyncBalanceV4();

    },
    180
  );

})();

/* =========================================================
   MATCHPULSE
   BACKUP COMPLETO + MIGRAZIONE DOMINIO V1
   ========================================================= */

(function () {
  if (window.MP_FULL_BACKUP_V1_READY) {
    return;
  }

  window.MP_FULL_BACKUP_V1_READY = true;


  /* =======================================================
     COPIA COMPLETA DI UNO STORAGE
     ======================================================= */

  function mpFullStorageSnapshot(storage) {
    const result = {};

    for (
      let index = 0;
      index < storage.length;
      index += 1
    ) {
      const key = storage.key(index);

      if (!key) {
        continue;
      }

      result[key] =
        storage.getItem(key);
    }

    return result;
  }


  function mpFullRestoreStorage(
    storage,
    data
  ) {
    storage.clear();

    Object.entries(
      data || {}
    ).forEach(
      ([key, value]) => {
        if (value === null) {
          return;
        }

        storage.setItem(
          key,
          String(value)
        );
      }
    );
  }


  /* =======================================================
     NOME FILE
     ======================================================= */

  function mpFullBackupFilename() {
    const now =
      new Date();

    const stamp =
      now
        .toISOString()
        .replaceAll(":", "-")
        .replaceAll(".", "-");

    return (
      `matchpulse-backup-completo-${stamp}.json`
    );
  }


  /* =======================================================
     SCARICA / CONDIVIDI FILE
     ======================================================= */

  async function mpFullSaveFile(
    backup
  ) {
    const text =
      JSON.stringify(
        backup,
        null,
        2
      );

    const filename =
      mpFullBackupFilename();

    const file =
      new File(
        [text],
        filename,
        {
          type:
            "application/json"
        }
      );


    /*
      Su telefono prova prima
      il foglio Condividi.

      Permette di scegliere
      "Salva su File" ecc.
    */

    const isMobile =
      /Android|iPhone|iPad|iPod/i
        .test(
          navigator.userAgent
        );


    if (
      isMobile &&
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({
        files: [file]
      })
    ) {
      try {
        await navigator.share({
          title:
            "Backup MatchPulse",

          text:
            "Backup completo MatchPulse",

          files: [
            file
          ]
        });

        return;
      } catch (
        error
      ) {
        /*
          Se l'utente chiude
          la condivisione proviamo
          comunque il download.
        */

        console.warn(
          "Condivisione backup:",
          error
        );
      }
    }


    const blob =
      new Blob(
        [text],
        {
          type:
            "application/json"
        }
      );

    const url =
      URL.createObjectURL(
        blob
      );

    const link =
      document.createElement(
        "a"
      );

    link.href =
      url;

    link.download =
      filename;

    document.body.appendChild(
      link
    );

    link.click();

    link.remove();

    setTimeout(
      () => {
        URL.revokeObjectURL(
          url
        );
      },
      2000
    );
  }


  /* =======================================================
     ESPORTA TUTTO
     ======================================================= */

  async function mpFullExportBackup() {
    try {
      const localData =
        mpFullStorageSnapshot(
          localStorage
        );

      const sessionData =
        mpFullStorageSnapshot(
          sessionStorage
        );


      const backup = {
        app:
          "MatchPulse",

        type:
          "full-origin-backup",

        version:
          1,

        exportedAt:
          new Date()
            .toISOString(),

        sourceOrigin:
          location.origin,

        sourceHost:
          location.hostname,

        localStorage:
          localData,

        sessionStorage:
          sessionData,

        stats: {
          localKeys:
            Object.keys(
              localData
            ).length,

          sessionKeys:
            Object.keys(
              sessionData
            ).length
        }
      };


      await mpFullSaveFile(
        backup
      );


      if (
        typeof toast ===
        "function"
      ) {
        toast(
          "Backup completo creato"
        );
      }

    } catch (
      error
    ) {
      console.error(
        "Backup completo:",
        error
      );


      if (
        typeof toast ===
        "function"
      ) {
        toast(
          "Errore durante il backup"
        );
      } else {
        alert(
          "Errore durante il backup"
        );
      }
    }
  }


  /* =======================================================
     IMPORTA BACKUP COMPLETO
     ======================================================= */

  async function mpFullImportBackup(
    event
  ) {
    const input =
      event?.target;

    const file =
      input?.files?.[0];

    if (!file) {
      return;
    }


    /*
      Backup del contenuto attuale.

      Se qualcosa durante
      l'importazione fallisce,
      possiamo ripristinarlo.
    */

    const previousLocal =
      mpFullStorageSnapshot(
        localStorage
      );

    const previousSession =
      mpFullStorageSnapshot(
        sessionStorage
      );


    try {
      const text =
        await file.text();

      const data =
        JSON.parse(text);


      /* ===================================================
         NUOVO BACKUP COMPLETO
         =================================================== */

      if (
        data?.app ===
          "MatchPulse" &&
        data?.type ===
          "full-origin-backup" &&
        data?.localStorage &&
        typeof data.localStorage ===
          "object"
      ) {
        const localCount =
          Object.keys(
            data.localStorage
          ).length;


        const source =
          data.sourceHost ||
          data.sourceOrigin ||
          "altra versione";


        const confirmed =
          confirm(
            "IMPORTA BACKUP COMPLETO\n\n" +
            `Origine: ${source}\n` +
            `Dati locali: ${localCount}\n\n` +
            "I dati presenti su questo dispositivo " +
            "verranno sostituiti da quelli del backup.\n\n" +
            "Continuare?"
          );


        if (!confirmed) {
          return;
        }


        try {
          mpFullRestoreStorage(
            localStorage,
            data.localStorage
          );

          mpFullRestoreStorage(
            sessionStorage,
            data.sessionStorage ||
            {}
          );

        } catch (
          restoreError
        ) {
          /*
            Qualcosa non è entrato
            nello storage.

            Ripristina i dati
            precedenti.
          */

          console.error(
            "Ripristino fallito:",
            restoreError
          );

          mpFullRestoreStorage(
            localStorage,
            previousLocal
          );

          mpFullRestoreStorage(
            sessionStorage,
            previousSession
          );

          throw restoreError;
        }


        alert(
          "Migrazione MatchPulse completata.\n\n" +
          "L'app verrà ricaricata."
        );


        location.reload();

        return;
      }


      /* ===================================================
         COMPATIBILITÀ CON IL VECCHIO BACKUP
         =================================================== */

      if (
        data?.app ===
        "MatchPulse"
      ) {
        const confirmed =
          confirm(
            "Questo è un vecchio backup MatchPulse.\n\n" +
            "Verranno importati i dati disponibili, " +
            "ma potrebbe non contenere tutte le impostazioni.\n\n" +
            "Continuare?"
          );

        if (!confirmed) {
          return;
        }


        if (
          Array.isArray(
            data.matches
          )
        ) {
          localStorage.setItem(
            "matchpulse.matches.v1",
            JSON.stringify(
              data.matches
            )
          );
        }


        if (
          data.playerProfile &&
          typeof data.playerProfile ===
            "object"
        ) {
          localStorage.setItem(
            "matchpulse_player_profile",
            JSON.stringify(
              data.playerProfile
            )
          );
        }


        if (
          Array.isArray(
            data.customAchievements
          )
        ) {
          localStorage.setItem(
            "matchpulse_custom_achievements",
            JSON.stringify(
              data.customAchievements
            )
          );
        }


        if (
          Array.isArray(
            data.preMatchGoals
          )
        ) {
          localStorage.setItem(
            "matchpulse_pre_match_goals",
            JSON.stringify(
              data.preMatchGoals
            )
          );
        }


        alert(
          "Vecchio backup importato.\n\n" +
          "MatchPulse verrà ricaricato."
        );

        location.reload();

        return;
      }


      throw new Error(
        "File MatchPulse non riconosciuto"
      );

    } catch (
      error
    ) {
      console.error(
        "Importazione backup:",
        error
      );

      alert(
        "Il file selezionato non è " +
        "un backup MatchPulse valido."
      );

    } finally {
      if (input) {
        input.value =
          "";
      }
    }
  }


  /* =======================================================
     SOSTITUISCE LE VECCHIE FUNZIONI
     ======================================================= */

  try {
    exportMatchPulseBackup =
      mpFullExportBackup;
  } catch {}


  try {
    importMatchPulseBackup =
      mpFullImportBackup;
  } catch {}


  window.exportMatchPulseBackup =
    mpFullExportBackup;

  window.importMatchPulseBackup =
    mpFullImportBackup;


  /* =======================================================
     NUOVO PROFILO / BACKUP HUB
     ======================================================= */

  function mpFullOpenProfileHub() {
    const profile =
      typeof getPlayerProfile ===
        "function"
        ? getPlayerProfile()
        : {};


    const old =
      document.querySelector(
        ".profile-hub-overlay"
      );

    if (old) {
      old.remove();
    }


    document.body
      .insertAdjacentHTML(
        "beforeend",
        `
          <div
            class="profile-hub-overlay"
            onclick="
              closeProfileHub(event)
            "
          >
            <div
              class="profile-hub-panel"
              onclick="
                event.stopPropagation()
              "
            >

              <div class="profile-hub-head">

                <div class="profile-hub-avatar">
                  <img
                    src="${escapeHtml(
                      profile.photo ||
                      "profile.jpg"
                    )}"
                    alt="Foto profilo"
                  >
                </div>

                <div>
                  <h3>
                    ${escapeHtml(
                      profile.name ||
                      "PLAYER"
                    )}
                  </h3>

                  <span>
                    ${escapeHtml(
                      profile.role ||
                      "PLAYER"
                    )}
                    ·
                    #${escapeHtml(
                      profile.shirtNumber ||
                      "10"
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onclick="
                    closeProfileHub()
                  "
                >
                  ×
                </button>

              </div>


              <div class="profile-hub-tags">

                <span>
                  🦶
                  ${escapeHtml(
                    profile.foot ||
                    "Destro"
                  )}
                </span>

                <span>
                  🎮
                  ${escapeHtml(
                    profile.playStyle ||
                    "Equilibrato"
                  )}
                </span>

                ${
                  profile.team
                    ? `
                      <span>
                        🛡️
                        ${escapeHtml(
                          profile.team
                        )}
                      </span>
                    `
                    : ""
                }

              </div>


              <div class="profile-hub-actions">

                <button
                  type="button"
                  onclick="
                    closeProfileHub();
                    renderProfileSetup(true);
                  "
                >
                  👤 Modifica profilo
                </button>


                <button
                  type="button"
                  onclick="
                    exportMatchPulseBackup()
                  "
                >
                  💾 Esporta backup completo
                </button>


                <button
                  type="button"
                  onclick="
                    document
                      .getElementById(
                        'backupImportInputHub'
                      )
                      .click()
                  "
                >
                  📂 Importa backup completo
                </button>


                <input
                  id="backupImportInputHub"
                  type="file"

                  accept="
                    .json,
                    application/json
                  "

                  hidden

                  onchange="
                    importMatchPulseBackup(event)
                  "
                >

              </div>


              <p class="profile-hub-note">
                Backup completo:
                profilo, foto, partite,
                carta, PlayStyle, promo,
                preferenze e identità Club.
                <br><br>
                Origine attuale:
                ${escapeHtml(
                  location.hostname
                )}
              </p>

            </div>
          </div>
        `
      );
  }


  try {
    openProfileHub =
      mpFullOpenProfileHub;
  } catch {}


  window.openProfileHub =
    mpFullOpenProfileHub;

})();

/* =========================================================
   MATCHPULSE
   PROMO VISUAL V3
   LAYOUT UNIFICATO BASATO SULLA CARTA BASE
   ========================================================= */

(function () {
  if (window.MP_PROMO_VISUAL_V3_READY) {
    return;
  }

  window.MP_PROMO_VISUAL_V3_READY = true;


  const MP_V3_STATS = [
    "pac",
    "sho",
    "pas",
    "dri",
    "def",
    "phy"
  ];


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpV3Number(
    value,
    fallback = 0
  ) {
    const number =
      Number(
        String(
          value ?? ""
        ).replace(",", ".")
      );

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpV3Clamp(
    value,
    min,
    max
  ) {
    return Math.max(
      min,
      Math.min(
        max,
        mpV3Number(
          value,
          min
        )
      )
    );
  }


  function mpV3Escape(value) {
    if (
      typeof escapeHtml ===
      "function"
    ) {
      return escapeHtml(value);
    }

    return String(
      value ?? ""
    )
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll(
        "'",
        "&#039;"
      );
  }


  function mpV3Object(value) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return value;
    }

    try {
      const parsed =
        JSON.parse(
          value || "{}"
        );

      return (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      )
        ? parsed
        : {};

    } catch {
      return {};
    }
  }


  function mpV3SafeClass(value) {
    return String(
      value || "promo"
    )
      .trim()
      .toLowerCase()
      .replace(
        /[^a-z0-9_-]/g,
        "-"
      );
  }


  function mpV3Initials(name) {
    const words =
      String(
        name || "MP"
      )
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!words.length) {
      return "MP";
    }

    if (words.length === 1) {
      return words[0]
        .slice(0, 2)
        .toUpperCase();
    }

    return (
      words[0][0] +
      words[
        words.length - 1
      ][0]
    ).toUpperCase();
  }


  function mpV3OfficialOvr(card) {
    return Math.round(
      mpV3Clamp(
        card?.promoDisplayedOvr ??
        card?.promoOvr ??
        card?.ovr ??
        60,
        1,
        99
      )
    );
  }


  function mpV3BaseOvr(card) {
    return Math.round(
      mpV3Clamp(
        card?.promoBaseOvr ??
        card?.baseOvr ??
        60,
        1,
        99
      )
    );
  }


  function mpV3GetCards() {
    if (
      typeof window
        .mpPromoGetCards ===
      "function"
    ) {
      try {
        return (
          window
            .mpPromoGetCards() ||
          []
        );
      } catch {
        return [];
      }
    }

    try {
      return JSON.parse(
        localStorage.getItem(
          "matchpulse_promo_cards_v1"
        ) || "[]"
      );
    } catch {
      return [];
    }
  }


  /* =======================================================
     PLAYSTYLE
     ======================================================= */

  function mpV3PlayStyle(id) {
    if (
      typeof MP_PLAYSTYLES ===
        "undefined" ||
      !Array.isArray(
        MP_PLAYSTYLES
      )
    ) {
      return null;
    }

    return (
      MP_PLAYSTYLES.find(
        item =>
          item.id === id
      ) ||
      null
    );
  }


  function mpV3PlusIcons(ids) {
  return (ids || [])
    .map(id => {
      const ps =
        mpV3PlayStyle(id);

      if (!ps) {
        return "";
      }

      const safeId =
        String(id)
          .replace(
            /[^a-z0-9_-]/gi,
            "-"
          );

      return `
        <span
          class="
            mp-promo-v3-plus-slot
            mp-promo-v3-plus-${safeId}
          "
        >
          <img
            src="${mpV3Escape(
              ps.plusIcon
            )}"
            alt="${mpV3Escape(
              ps.name
            )}+"
            title="${mpV3Escape(
              ps.name
            )}+"
          >
        </span>
      `;
    })
    .join("");
}


  function mpV3PlayStyleItem(
    id,
    type
  ) {
    const ps =
      mpV3PlayStyle(id);

    if (!ps) {
      return "";
    }

    const plus =
      type === "plus";

    return `
      <div class="
        mp-pv3-ps-item
        ${plus
          ? "is-plus"
          : "is-normal"}
      ">

        <img
          src="${mpV3Escape(
            plus
              ? ps.plusIcon
              : ps.normalIcon
          )}"
          alt="${mpV3Escape(
            ps.name
          )}"
        >

        <div>
          <strong>
            ${mpV3Escape(
              ps.name
            )}
          </strong>

          <span>
            ${plus
              ? "PLAYSTYLE+"
              : "PLAYSTYLE"}
          </span>
        </div>

      </div>
    `;
  }


  /* =======================================================
     STELLE
     ======================================================= */

  function mpV3Stars(value) {
    const amount =
      Math.round(
        mpV3Clamp(
          value,
          1,
          5
        )
      );

    return `
      <span
        class="mp-promo-v3-stars"
        aria-label="${amount} stelle"
      >
        ${"★".repeat(amount)}

        <i>
          ${"★".repeat(
            5 - amount
          )}
        </i>
      </span>
    `;
  }


  /* =======================================================
     FOTO LOCALE PROMO
     ======================================================= */

  function mpV3LocalPhoto(card) {
    try {
      const library =
        JSON.parse(
          localStorage.getItem(
            "matchpulse_promo_photos_v1"
          ) || "{}"
        );

      if (
        card?.photoRef &&
        library[
          card.photoRef
        ]
      ) {
        return library[
          card.photoRef
        ];
      }

    } catch {}


    if (card?.photo) {
      return card.photo;
    }


    const profile =
      typeof getPlayerProfile ===
        "function"
        ? getPlayerProfile()
        : {};

    return (
      profile.photo ||
      "profile.jpg"
    );
  }


  /* =======================================================
     FOTO MEMBRO CLUB
     ======================================================= */

  function mpV3MemberPhoto(member) {
    if (
      typeof window
        .mpV3PublicAvatarUrl ===
      "function"
    ) {
      try {
        const url =
          window
            .mpV3PublicAvatarUrl(
              member
            );

        if (url) {
          return url;
        }
      } catch {}
    }


    if (
      typeof window
        .mpClubAvatarPublicUrl ===
      "function"
    ) {
      try {
        const url =
          window
            .mpClubAvatarPublicUrl(
              member
            );

        if (url) {
          return url;
        }
      } catch {}
    }


    const path =
      String(
        member?.avatar_path ||
        ""
      );

    if (
      path &&
      typeof matchpulseSupabase !==
        "undefined" &&
      matchpulseSupabase
    ) {
      try {
        const result =
          matchpulseSupabase
            .storage
            .from(
              "matchpulse-avatars"
            )
            .getPublicUrl(
              path
            );

        return (
          result?.data?.publicUrl ||
          ""
        );
      } catch {}
    }

    return "";
  }


  /* =======================================================
     RENDERER UNICO

     preview = collezione
     club    = carta Club
     detail  = carta aperta

     La geometria rimane IDENTICA.
     Cambia soltanto la scala.
     ======================================================= */

  function mpPromoV3Card(
    card,
    mode = "preview"
  ) {
    const promoClass =
      mpV3SafeClass(
        card?.promoId
      );

    const photo =
      card?.photo ||
      mpV3LocalPhoto(card);

    const ovr =
      mpV3OfficialOvr(card);

    const role =
      card?.role ||
      "CC";

    const shortName =
      card?.shortName ||
      card?.promoName ||
      "PROMO";

    const shirt =
      card?.shirtNumber ||
      "10";

    const foot =
      card?.preferredFoot ||
      card?.foot ||
      "Destro";

    const style =
      card?.playStyle ||
      "Equilibrato";

    const weakFoot =
      mpV3Clamp(
        card?.weakFoot ?? 3,
        1,
        5
      );

    const skillMoves =
      mpV3Clamp(
        card?.skillMoves ?? 3,
        1,
        5
      );


    return `
      <div
        class="
          mp-promo-v3-card
          mp-promo-v3-${mode}
          mp-promo-v3-theme-${promoClass}
        "

        data-promo-v3-card="${mpV3Escape(
          card?.id || ""
        )}"

        style="
          --mp-v3-photo-x:
            ${mpV3Number(
              card?.photoX,
              50
            )}%;

          --mp-v3-photo-y:
            ${mpV3Number(
              card?.photoY,
              8
            )}%;

          --mp-v3-photo-zoom:
            ${mpV3Number(
              card?.photoZoom,
              1.02
            )};
        "
      >

        <img
          class="mp-promo-v3-template"
          src="${mpV3Escape(
            card?.template || ""
          )}"
          alt="${mpV3Escape(
            card?.promoName ||
            "Carta promo"
          )}"
        >


        <!-- OVERALL -->

        <div class="mp-promo-v3-rating">
  <strong>
    ${ovr}
  </strong>

  <span>
    ${mpV3Escape(
      role
    )}
  </span>
</div>


        <!-- INFO LATERALI -->

        <div class="mp-promo-v3-side">

          <div>
            <span>
              MAGLIA
            </span>

            <strong>
              #${mpV3Escape(
                shirt
              )}
            </strong>
          </div>


          <div>
            <span>
              PIEDE
            </span>

            <strong>
              ${mpV3Escape(
                String(
                  foot
                ).toUpperCase()
              )}
            </strong>
          </div>


          <div>
            <span>
              STILE
            </span>

            <strong
              title="${mpV3Escape(
                style
              )}"
            >
              ${mpV3Escape(
                String(
                  style
                ).toUpperCase()
              )}
            </strong>
          </div>

        </div>


        <!-- PLAYSTYLE+ -->

        <div class="mp-promo-v3-plus">
          ${mpV3PlusIcons(
            card?.plusPlayStyles
          )}
        </div>


        <!-- FOTO -->

        <div class="mp-promo-v3-photo">
          ${
            photo
              ? `
                <img
                  src="${mpV3Escape(
                    photo
                  )}"
                  alt="${mpV3Escape(
                    card?.playerName ||
                    "PLAYER"
                  )}"
                >
              `
              : `
                <div class="
                  mp-promo-v3-initials
                ">
                  ${mpV3Escape(
                    mpV3Initials(
                      card?.playerName
                    )
                  )}
                </div>
              `
          }
        </div>


        <!-- NOME -->

        <div class="mp-promo-v3-name">
          ${mpV3Escape(
            card?.playerName ||
            "PLAYER"
          )}
        </div>


        <!-- STATISTICHE -->

        <div class="mp-promo-v3-stats">

          ${MP_V3_STATS
            .map(stat => `
              <div>
                <strong>
                  ${Math.round(
                    mpV3Number(
                      card?.stats?.[
                        stat
                      ],
                      60
                    )
                  )}
                </strong>

                <span>
                  ${stat.toUpperCase()}
                </span>
              </div>
            `)
            .join("")}

        </div>


        <!-- STELLE -->

        <div class="mp-promo-v3-abilities">

          <div>
            <span>
              PIEDE DEBOLE
            </span>

            ${mpV3Stars(
              weakFoot
            )}
          </div>


          <div>
            <span>
              MOSSE
            </span>

            ${mpV3Stars(
              skillMoves
            )}
          </div>

        </div>

      </div>
    `;
  }


  window.mpPromoV3Card =
    mpPromoV3Card;


  /* =======================================================
     DETTAGLIO CARTA
     ======================================================= */

  function mpClosePromoCardDetailV3() {
    document
      .getElementById(
        "mpPromoDetailV3"
      )
      ?.remove();

    document
      .getElementById(
        "mpPromoDetailV2"
      )
      ?.remove();

    document.body.classList.remove(
      "mp-promo-v2-modal-open"
    );

    document.body.classList.remove(
      "mp-promo-v3-modal-open"
    );
  }


  function mpOpenPromoCardDetailV3(
    cardId
  ) {
    const card =
      mpV3GetCards()
        .find(
          item =>
            item.id === cardId
        );

    if (!card) {
      return;
    }

    mpClosePromoCardDetailV3();


    const overlay =
      document.createElement(
        "div"
      );

    overlay.id =
      "mpPromoDetailV3";

    overlay.className =
      "mp-promo-v3-detail-backdrop";


    overlay.addEventListener(
      "click",
      event => {
        if (
          event.target ===
          overlay
        ) {
          mpClosePromoCardDetailV3();
        }
      }
    );


    const weakFoot =
      Math.round(
        mpV3Clamp(
          card.weakFoot ?? 3,
          1,
          5
        )
      );

    const skillMoves =
      Math.round(
        mpV3Clamp(
          card.skillMoves ?? 3,
          1,
          5
        )
      );


    overlay.innerHTML = `
      <section
        class="mp-promo-v3-detail-modal"
      >

        <button
          type="button"
          class="mp-promo-v3-detail-close"
          onclick="
            mpClosePromoCardDetailV3()
          "
        >
          ×
        </button>


        <div
          class="mp-promo-v3-detail-head"
        >

          <div
            class="mp-promo-v3-detail-card"
          >
            ${mpPromoV3Card(
              card,
              "detail"
            )}
          </div>


          <div
            class="mp-promo-v3-detail-info"
          >

            <span>
              ${mpV3Escape(
                card.shortName ||
                card.promoName
              )}
            </span>

            <h2>
              ${mpV3Escape(
                card.playerName ||
                "PLAYER"
              )}
            </h2>

            <p>
              ${mpV3Escape(
                card.promoName ||
                "Carta promo"
              )}
              ·
              ${mpV3Escape(
                card.role ||
                "CC"
              )}
              ·
              ${mpV3OfficialOvr(
                card
              )}
              OVR
            </p>


            <div
              class="
                mp-promo-v3-detail-abilities
              "
            >

              <div>
                <span>
                  Piede debole
                </span>

                <strong>
                  ${mpV3Stars(
                    weakFoot
                  )}
                  ${weakFoot}/5
                </strong>
              </div>


              <div>
                <span>
                  Mosse abilità
                </span>

                <strong>
                  ${mpV3Stars(
                    skillMoves
                  )}
                  ${skillMoves}/5
                </strong>
              </div>

            </div>

          </div>

        </div>


        <section
          class="mp-promo-v3-ps-section"
        >

          <div
            class="mp-promo-v3-ps-group"
          >

            <header>
              <span>
                PLAYSTYLE NORMALI
              </span>

              <strong>
                ${
                  card
                    .normalPlayStyles
                    ?.length || 0
                }
              </strong>
            </header>


            <div
              class="mp-promo-v3-ps-grid"
            >
              ${
                card
                  .normalPlayStyles
                  ?.length

                  ? card
                      .normalPlayStyles
                      .map(
                        id =>
                          mpV3PlayStyleItem(
                            id,
                            "normal"
                          )
                      )
                      .join("")

                  : `
                    <p>
                      Nessun PlayStyle normale.
                    </p>
                  `
              }
            </div>

          </div>


          <div
            class="mp-promo-v3-ps-group"
          >

            <header>
              <span>
                PLAYSTYLE+
              </span>

              <strong>
                ${
                  card
                    .plusPlayStyles
                    ?.length || 0
                }
              </strong>
            </header>


            <div
              class="mp-promo-v3-ps-grid"
            >
              ${
                card
                  .plusPlayStyles
                  ?.length

                  ? card
                      .plusPlayStyles
                      .map(
                        id =>
                          mpV3PlayStyleItem(
                            id,
                            "plus"
                          )
                      )
                      .join("")

                  : `
                    <p>
                      Nessun PlayStyle+.
                    </p>
                  `
              }
            </div>

          </div>

        </section>

      </section>
    `;


    document.body.appendChild(
      overlay
    );

    document.body.classList.add(
      "mp-promo-v3-modal-open"
    );
  }


  window.mpOpenPromoCardDetailV3 =
    mpOpenPromoCardDetailV3;

  window.mpClosePromoCardDetailV3 =
    mpClosePromoCardDetailV3;


  /*
    Compatibilità con eventuali
    pulsanti creati dal V2.
  */

  window.mpOpenPromoCardDetailV2 =
    mpOpenPromoCardDetailV3;

  window.mpClosePromoCardDetailV2 =
    mpClosePromoCardDetailV3;


  /* =======================================================
     COLLEZIONE PROMO
     ======================================================= */

  function mpV3PatchCollection() {
    const cards =
      mpV3GetCards();

    if (!cards.length) {
      return;
    }


    document
      .querySelectorAll(
        ".mp-promo-collection-item"
      )
      .forEach(item => {

        let target =
          item.querySelector(
            ".mp-promo-v2-open-button"
          );

        if (!target) {
          target =
            item.querySelector(
              `
                .mp-promo-card-canvas[
                  data-promo-card
                ]
              `
            );
        }

        if (!target) {
          return;
        }


        let cardId = "";


        if (
          target.classList.contains(
            "mp-promo-v2-open-button"
          )
        ) {
          const oldV2 =
            target.querySelector(
              "[data-promo-v2-card]"
            );

          cardId =
            oldV2?.dataset
              ?.promoV2Card ||
            "";
        } else {
          cardId =
            target.dataset
              ?.promoCard ||
            "";
        }


        const card =
          cards.find(
            candidate =>
              candidate.id ===
              cardId
          );


        if (!card) {
          return;
        }


        const button =
          document.createElement(
            "button"
          );

        button.type =
          "button";

        button.className =
          "mp-promo-v3-open-button";

        button.setAttribute(
          "aria-label",
          `Apri ${
            card.promoName
          }`
        );


        button.innerHTML =
          mpPromoV3Card(
            card,
            "preview"
          );


        button.addEventListener(
          "click",
          () => {
            mpOpenPromoCardDetailV3(
              card.id
            );
          }
        );


        target.replaceWith(
          button
        );


        /*
          Anche la scritta:
          BASE → PROMO OVR
          deve usare l'OVR ufficiale V4.
        */

        const infoOvr =
          item.querySelector(
            ".mp-promo-card-info strong"
          );

        if (infoOvr) {
          infoOvr.textContent =
            `${mpV3BaseOvr(
              card
            )} → ${mpV3OfficialOvr(
              card
            )} OVR`;
        }
      });
  }


  window.mpV3PatchCollection =
    mpV3PatchCollection;


  /* =======================================================
     DATI PROMO DAL CLUB
     ======================================================= */

  function mpV3ClubCardData(member) {
    const stats =
      mpV3Object(
        member?.card_stats
      );

    const playstyles =
      mpV3Object(
        member?.playstyles
      );


    const plusPlayStyles =
      Object.keys(playstyles)
        .filter(
          id =>
            playstyles[id] ===
            "plus"
        )
        .slice(
          0,
          Math.max(
            1,
            mpV3Number(
              stats
                .promoPlusCount,
              5
            )
          )
        );


    const normalPlayStyles =
      Object.keys(playstyles)
        .filter(
          id =>
            playstyles[id] ===
            "normal"
        );


    return {
      id:
        member?.user_id ||
        "",

      promoId:
        stats.promoId ||
        "promo",

      promoName:
        stats.promoName ||
        "Carta promo",

      shortName:
        stats.promoShortName ||
        stats.promoName ||
        "PROMO",

      template:
        stats.promoTemplate ||
        "",

      playerName:
        member?.player_name ||
        "PLAYER",

      role:
        member?.role ||
        "CC",

      ovr:
        stats.promoOvr ??
        stats.promoDisplayedOvr ??
        member?.ovr ??
        60,

      promoOvr:
        stats.promoOvr ??
        stats.promoDisplayedOvr,

      stats: {
        pac:
          stats.pac ?? 60,

        sho:
          stats.sho ?? 60,

        pas:
          stats.pas ?? 60,

        dri:
          stats.dri ?? 60,

        def:
          stats.def ?? 60,

        phy:
          stats.phy ?? 60
      },

      shirtNumber:
        member?.shirt_number ||
        "10",

      preferredFoot:
        member?.preferred_foot ||
        "Destro",

      playStyle:
        member?.profile_style ||
        "Equilibrato",

      weakFoot:
        member?.weak_foot ??
        3,

      skillMoves:
        member?.skill_moves ??
        3,

      normalPlayStyles,

      plusPlayStyles,

      photo:
        mpV3MemberPhoto(
          member
        ),

      photoX:
        stats.promoPhotoX ??
        member?.photo_x ??
        50,

      photoY:
        stats.promoPhotoY ??
        member?.photo_y ??
        8,

      photoZoom:
        stats.promoPhotoZoom ??
        member?.photo_zoom ??
        1.02
    };
  }


  /* =======================================================
     CARTA CLUB
     ======================================================= */

  const mpV3PreviousClubCard =
    typeof window
      .mpClubMemberCard ===
    "function"
      ? window
          .mpClubMemberCard
      : null;


  function mpV3ClubMemberCard(
    member,
    ownerId
  ) {
    const stats =
      mpV3Object(
        member?.card_stats
      );


    /*
      CARTA BASE:
      non toccarla.
    */

    if (
      !stats.promoCard ||
      !stats.promoTemplate
    ) {
      return mpV3PreviousClubCard
        ? mpV3PreviousClubCard(
            member,
            ownerId
          )
        : "";
    }


    const card =
      mpV3ClubCardData(
        member
      );


    const isFounder =
      member.user_id ===
      ownerId;


    const canKick =
      typeof MP_CLUB_CURRENT !==
        "undefined" &&
      MP_CLUB_CURRENT
        ?.is_owner === true &&
      !isFounder &&
      typeof window
        .mpKickClubMember ===
      "function";


    return `
      <article
        class="mp-club-promo-v3"

        tabindex="0"
        role="button"

        onclick="
          mpOpenClubMember(
            '${mpV3Escape(
              member.user_id
            )}'
          )
        "

        onkeydown="
          if (
            event.key === 'Enter' ||
            event.key === ' '
          ) {
            event.preventDefault();

            mpOpenClubMember(
              '${mpV3Escape(
                member.user_id
              )}'
            );
          }
        "
      >

        <div
          class="
            mp-club-promo-v3-tools
          "
        >

          ${
            isFounder
              ? `
                <span>
                  FONDATORE
                </span>
              `
              : ""
          }


          ${
            canKick
              ? `
                <button
                  type="button"

                  onclick="
                    event.preventDefault();
                    event.stopPropagation();

                    mpKickClubMember(
                      '${mpV3Escape(
                        member.user_id
                      )}'
                    );
                  "
                >
                  ×
                </button>
              `
              : ""
          }

        </div>


        ${mpPromoV3Card(
          card,
          "club"
        )}


        <footer>
          <span>
            ${mpV3Escape(
              card.shortName
            )}
          </span>

          <strong>
            APRI PROFILO
          </strong>
        </footer>

      </article>
    `;
  }


  if (
    typeof mpV3PreviousClubCard ===
    "function"
  ) {
    try {
      mpClubMemberCard =
        mpV3ClubMemberCard;
    } catch {}

    window.mpClubMemberCard =
      mpV3ClubMemberCard;
  }


  /* =======================================================
     CARTA PROMO NEL PROFILO CLUB APERTO
     ======================================================= */

  function mpV3PatchOpenClubMember(
    member
  ) {
    const stats =
      mpV3Object(
        member?.card_stats
      );

    if (
      !stats.promoCard ||
      !stats.promoTemplate
    ) {
      return;
    }


    const modal =
      document.getElementById(
        "mpClubMemberModal"
      );

    if (!modal) {
      return;
    }


    const oldCard =
      modal.querySelector(
        ".mp-club-profile-card"
      );

    if (!oldCard) {
      return;
    }


    const card =
      mpV3ClubCardData(
        member
      );


    oldCard.className =
      `
        mp-club-profile-card
        mp-club-profile-card-promo-v3
      `;


    oldCard.innerHTML =
      mpPromoV3Card(
        card,
        "detail"
      );


    const kicker =
      modal.querySelector(
        ".mp-club-profile-title span"
      );

    if (kicker) {
      kicker.textContent =
        String(
          card.promoName ||
          "PROMO"
        ).toUpperCase();
    }
  }


  const mpV3PreviousOpenMember =
    typeof window
      .mpOpenClubMember ===
    "function"
      ? window
          .mpOpenClubMember
      : null;


  if (mpV3PreviousOpenMember) {
    function mpV3OpenClubMember(
      userId
    ) {
      const result =
        mpV3PreviousOpenMember(
          userId
        );


      const patch = () => {
        const members =
          typeof MP_CLUB_MEMBERS_CACHE !==
            "undefined"
            ? MP_CLUB_MEMBERS_CACHE
            : (
                window
                  .MP_CLUB_MEMBERS_CACHE ||
                []
              );


        const member =
          members.find(
            item =>
              item.user_id ===
              userId
          );


        if (member) {
          mpV3PatchOpenClubMember(
            member
          );
        }
      };


      requestAnimationFrame(
        () => {
          setTimeout(
            patch,
            20
          );
        }
      );


      /*
        Secondo passaggio perché
        alcune vecchie patch Club
        lavorano con setTimeout.
      */

      setTimeout(
        patch,
        140
      );


      return result;
    }


    try {
      mpOpenClubMember =
        mpV3OpenClubMember;
    } catch {}


    window.mpOpenClubMember =
      mpV3OpenClubMember;
  }


  /* =======================================================
     OBSERVER COLLEZIONE
     ======================================================= */

  if (
    typeof app !==
      "undefined" &&
    app
  ) {
    const observer =
      new MutationObserver(
        () => {
          requestAnimationFrame(
            mpV3PatchCollection
          );
        }
      );


    observer.observe(
      app,
      {
        childList: true,
        subtree: true
      }
    );
  }


  requestAnimationFrame(
    mpV3PatchCollection
  );

})();

/* =========================================================
   MATCHPULSE
   NORMALIZZAZIONE AUTOMATICA ICONE PLAYSTYLE V1
   RIMUOVE IL PADDING TRASPARENTE DEI PNG
   ========================================================= */

(function () {
  if (
    window.MP_PS_ICON_NORMALIZER_V1_READY
  ) {
    return;
  }

  window.MP_PS_ICON_NORMALIZER_V1_READY =
    true;


  const cache =
    new Map();


  /* =======================================================
     RITAGLIA IL TRASPARENTE E CREA
     UN PNG QUADRATO NORMALIZZATO
     ======================================================= */

  function mpNormalizePsIcon(
    sourceUrl
  ) {
    if (
      cache.has(
        sourceUrl
      )
    ) {
      return Promise.resolve(
        cache.get(
          sourceUrl
        )
      );
    }


    return new Promise(
      resolve => {

        const image =
          new Image();


        image.onload =
          function () {

            try {
              const width =
                image.naturalWidth;

              const height =
                image.naturalHeight;


              if (
                !width ||
                !height
              ) {
                resolve(
                  sourceUrl
                );

                return;
              }


              const canvas =
                document.createElement(
                  "canvas"
                );

              canvas.width =
                width;

              canvas.height =
                height;


              const ctx =
                canvas.getContext(
                  "2d",
                  {
                    willReadFrequently:
                      true
                  }
                );


              ctx.drawImage(
                image,
                0,
                0
              );


              const pixels =
                ctx.getImageData(
                  0,
                  0,
                  width,
                  height
                );


              let minX =
                width;

              let minY =
                height;

              let maxX =
                -1;

              let maxY =
                -1;


              /*
                Cerchiamo solamente
                i pixel realmente visibili.
              */

              for (
                let y = 0;
                y < height;
                y += 1
              ) {
                for (
                  let x = 0;
                  x < width;
                  x += 1
                ) {
                  const alpha =
                    pixels.data[
                      (
                        y * width +
                        x
                      ) * 4 +
                      3
                    ];


                  /*
                    Ignoriamo gli aloni
                    quasi completamente
                    trasparenti.
                  */

                  if (
                    alpha > 18
                  ) {
                    if (
                      x < minX
                    ) {
                      minX = x;
                    }

                    if (
                      x > maxX
                    ) {
                      maxX = x;
                    }

                    if (
                      y < minY
                    ) {
                      minY = y;
                    }

                    if (
                      y > maxY
                    ) {
                      maxY = y;
                    }
                  }
                }
              }


              if (
                maxX < minX ||
                maxY < minY
              ) {
                cache.set(
                  sourceUrl,
                  sourceUrl
                );

                resolve(
                  sourceUrl
                );

                return;
              }


              const cropWidth =
                maxX -
                minX +
                1;

              const cropHeight =
                maxY -
                minY +
                1;


              /*
                Tutte le icone finali
                vengono ricostruite
                dentro un canvas
                256 × 256 identico.
              */

              const size =
                256;

              const contentSize =
                224;


              const output =
                document.createElement(
                  "canvas"
                );

              output.width =
                size;

              output.height =
                size;


              const outputCtx =
                output.getContext(
                  "2d"
                );


              const scale =
                Math.min(
                  contentSize /
                    cropWidth,

                  contentSize /
                    cropHeight
                );


              const drawWidth =
                cropWidth *
                scale;

              const drawHeight =
                cropHeight *
                scale;


              const drawX =
                (
                  size -
                  drawWidth
                ) / 2;

              const drawY =
                (
                  size -
                  drawHeight
                ) / 2;


              outputCtx.drawImage(
                image,

                minX,
                minY,
                cropWidth,
                cropHeight,

                drawX,
                drawY,
                drawWidth,
                drawHeight
              );


              const normalized =
                output.toDataURL(
                  "image/png"
                );


              cache.set(
                sourceUrl,
                normalized
              );


              resolve(
                normalized
              );

            } catch (
              error
            ) {
              console.warn(
                "Normalizzazione PlayStyle:",
                error
              );

              cache.set(
                sourceUrl,
                sourceUrl
              );

              resolve(
                sourceUrl
              );
            }
          };


        image.onerror =
          function () {
            resolve(
              sourceUrl
            );
          };


        image.src =
          sourceUrl;
      }
    );
  }


  /* =======================================================
     NORMALIZZA UNA SINGOLA IMG
     ======================================================= */

  async function mpNormalizePsImg(
    img
  ) {
    if (
      !img ||
      img.dataset
        .mpPsNormalized ===
        "true"
    ) {
      return;
    }


    const source =
      img.getAttribute(
        "src"
      );


    if (!source) {
      return;
    }


    /*
      La blocchiamo subito
      per evitare lavorazioni doppie.
    */

    img.dataset
      .mpPsNormalized =
      "true";


    const normalized =
      await mpNormalizePsIcon(
        source
      );


    img.src =
      normalized;
  }


  /* =======================================================
     NORMALIZZA TUTTE LE ICONE VISIBILI
     ======================================================= */

  function mpNormalizeVisiblePsIcons() {
    document
      .querySelectorAll(
        `
          .mp-promo-v3-plus-slot img,
          .mp-pv3-ps-item img
        `
      )
      .forEach(
        img => {
          mpNormalizePsImg(
            img
          );
        }
      );
  }


  window.mpNormalizeVisiblePsIcons =
    mpNormalizeVisiblePsIcons;


  /* =======================================================
     OSSERVA LE CARTE CREATE DOPO
     ======================================================= */

  const observer =
    new MutationObserver(
      () => {
        requestAnimationFrame(
          mpNormalizeVisiblePsIcons
        );
      }
    );


  observer.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );


  requestAnimationFrame(
    mpNormalizeVisiblePsIcons
  );

})();

/* =========================================================
   MATCHPULSE
   CLUB BASE CARD = HOME CARD V1
   CARTA BASE IDENTICA ALLA HOME ANCHE NEL PROFILO APERTO
   ========================================================= */

(function () {
  if (
    window.MP_CLUB_BASE_HOME_CARD_V1_READY
  ) {
    return;
  }

  window.MP_CLUB_BASE_HOME_CARD_V1_READY =
    true;


  const mpBaseHomePreviousOpenMember =
    typeof window.mpOpenClubMember ===
      "function"
      ? window.mpOpenClubMember
      : null;


  if (!mpBaseHomePreviousOpenMember) {
    return;
  }


  function mpBaseHomeObject(value) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return value;
    }

    try {
      const parsed =
        JSON.parse(
          value || "{}"
        );

      return (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      )
        ? parsed
        : {};

    } catch {
      return {};
    }
  }


  function mpBaseHomePatchModal(
    userId
  ) {
    const members =
      typeof MP_CLUB_MEMBERS_CACHE !==
        "undefined"
        ? MP_CLUB_MEMBERS_CACHE
        : (
            window
              .MP_CLUB_MEMBERS_CACHE ||
            []
          );


    const member =
      members.find(
        item =>
          item.user_id ===
          userId
      );


    if (!member) {
      return;
    }


    const stats =
      mpBaseHomeObject(
        member.card_stats
      );


    /*
      PROMO:
      NON TOCCARE.

      OTW, TOTY, TOTS ecc.
      continuano ad essere gestite
      dal Promo Visual V3.
    */

    if (
      stats.promoCard === true &&
      stats.promoTemplate
    ) {
      return;
    }


    const modal =
      document.getElementById(
        "mpClubMemberModal"
      );


    if (!modal) {
      return;
    }


    const oldCard =
      modal.querySelector(
        ".mp-club-profile-card"
      );


    if (!oldCard) {
      return;
    }


    if (
      typeof window
        .mpClubMemberCard !==
      "function"
    ) {
      return;
    }


    /*
      Usiamo DIRETTAMENTE lo stesso
      renderer della carta presente
      nella rosa Club.

      La base quindi non viene
      ricostruita in un secondo modo.
    */

    const html =
      window.mpClubMemberCard(
        member,
        MP_CLUB_CURRENT?.owner_id ||
        ""
      );


    const temporary =
      document.createElement(
        "div"
      );


    temporary.innerHTML =
      html;


    const homeWrap =
      temporary.querySelector(
        ".mp-club-fifa-wrap"
      );


    if (!homeWrap) {
      return;
    }


    /*
      Nel profilo aperto non servono:
      - pulsante APRI PROFILO
      - badge rimozione
      - statistiche carriera aggiuntive
    */

    homeWrap
      .querySelector(
        ".mp-club-fifa-open"
      )
      ?.remove();


    homeWrap
      .querySelector(
        ".mp-club-fifa-kick"
      )
      ?.remove();


    homeWrap
      .querySelector(
        ".mp-club-fifa-career"
      )
      ?.remove();


    /*
      La carta nel modal non deve
      essere cliccabile a sua volta.
    */

    const card =
      homeWrap.querySelector(
        ".player-card"
      );


    if (card) {
      card.removeAttribute(
        "onclick"
      );

      card.removeAttribute(
        "onkeydown"
      );

      card.removeAttribute(
        "tabindex"
      );

      card.removeAttribute(
        "role"
      );
    }


    /*
      Spegniamo definitivamente
      la vecchia carta marrone.
    */

    oldCard.className =
      `
        mp-club-profile-card
        mp-club-profile-card-base-home
      `;


    oldCard.innerHTML =
      homeWrap.outerHTML;
  }


  function mpBaseHomeOpenMember(
    userId
  ) {
    const result =
      mpBaseHomePreviousOpenMember(
        userId
      );


    /*
      Il vecchio sistema Club e le
      patch Promo lavorano anche
      tramite requestAnimationFrame /
      setTimeout.

      Facciamo il nostro intervento
      per ultimo.
    */

    requestAnimationFrame(
      () => {
        setTimeout(
          () => {
            mpBaseHomePatchModal(
              userId
            );
          },
          80
        );
      }
    );


    setTimeout(
      () => {
        mpBaseHomePatchModal(
          userId
        );
      },
      220
    );


    return result;
  }


  try {
    mpOpenClubMember =
      mpBaseHomeOpenMember;
  } catch {}


  window.mpOpenClubMember =
    mpBaseHomeOpenMember;

})();

/* =========================================================
   MATCHPULSE
   FIX FOTO CARTA BASE CLUB V1
   USA LA STESSA FOTO ONLINE DELLE PROMO
   ========================================================= */

(function () {
  if (
    window.MP_CLUB_BASE_PHOTO_FIX_V1_READY
  ) {
    return;
  }

  window.MP_CLUB_BASE_PHOTO_FIX_V1_READY =
    true;


  const previousClubMemberCard =
    typeof window.mpClubMemberCard ===
      "function"
      ? window.mpClubMemberCard
      : null;


  if (!previousClubMemberCard) {
    return;
  }


  function mpBaseClubEscape(value) {
    return String(
      value ?? ""
    )
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  function mpBaseClubNumber(
    value,
    fallback
  ) {
    const number =
      Number(value);

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpBaseClubPhotoUrl(
    member
  ) {

    /*
      PRIMA SCELTA:
      stessa funzione che già funziona
      sulle carte promo.
    */

    if (
      typeof window
        .mpV3PublicAvatarUrl ===
      "function"
    ) {
      try {
        const url =
          window
            .mpV3PublicAvatarUrl(
              member
            );

        if (url) {
          return url;
        }
      } catch {}
    }


    /*
      SECONDA SCELTA:
      vecchio sistema foto Club.
    */

    if (
      typeof window
        .mpClubAvatarPublicUrl ===
      "function"
    ) {
      try {
        const url =
          window
            .mpClubAvatarPublicUrl(
              member
            );

        if (url) {
          return url;
        }
      } catch {}
    }


    /*
      ULTIMO FALLBACK:
      costruiamo direttamente
      l'URL dal bucket Supabase.
    */

    const path =
      String(
        member?.avatar_path ||
        ""
      );


    if (
      !path ||
      typeof matchpulseSupabase ===
        "undefined" ||
      !matchpulseSupabase
    ) {
      return "";
    }


    try {
      const result =
        matchpulseSupabase
          .storage
          .from(
            "matchpulse-avatars"
          )
          .getPublicUrl(
            path
          );


      return (
        result?.data?.publicUrl ||
        ""
      );

    } catch {
      return "";
    }
  }


  function mpClubMemberCardWithBasePhoto(
    member,
    ownerId
  ) {
    const html =
      previousClubMemberCard(
        member,
        ownerId
      );


    const stats =
      member?.card_stats &&
      typeof member.card_stats ===
        "object"
        ? member.card_stats
        : {};


    /*
      LE PROMO NON SI TOCCANO.

      OTW / TOTY / TOTS ecc.
      hanno già il loro sistema foto.
    */

    if (
      stats.promoCard === true &&
      stats.promoTemplate
    ) {
      return html;
    }


    const photoUrl =
      mpBaseClubPhotoUrl(
        member
      );


    if (!photoUrl) {
      return html;
    }


    const photoX =
      mpBaseClubNumber(
        member?.photo_x,
        50
      );

    const photoY =
      mpBaseClubNumber(
        member?.photo_y,
        8
      );

    const photoZoom =
      mpBaseClubNumber(
        member?.photo_zoom,
        1.02
      );


    /*
      Modifichiamo SOLO il contenuto
      del riquadro foto della carta Home.
    */

    const holder =
      document.createElement(
        "div"
      );


    holder.innerHTML =
      html;


    const photoWrap =
      holder.querySelector(
        `
          .mp-club-fifa-wrap
          .player-photo-wrap
        `
      );


    if (!photoWrap) {
      return html;
    }


    photoWrap.innerHTML = `
      <img
        class="player-photo"

        src="${mpBaseClubEscape(
          photoUrl
        )}"

        alt="Foto di ${mpBaseClubEscape(
          member?.player_name ||
          "giocatore"
        )}"

        style="
          object-position:
            ${photoX}%
            ${photoY}%;

          transform:
            scale(
              ${photoZoom}
            );
        "
      >
    `;


    return holder.innerHTML;
  }


  try {
    mpClubMemberCard =
      mpClubMemberCardWithBasePhoto;
  } catch {}


  window.mpClubMemberCard =
    mpClubMemberCardWithBasePhoto;

})();

/* =========================================================
   MATCHPULSE
   PARTITE CONDIVISE NEL CLUB V1
   ========================================================= */

(function () {

  if (
    window.MP_CLUB_SHARED_MATCHES_V1_READY
  ) {
    return;
  }

  window.MP_CLUB_SHARED_MATCHES_V1_READY =
    true;


  const MP_CSM_TABLE =
    "matchpulse_club_matches";


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpCSMEscape(value) {

    if (
      typeof mpClubEscape ===
      "function"
    ) {
      return mpClubEscape(value);
    }

    return String(
      value ?? ""
    )
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  function mpCSMNumber(
    value,
    fallback = 0
  ) {

    const number =
      Number(
        String(
          value ?? ""
        ).replace(",", ".")
      );

    return Number.isFinite(number)
      ? number
      : fallback;
  }


  function mpCSMNullableRating(
    value
  ) {

    const number =
      Number(
        String(
          value ?? ""
        ).replace(",", ".")
      );

    if (
      !Number.isFinite(number) ||
      number <= 0
    ) {
      return null;
    }

    return Math.max(
      0,
      Math.min(
        10,
        Number(
          number.toFixed(1)
        )
      )
    );
  }


  function mpCSMObject(value) {

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return value;
    }

    try {

      const parsed =
        JSON.parse(
          value || "{}"
        );

      return (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      )
        ? parsed
        : {};

    } catch {

      return {};

    }
  }


  function mpCSMToast(text) {

    if (
      typeof mpClubToast ===
      "function"
    ) {
      mpClubToast(text);
      return;
    }

    if (
      typeof toast ===
      "function"
    ) {
      toast(text);
    }
  }


  function mpCSMGetLocalMatch(
    matchId
  ) {

    if (
      typeof getMatches !==
      "function"
    ) {
      return null;
    }

    return (
      getMatches().find(
        match =>
          String(match.id) ===
          String(matchId)
      ) ||
      null
    );
  }


  function mpCSMPatchLocalMatch(
    matchId,
    patch
  ) {

    if (
      typeof getMatches !==
        "function" ||
      typeof saveMatches !==
        "function"
    ) {
      return null;
    }

    const matches =
      getMatches();

    const index =
      matches.findIndex(
        match =>
          String(match.id) ===
          String(matchId)
      );

    if (index < 0) {
      return null;
    }

    matches[index] = {
      ...matches[index],
      ...patch
    };

    saveMatches(matches);

    return matches[index];
  }


  async function mpCSMContext() {

    if (
      typeof matchpulseSupabase ===
        "undefined" ||
      !matchpulseSupabase
    ) {
      throw new Error(
        "Supabase non configurato"
      );
    }


    if (
      typeof mpEnsureClubAuth !==
      "function"
    ) {
      throw new Error(
        "Autenticazione Club non disponibile"
      );
    }


    const user =
      await mpEnsureClubAuth();


    let club =
      (
        typeof MP_CLUB_CURRENT !==
          "undefined" &&
        MP_CLUB_CURRENT?.club_id
      )
        ? MP_CLUB_CURRENT
        : null;


    if (
      !club?.club_id &&
      typeof mpGetMyClub ===
        "function"
    ) {
      club =
        await mpGetMyClub();
    }


    if (!club?.club_id) {

      throw new Error(
        "Devi entrare in un Club prima di pubblicare una partita"
      );

    }


    return {
      user,
      club
    };
  }

  /* =========================================================
   MATCHPULSE
   CLUB STATE AUTO SYNC

   Dopo ogni modifica dello storico aggiorna:
   - OVR
   - statistiche carta
   - statistiche carriera
   - PlayStyle normali
   - PlayStyle+
   - profilo Club
   ========================================================= */

async function mpCSMSyncCurrentClubState() {

  try {

    let club =
      (
        typeof MP_CLUB_CURRENT !==
          "undefined" &&
        MP_CLUB_CURRENT?.club_id
      )
        ? MP_CLUB_CURRENT
        : null;


    if (
      !club?.club_id &&
      typeof mpGetMyClub ===
        "function"
    ) {

      club =
        await mpGetMyClub();

    }


    if (
      !club?.club_id
    ) {
      return;
    }


    /*
      Usa SEMPRE l'ultima versione
      della sincronizzazione Club.
    */

    if (
      typeof window
        .mpSyncMyClubProfile ===
        "function"
    ) {

      await window
        .mpSyncMyClubProfile(
          club.club_id
        );

    }


    /*
      Se è installato anche il sync
      diretto dei PlayStyle,
      lo eseguiamo per sicurezza.
    */

    if (
      typeof window
        .mpSyncPlayStylesDirectToClub ===
        "function"
    ) {

      await window
        .mpSyncPlayStylesDirectToClub();

    }


    console.log(
      "MATCHPULSE CLUB STATE SYNC OK"
    );


  } catch (error) {

    console.warn(
      "MATCHPULSE CLUB STATE SYNC:",
      error
    );

  }

}


  /* =======================================================
     DATI DELLA PARTITA DA INVIARE A SUPABASE
     ======================================================= */

  function mpCSMMatchRow(
    match,
    user,
    club,
    shareNotes
  ) {

    const hasSharedNotes =
      Boolean(
        shareNotes &&
        String(
          match?.notes || ""
        ).trim()
      );


    return {

      club_id:
        String(
          club.club_id
        ),

      user_id:
        user.id,

      match_id:
        String(
          match.id
        ),


      match_date:
        match.date ||
        null,

      result:
        String(
          match.result || ""
        ),

      outcome:
        String(
          match.outcome || ""
        ),

      field:
        String(
          match.field || ""
        ),

      role:
        String(
          match.role || ""
        ),


      goals:
        Math.max(
          0,
          Math.round(
            mpCSMNumber(
              match.goals,
              0
            )
          )
        ),

      assists:
        Math.max(
          0,
          Math.round(
            mpCSMNumber(
              match.assists,
              0
            )
          )
        ),

      rating:
        mpCSMNullableRating(
          match.rating
        ),


      self_pac:
        mpCSMNullableRating(
          match.selfPac
        ),

      self_sho:
        mpCSMNullableRating(
          match.selfSho
        ),

      self_pas:
        mpCSMNullableRating(
          match.selfPas
        ),

      self_dri:
        mpCSMNullableRating(
          match.selfDri
        ),

      self_def:
        mpCSMNullableRating(
          match.selfDef
        ),

      self_phy:
        mpCSMNullableRating(
          match.selfPhy
        ),


      share_notes:
        hasSharedNotes,

      notes:
        hasSharedNotes
          ? String(
              match.notes
            )
          : null,


      match_created_at:
        match.createdAt ||
        null,

      updated_at:
        new Date()
          .toISOString()

    };
  }


  /* =======================================================
     PUBBLICA
     ======================================================= */

  async function mpCSMPublishMatchObject(
    match,
    shareNotes = false
  ) {

    if (!match?.id) {
      throw new Error(
        "Partita non valida"
      );
    }


    const {
      user,
      club
    } =
      await mpCSMContext();


    const row =
      mpCSMMatchRow(
        match,
        user,
        club,
        shareNotes
      );


    const {
      error
    } =
      await matchpulseSupabase
        .from(
          MP_CSM_TABLE
        )
        .upsert(
          row,
          {
            onConflict:
              "club_id,user_id,match_id"
          }
        );


    if (error) {
      throw error;
    }


    const updated =
      mpCSMPatchLocalMatch(
        match.id,
        {
          clubPublished:
            true,

          clubPublishedClubId:
            String(
              club.club_id
            ),

          clubShareNotes:
            Boolean(
              shareNotes
            ),

          clubPublishedAt:
            new Date()
              .toISOString()
        }
      );


    return (
      updated ||
      match
    );
  }


  async function mpClubPublishSavedMatch(
    matchId
  ) {

    const match =
      mpCSMGetLocalMatch(
        matchId
      );


    if (!match) {

      mpCSMToast(
        "Partita non trovata"
      );

      return;

    }


    try {

      await mpCSMPublishMatchObject(
        match,
        match.clubShareNotes ===
          true
      );

    await mpCSMSyncCurrentClubState();


      mpCSMToast(
        "Partita pubblicata nel Club"
      );


      if (
        typeof route !==
          "undefined" &&
        route === "detail" &&
        String(
          selectedMatchId
        ) === String(matchId)
      ) {
        renderDetail();
      }

    } catch (error) {

      console.error(
        "PUBBLICAZIONE PARTITA CLUB:",
        error
      );

      mpCSMToast(
        error?.message ||
        "Impossibile pubblicare la partita"
      );

    }
  }


  /* =======================================================
     RIMUOVI DAL CLUB
     ======================================================= */

  async function mpCSMUnpublishMatch(
    matchId,
    silent = false
  ) {

    const match =
      mpCSMGetLocalMatch(
        matchId
      );


    const {
      user,
      club
    } =
      await mpCSMContext();


    const {
      error
    } =
      await matchpulseSupabase
        .from(
          MP_CSM_TABLE
        )
        .delete()
        .eq(
          "club_id",
          String(
            club.club_id
          )
        )
        .eq(
          "user_id",
          user.id
        )
        .eq(
          "match_id",
          String(
            matchId
          )
        );


    if (error) {
      throw error;
    }


    if (match) {

      mpCSMPatchLocalMatch(
        matchId,
        {
          clubPublished:
            false,

          clubPublishedClubId:
            "",

          clubPublishedAt:
            null
        }
      );

    }


    if (!silent) {

      mpCSMToast(
        "Partita rimossa dal Club"
      );

    }
  }


  async function mpClubUnpublishSavedMatch(
    matchId
  ) {

    try {

      await mpCSMUnpublishMatch(
        matchId
      );


      if (
        typeof route !==
          "undefined" &&
        route === "detail"
      ) {
        renderDetail();
      }

    } catch (error) {

      console.error(
        "RIMOZIONE PARTITA CLUB:",
        error
      );

      mpCSMToast(
        error?.message ||
        "Impossibile rimuovere la partita"
      );

    }
  }


  /* =======================================================
     NOTE CONDIVISE / PRIVATE
     ======================================================= */

  async function mpClubToggleMatchNotes(
    matchId
  ) {

    const match =
      mpCSMGetLocalMatch(
        matchId
      );


    if (!match) {
      return;
    }


    if (
      !String(
        match.notes || ""
      ).trim()
    ) {

      mpCSMToast(
        "Questa partita non contiene note"
      );

      return;

    }


    const newValue =
      match.clubShareNotes !==
      true;


    const updated =
      mpCSMPatchLocalMatch(
        matchId,
        {
          clubShareNotes:
            newValue
        }
      );


    if (
      updated?.clubPublished ===
      true
    ) {

      try {

        await mpCSMPublishMatchObject(
          updated,
          newValue
        );

      } catch (error) {

        mpCSMPatchLocalMatch(
          matchId,
          {
            clubShareNotes:
              !newValue
          }
        );


        console.error(
          "AGGIORNAMENTO NOTE CLUB:",
          error
        );

        mpCSMToast(
          "Impossibile aggiornare le note"
        );

        return;
      }

    }


    mpCSMToast(
      newValue
        ? "Note visibili nel Club"
        : "Note rese private"
    );


    if (
      typeof route !==
        "undefined" &&
      route === "detail"
    ) {
      renderDetail();
    }
  }


  window.mpClubPublishSavedMatch =
    mpClubPublishSavedMatch;

  window.mpClubUnpublishSavedMatch =
    mpClubUnpublishSavedMatch;

  window.mpClubToggleMatchNotes =
    mpClubToggleMatchNotes;


  /* =======================================================
     NUOVA PARTITA:
     AGGIUNGE I CONTROLLI CLUB
     ======================================================= */

  const mpCSMPreviousRenderNew =
    renderNew;


  renderNew =
    function () {

      mpCSMPreviousRenderNew();


      const form =
        document.querySelector(
          "#match-form"
        );


      const actions =
        form?.querySelector(
          ".match-form-actions"
        );


      if (
        !form ||
        !actions ||
        form.querySelector(
          "#mpClubMatchSaveShare"
        )
      ) {
        return;
      }


      actions.insertAdjacentHTML(
        "beforebegin",
        `
          <section
            id="mpClubMatchSaveShare"
            class="
              card
              form-section
              match-form-card
              mp-club-save-share
            "
          >

            <div class="
              mp-club-save-share-head
            ">
              <div>
                <span>CLUB</span>

                <h3>
                  Condividi la prestazione
                </h3>
              </div>

              <strong>↗</strong>
            </div>


            <p>
              La partita resta sempre salvata
              nel tuo storico personale.
              Scegli tu se mostrarla anche
              ai membri del Club.
            </p>


            <label
              class="
                mp-club-save-share-option
              "
            >

              <input
                id="mpClubPublishMatch"
                name="clubPublishMatch"
                type="checkbox"
              >

              <span>
                <strong>
                  PUBBLICA NEL CLUB
                </strong>

                <small>
                  I membri potranno vedere
                  voto, gol, assist e le sei
                  autovalutazioni.
                </small>
              </span>

            </label>


            <label
              class="
                mp-club-save-share-option
                is-secondary
              "
            >

              <input
                id="mpClubShareMatchNotes"
                name="clubShareMatchNotes"
                type="checkbox"
                disabled
              >

              <span>
                <strong>
                  CONDIVIDI ANCHE LE NOTE
                </strong>

                <small>
                  Se disattivato, il commento
                  personale rimane soltanto tuo.
                </small>
              </span>

            </label>

          </section>
        `
      );


      const publishInput =
        form.querySelector(
          "#mpClubPublishMatch"
        );

      const notesInput =
        form.querySelector(
          "#mpClubShareMatchNotes"
        );


      publishInput?.addEventListener(
        "change",
        () => {

          if (!notesInput) {
            return;
          }

          notesInput.disabled =
            !publishInput.checked;

          if (
            !publishInput.checked
          ) {
            notesInput.checked =
              false;
          }

        }
      );
    };


  window.renderNew =
    renderNew;


  /* =======================================================
     SALVATAGGIO:
     PRIMA SALVA LOCALMENTE,
     POI EVENTUALMENTE PUBBLICA ONLINE
     ======================================================= */

  const mpCSMPreviousHandleSave =
    handleSave;


  handleSave =
    async function (event) {

      const form =
        event.currentTarget ||
        event.target;


      const publishInput =
        form?.querySelector(
          "#mpClubPublishMatch"
        );

      const notesInput =
        form?.querySelector(
          "#mpClubShareMatchNotes"
        );


      const wantsPublish =
        publishInput?.checked ===
        true;

      const wantsNotes =
        wantsPublish &&
        notesInput?.checked ===
          true;


      /*
        Li disabilitiamo prima del vecchio
        handleSave così NON finiscono
        dentro l'oggetto della partita.
      */

      if (publishInput) {
        publishInput.disabled =
          true;
      }

      if (notesInput) {
        notesInput.disabled =
          true;
      }


      const beforeIds =
        new Set(
          getMatches()
            .map(
              match =>
                String(match.id)
            )
        );


      mpCSMPreviousHandleSave(
        event
      );


      const matchesAfter =
        getMatches();


      const newMatch =
        matchesAfter.find(
          match =>
            !beforeIds.has(
              String(match.id)
            )
        );


      /*
        Validazione del vecchio form fallita.
      */

      if (!newMatch) {

        if (publishInput) {
          publishInput.disabled =
            false;
        }

        if (notesInput) {

          notesInput.disabled =
            !publishInput?.checked;

        }

        return;
      }


      mpCSMPatchLocalMatch(
        newMatch.id,
        {
          clubPublished:
            false,

          clubPublishedClubId:
            "",

          clubShareNotes:
            wantsNotes,

          clubPublishedAt:
            null
        }
      );


      if (wantsPublish) {

        try {

          await mpCSMPublishMatchObject(
            mpCSMGetLocalMatch(
              newMatch.id
            ),
            wantsNotes
          );


          mpCSMToast(
            "Partita salvata e pubblicata nel Club"
          );

        } catch (error) {

          console.error(
            "PUBBLICAZIONE AUTOMATICA CLUB:",
            error
          );


          mpCSMToast(
            `Partita salvata, ma non pubblicata: ${
              error?.message ||
              "errore Club"
            }`
          );

        }
      }

      /*
  La nuova partita modifica anche:
  - statistiche carriera
  - carta
  - OVR

  Deve quindi aggiornare immediatamente
  il profilo Club, anche se la partita
  NON è stata condivisa.
*/

await mpCSMSyncCurrentClubState();


      if (
        typeof route !==
          "undefined" &&
        route === "detail" &&
        String(
          selectedMatchId
        ) ===
        String(
          newMatch.id
        )
      ) {

        renderDetail();

      }
    };


  /* =======================================================
     DETTAGLIO PARTITA:
     PUBBLICA / RIMUOVI / NOTE
     ======================================================= */

  const mpCSMPreviousRenderDetail =
    renderDetail;


  renderDetail =
    function () {

      mpCSMPreviousRenderDetail();


      const match =
        mpCSMGetLocalMatch(
          selectedMatchId
        );


      if (!match) {
        return;
      }


      const actions =
        document.querySelector(
          ".history-detail-actions"
        ) ||
        document.querySelector(
          ".detail-actions"
        );


      if (
        !actions ||
        document.querySelector(
          "#mpClubMatchShareControl"
        )
      ) {
        return;
      }


      const published =
        match.clubPublished ===
        true;

      const hasNotes =
        Boolean(
          String(
            match.notes || ""
          ).trim()
        );


      actions.insertAdjacentHTML(
        "beforebegin",
        `
          <section
            id="mpClubMatchShareControl"
            class="
              mp-match-club-share-control
              ${published
                ? "is-published"
                : ""}
            "
          >

            <div class="
              mp-match-club-share-copy
            ">

              <span>
                ${published
                  ? "PUBBLICATA NEL CLUB"
                  : "SOLO PRIVATA"}
              </span>

              <h3>
                Condivisione Club
              </h3>

              <p>
                ${
                  published
                    ? "Questa prestazione è visibile ai membri del tuo Club."
                    : "Questa prestazione è visibile soltanto nel tuo storico."
                }
              </p>

            </div>


            <div class="
              mp-match-club-share-actions
            ">

              ${
                published
                  ? `
                    <button
                      type="button"
                      class="secondary-btn"
                      onclick="
                        mpClubUnpublishSavedMatch(
                          '${mpCSMEscape(
                            match.id
                          )}'
                        )
                      "
                    >
                      RIMUOVI DAL CLUB
                    </button>
                  `
                  : `
                    <button
                      type="button"
                      class="primary-btn"
                      onclick="
                        mpClubPublishSavedMatch(
                          '${mpCSMEscape(
                            match.id
                          )}'
                        )
                      "
                    >
                      PUBBLICA NEL CLUB
                    </button>
                  `
              }


              ${
                hasNotes
                  ? `
                    <button
                      type="button"
                      class="
                        mp-club-notes-toggle
                        ${match.clubShareNotes
                          ? "is-active"
                          : ""}
                      "
                      onclick="
                        mpClubToggleMatchNotes(
                          '${mpCSMEscape(
                            match.id
                          )}'
                        )
                      "
                    >
                      ${
                        match.clubShareNotes
                          ? "NOTE CONDIVISE"
                          : "NOTE PRIVATE"
                      }
                    </button>
                  `
                  : ""
              }

            </div>

          </section>
        `
      );
    };


  window.renderDetail =
    renderDetail;


  /* =======================================================
     ELIMINAZIONE PARTITA:
     SE PUBBLICATA VIENE RIMOSSA ANCHE DAL CLUB
     ======================================================= */

  deleteMatch =
    async function (matchId) {

      const match =
        mpCSMGetLocalMatch(
          matchId
        );


      if (!match) {
        return;
      }


      const confirmed =
        confirm(
          "Eliminare questa partita? Se è pubblicata nel Club verrà rimossa anche da lì."
        );


      if (!confirmed) {
        return;
      }


      if (
        match.clubPublished ===
        true
      ) {

        try {

          await mpCSMUnpublishMatch(
            matchId,
            true
          );

        } catch (error) {

          console.warn(
            "Partita Club non rimossa:",
            error
          );

        }
      }


      const updatedMatches =
        getMatches().filter(
          item =>
            String(item.id) !==
            String(matchId)
        );


      saveMatches(
        updatedMatches
      );


      if (
        typeof rebuildCardStatsFromHistory ===
        "function"
      ) {
        rebuildCardStatsFromHistory();
      }

      /*
  Anche eliminare una partita
  modifica carriera, carta e OVR.
*/

await mpCSMSyncCurrentClubState();


      toast(
        "Partita eliminata"
      );


      setRoute(
        "history"
      );


      setTimeout(
        () => {

          if (
            typeof renderPlayerCardStats ===
            "function"
          ) {
            renderPlayerCardStats();
          }

        },
        0
      );
    };


  window.deleteMatch =
    deleteMatch;


  /* =======================================================
     PARTITE PUBBLICATE DI UN MEMBRO
     ======================================================= */

  async function mpCSMFetchMemberMatches(
    userId
  ) {

    if (
      typeof matchpulseSupabase ===
        "undefined" ||
      !matchpulseSupabase
    ) {
      return [];
    }


    const club =
      (
        typeof MP_CLUB_CURRENT !==
          "undefined"
      )
        ? MP_CLUB_CURRENT
        : null;


    if (!club?.club_id) {
      return [];
    }


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .from(
          MP_CSM_TABLE
        )
        .select(`
          club_id,
          user_id,
          match_id,
          match_date,
          result,
          outcome,
          field,
          role,
          goals,
          assists,
          rating,
          self_pac,
          self_sho,
          self_pas,
          self_dri,
          self_def,
          self_phy,
          share_notes,
          notes,
          published_at,
          updated_at
        `)
        .eq(
          "club_id",
          String(
            club.club_id
          )
        )
        .eq(
          "user_id",
          String(
            userId
          )
        )
        .order(
          "match_date",
          {
            ascending:
              false
          }
        )
        .order(
          "published_at",
          {
            ascending:
              false
          }
        )
        .limit(50);


    if (error) {
      throw error;
    }


    return Array.isArray(data)
      ? data
      : [];
  }


  function mpCSMFormatDate(value) {

    if (!value) {
      return "Senza data";
    }


    if (
      typeof formatDate ===
      "function"
    ) {

      try {
        return formatDate(value);
      } catch {}
    }


    return new Date(
      `${value}T12:00:00`
    ).toLocaleDateString(
      "it-IT"
    );
  }


  function mpCSMDisplay10(value) {

    const number =
      mpCSMNullableRating(
        value
      );

    if (number === null) {
      return "—";
    }

    return number
      .toFixed(1)
      .replace(
        ".0",
        ""
      );
  }


  function mpCSMPerformanceLabel(
    rating
  ) {

    const value =
      mpCSMNumber(
        rating,
        0
      );


    if (value >= 9) {
      return "ECCEZIONALE";
    }

    if (value >= 8) {
      return "GRANDE PARTITA";
    }

    if (value >= 7) {
      return "BUONA PARTITA";
    }

    if (value >= 6) {
      return "SUFFICIENTE";
    }

    if (value > 0) {
      return "SOTTOTONO";
    }

    return "PRESTAZIONE";
  }


  function mpCSMRatingItem(
    icon,
    label,
    value
  ) {

    const number =
      mpCSMNullableRating(
        value
      );

    const shown =
      number === null
        ? "—"
        : number
            .toFixed(1)
            .replace(
              ".0",
              ""
            );

    const fill =
      number === null
        ? 0
        : Math.max(
            0,
            Math.min(
              100,
              number * 10
            )
          );


    return `
      <div class="
        mp-club-shared-self-stat
      ">

        <div>
          <span>${icon}</span>

          <strong>
            ${mpCSMEscape(label)}
          </strong>

          <b>
            ${shown}
          </b>
        </div>

        <i>
          <u
            style="
              width:${fill}%;
            "
          ></u>
        </i>

      </div>
    `;
  }


  function mpCSMSharedMatchHtml(
    match
  ) {

    const rating =
      mpCSMDisplay10(
        match.rating
      );


    return `
      <details
        class="
          mp-club-shared-match
        "
      >

        <summary>

          <div class="
            mp-club-shared-match-main
          ">

            <span>
              ${mpCSMEscape(
                mpCSMFormatDate(
                  match.match_date
                )
              )}
            </span>

            <strong>
              ${mpCSMEscape(
                match.result ||
                "RISULTATO —"
              )}
            </strong>

            <small>
              ${mpCSMEscape(
                match.outcome ||
                "Partita"
              )}
              ·
              ${mpCSMEscape(
                match.role ||
                "Ruolo —"
              )}
            </small>

          </div>


          <div class="
            mp-club-shared-match-kpis
          ">

            <span>
              <b>
                ${Math.round(
                  mpCSMNumber(
                    match.goals,
                    0
                  )
                )}
              </b>
              GOL
            </span>

            <span>
              <b>
                ${Math.round(
                  mpCSMNumber(
                    match.assists,
                    0
                  )
                )}
              </b>
              ASSIST
            </span>

            <span class="is-rating">
              <b>${rating}</b>
              VOTO
            </span>

          </div>


          <div class="
            mp-club-shared-match-open
          ">
            APRI
          </div>

        </summary>


        <div class="
          mp-club-shared-match-detail
        ">

          <div class="
            mp-club-shared-performance-head
          ">

            <div>
              <span>
                PRESTAZIONE
              </span>

              <h4>
                ${mpCSMEscape(
                  mpCSMPerformanceLabel(
                    match.rating
                  )
                )}
              </h4>
            </div>

            <strong>
              ${rating}
              <small>/10</small>
            </strong>

          </div>


          <div class="
            mp-club-shared-match-meta
          ">

            <span>
              RUOLO
              <strong>
                ${mpCSMEscape(
                  match.role ||
                  "—"
                )}
              </strong>
            </span>

            <span>
              CAMPO
              <strong>
                ${mpCSMEscape(
                  match.field ||
                  "—"
                )}
              </strong>
            </span>

            <span>
              ESITO
              <strong>
                ${mpCSMEscape(
                  match.outcome ||
                  "—"
                )}
              </strong>
            </span>

          </div>


          <div class="
            mp-club-shared-self-grid
          ">

            ${mpCSMRatingItem(
              "⚡",
              "Velocità",
              match.self_pac
            )}

            ${mpCSMRatingItem(
              "🎯",
              "Finalizzazione",
              match.self_sho
            )}

            ${mpCSMRatingItem(
              "🧠",
              "Passaggi",
              match.self_pas
            )}

            ${mpCSMRatingItem(
              "✨",
              "Dribbling",
              match.self_dri
            )}

            ${mpCSMRatingItem(
              "🛡️",
              "Difesa",
              match.self_def
            )}

            ${mpCSMRatingItem(
              "💪",
              "Fisico",
              match.self_phy
            )}

          </div>


          ${
            match.share_notes &&
            String(
              match.notes || ""
            ).trim()

              ? `
                <div class="
                  mp-club-shared-notes
                ">

                  <span>
                    NOTE CONDIVISE
                  </span>

                  <p>
                    ${mpCSMEscape(
                      match.notes
                    )}
                  </p>

                </div>
              `
              : ""
          }

        </div>

      </details>
    `;
  }


  /* =======================================================
     RIEPILOGO CARRIERA
     ======================================================= */

  function mpCSMCareerHtml(
    member
  ) {

    const stats =
      mpCSMObject(
        member?.card_stats
      );


    const visible =
      stats.careerStatsVisible ===
      true;


    if (!visible) {

      return `
        <div class="
          mp-club-career-profile-private
        ">

          <span>
            STATISTICHE CARRIERA
          </span>

          <strong>
            PRIVATE
          </strong>

          <p>
            Questo giocatore non condivide
            il proprio riepilogo generale.
            Le partite pubblicate singolarmente
            rimangono comunque visibili qui sotto.
          </p>

        </div>
      `;
    }


    const average =
      mpCSMNumber(
        stats.careerAvgRating,
        0
      );


    return `
      <div class="
        mp-club-career-profile-public
      ">

        <div>
          <span>PARTITE</span>

          <strong>
            ${Math.round(
              mpCSMNumber(
                stats.careerMatches,
                0
              )
            )}
          </strong>
        </div>


        <div>
          <span>GOL</span>

          <strong>
            ${Math.round(
              mpCSMNumber(
                stats.careerGoals,
                0
              )
            )}
          </strong>
        </div>


        <div>
          <span>ASSIST</span>

          <strong>
            ${Math.round(
              mpCSMNumber(
                stats.careerAssists,
                0
              )
            )}
          </strong>
        </div>


        <div>
          <span>MEDIA VOTO</span>

          <strong>
            ${
              average > 0
                ? average
                    .toFixed(1)
                : "—"
            }
          </strong>
        </div>

      </div>
    `;
  }


  /* =======================================================
     MONTA LA SEZIONE SOTTO PLAYSTYLE+
     ======================================================= */

  async function mpCSMMountProfileMatches(
    userId
  ) {

    const modal =
      document.getElementById(
        "mpClubMemberModal"
      );


    if (!modal) {
      return;
    }


    modal.dataset
      .mpSharedUser =
      String(userId);


    const member =
      (
        typeof MP_CLUB_MEMBERS_CACHE !==
          "undefined"
      )
        ? MP_CLUB_MEMBERS_CACHE.find(
            item =>
              String(
                item.user_id
              ) ===
              String(userId)
          )
        : null;


    if (!member) {
      return;
    }


    modal
      .querySelector(
        "#mpClubSharedMatchesSection"
      )
      ?.remove();


    const section =
      document.createElement(
        "section"
      );


    section.id =
      "mpClubSharedMatchesSection";

    section.className =
      "mp-club-shared-zone";


    section.innerHTML = `
      <div class="
        mp-club-shared-loading
      ">
        Caricamento partite condivise...
      </div>
    `;


    const psSection =
      modal.querySelector(
        ".mp-club-profile-ps-section"
      );


    if (psSection) {

      psSection.insertAdjacentElement(
        "afterend",
        section
      );

    } else {

      modal
        .querySelector(
          ".mp-club-profile-modal"
        )
        ?.appendChild(
          section
        );

    }


    try {

      const matches =
        await mpCSMFetchMemberMatches(
          userId
        );


      if (
        !document.body.contains(
          modal
        ) ||
        modal.dataset
          .mpSharedUser !==
          String(userId)
      ) {
        return;
      }


      section.innerHTML = `

        <div class="
          mp-club-shared-section-head
        ">

          <div>
            <span>
              RENDIMENTO
            </span>

            <h3>
              Statistiche carriera
            </h3>
          </div>

        </div>


        ${mpCSMCareerHtml(
          member
        )}


        <div class="
          mp-club-shared-section-head
          is-matches
        ">

          <div>
            <span>
              SPOGLIATOIO
            </span>

            <h3>
              Partite condivise
            </h3>
          </div>

          <strong>
            ${matches.length}
          </strong>

        </div>


        <div class="
          mp-club-shared-match-list
        ">

          ${
            matches.length

              ? matches
                  .map(
                    mpCSMSharedMatchHtml
                  )
                  .join("")

              : `
                <div class="
                  mp-club-shared-empty
                ">

                  <strong>
                    Nessuna partita pubblicata
                  </strong>

                  <span>
                    Questo giocatore non ha ancora
                    condiviso prestazioni nel Club.
                  </span>

                </div>
              `
          }

        </div>
      `;

    } catch (error) {

      console.error(
        "PARTITE CONDIVISE CLUB:",
        error
      );


      section.innerHTML = `
        <div class="
          mp-club-shared-empty
        ">

          <strong>
            Impossibile caricare le partite
          </strong>

          <span>
            ${mpCSMEscape(
              error?.message ||
              "Errore sconosciuto"
            )}
          </span>

        </div>
      `;

    }
  }


  /* =======================================================
     APERTURA PROFILO CLUB
     ======================================================= */

  const mpCSMPreviousOpenMember =
    typeof window
      .mpOpenClubMember ===
    "function"

      ? window
          .mpOpenClubMember

      : (
          typeof mpOpenClubMember ===
            "function"
            ? mpOpenClubMember
            : null
        );


  if (mpCSMPreviousOpenMember) {

    function mpCSMOpenClubMember(
      userId
    ) {

      const result =
        mpCSMPreviousOpenMember(
          userId
        );


      /*
        Aspettiamo le patch già esistenti:
        carta base, promo e foto.
      */

      setTimeout(
        () => {

          mpCSMMountProfileMatches(
            userId
          );

        },
        380
      );


      return result;
    }


    try {

      mpOpenClubMember =
        mpCSMOpenClubMember;

    } catch {}


    window.mpOpenClubMember =
      mpCSMOpenClubMember;

  }

})();

/* =========================================================
   MATCHPULSE
   PROMO SECURE RELEASE V1
   CALENDARIO SEGRETO + FOUNDER SUPABASE
   ========================================================= */

(function () {

  if (
    window
      .MP_PROMO_SECURE_RELEASE_V1_READY
  ) {
    return;
  }


  window
    .MP_PROMO_SECURE_RELEASE_V1_READY =
    true;


  const MP_PSR_SEASON =
    "2026-27";


  let MP_PSR_RELEASED_CACHE =
    [];

  let MP_PSR_ADMIN_CACHE =
    null;


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpPSREscape(value) {

    if (
      typeof escapeHtml ===
      "function"
    ) {
      return escapeHtml(
        value
      );
    }


    return String(
      value ?? ""
    )
      .replaceAll(
        "&",
        "&amp;"
      )
      .replaceAll(
        "<",
        "&lt;"
      )
      .replaceAll(
        ">",
        "&gt;"
      )
      .replaceAll(
        '"',
        "&quot;"
      )
      .replaceAll(
        "'",
        "&#039;"
      );
  }


  function mpPSRToast(text) {

    if (
      typeof mpClubToast ===
      "function"
    ) {
      mpClubToast(
        text
      );

      return;
    }


    if (
      typeof toast ===
      "function"
    ) {
      toast(
        text
      );
    }
  }


  function mpPSRHasSupabase() {

    return (
      typeof matchpulseSupabase !==
        "undefined" &&
      Boolean(
        matchpulseSupabase
      )
    );
  }


  async function mpPSREnsureAuth() {

    if (
      !mpPSRHasSupabase()
    ) {
      throw new Error(
        "Supabase non configurato"
      );
    }


    if (
      typeof mpEnsureClubAuth ===
      "function"
    ) {
      return await
        mpEnsureClubAuth();
    }


    const {
      data
    } =
      await matchpulseSupabase
        .auth
        .getUser();


    if (
      data?.user
    ) {
      return data.user;
    }


    throw new Error(
      "Utente MatchPulse non autenticato"
    );
  }


  /* =======================================================
     FOUNDER
     ======================================================= */

  async function mpPromoSecureIsAdmin(
    force = false
  ) {

    if (
      MP_PSR_ADMIN_CACHE !==
        null &&
      !force
    ) {
      return MP_PSR_ADMIN_CACHE;
    }


    await mpPSREnsureAuth();


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .rpc(
          "matchpulse_is_app_admin"
        );


    if (error) {
      throw error;
    }


    MP_PSR_ADMIN_CACHE =
      data === true;


    return (
      MP_PSR_ADMIN_CACHE
    );
  }


  /* =======================================================
     PROMO GIÀ USCITE

     QUESTA RPC NON PUÒ RIVELARE
     LE PROMO FUTURE.
     ======================================================= */

  async function mpPromoSecureGetReleased() {

    await mpPSREnsureAuth();


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .rpc(
          "matchpulse_get_released_promos",
          {
            p_season:
              MP_PSR_SEASON
          }
        );


    if (error) {
      throw error;
    }


    MP_PSR_RELEASED_CACHE =
      Array.isArray(
        data
      )
        ? data
        : [];


    window
      .MP_PROMO_RELEASED_CACHE =
      MP_PSR_RELEASED_CACHE;


    return (
      MP_PSR_RELEASED_CACHE
    );
  }


  function mpPromoSecureIsReleased(
    promoId
  ) {

    return (
      MP_PSR_RELEASED_CACHE
        .some(
          promo =>
            promo.promo_id ===
            promoId
        )
    );
  }


  /* =======================================================
     CALENDARIO COMPLETO
     SOLO FOUNDER
     ======================================================= */

  async function mpPromoSecureGetSchedule() {

    const admin =
      await mpPromoSecureIsAdmin();


    if (!admin) {
      return [];
    }


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .rpc(
          "matchpulse_get_promo_schedule_admin",
          {
            p_season:
              MP_PSR_SEASON
          }
        );


    if (error) {
      throw error;
    }


    return Array.isArray(
      data
    )
      ? data
      : [];
  }


  /* =======================================================
     DATA UTC → INPUT DATETIME-LOCAL
     ======================================================= */

  function mpPSRToLocalInput(
    value
  ) {

    if (!value) {
      return "";
    }


    const date =
      new Date(
        value
      );


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "";
    }


    const local =
      new Date(
        date.getTime() -
        date.getTimezoneOffset() *
        60000
      );


    return local
      .toISOString()
      .slice(
        0,
        16
      );
  }


  /* =======================================================
     SALVA DATA
     ======================================================= */

  async function mpPromoSecureSaveRelease(
    promoId
  ) {

    try {

      const admin =
        await mpPromoSecureIsAdmin(
          true
        );


      if (!admin) {

        mpPSRToast(
          "Accesso founder richiesto"
        );

        return;
      }


      const input =
        document
          .getElementById(
            `mpPromoRelease-${promoId}`
          );


      const enabledInput =
        document
          .getElementById(
            `mpPromoEnabled-${promoId}`
          );


      if (
        !input ||
        !input.value
      ) {

        mpPSRToast(
          "Inserisci data e ora"
        );

        return;
      }


      /*
        datetime-local usa il fuso orario
        del dispositivo.

        Convertiamo quindi in UTC
        prima di inviarlo a Supabase.
      */

      const date =
        new Date(
          input.value
        );


      if (
        Number.isNaN(
          date.getTime()
        )
      ) {

        mpPSRToast(
          "Data non valida"
        );

        return;
      }


      const button =
        document
          .getElementById(
            `mpPromoSave-${promoId}`
          );


      if (button) {

        button.disabled =
          true;

        button.textContent =
          "SALVATAGGIO...";

      }


      const {
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_admin_set_promo_release",
            {

              p_season:
                MP_PSR_SEASON,

              p_promo_id:
                promoId,

              p_release_at:
                date.toISOString(),

              p_enabled:
                enabledInput
                  ?.checked !==
                  false

            }
          );


      if (error) {
        throw error;
      }


      await mpPromoSecureGetReleased();


      mpPSRToast(
        "Calendario promo aggiornato"
      );


      await mpPromoSecureMountAdminPanel(
        true
      );

    } catch (
      error
    ) {

      console.error(
        "PROMO SECURE RELEASE:",
        error
      );


      mpPSRToast(
        error?.message ||
        "Impossibile salvare la promo"
      );

    }
  }


  /* =======================================================
     HTML FOUNDER
     ======================================================= */

  function mpPSRAdminRow(
    promo
  ) {

    const released =
      promo.release_at &&
      new Date(
        promo.release_at
      ).getTime() <=
      Date.now();


    return `
      <article
        class="
          mp-promo-secure-row
          ${released
            ? "is-released"
            : ""}
        "
      >

        <div
          class="
            mp-promo-secure-number
          "
        >
          ${String(
            promo.order_no
          ).padStart(
            2,
            "0"
          )}
        </div>


        <div
          class="
            mp-promo-secure-name
          "
        >

          <span>
            ${mpPSREscape(
              promo.short_name
            )}
          </span>

          <strong>
            ${mpPSREscape(
              promo.promo_name
            )}
          </strong>

          <small>
            ${
              released
                ? "RILASCIATA"
                : (
                    promo.release_at
                      ? "PROGRAMMATA"
                      : "NESSUNA DATA"
                  )
            }
          </small>

        </div>


        <label
          class="
            mp-promo-secure-date
          "
        >

          <span>
            DATA E ORA
          </span>

          <input
  id="mpPromoRelease-${mpPSREscape(promo.promo_id)}"
  type="datetime-local"
  value="${mpPSRToLocalInput(promo.release_at)}"
>

        </label>


        <label
          class="
            mp-promo-secure-enabled
          "
        >

          <input
  id="mpPromoEnabled-${mpPSREscape(promo.promo_id)}"
  type="checkbox"
  ${promo.enabled ? "checked" : ""}
>

          <span>
            ATTIVA
          </span>

        </label>


        <button
  id="mpPromoSave-${mpPSREscape(promo.promo_id)}"
  type="button"
  class="primary-btn"
  onclick="mpPromoSecureSaveRelease('${mpPSREscape(promo.promo_id)}')"
>
  SALVA
</button>

      </article>
    `;
  }


  /* =======================================================
     MONTA PANNELLO FOUNDER
     ======================================================= */

  async function mpPromoSecureMountAdminPanel(
    force = false
  ) {

    if (
      typeof route ===
        "undefined" ||
      route !==
        "promos"
    ) {
      return;
    }


    const page =
      document.querySelector(
        ".mp-promos-page"
      );


    if (!page) {
      return;
    }


    /*
      ELIMINA SEMPRE IL VECCHIO
      LABORATORIO LOCALSTORAGE.
    */

    document
      .querySelector(
        ".mp-promo-admin-lab"
      )
      ?.remove();


    document
      .getElementById(
        "mpPromoSecureAdmin"
      )
      ?.remove();


    try {

      const admin =
        await mpPromoSecureIsAdmin(
          force
        );


      if (!admin) {
        return;
      }


      const schedule =
        await mpPromoSecureGetSchedule();


      const section =
        document.createElement(
          "section"
        );


      section.id =
        "mpPromoSecureAdmin";

      section.className =
        "mp-promo-secure-admin";


      section.innerHTML = `

        <header
          class="
            mp-promo-secure-head
          "
        >

          <div>

            <span>
              MATCHPULSE FOUNDER
            </span>

            <h3>
              Calendario segreto
            </h3>

            <p>
              Solo il tuo account può
              vedere e modificare queste date.
              Gli altri utenti ricevono soltanto
              le promo già rilasciate.
            </p>

          </div>


          <strong>
            ${MP_PSR_SEASON}
          </strong>

        </header>


        <div
          class="
            mp-promo-secure-grid
          "
        >

          ${schedule
            .map(
              mpPSRAdminRow
            )
            .join("")}

        </div>
      `;


      page.appendChild(
        section
      );

    } catch (
      error
    ) {

      console.error(
        "PANNELLO FOUNDER PROMO:",
        error
      );

    }
  }


  /* =======================================================
     DISATTIVA IL VECCHIO ADMIN LOCALSTORAGE
     ======================================================= */

  localStorage.removeItem(
    "matchpulse_promo_admin_v1"
  );


  window.mpEnablePromoAdmin =
    function () {

      mpPSRToast(
        "Il vecchio laboratorio locale è stato disattivato"
      );

    };


  window.mpDisablePromoAdmin =
    function () {

      localStorage.removeItem(
        "matchpulse_promo_admin_v1"
      );

    };


  /* =======================================================
     WRAPPER PAGINA PROMO
     ======================================================= */

  const mpPSRPreviousRenderPromos =
    typeof window
      .renderPromos ===
    "function"

      ? window
          .renderPromos

      : null;


  if (
    mpPSRPreviousRenderPromos
  ) {

    function mpPSRRenderPromos() {

      const result =
        mpPSRPreviousRenderPromos();


      /*
        Prima chiediamo al server
        cosa è GIÀ uscito.

        Non viene mai scaricato
        il calendario futuro.
      */

      mpPromoSecureGetReleased()
        .catch(
          error => {

            console.warn(
              "Promo release:",
              error
            );

          }
        );


      setTimeout(
        () => {

          mpPromoSecureMountAdminPanel();

        },
        120
      );


      return result;
    }


    try {

      renderPromos =
        mpPSRRenderPromos;

    } catch {}


    window.renderPromos =
      mpPSRRenderPromos;

  }


  /* =======================================================
     FUNZIONI GLOBALI
     ======================================================= */

  window.mpPromoSecureIsAdmin =
    mpPromoSecureIsAdmin;

  window.mpPromoSecureGetReleased =
    mpPromoSecureGetReleased;

  window.mpPromoSecureIsReleased =
    mpPromoSecureIsReleased;

  window.mpPromoSecureGetSchedule =
    mpPromoSecureGetSchedule;

  window.mpPromoSecureSaveRelease =
    mpPromoSecureSaveRelease;


  /* =======================================================
     PRIMO CONTROLLO AUTOMATICO
     ======================================================= */

  setTimeout(
    () => {

      mpPromoSecureGetReleased()
        .catch(
          error => {

            console.warn(
              "Controllo release promo:",
              error
            );

          }
        );

    },
    900
  );

})();

/* =========================================================
   MATCHPULSE
   FOUNDER FIX + DEVICE PAIRING V2
   ========================================================= */

(function () {

  if (
    window
      .MP_FOUNDER_DEVICE_PAIR_V2_READY
  ) {
    return;
  }


  window
    .MP_FOUNDER_DEVICE_PAIR_V2_READY =
    true;


  const MP_FOUNDER_PRODUCTION_URL =
    "https://matchpulse-50t.pages.dev/";


  /* =======================================================
     TOAST
     ======================================================= */

  function mpFounderToast(
    text
  ) {

    if (
      typeof mpClubToast ===
      "function"
    ) {

      mpClubToast(
        text
      );

      return;
    }


    if (
      typeof toast ===
      "function"
    ) {

      toast(
        text
      );

    }

  }


  /* =======================================================
     FIX IMPORTANTE DEL ROUTER PROMO

     Il vecchio router usa il renderPromos
     privato del sistema originale.

     Da ora, per la route promos,
     obblighiamo l'utilizzo di
     window.renderPromos, cioè quello
     protetto dal sistema Supabase.
     ======================================================= */

  const mpFounderPreviousRender =
    typeof render ===
      "function"

      ? render
      : null;


  if (
    mpFounderPreviousRender
  ) {

    render =
      function (
        ...args
      ) {

        if (
          typeof route !==
            "undefined" &&

          route ===
            "promos" &&

          typeof window
            .renderPromos ===
            "function"
        ) {

          return window
            .renderPromos(
              ...args
            );

        }


        return mpFounderPreviousRender
          .apply(
            this,
            args
          );

      };


    window.render =
      render;

  }


  /* =======================================================
     ELIMINA LE VECCHIE CARTE DI PROVA
     SOLO FOUNDER
     ======================================================= */

  async function mpFounderResetTestPromos() {

    try {

      const isAdmin =
        typeof window
          .mpPromoSecureIsAdmin ===
          "function"

          ? await window
              .mpPromoSecureIsAdmin(
                true
              )

          : false;


      if (!isAdmin) {

        mpFounderToast(
          "Accesso founder richiesto"
        );

        return;
      }


      const confirmed =
        confirm(
          "Eliminare tutte le vecchie carte promo di prova da questo dispositivo?"
        );


      if (!confirmed) {
        return;
      }


      localStorage.removeItem(
        "matchpulse_promo_cards_v1"
      );


      localStorage.removeItem(
        "matchpulse_promo_photos_v1"
      );


      localStorage.setItem(
        "matchpulse_selected_card_v1",
        "base"
      );


      /*
        Riporta anche il Club
        alla carta base.
      */

      if (
        typeof window
          .mpSelectBaseCard ===
          "function"
      ) {

        try {

          await window
            .mpSelectBaseCard();

        } catch {}

      }


      mpFounderToast(
        "Carte promo di prova eliminate"
      );


      setTimeout(
        () => {

          if (
            typeof window
              .renderPromos ===
              "function"
          ) {

            window
              .renderPromos();

          }

        },
        80
      );

    } catch (
      error
    ) {

      console.error(
        "RESET PROMO FOUNDER:",
        error
      );


      mpFounderToast(
        error?.message ||
        "Errore eliminazione promo"
      );

    }

  }


  /* =======================================================
     CREA LINK PER IL TELEFONO
     ======================================================= */

  async function mpFounderCreatePhoneLink() {

    try {

      const isAdmin =
        typeof window
          .mpPromoSecureIsAdmin ===
          "function"

          ? await window
              .mpPromoSecureIsAdmin(
                true
              )

          : false;


      if (!isAdmin) {

        mpFounderToast(
          "Accesso founder richiesto"
        );

        return;
      }


      const {
        data,
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_admin_create_pair_token"
          );


      if (error) {
        throw error;
      }


      if (!data) {

        throw new Error(
          "Token non ricevuto"
        );

      }


      const link =
        `${
          MP_FOUNDER_PRODUCTION_URL
        }?mpFounderPair=${
          encodeURIComponent(
            String(data)
          )
        }`;


      const output =
        document
          .getElementById(
            "mpFounderPairOutput"
          );


      const input =
        document
          .getElementById(
            "mpFounderPairLink"
          );


      if (output) {

        output.hidden =
          false;

      }


      if (input) {

        input.value =
          link;

        input.select();

      }


      try {

        await navigator
          .clipboard
          .writeText(
            link
          );


        mpFounderToast(
          "Link copiato. Aprilo sul telefono entro 15 minuti."
        );

      } catch {

        mpFounderToast(
          "Link creato. Copialo e aprilo sul telefono."
        );

      }

    } catch (
      error
    ) {

      console.error(
        "CREAZIONE LINK FOUNDER:",
        error
      );


      mpFounderToast(
        error?.message ||
        "Impossibile creare il collegamento"
      );

    }

  }


  /* =======================================================
     COPIA LINK
     ======================================================= */

  async function mpFounderCopyPairLink() {

    const input =
      document
        .getElementById(
          "mpFounderPairLink"
        );


    if (
      !input ||
      !input.value
    ) {
      return;
    }


    try {

      await navigator
        .clipboard
        .writeText(
          input.value
        );


      mpFounderToast(
        "Link copiato"
      );

    } catch {

      input.select();

      mpFounderToast(
        "Link selezionato"
      );

    }

  }


  /* =======================================================
     AGGIUNGE STRUMENTI AL PANNELLO FOUNDER
     ======================================================= */

  function mpFounderEnhancePanel() {

    const panel =
      document
        .getElementById(
          "mpPromoSecureAdmin"
        );


    if (
      !panel ||
      panel.querySelector(
        "#mpFounderTools"
      )
    ) {
      return;
    }


    const header =
      panel.querySelector(
        ".mp-promo-secure-head"
      );


    if (!header) {
      return;
    }


    header.insertAdjacentHTML(
      "afterend",
      `

        <section
          id="mpFounderTools"
          class="mp-founder-tools"
        >

          <div
            class="mp-founder-tools-copy"
          >

            <span>
              CONTROLLO FOUNDER
            </span>

            <strong>
              Dispositivi e test
            </strong>

            <small>
              Collega il telefono oppure
              elimina le vecchie promo
              create durante i test.
            </small>

          </div>


          <div
            class="mp-founder-tools-actions"
          >

            <button
              type="button"
              class="primary-btn"

              onclick="
                mpFounderCreatePhoneLink()
              "
            >
              COLLEGA TELEFONO
            </button>


            <button
              type="button"
              class="danger-btn"

              onclick="
                mpFounderResetTestPromos()
              "
            >
              ELIMINA CARTE DI PROVA
            </button>

          </div>


          <div
            id="mpFounderPairOutput"
            class="mp-founder-pair-output"
            hidden
          >

            <span>
              LINK VALIDO 15 MINUTI
            </span>


            <div>

              <input
                id="mpFounderPairLink"
                type="text"
                readonly
              >


              <button
                type="button"
                class="secondary-btn"

                onclick="
                  mpFounderCopyPairLink()
                "
              >
                COPIA
              </button>

            </div>


            <small>
              Invia questo link al tuo telefono
              e aprilo nella versione online
              di MatchPulse.
            </small>

          </div>

        </section>

      `
    );

  }


  /* =======================================================
     OSSERVA IL PANNELLO

     Appena il sistema sicuro lo crea,
     aggiungiamo gli strumenti.
     ======================================================= */

  const mpFounderObserver =
    new MutationObserver(
      () => {

        mpFounderEnhancePanel();

      }
    );


  mpFounderObserver.observe(
    document.body,
    {
      childList:
        true,

      subtree:
        true
    }
  );


  /* =======================================================
     TELEFONO:
     RICEVE IL TOKEN DAL LINK
     ======================================================= */

  async function mpFounderClaimFromUrl() {

    const currentUrl =
      new URL(
        window.location.href
      );


    const token =
      currentUrl
        .searchParams
        .get(
          "mpFounderPair"
        );


    if (!token) {
      return;
    }


    try {

      /*
        Sul telefono crea/recupera
        prima il suo utente Supabase.
      */

      if (
        typeof window
          .mpEnsureClubAuth ===
          "function"
      ) {

        await window
          .mpEnsureClubAuth();

      } else if (
        typeof mpEnsureClubAuth ===
          "function"
      ) {

        await mpEnsureClubAuth();

      }


      const {
        data,
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_claim_admin_pair_token",
            {
              p_token:
                token
            }
          );


      if (error) {
        throw error;
      }


      if (
        data !==
        true
      ) {

        throw new Error(
          "Link scaduto o già utilizzato"
        );

      }


      /*
        Toglie il token dall'indirizzo,
        così non rimane visibile.
      */

      currentUrl
        .searchParams
        .delete(
          "mpFounderPair"
        );


      window.history
        .replaceState(
          {},
          document.title,
          currentUrl.pathname +
          (
            currentUrl.search ||
            ""
          ) +
          (
            currentUrl.hash ||
            ""
          )
        );


      if (
        typeof window
          .mpPromoSecureIsAdmin ===
          "function"
      ) {

        await window
          .mpPromoSecureIsAdmin(
            true
          );

      }


      mpFounderToast(
        "Telefono collegato come founder"
      );


      /*
        Se siamo già nella pagina Promo
        la aggiorna.
      */

      setTimeout(
        () => {

          if (
            typeof route !==
              "undefined" &&
            route ===
              "promos" &&
            typeof window
              .renderPromos ===
              "function"
          ) {

            window
              .renderPromos();

          }

        },
        100
      );

    } catch (
      error
    ) {

      console.error(
        "COLLEGAMENTO FOUNDER:",
        error
      );


      mpFounderToast(
        error?.message ||
        "Collegamento founder non riuscito"
      );

    }

  }


  /* =======================================================
     GLOBALI
     ======================================================= */

  window.mpFounderCreatePhoneLink =
    mpFounderCreatePhoneLink;


  window.mpFounderCopyPairLink =
    mpFounderCopyPairLink;


  window.mpFounderResetTestPromos =
    mpFounderResetTestPromos;


  /* =======================================================
     AVVIO
     ======================================================= */

  mpFounderClaimFromUrl();


  /*
    Se hai aperto app.js mentre eri
    già nella pagina Promo, forza
    subito il renderer corretto.
  */

  setTimeout(
    () => {

      if (
        typeof route !==
          "undefined" &&
        route ===
          "promos" &&
        typeof window
          .renderPromos ===
          "function"
      ) {

        window
          .renderPromos();

      }


      mpFounderEnhancePanel();

    },
    350
  );

})();

/* =========================================================
   MATCHPULSE
   FOUNDER PANEL UI FIX V3
   CALENDARIO IN MODALE SEPARATA
   ========================================================= */

(function () {

  if (
    window.MP_FOUNDER_PANEL_UI_V3_READY
  ) {
    return;
  }

  window.MP_FOUNDER_PANEL_UI_V3_READY =
    true;


  /* =======================================================
     APRI
     ======================================================= */

  function mpOpenFounderPanel() {

    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );

    if (!panel) {
      return;
    }


    panel.classList.add(
      "mp-founder-overlay",
      "is-open"
    );


    document.body.classList.add(
      "mp-founder-panel-open"
    );


    /*
      Inserisce il tasto chiudi
      una sola volta.
    */

    if (
      !panel.querySelector(
        ".mp-founder-overlay-close"
      )
    ) {

      panel.insertAdjacentHTML(
        "afterbegin",
        `
          <button
            type="button"
            class="mp-founder-overlay-close"
            onclick="mpCloseFounderPanel()"
            aria-label="Chiudi pannello founder"
          >
            ×
          </button>
        `
      );

    }


    panel.scrollTop = 0;
  }


  /* =======================================================
     CHIUDI
     ======================================================= */

  function mpCloseFounderPanel() {

    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );

    panel?.classList.remove(
      "is-open"
    );


    document.body.classList.remove(
      "mp-founder-panel-open"
    );
  }


  /* =======================================================
     PULSANTE FOUNDER
     ======================================================= */

  function mpFounderInstallLauncher() {

    const page =
      document.querySelector(
        ".mp-promos-page"
      );


    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );


    if (
      !page ||
      !panel
    ) {
      return;
    }


    /*
      Se il pannello esiste significa
      che Supabase ha già confermato
      che questo utente è founder.
    */

    panel.classList.add(
      "mp-founder-overlay"
    );


    if (
      page.querySelector(
        "#mpFounderLauncher"
      )
    ) {
      return;
    }


    const hero =
      page.querySelector(
        ".mp-promos-hero"
      );


    const button =
      document.createElement(
        "button"
      );


    button.id =
      "mpFounderLauncher";

    button.type =
      "button";

    button.className =
      "mp-founder-launcher";

    button.innerHTML = `
      <span>⚙</span>

      <div>
        <small>
          MATCHPULSE
        </small>

        <strong>
          FOUNDER
        </strong>
      </div>

      <b>→</b>
    `;


    button.onclick =
      mpOpenFounderPanel;


    if (hero) {

      hero.insertAdjacentElement(
        "afterend",
        button
      );

    } else {

      page.prepend(
        button
      );

    }
  }


  /* =======================================================
     ESC PER CHIUDERE SU PC
     ======================================================= */

  document.addEventListener(
    "keydown",
    event => {

      if (
        event.key ===
        "Escape"
      ) {

        mpCloseFounderPanel();

      }

    }
  );


  /* =======================================================
     OSSERVA IL PANNELLO FOUNDER

     Il calendario viene creato
     asincronamente dopo il controllo
     Supabase.
     ======================================================= */

  const observer =
    new MutationObserver(
      () => {

        mpFounderInstallLauncher();

      }
    );


  observer.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );


  window.mpOpenFounderPanel =
    mpOpenFounderPanel;

  window.mpCloseFounderPanel =
    mpCloseFounderPanel;


  setTimeout(
    mpFounderInstallLauncher,
    300
  );

})();

/* =========================================================
   MATCHPULSE
   ACCOUNT + CLOUD SYNC COMPLETO V1
   ========================================================= */

(function () {

  if (
    window.MP_CLOUD_SYNC_V1_READY
  ) {
    return;
  }


  window.MP_CLOUD_SYNC_V1_READY =
    true;


  const MP_CLOUD_TABLE =
    "matchpulse_cloud_state";


  const MP_CLOUD_META_KEY =
    "matchpulse_cloud_meta_v1";


  const MP_CLOUD_LINKED_KEY =
    "matchpulse_cloud_linked_v1";


  const MP_CLOUD_EXCLUDED_KEYS =
    new Set([
      "matchpulse_promo_admin_v1",
      "matchpulse_avatar_sync_v1",
      MP_CLOUD_META_KEY,
      MP_CLOUD_LINKED_KEY
    ]);


  let MP_CLOUD_APPLYING =
    false;


  let MP_CLOUD_ACTIVE_USER =
    "";


  let MP_CLOUD_PUSH_TIMER =
    null;


  let MP_CLOUD_CHECK_RUNNING =
    false;


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpCloudToast(
    text
  ) {

    if (
      typeof mpClubToast ===
      "function"
    ) {

      mpClubToast(text);
      return;

    }


    if (
      typeof toast ===
      "function"
    ) {

      toast(text);

    }

  }


  function mpCloudEscape(
    value
  ) {

    if (
      typeof escapeHtml ===
      "function"
    ) {

      return escapeHtml(
        value
      );

    }


    return String(
      value ?? ""
    )
      .replaceAll(
        "&",
        "&amp;"
      )
      .replaceAll(
        "<",
        "&lt;"
      )
      .replaceAll(
        ">",
        "&gt;"
      )
      .replaceAll(
        '"',
        "&quot;"
      )
      .replaceAll(
        "'",
        "&#039;"
      );
  }


  function mpCloudShouldSyncKey(
    key
  ) {

    const value =
      String(
        key || ""
      );


    if (
      !value.startsWith(
        "matchpulse"
      )
    ) {
      return false;
    }


    if (
      value.startsWith(
        "matchpulse_cloud_"
      )
    ) {
      return false;
    }


    if (
      MP_CLOUD_EXCLUDED_KEYS
        .has(value)
    ) {
      return false;
    }


    return true;
  }


  function mpCloudReadMeta() {

    try {

      const data =
        JSON.parse(
          localStorage.getItem(
            MP_CLOUD_META_KEY
          ) || "{}"
        );


      return (
        data &&
        typeof data ===
          "object"
      )
        ? data
        : {};

    } catch {

      return {};

    }

  }


  function mpCloudSaveMeta(
    patch
  ) {

    const current =
      mpCloudReadMeta();


    localStorage.setItem(
      MP_CLOUD_META_KEY,
      JSON.stringify({
        ...current,
        ...patch
      })
    );

  }


  /* =======================================================
     STATO COMPLETO MATCHPULSE

     Salviamo tutti i dati MatchPulse,
     ma NON token Supabase,
     cache auth o vecchio admin locale.
     ======================================================= */

  function mpCloudSnapshot() {

    const state = {};


    for (
      let index = 0;
      index < localStorage.length;
      index += 1
    ) {

      const key =
        localStorage.key(
          index
        );


      if (
        !mpCloudShouldSyncKey(
          key
        )
      ) {
        continue;
      }


      state[key] =
        localStorage.getItem(
          key
        );

    }


    return state;
  }


  function mpCloudApplyState(
    state
  ) {

    const cloudState =
      (
        state &&
        typeof state ===
          "object" &&
        !Array.isArray(state)
      )
        ? state
        : {};


    MP_CLOUD_APPLYING =
      true;


    try {

      /*
        Prima eliminiamo le chiavi
        sincronizzabili che il Cloud
        non contiene più.

        Serve anche per sincronizzare
        correttamente le eliminazioni.
      */

      const currentKeys =
        [];


      for (
        let index = 0;
        index < localStorage.length;
        index += 1
      ) {

        const key =
          localStorage.key(
            index
          );


        if (
          mpCloudShouldSyncKey(
            key
          )
        ) {

          currentKeys.push(
            key
          );

        }

      }


      currentKeys
        .forEach(
          key => {

            if (
              !Object.prototype
                .hasOwnProperty
                .call(
                  cloudState,
                  key
                )
            ) {

              localStorage.removeItem(
                key
              );

            }

          }
        );


      Object.entries(
        cloudState
      )
        .forEach(
          ([
            key,
            value
          ]) => {

            if (
              !mpCloudShouldSyncKey(
                key
              )
            ) {
              return;
            }


            if (
              value ===
                null ||
              value ===
                undefined
            ) {

              localStorage.removeItem(
                key
              );

              return;
            }


            localStorage.setItem(
              key,
              String(value)
            );

          }
        );

    } finally {

      MP_CLOUD_APPLYING =
        false;

    }

  }


  /* =======================================================
     UTENTE
     ======================================================= */

  async function mpCloudGetUser() {

    if (
      typeof matchpulseSupabase ===
        "undefined" ||
      !matchpulseSupabase
    ) {

      throw new Error(
        "Supabase non configurato"
      );

    }


    if (
      typeof window
        .mpEnsureClubAuth ===
        "function"
    ) {

      await window
        .mpEnsureClubAuth();

    } else if (
      typeof mpEnsureClubAuth ===
        "function"
    ) {

      await mpEnsureClubAuth();

    }


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .auth
        .getUser();


    if (error) {
      throw error;
    }


    if (!data?.user) {

      throw new Error(
        "Utente MatchPulse non trovato"
      );

    }


    return data.user;
  }


  function mpCloudIsPermanent(
    user
  ) {

    return Boolean(
      user &&
      user.is_anonymous !==
        true &&
      user.email
    );

  }


  /* =======================================================
     LEGGI CLOUD
     ======================================================= */

  async function mpCloudFetch() {

    const user =
      await mpCloudGetUser();


    if (
      !mpCloudIsPermanent(
        user
      )
    ) {

      return {
        user,
        cloud: null
      };

    }


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .from(
          MP_CLOUD_TABLE
        )
        .select(
          `
            state,
            updated_at
          `
        )
        .eq(
          "user_id",
          user.id
        )
        .maybeSingle();


    if (error) {
      throw error;
    }


    return {
      user,
      cloud:
        data || null
    };
  }


  /* =======================================================
     CARICA QUESTO DISPOSITIVO
     ======================================================= */

  async function mpCloudPushNow(
    options = {}
  ) {

    const silent =
      options.silent ===
      true;


    const user =
      await mpCloudGetUser();


    if (
      !mpCloudIsPermanent(
        user
      )
    ) {

      throw new Error(
        "Prima collega un account MatchPulse"
      );

    }


    const state =
      mpCloudSnapshot();


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .from(
          MP_CLOUD_TABLE
        )
        .upsert(
          {
            user_id:
              user.id,

            state:
              state
          },
          {
            onConflict:
              "user_id"
          }
        )
        .select(
          "updated_at"
        )
        .single();


    if (error) {
      throw error;
    }


    MP_CLOUD_ACTIVE_USER =
      user.id;


    localStorage.setItem(
      MP_CLOUD_LINKED_KEY,
      user.id
    );


    mpCloudSaveMeta({

      user_id:
        user.id,

      last_server_at:
        data?.updated_at ||
        new Date()
          .toISOString(),

      dirty_at:
        null,

      last_action:
        "push"

    });


    if (!silent) {

      mpCloudToast(
        "Dati MatchPulse salvati nel Cloud"
      );

    }


    return data;
  }


  /* =======================================================
     SCARICA CLOUD
     ======================================================= */

  async function mpCloudPullNow(
    options = {}
  ) {

    const reload =
      options.reload !==
      false;


    const silent =
      options.silent ===
      true;


    const {
      user,
      cloud
    } =
      await mpCloudFetch();


    if (
      !mpCloudIsPermanent(
        user
      )
    ) {

      throw new Error(
        "Accedi prima al tuo account MatchPulse"
      );

    }


    if (
      !cloud?.state
    ) {

      throw new Error(
        "Non esistono ancora dati MatchPulse nel Cloud"
      );

    }


    mpCloudApplyState(
      cloud.state
    );


    MP_CLOUD_ACTIVE_USER =
      user.id;


    localStorage.setItem(
      MP_CLOUD_LINKED_KEY,
      user.id
    );


    mpCloudSaveMeta({

      user_id:
        user.id,

      last_server_at:
        cloud.updated_at,

      dirty_at:
        null,

      last_action:
        "pull"

    });


    if (!silent) {

      mpCloudToast(
        "Dati scaricati dal Cloud"
      );

    }


    if (reload) {

      setTimeout(
        () => {

          location.reload();

        },
        250
      );

    }


    return cloud;
  }


  /* =======================================================
     CONTROLLA SE IL CLOUD È PIÙ NUOVO
     ======================================================= */

  async function mpCloudCheckRemote() {

    if (
      MP_CLOUD_CHECK_RUNNING ||
      !MP_CLOUD_ACTIVE_USER
    ) {
      return;
    }


    MP_CLOUD_CHECK_RUNNING =
      true;


    try {

      const {
        user,
        cloud
      } =
        await mpCloudFetch();


      if (
        !cloud ||
        user.id !==
          MP_CLOUD_ACTIVE_USER
      ) {
        return;
      }


      const meta =
        mpCloudReadMeta();


      const remoteTime =
        new Date(
          cloud.updated_at
        ).getTime();


      const knownTime =
        new Date(
          meta.last_server_at ||
          0
        ).getTime();


      if (
        !Number.isFinite(
          remoteTime
        ) ||
        remoteTime <=
          knownTime
      ) {
        return;
      }


      const dirtyTime =
        meta.dirty_at
          ? new Date(
              meta.dirty_at
            ).getTime()
          : 0;


      /*
        Caso rarissimo:
        entrambi i dispositivi hanno
        modifiche non ancora sincronizzate.

        Se questa modifica locale è
        successiva al Cloud, inviamo
        questo dispositivo.

        Altrimenti vince il Cloud.
      */

      if (
        dirtyTime &&
        dirtyTime >
          remoteTime
      ) {

        await mpCloudPushNow({
          silent: true
        });

        return;
      }


      await mpCloudPullNow({
        silent: true,
        reload: true
      });


    } catch (
      error
    ) {

      console.warn(
        "Controllo Cloud MatchPulse:",
        error
      );

    } finally {

      MP_CLOUD_CHECK_RUNNING =
        false;

    }

  }


  /* =======================================================
     DEBOUNCE PUSH
     ======================================================= */

  function mpCloudSchedulePush() {

    if (
      MP_CLOUD_APPLYING ||
      !MP_CLOUD_ACTIVE_USER
    ) {
      return;
    }


    mpCloudSaveMeta({
      dirty_at:
        new Date()
          .toISOString()
    });


    clearTimeout(
      MP_CLOUD_PUSH_TIMER
    );


    MP_CLOUD_PUSH_TIMER =
      setTimeout(
        async () => {

          try {

            await mpCloudPushNow({
              silent: true
            });

          } catch (
            error
          ) {

            console.warn(
              "Auto Cloud MatchPulse:",
              error
            );

          }

        },
        1200
      );
  }


  /* =======================================================
     OSSERVA TUTTI I SALVATAGGI MATCHPULSE
     ======================================================= */

  const mpCloudOriginalSetItem =
    Storage.prototype
      .setItem;


  const mpCloudOriginalRemoveItem =
    Storage.prototype
      .removeItem;


  Storage.prototype.setItem =
    function (
      key,
      value
    ) {

      const result =
        mpCloudOriginalSetItem
          .call(
            this,
            key,
            value
          );


      if (
        this ===
          localStorage &&
        mpCloudShouldSyncKey(
          key
        ) &&
        !MP_CLOUD_APPLYING
      ) {

        mpCloudSchedulePush();

      }


      return result;
    };


  Storage.prototype.removeItem =
    function (
      key
    ) {

      const result =
        mpCloudOriginalRemoveItem
          .call(
            this,
            key
          );


      if (
        this ===
          localStorage &&
        mpCloudShouldSyncKey(
          key
        ) &&
        !MP_CLOUD_APPLYING
      ) {

        mpCloudSchedulePush();

      }


      return result;
    };


  /* =======================================================
     TRASFORMA IL PROFILO PC
     DA ANONIMO A ACCOUNT VERO
     ======================================================= */

  async function mpCloudAttachEmail() {

    const input =
      document.getElementById(
        "mpCloudNewEmail"
      );


    const email =
      String(
        input?.value || ""
      )
        .trim()
        .toLowerCase();


    if (
      !email ||
      !email.includes("@")
    ) {

      mpCloudToast(
        "Inserisci un'email valida"
      );

      return;
    }


    try {

      const user =
        await mpCloudGetUser();


      if (
        mpCloudIsPermanent(
          user
        )
      ) {

        mpCloudToast(
          "Questo dispositivo ha già un account"
        );

        await mpCloudRefreshPanel();

        return;
      }


      const {
        error
      } =
        await matchpulseSupabase
          .auth
          .updateUser({
            email
          });


      if (error) {
        throw error;
      }


      mpCloudToast(
        "Email inviata. Confermala e poi torna in MatchPulse."
      );


      await mpCloudRefreshPanel();


    } catch (
      error
    ) {

      console.error(
        "COLLEGA EMAIL MATCHPULSE:",
        error
      );


      mpCloudToast(
        error?.message ||
        "Impossibile collegare l'email"
      );

    }

  }


  /* =======================================================
     IMPOSTA PASSWORD DOPO LA VERIFICA EMAIL

     SUBITO DOPO CARICA QUESTO PC NEL CLOUD.
     ======================================================= */

  async function mpCloudSetPassword() {

    const input =
      document.getElementById(
        "mpCloudNewPassword"
      );


    const password =
      String(
        input?.value || ""
      );


    if (
      password.length <
      8
    ) {

      mpCloudToast(
        "Usa una password di almeno 8 caratteri"
      );

      return;
    }


    try {

      const {
        error
      } =
        await matchpulseSupabase
          .auth
          .updateUser({
            password
          });


      if (error) {
        throw error;
      }


      /*
        Il PC è la sorgente originale
        dei dati, quindi appena
        l'account è pronto lo
        salviamo nel Cloud.
      */

      await mpCloudPushNow({
        silent: true
      });


      mpCloudToast(
        "Account MatchPulse creato e dati caricati nel Cloud"
      );


      await mpCloudRefreshPanel();


    } catch (
      error
    ) {

      console.error(
        "PASSWORD MATCHPULSE:",
        error
      );


      mpCloudToast(
        error?.message ||
        "Prima conferma l'email ricevuta"
      );

    }

  }


  /* =======================================================
     TELEFONO / ALTRO PC:
     ACCEDI ALLO STESSO ACCOUNT
     ======================================================= */

  async function mpCloudLoginExisting() {

    const email =
      String(
        document.getElementById(
          "mpCloudLoginEmail"
        )?.value || ""
      )
        .trim()
        .toLowerCase();


    const password =
      String(
        document.getElementById(
          "mpCloudLoginPassword"
        )?.value || ""
      );


    if (
      !email ||
      !password
    ) {

      mpCloudToast(
        "Inserisci email e password"
      );

      return;
    }


    try {

      /*
        Salviamo l'UUID anonimo
        solo a scopo diagnostico.
      */

      const previousUser =
        await mpCloudGetUser();


      const {
        data,
        error
      } =
        await matchpulseSupabase
          .auth
          .signInWithPassword({
            email,
            password
          });


      if (error) {
        throw error;
      }


      const user =
        data?.user;


      if (!user) {

        throw new Error(
          "Accesso MatchPulse non riuscito"
        );

      }


      console.log(
        "MATCHPULSE CLOUD LOGIN:",
        {
          previousUser:
            previousUser?.id,

          connectedUser:
            user.id
        }
      );


      /*
        Adesso il telefono usa
        ESATTAMENTE lo stesso UUID
        del PC.

        Scarichiamo i dati del PC.
      */

      const {
        data: cloud,
        error: cloudError
      } =
        await matchpulseSupabase
          .from(
            MP_CLOUD_TABLE
          )
          .select(
            "state,updated_at"
          )
          .eq(
            "user_id",
            user.id
          )
          .maybeSingle();


      if (cloudError) {
        throw cloudError;
      }


      if (
        !cloud?.state
      ) {

        MP_CLOUD_ACTIVE_USER =
          user.id;


        mpCloudToast(
          "Account collegato, ma il Cloud è ancora vuoto"
        );


        await mpCloudRefreshPanel();

        return;
      }


      const confirmed =
        confirm(
          "ACCOUNT MATCHPULSE TROVATO\n\n" +
          "Vuoi scaricare su questo dispositivo " +
          "profilo, partite, carta, PlayStyle, promo " +
          "e tutte le impostazioni salvate sul Cloud?\n\n" +
          "I dati locali di questo dispositivo verranno sostituiti."
        );


      if (!confirmed) {

        await mpCloudRefreshPanel();

        return;
      }


      mpCloudApplyState(
        cloud.state
      );


      MP_CLOUD_ACTIVE_USER =
        user.id;


      localStorage.setItem(
        MP_CLOUD_LINKED_KEY,
        user.id
      );


      mpCloudSaveMeta({

        user_id:
          user.id,

        last_server_at:
          cloud.updated_at,

        dirty_at:
          null,

        last_action:
          "login-pull"

      });


      mpCloudToast(
        "Telefono collegato allo stesso profilo MatchPulse"
      );


      setTimeout(
        () => {

          location.reload();

        },
        350
      );


    } catch (
      error
    ) {

      console.error(
        "LOGIN MATCHPULSE CLOUD:",
        error
      );


      mpCloudToast(
        error?.message ||
        "Email o password non valide"
      );

    }

  }


  /* =======================================================
     PULSANTI MANUALI
     ======================================================= */

  async function mpCloudManualPush() {

    const confirmed =
      confirm(
        "Inviare i dati di QUESTO dispositivo nel Cloud?\n\n" +
        "Questa versione diventerà quella sincronizzata sugli altri dispositivi."
      );


    if (!confirmed) {
      return;
    }


    try {

      await mpCloudPushNow();

      await mpCloudRefreshPanel();

    } catch (
      error
    ) {

      console.error(
        error
      );


      mpCloudToast(
        error?.message ||
        "Errore caricamento Cloud"
      );

    }

  }


  async function mpCloudManualPull() {

    const confirmed =
      confirm(
        "Scaricare i dati dal Cloud?\n\n" +
        "I dati MatchPulse presenti su questo dispositivo verranno sostituiti."
      );


    if (!confirmed) {
      return;
    }


    try {

      await mpCloudPullNow({
        reload: true
      });

    } catch (
      error
    ) {

      console.error(
        error
      );


      mpCloudToast(
        error?.message ||
        "Errore download Cloud"
      );

    }

  }


  /* =======================================================
     PANNELLO CLOUD
     ======================================================= */

  function mpCloudClosePanel() {

    document.getElementById(
      "mpCloudAccountOverlay"
    )?.remove();


    document.body.classList.remove(
      "mp-cloud-panel-open"
    );

  }


  async function mpCloudRefreshPanel() {

    const status =
      document.getElementById(
        "mpCloudAccountStatus"
      );


    const anonymousArea =
      document.getElementById(
        "mpCloudAnonymousArea"
      );


    const syncArea =
      document.getElementById(
        "mpCloudSyncArea"
      );


    if (!status) {
      return;
    }


    status.innerHTML =
      "Controllo account...";


    try {

      const user =
        await mpCloudGetUser();


      const permanent =
        mpCloudIsPermanent(
          user
        );


      if (!permanent) {

        status.innerHTML = `
          <span>ACCOUNT ATTUALE</span>

          <strong>
            PROFILO LOCALE
          </strong>

          <p>
            Questo dispositivo usa ancora
            un'identità anonima Supabase.
          </p>
        `;


        if (
          anonymousArea
        ) {

          anonymousArea.hidden =
            false;

        }


        if (syncArea) {

          syncArea.hidden =
            true;

        }


        return;
      }


      if (
        anonymousArea
      ) {

        anonymousArea.hidden =
          true;

      }


      const {
        cloud
      } =
        await mpCloudFetch();


      const linked =
        localStorage.getItem(
          MP_CLOUD_LINKED_KEY
        ) === user.id;


      status.innerHTML = `
        <span>
          ACCOUNT MATCHPULSE
        </span>

        <strong>
          ${mpCloudEscape(
            user.email
          )}
        </strong>

        <p>
          UUID:
          ${mpCloudEscape(
            user.id
          )}
        </p>

        <div class="
          mp-cloud-state-badges
        ">

          <b>
            ${
              cloud
                ? "CLOUD PRESENTE"
                : "CLOUD VUOTO"
            }
          </b>

          <b>
            ${
              linked
                ? "SYNC ATTIVA"
                : "DISPOSITIVO NON INIZIALIZZATO"
            }
          </b>

        </div>
      `;


      if (syncArea) {

        syncArea.hidden =
          false;

      }


      const cloudInfo =
        document.getElementById(
          "mpCloudServerInfo"
        );


      if (cloudInfo) {

        cloudInfo.textContent =
          cloud?.updated_at
            ? `Ultima sincronizzazione Cloud: ${
                new Date(
                  cloud.updated_at
                ).toLocaleString(
                  "it-IT"
                )
              }`
            : "Nessun salvataggio Cloud ancora presente.";

      }


    } catch (
      error
    ) {

      status.innerHTML = `
        <strong>
          ERRORE CLOUD
        </strong>

        <p>
          ${mpCloudEscape(
            error?.message ||
            "Errore sconosciuto"
          )}
        </p>
      `;

    }

  }


  function mpCloudOpenPanel() {

    document.getElementById(
      "mpCloudAccountOverlay"
    )?.remove();


    document.body
      .insertAdjacentHTML(
        "beforeend",
        `
          <div
            id="mpCloudAccountOverlay"
            class="mp-cloud-overlay"
          >

            <section
              class="mp-cloud-panel"
            >

              <header
                class="mp-cloud-head"
              >

                <div>
                  <span>
                    MATCHPULSE CLOUD
                  </span>

                  <h2>
                    Un solo profilo
                  </h2>

                  <p>
                    PC, telefono e PWA
                    usano lo stesso account
                    e gli stessi dati.
                  </p>
                </div>


                <button
                  type="button"
                  onclick="
                    mpCloudClosePanel()
                  "
                >
                  ×
                </button>

              </header>


              <div
                id="mpCloudAccountStatus"
                class="mp-cloud-account-status"
              >
                Controllo account...
              </div>


              <section
                id="mpCloudAnonymousArea"
                class="mp-cloud-auth-area"
              >

                <div
                  class="mp-cloud-auth-box"
                >

                  <span>
                    QUESTO È IL PC PRINCIPALE?
                  </span>

                  <h3>
                    Trasforma il profilo
                    attuale in un account
                  </h3>

                  <p>
                    Fallo sul dispositivo
                    che possiede già i dati
                    corretti di MatchPulse.
                  </p>


                  <input
                    id="mpCloudNewEmail"
                    type="email"
                    autocomplete="email"
                    placeholder="La tua email"
                  >


                  <button
                    type="button"
                    class="primary-btn"
                    onclick="
                      mpCloudAttachEmail()
                    "
                  >
                    1. COLLEGA EMAIL
                  </button>


                  <div
                    class="mp-cloud-divider"
                  >
                    DOPO AVER CONFERMATO L'EMAIL
                  </div>


                  <input
                    id="mpCloudNewPassword"
                    type="password"
                    autocomplete="new-password"
                    placeholder="Password · minimo 8 caratteri"
                  >


                  <button
                    type="button"
                    class="secondary-btn"
                    onclick="
                      mpCloudSetPassword()
                    "
                  >
                    2. IMPOSTA PASSWORD E CARICA CLOUD
                  </button>

                </div>


                <div
                  class="mp-cloud-auth-box"
                >

                  <span>
                    TELEFONO / ALTRO DISPOSITIVO
                  </span>

                  <h3>
                    Ho già un account
                  </h3>

                  <p>
                    Usa la stessa email
                    e password create
                    sul PC principale.
                  </p>


                  <input
                    id="mpCloudLoginEmail"
                    type="email"
                    autocomplete="email"
                    placeholder="Email MatchPulse"
                  >


                  <input
                    id="mpCloudLoginPassword"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Password"
                  >


                  <button
                    type="button"
                    class="primary-btn"
                    onclick="
                      mpCloudLoginExisting()
                    "
                  >
                    ACCEDI E SCARICA IL PROFILO
                  </button>

                </div>

              </section>


              <section
                id="mpCloudSyncArea"
                class="mp-cloud-sync-area"
                hidden
              >

                <span>
                  SINCRONIZZAZIONE
                </span>

                <h3>
                  Dati MatchPulse
                </h3>


                <p
                  id="mpCloudServerInfo"
                ></p>


                <div
                  class="mp-cloud-sync-actions"
                >

                  <button
                    type="button"
                    class="primary-btn"
                    onclick="
                      mpCloudManualPush()
                    "
                  >
                    ↑
                    INVIA QUESTO DISPOSITIVO
                  </button>


                  <button
                    type="button"
                    class="secondary-btn"
                    onclick="
                      mpCloudManualPull()
                    "
                  >
                    ↓
                    SCARICA DAL CLOUD
                  </button>

                </div>


                <div
                  class="mp-cloud-sync-copy"
                >

                  <strong>
                    Sincronizzazione automatica
                  </strong>

                  <p>
                    Dopo la prima inizializzazione,
                    MatchPulse sincronizza
                    automaticamente le modifiche
                    e controlla il Cloud quando
                    torni nell'app.
                  </p>

                </div>

              </section>

            </section>

          </div>
        `
      );


    document.body.classList.add(
      "mp-cloud-panel-open"
    );


    mpCloudRefreshPanel();

  }


  /* =======================================================
     AGGIUNGE CLOUD AL PROFILO
     ======================================================= */

  function mpCloudInjectProfileHub() {

    const panel =
      document.querySelector(
        ".profile-hub-panel"
      );


    if (
      !panel ||
      panel.querySelector(
        "#mpCloudHubCard"
      )
    ) {
      return;
    }


    panel.insertAdjacentHTML(
      "beforeend",
      `
        <section
          id="mpCloudHubCard"
          class="mp-cloud-hub-card"
        >

          <div>
            <span>
              ☁ MATCHPULSE CLOUD
            </span>

            <strong>
              PC + TELEFONO
            </strong>

            <small>
              Profilo, storico, carta,
              PlayStyle, promo e preferenze
              sincronizzati.
            </small>
          </div>


          <button
            type="button"
            class="primary-btn"
            onclick="
              mpCloudOpenPanel()
            "
          >
            GESTISCI CLOUD
          </button>

        </section>
      `
    );

  }


  const mpCloudPreviousProfileHub =
    typeof window.openProfileHub ===
      "function"
      ? window.openProfileHub
      : null;


  if (
    mpCloudPreviousProfileHub
  ) {

    function mpCloudOpenProfileHub(
      ...args
    ) {

      const result =
        mpCloudPreviousProfileHub
          .apply(
            this,
            args
          );


      setTimeout(
        mpCloudInjectProfileHub,
        20
      );


      return result;
    }


    try {

      openProfileHub =
        mpCloudOpenProfileHub;

    } catch {}


    window.openProfileHub =
      mpCloudOpenProfileHub;

  }


  /* =======================================================
     VECCHIO COLLEGA TELEFONO FOUNDER

     NON USA PIÙ IL LINK.

     Se esiste ancora il vecchio pulsante,
     apre semplicemente MatchPulse Cloud.
     ======================================================= */

  window.mpFounderCreatePhoneLink =
    mpCloudOpenPanel;


  function mpCloudRepairFounderButton() {

    const tools =
      document.getElementById(
        "mpFounderTools"
      );


    if (!tools) {
      return;
    }


    const buttons =
      [
        ...tools.querySelectorAll(
          "button"
        )
      ];


    const phoneButton =
      buttons.find(
        button =>
          button.textContent
            .toUpperCase()
            .includes(
              "COLLEGA TELEFONO"
            )
      );


    if (phoneButton) {

      phoneButton.textContent =
        "CLOUD / TELEFONO";


      phoneButton.onclick =
        mpCloudOpenPanel;

    }


    document.getElementById(
      "mpFounderPairOutput"
    )?.remove();

  }


  const mpCloudObserver =
    new MutationObserver(
      () => {

        mpCloudInjectProfileHub();

        mpCloudRepairFounderButton();

      }
    );


  mpCloudObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );


  /* =======================================================
     AVVIO AUTO SYNC
     ======================================================= */

  async function mpCloudBoot() {

    try {

      const user =
        await mpCloudGetUser();


      if (
        !mpCloudIsPermanent(
          user
        )
      ) {
        return;
      }


      const linkedId =
        localStorage.getItem(
          MP_CLOUD_LINKED_KEY
        );


      /*
        Un dispositivo nuovo NON può
        sovrascrivere automaticamente
        il Cloud.

        Prima deve fare login e scaricare.
      */

      if (
        linkedId !==
        user.id
      ) {
        return;
      }


      MP_CLOUD_ACTIVE_USER =
        user.id;


      await mpCloudCheckRemote();


    } catch (
      error
    ) {

      console.warn(
        "Avvio MatchPulse Cloud:",
        error
      );

    }

  }


  document.addEventListener(
    "visibilitychange",
    () => {

      if (
        document.visibilityState ===
          "visible"
      ) {

        setTimeout(
          mpCloudCheckRemote,
          400
        );

      }

    }
  );


  window.addEventListener(
    "focus",
    () => {

      setTimeout(
        mpCloudCheckRemote,
        400
      );

    }
  );


  window.addEventListener(
    "online",
    () => {

      setTimeout(
        async () => {

          await mpCloudCheckRemote();

          mpCloudSchedulePush();

        },
        300
      );

    }
  );


  setInterval(
    () => {

      if (
        document.visibilityState ===
          "visible"
      ) {

        mpCloudCheckRemote();

      }

    },
    60000
  );


  /* =======================================================
     GLOBALI
     ======================================================= */

  window.mpCloudOpenPanel =
    mpCloudOpenPanel;

  window.mpCloudClosePanel =
    mpCloudClosePanel;

  window.mpCloudAttachEmail =
    mpCloudAttachEmail;

  window.mpCloudSetPassword =
    mpCloudSetPassword;

  window.mpCloudLoginExisting =
    mpCloudLoginExisting;

  window.mpCloudManualPush =
    mpCloudManualPush;

  window.mpCloudManualPull =
    mpCloudManualPull;

  window.mpCloudPushNow =
    mpCloudPushNow;

  window.mpCloudPullNow =
    mpCloudPullNow;

  window.mpCloudCheckRemote =
    mpCloudCheckRemote;


  setTimeout(
    mpCloudBoot,
    1200
  );

})();

/* =========================================================
   MATCHPULSE
   FOUNDER SCHEDULE FIX + TEST LAB V4
   ========================================================= */

(function () {

  if (
    window.MP_FOUNDER_SCHEDULE_FIX_V4_READY
  ) {
    return;
  }

  window.MP_FOUNDER_SCHEDULE_FIX_V4_READY =
    true;


  const MP_FSF_SEASON =
    "2026-27";


  /* =======================================================
     TOAST
     ======================================================= */

  function mpFSFToast(text) {

    if (
      typeof mpClubToast ===
      "function"
    ) {
      mpClubToast(text);
      return;
    }

    if (
      typeof toast ===
      "function"
    ) {
      toast(text);
    }

  }


  /* =======================================================
     DATA UTC -> DATETIME LOCAL
     ======================================================= */

  function mpFSFLocalValue(value) {

    if (!value) {
      return "";
    }


    const date =
      new Date(value);


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "";
    }


    const local =
      new Date(
        date.getTime() -
        date.getTimezoneOffset() *
        60000
      );


    return local
      .toISOString()
      .slice(0, 16);
  }


  function mpFSFPrettyDate(value) {

    if (!value) {
      return "NESSUNA DATA";
    }


    const date =
      new Date(value);


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "DATA NON VALIDA";
    }


    return date
      .toLocaleString(
        "it-IT",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }
      );
  }


  /* =======================================================
     LEGGE DIRETTAMENTE IL CALENDARIO FOUNDER
     ======================================================= */

  async function mpFSFGetSchedule() {

    const {
      data,
      error
    } =
      await matchpulseSupabase
        .rpc(
          "matchpulse_get_promo_schedule_admin",
          {
            p_season:
              MP_FSF_SEASON
          }
        );


    if (error) {
      throw error;
    }


    return Array.isArray(data)
      ? data
      : [];
  }


  /* =======================================================
     NUOVO SALVATAGGIO

     NON DISTRUGGE PIÙ IL PANNELLO
     SUBITO DOPO AVER PREMUTO SALVA.
     ======================================================= */

  async function mpFSFSaveRelease(
    promoId
  ) {

    const input =
      document.getElementById(
        `mpPromoRelease-${promoId}`
      );


    const enabledInput =
      document.getElementById(
        `mpPromoEnabled-${promoId}`
      );


    const button =
      document.getElementById(
        `mpPromoSave-${promoId}`
      );


    if (
      !input ||
      !input.value
    ) {

      mpFSFToast(
        "Inserisci data e ora"
      );

      return;
    }


    try {

      const admin =
        typeof window
          .mpPromoSecureIsAdmin ===
          "function"

          ? await window
              .mpPromoSecureIsAdmin(
                true
              )

          : false;


      if (!admin) {

        throw new Error(
          "Accesso founder richiesto"
        );

      }


      const releaseDate =
        new Date(
          input.value
        );


      if (
        Number.isNaN(
          releaseDate.getTime()
        )
      ) {

        throw new Error(
          "Data non valida"
        );

      }


      if (button) {

        button.disabled =
          true;

        button.textContent =
          "SALVATAGGIO...";

      }


      /*
        1. SALVA SU SUPABASE
      */

      const {
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_admin_set_promo_release",
            {

              p_season:
                MP_FSF_SEASON,

              p_promo_id:
                promoId,

              p_release_at:
                releaseDate
                  .toISOString(),

              p_enabled:
                enabledInput
                  ?.checked !==
                  false

            }
          );


      if (error) {
        throw error;
      }


      /*
        2. RILEGGE IMMEDIATAMENTE
        IL DATABASE.

        Quindi non ci fidiamo solo
        del fatto che la RPC non abbia
        dato errore.
      */

      const schedule =
        await mpFSFGetSchedule();


      const savedPromo =
        schedule.find(
          promo =>
            promo.promo_id ===
            promoId
        );


      if (
        !savedPromo ||
        !savedPromo.release_at
      ) {

        throw new Error(
          "Supabase non ha restituito la data appena salvata"
        );

      }


      /*
        3. RIMETTE NELL'INPUT
        ESATTAMENTE LA DATA ARRIVATA
        DAL SERVER.
      */

      input.value =
        mpFSFLocalValue(
          savedPromo.release_at
        );


      if (enabledInput) {

        enabledInput.checked =
          savedPromo.enabled !==
          false;

      }


      /*
        4. STATO VISIVO
      */

      const row =
        input.closest(
          ".mp-promo-secure-row"
        );


      if (row) {

        row.classList.toggle(
          "is-released",
          new Date(
            savedPromo.release_at
          ).getTime() <=
          Date.now()
        );


        let confirmation =
          row.querySelector(
            ".mp-founder-save-confirmation"
          );


        if (!confirmation) {

          confirmation =
            document.createElement(
              "div"
            );

          confirmation.className =
            "mp-founder-save-confirmation";


          row.appendChild(
            confirmation
          );

        }


        confirmation.innerHTML = `
          <span>
            SALVATA SU SUPABASE
          </span>

          <strong>
            ${mpFSFPrettyDate(
              savedPromo.release_at
            )}
          </strong>
        `;

      }


      if (button) {

        button.textContent =
          "SALVATA ✓";

      }


      /*
        Aggiorna anche la cache delle
        promo già effettivamente uscite.
      */

      if (
        typeof window
          .mpPromoSecureGetReleased ===
          "function"
      ) {

        await window
          .mpPromoSecureGetReleased();

      }


      mpFSFToast(
        `Data salvata: ${
          mpFSFPrettyDate(
            savedPromo.release_at
          )
        }`
      );


      setTimeout(
        () => {

          if (button) {

            button.disabled =
              false;

            button.textContent =
              "SALVA";

          }

        },
        1200
      );


    } catch (error) {

      console.error(
        "SALVATAGGIO CALENDARIO FOUNDER:",
        error
      );


      if (button) {

        button.disabled =
          false;

        button.textContent =
          "SALVA";

      }


      mpFSFToast(
        error?.message ||
        "Errore salvataggio calendario"
      );

    }

  }


  /*
    Sostituisce la funzione usata
    dagli onclick del calendario.
  */

  window.mpPromoSecureSaveRelease =
    mpFSFSaveRelease;



  /* =======================================================
     RIPRISTINA LE DATE OGNI VOLTA
     CHE IL PANNELLO VIENE RICREATO
     ======================================================= */

  async function mpFSFRestoreInputs() {

    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );


    if (!panel) {
      return;
    }


    try {

      const schedule =
        await mpFSFGetSchedule();


      schedule.forEach(
        promo => {

          const input =
            document.getElementById(
              `mpPromoRelease-${promo.promo_id}`
            );


          const enabled =
            document.getElementById(
              `mpPromoEnabled-${promo.promo_id}`
            );


          if (
            input &&
            promo.release_at
          ) {

            input.value =
              mpFSFLocalValue(
                promo.release_at
              );

          }


          if (enabled) {

            enabled.checked =
              promo.enabled !==
              false;

          }

        }
      );


    } catch (error) {

      console.warn(
        "Ripristino calendario founder:",
        error
      );

    }

  }



  /* =======================================================
     LABORATORIO TEST SICURO
     ======================================================= */

  const MP_FSF_TEST_PROMOS = [

    [
      "otw",
      "01",
      "ONES TO WATCH"
    ],

    [
      "ultimateScream",
      "02",
      "ULTIMATE SCREAM"
    ],

    [
      "thunderstruck",
      "03",
      "THUNDERSTRUCK"
    ],

    [
      "futmas",
      "04",
      "FUTMAS"
    ],

    [
      "toty",
      "05",
      "TOTY"
    ],

    [
      "futureStars",
      "06",
      "FUTURE STARS"
    ],

    [
      "futBirthday",
      "07",
      "FUT BIRTHDAY"
    ],

    [
      "timeWarp",
      "08",
      "TIME WARP"
    ],

    [
      "tots",
      "09",
      "TOTS"
    ],

    [
      "summerHeat",
      "10",
      "SUMMER HEAT"
    ],

    [
      "futties",
      "11",
      "FUTTIES"
    ]

  ];


  async function mpFSFGenerateTest(
    promoId
  ) {

    try {

      const admin =
        await window
          .mpPromoSecureIsAdmin(
            true
          );


      if (!admin) {

        throw new Error(
          "Accesso founder richiesto"
        );

      }


      if (
        typeof window
          .mpPromoGenerateCard !==
          "function"
      ) {

        throw new Error(
          "Generatore promo non disponibile"
        );

      }


      window
        .mpPromoGenerateCard(
          promoId,
          true,
          false
        );


      mpFSFToast(
        "Carta di test generata"
      );


    } catch (error) {

      mpFSFToast(
        error?.message ||
        "Errore generazione test"
      );

    }

  }


  async function mpFSFGenerateAllTests() {

    try {

      const admin =
        await window
          .mpPromoSecureIsAdmin(
            true
          );


      if (!admin) {

        throw new Error(
          "Accesso founder richiesto"
        );

      }


      if (
        typeof window
          .mpPromoGenerateAllCards !==
          "function"
      ) {

        throw new Error(
          "Generatore promo non disponibile"
        );

      }


      window
        .mpPromoGenerateAllCards();


    } catch (error) {

      mpFSFToast(
        error?.message ||
        "Errore generazione carte"
      );

    }

  }


  async function mpFSFDeleteTests() {

    try {

      const admin =
        await window
          .mpPromoSecureIsAdmin(
            true
          );


      if (!admin) {

        throw new Error(
          "Accesso founder richiesto"
        );

      }


      if (
        typeof window
          .mpPromoDeleteAllCards ===
          "function"
      ) {

        window
          .mpPromoDeleteAllCards();

      }

    } catch (error) {

      mpFSFToast(
        error?.message ||
        "Errore eliminazione test"
      );

    }

  }


  function mpFSFMountTestLab() {

    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );


    if (
      !panel ||
      panel.querySelector(
        "#mpFounderTestLab"
      )
    ) {
      return;
    }


    const grid =
      panel.querySelector(
        ".mp-promo-secure-grid"
      );


    if (!grid) {
      return;
    }


    const testSection =
      document.createElement(
        "section"
      );


    testSection.id =
      "mpFounderTestLab";

    testSection.className =
      "mp-founder-test-lab";


    testSection.innerHTML = `

      <header>

        <div>

          <span>
            SOLO FOUNDER
          </span>

          <h3>
            Laboratorio carte
          </h3>

          <p>
            Queste carte servono soltanto
            per provare grafica, statistiche,
            foto e PlayStyle.

            Non modificano il calendario
            delle release.
          </p>

        </div>


        <div
          class="mp-founder-test-global"
        >

          <button
            type="button"
            class="secondary-btn"
            onclick="
              mpFSFGenerateAllTests()
            "
          >
            GENERA TUTTE
          </button>


          <button
            type="button"
            class="danger-btn"
            onclick="
              mpFSFDeleteTests()
            "
          >
            ELIMINA TEST
          </button>

        </div>

      </header>


      <div
        class="mp-founder-test-grid"
      >

        ${MP_FSF_TEST_PROMOS
          .map(
            ([
              id,
              number,
              name
            ]) => `

              <button
                type="button"

                onclick="
                  mpFSFGenerateTest(
                    '${id}'
                  )
                "
              >

                <span>
                  ${number}
                </span>

                <strong>
                  ${name}
                </strong>

                <small>
                  GENERA TEST
                </small>

              </button>

            `
          )
          .join("")}

      </div>

    `;


    /*
      Prima del calendario.
    */

    grid.insertAdjacentElement(
      "beforebegin",
      testSection
    );

  }


  /* =======================================================
     OSSERVA QUANDO IL PANNELLO
     VIENE RICREATO
     ======================================================= */

  let restoreTimer = null;


  const observer =
    new MutationObserver(
      () => {

        clearTimeout(
          restoreTimer
        );


        restoreTimer =
          setTimeout(
            () => {

              mpFSFMountTestLab();

              mpFSFRestoreInputs();

            },
            80
          );

      }
    );


  observer.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );


  /* =======================================================
     GLOBALI
     ======================================================= */

  window.mpFSFGenerateTest =
    mpFSFGenerateTest;

  window.mpFSFGenerateAllTests =
    mpFSFGenerateAllTests;

  window.mpFSFDeleteTests =
    mpFSFDeleteTests;

  window.mpFSFRestoreInputs =
    mpFSFRestoreInputs;


  setTimeout(
    () => {

      mpFSFMountTestLab();

      mpFSFRestoreInputs();

    },
    500
  );

})();

/* =========================================================
   MATCHPULSE
   PROMO REAL RELEASE ENGINE V1
   SNAPSHOT + RELEASE + FREEZE + ONLINE SYNC
   ========================================================= */

(function () {

  if (
    window.MP_PROMO_REAL_RELEASE_V1_READY
  ) {
    return;
  }


  window.MP_PROMO_REAL_RELEASE_V1_READY =
    true;


  const MP_PR_SEASON =
    "2026-27";


  const MP_PR_SNAPSHOT_TABLE =
    "matchpulse_base_snapshots";


  const MP_PR_CARD_TABLE =
    "matchpulse_promo_cards";


  const MP_PR_AVATAR_BUCKET =
    "matchpulse-avatars";


  const MP_PR_LOCAL_CARDS =
    "matchpulse_promo_cards_v1";


  const MP_PR_LOCAL_PHOTOS =
    "matchpulse_promo_photos_v1";


  const MP_PR_RELEVANT_KEYS =
  new Set([

    "matchpulse.matches.v1",

    "matchpulse_player_profile",

    "matchpulse_card_stats",

    "matchpulse_playstyles_v1",

    "matchpulse_ps_recommendations_ignored_v1"

  ]);


  let MP_PR_SNAPSHOT_TIMER =
    null;


  let MP_PR_RELEASE_RUNNING =
    false;


  let MP_PR_SNAPSHOT_RUNNING =
    false;



  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpPRToast(text) {

    if (
      typeof mpClubToast ===
      "function"
    ) {

      mpClubToast(text);

      return;

    }


    if (
      typeof toast ===
      "function"
    ) {

      toast(text);

    }

  }


  function mpPRClone(value) {

    try {

      return JSON.parse(
        JSON.stringify(
          value ?? {}
        )
      );

    } catch {

      return {};

    }

  }


  function mpPRHash(value) {

    const text =
      String(
        value ?? ""
      );


    let hash =
      2166136261;


    for (
      let i = 0;
      i < text.length;
      i += 1
    ) {

      hash ^=
        text.charCodeAt(i);


      hash =
        Math.imul(
          hash,
          16777619
        );

    }


    return (
      hash >>> 0
    )
      .toString(16)
      .padStart(
        8,
        "0"
      );

  }


  function mpPRJson(
    key,
    fallback
  ) {

    try {

      const parsed =
        JSON.parse(
          localStorage.getItem(
            key
          ) ||
          JSON.stringify(
            fallback
          )
        );


      return parsed;

    } catch {

      return fallback;

    }

  }


  async function mpPRUser() {

    if (
      typeof window.mpEnsureClubAuth ===
        "function"
    ) {

      return await window
        .mpEnsureClubAuth();

    }


    if (
      typeof mpEnsureClubAuth ===
        "function"
    ) {

      return await
        mpEnsureClubAuth();

    }


    throw new Error(
      "Autenticazione MatchPulse non disponibile"
    );

  }



  /* =======================================================
     PLAYSTYLE BASE
     ======================================================= */

  function mpPRBasePlayStyles() {

    try {

      if (
        typeof window.mpGetPsData ===
          "function"
      ) {

        return mpPRClone(
          window.mpGetPsData()
        );

      }


      if (
        typeof mpGetPsData ===
          "function"
      ) {

        return mpPRClone(
          mpGetPsData()
        );

      }

    } catch {}


    return mpPRJson(
      "matchpulse_playstyles_v1",
      {}
    );

  }



  /* =======================================================
     FOTO
     ======================================================= */

  function mpPRIsRealPhoto(
    source
  ) {

    const value =
      String(
        source || ""
      ).trim();


    return Boolean(

      value &&

      value !==
        "profile.jpg" &&

      !value.endsWith(
        "/profile.jpg"
      )

    );

  }


  async function mpPRPhotoBlob(
    source
  ) {

    const response =
      await fetch(
        source
      );


    if (!response.ok) {

      throw new Error(
        `Foto non leggibile: ${
          response.status
        }`
      );

    }


    const blob =
      await response.blob();


    if (
      !String(
        blob.type || ""
      ).startsWith(
        "image/"
      )
    ) {

      throw new Error(
        "La foto profilo non è un'immagine valida"
      );

    }


    return blob;

  }


  function mpPRPhotoExtension(
    type
  ) {

    const mime =
      String(
        type || ""
      ).toLowerCase();


    if (
      mime.includes(
        "png"
      )
    ) {

      return "png";

    }


    if (
      mime.includes(
        "webp"
      )
    ) {

      return "webp";

    }


    return "jpg";

  }


  function mpPRAlreadyExists(
    error
  ) {

    const text =
      String(
        error?.message ||
        error?.error ||
        ""
      ).toLowerCase();


    return (

      Number(
        error?.statusCode ||
        error?.status ||
        0
      ) === 409 ||

      text.includes(
        "already exists"
      ) ||

      text.includes(
        "resource already exists"
      ) ||

      text.includes(
        "duplicate"
      )

    );

  }


  async function mpPRFreezePhoto(
    user,
    source
  ) {

    if (
      !mpPRIsRealPhoto(
        source
      )
    ) {

      return {
        path: "",
        url: "profile.jpg"
      };

    }


    const blob =
      await mpPRPhotoBlob(
        source
      );


    const hash =
      mpPRHash(
        source
      );


    const extension =
      mpPRPhotoExtension(
        blob.type
      );


    /*
      Percorso IMMUTABILE.

      Se la foto cambia in futuro
      viene creato un hash differente.
    */

    const path =
      `${user.id}/promo-freeze-${hash}.${extension}`;


    const {
      error
    } =
      await matchpulseSupabase
        .storage
        .from(
          MP_PR_AVATAR_BUCKET
        )
        .upload(
          path,
          blob,
          {

            contentType:
              blob.type,

            cacheControl:
              "31536000",

            upsert:
              false

          }
        );


    if (
      error &&
      !mpPRAlreadyExists(
        error
      )
    ) {

      throw error;

    }


    const result =
      matchpulseSupabase
        .storage
        .from(
          MP_PR_AVATAR_BUCKET
        )
        .getPublicUrl(
          path
        );


    const url =
      result?.data?.publicUrl ||
      "";


    if (!url) {

      throw new Error(
        "URL foto congelata non disponibile"
      );

    }


    return {
      path,
      url
    };

  }


/* =======================================================
   CONSIGLI PLAYSTYLE DEL MOMENTO DELLO SNAPSHOT
   ======================================================= */

function mpPRCurrentRecommendations() {

  try {

    const builder =

      typeof window
        .mpBuildPsRecommendations ===
        "function"

        ? window
            .mpBuildPsRecommendations

        : typeof
            mpBuildPsRecommendations ===
            "function"

          ? mpBuildPsRecommendations

          : null;


    if (!builder) {
      return [];
    }


    const matches =

      typeof getMatches ===
        "function"

        ? getMatches()

        : [];


    const recommendations =
      builder(
        matches,
        {
          mode:
            "profile",

          limit:
            4
        }
      ) || [];


    return recommendations

      .map(
        (
          recommendation,
          index
        ) => ({

          id:
            String(
              recommendation?.id ||
              recommendation
                ?.playStyle
                ?.id ||
              ""
            ),

          category:
            String(
              recommendation
                ?.category ||

              recommendation
                ?.playStyle
                ?.category ||

              ""
            ),

          score:
            Number(
              recommendation
                ?.score
            ) || 0,

          reason:
            String(
              recommendation
                ?.reason ||
              ""
            ),

          rank:
            index + 1

        })
      )

      .filter(
        recommendation =>
          Boolean(
            recommendation.id
          )
      );


  } catch (
    error
  ) {

    console.warn(
      "Snapshot PlayStyle recommendations:",
      error
    );

    return [];

  }

}

  /* =======================================================
     DATI DELLA CARTA BASE
     ======================================================= */

  function mpPRCurrentData() {

  const profile =
    typeof getPlayerProfile ===
      "function"

      ? mpPRClone(
          getPlayerProfile()
        )

      : {};


  const cardStats =
    typeof getCardStats ===
      "function"

      ? mpPRClone(
          getCardStats()
        )

      : {};


  const equippedPlaystyles =
    mpPRBasePlayStyles();


  const recommendations =
    mpPRCurrentRecommendations();


  /*
    Usiamo il vecchio campo JSONB
    "playstyles", ma da ora contiene
    un pacchetto versionato.

    NON serve modificare Supabase.
  */

  const playstyles = {

    schemaVersion:
      2,

    equipped:
      equippedPlaystyles,

    recommendations

  };


  return {

    profile,

    cardStats,

    playstyles

  };

}



  /* =======================================================
     FIRMA SNAPSHOT
     ======================================================= */

  function mpPRSnapshotSignature(
    data
  ) {

    const profile =
      mpPRClone(
        data.profile
      );


    const photo =
      String(
        profile.photo ||
        ""
      );


    /*
      Non mettiamo l'intero base64
      nella stringa della firma.
    */

    profile.photo =
      `PHOTO:${mpPRHash(
        photo
      )}`;


    return mpPRHash(
      JSON.stringify({

        profile,

        cardStats:
          data.cardStats,

        playstyles:
          data.playstyles

      })
    );

  }



  /* =======================================================
     CREA SNAPSHOT
     ======================================================= */

  async function mpPRCaptureSnapshot(
    options = {}
  ) {

    if (
      MP_PR_SNAPSHOT_RUNNING
    ) {
      return null;
    }


    MP_PR_SNAPSHOT_RUNNING =
      true;


    try {

      const user =
        await mpPRUser();


      const data =
        mpPRCurrentData();


      const baseSignature =
  mpPRSnapshotSignature(
    data
  );


const signature =
  options.force === true

    ? `${baseSignature}:manual:${Date.now()}:${Math.random()
        .toString(36)
        .slice(2)}`

    : baseSignature;


      /*
        Se questo identico stato
        è già stato salvato,
        non duplichiamo niente.
      */

      const {
        data: existing,
        error: existingError
      } =
        await matchpulseSupabase
          .from(
            MP_PR_SNAPSHOT_TABLE
          )
          .select(
            "id,captured_at"
          )
          .eq(
            "user_id",
            user.id
          )
          .eq(
            "signature",
            signature
          )
          .maybeSingle();


      if (existingError) {
        throw existingError;
      }


      if (existing?.id) {

        return existing;

      }


      const frozen =
        await mpPRFreezePhoto(
          user,
          data.profile?.photo
        );


      const frozenProfile = {

        ...data.profile,

        /*
          DA ORA LO SNAPSHOT
          NON PUNTA PIÙ ALLA FOTO
          MODIFICABILE DEL PROFILO.
        */

        photo:
          frozen.url

      };


      const {
        data: inserted,
        error
      } =
        await matchpulseSupabase
          .from(
            MP_PR_SNAPSHOT_TABLE
          )
          .insert({

            user_id:
              user.id,

            signature,

            profile:
              frozenProfile,

            card_stats:
              data.cardStats,

            playstyles:
              data.playstyles,

            photo_path:
              frozen.path ||
              null

          })
          .select(
            "id,captured_at"
          )
          .single();


      if (error) {
        throw error;
      }


      if (
        options.silent !==
        true
      ) {

        mpPRToast(
          "Snapshot carta base salvato"
        );

      }


      return inserted;


    } finally {

      MP_PR_SNAPSHOT_RUNNING =
        false;

    }

  }



  /* =======================================================
     PROGRAMMA SNAPSHOT
     ======================================================= */

  function mpPRScheduleSnapshot() {

    clearTimeout(
      MP_PR_SNAPSHOT_TIMER
    );


    /*
      Aspettiamo che V7 finisca
      eventuali ricalcoli successivi
      al salvataggio partita.
    */

    MP_PR_SNAPSHOT_TIMER =
      setTimeout(
        () => {

          mpPRCaptureSnapshot({
            silent: true
          })
          .catch(
            error => {

              console.warn(
                "Snapshot MatchPulse:",
                error
              );

            }
          );

        },
        500
      );

  }



  /* =======================================================
     OSSERVA LE MODIFICHE IMPORTANTI
     ======================================================= */

  const mpPROldSetItem =
    Storage.prototype
      .setItem;


  const mpPROldRemoveItem =
    Storage.prototype
      .removeItem;


  Storage.prototype.setItem =
    function (
      key,
      value
    ) {

      const result =
        mpPROldSetItem
          .call(
            this,
            key,
            value
          );


      if (
        this ===
          localStorage &&

        MP_PR_RELEVANT_KEYS
          .has(
            String(key)
          )
      ) {

        mpPRScheduleSnapshot();

      }


      return result;
    };


  Storage.prototype.removeItem =
    function (
      key
    ) {

      const result =
        mpPROldRemoveItem
          .call(
            this,
            key
          );


      if (
        this ===
          localStorage &&

        MP_PR_RELEVANT_KEYS
          .has(
            String(key)
          )
      ) {

        mpPRScheduleSnapshot();

      }


      return result;
    };



  /* =======================================================
     TROVA SNAPSHOT PRIMA DELLA RELEASE
     ======================================================= */

  async function mpPRSnapshotForRelease(
    userId,
    releaseAt
  ) {

    const {
      data,
      error
    } =
      await matchpulseSupabase
        .from(
          MP_PR_SNAPSHOT_TABLE
        )
        .select(
          `
            id,
            captured_at,
            profile,
            card_stats,
            playstyles,
            photo_path
          `
        )
        .eq(
          "user_id",
          userId
        )
        .lte(
          "captured_at",
          releaseAt
        )
        .order(
          "captured_at",
          {
            ascending:
              false
          }
        )
        .limit(1)
        .maybeSingle();


    if (error) {
      throw error;
    }


    return data || null;

  }



  /* =======================================================
     RIPRISTINA STRINGA STORAGE
     ======================================================= */

  function mpPRRestoreRaw(
    key,
    value
  ) {

    if (
      value ===
        null ||
      value ===
        undefined
    ) {

      localStorage.removeItem(
        key
      );

      return;
    }


    localStorage.setItem(
      key,
      value
    );

  }



  /* =======================================================
     GENERA USANDO LO SNAPSHOT

     QUI NON CAMBIAMO IL TUO
     GENERATORE PROMO.

     Gli facciamo semplicemente
     credere che lo snapshot sia
     la carta base attuale.
     ======================================================= */

  function mpPRGenerateFromSnapshot(
    promo,
    snapshot
  ) {

    if (
      typeof window
        .mpPromoGenerateCard !==
      "function"
    ) {

      throw new Error(
        "Generatore promo non disponibile"
      );

    }


    const oldProfileFunction =
      typeof getPlayerProfile ===
        "function"
        ? getPlayerProfile
        : null;


    const oldStatsFunction =
      typeof getCardStats ===
        "function"
        ? getCardStats
        : null;

        /*
  Conserviamo eventuali context precedenti.
*/

const oldFrozenEquipped =
  window
    .MP_PROMO_FROZEN_EQUIPPED_PLAYSTYLES;


const oldFrozenRecommendations =
  window
    .MP_PROMO_FROZEN_RECOMMENDATIONS;


    const rawCardsBefore =
      localStorage.getItem(
        MP_PR_LOCAL_CARDS
      );


    const rawPhotosBefore =
      localStorage.getItem(
        MP_PR_LOCAL_PHOTOS
      );


    let candidate =
      null;


    try {

      const snapshotProfile =
        mpPRClone(
          snapshot.profile
        );


      const snapshotStats =
        mpPRClone(
          snapshot.card_stats
        );

        /* =====================================================
   PLAYSTYLE CONGELATI NELLO SNAPSHOT

   Compatibilità:

   snapshot vecchio:
   playstyles = mappa semplice

   snapshot nuovo V2:
   playstyles = {
     schemaVersion,
     equipped,
     recommendations
   }
   ===================================================== */

const snapshotPlaystyles =
  mpPRClone(
    snapshot.playstyles ||
    {}
  );


const isPlayStyleBundleV2 =
  snapshotPlaystyles &&
  typeof snapshotPlaystyles ===
    "object" &&
  !Array.isArray(
    snapshotPlaystyles
  ) &&
  Number(
    snapshotPlaystyles
      .schemaVersion
  ) >= 2;


const snapshotEquipped =
  isPlayStyleBundleV2

    ? mpPRClone(
        snapshotPlaystyles
          .equipped ||
        {}
      )

    : mpPRClone(
        snapshotPlaystyles ||
        {}
      );


const snapshotRecommendations =
  isPlayStyleBundleV2 &&
  Array.isArray(
    snapshotPlaystyles
      .recommendations
  )

    ? mpPRClone(
        snapshotPlaystyles
          .recommendations
      )

    : [];


/*
  Questi due context vengono letti
  dal generatore promo.

  Quindi NON può accidentalmente usare
  PlayStyle o consigli di oggi
  per una carta uscita ieri.
*/

window
  .MP_PROMO_FROZEN_EQUIPPED_PLAYSTYLES =
  snapshotEquipped;


window
  .MP_PROMO_FROZEN_RECOMMENDATIONS =
  snapshotRecommendations;


      const fakeProfile =
        function () {

          return mpPRClone(
            snapshotProfile
          );

        };


      const fakeStats =
        function () {

          return mpPRClone(
            snapshotStats
          );

        };


      try {

        getPlayerProfile =
          fakeProfile;

      } catch {}


      try {

        getCardStats =
          fakeStats;

      } catch {}


      window.getPlayerProfile =
        fakeProfile;


      window.getCardStats =
        fakeStats;


      candidate =
        window
          .mpPromoGenerateCard(

            promo.promo_id,

            true,

            true

          );


    } finally {

      /*
  Ripristina i context PlayStyle
  immediatamente dopo aver costruito
  la promo.
*/

if (
  oldFrozenEquipped ===
    undefined
) {

  delete window
    .MP_PROMO_FROZEN_EQUIPPED_PLAYSTYLES;

} else {

  window
    .MP_PROMO_FROZEN_EQUIPPED_PLAYSTYLES =
    oldFrozenEquipped;

}


if (
  oldFrozenRecommendations ===
    undefined
) {

  delete window
    .MP_PROMO_FROZEN_RECOMMENDATIONS;

} else {

  window
    .MP_PROMO_FROZEN_RECOMMENDATIONS =
    oldFrozenRecommendations;

}

      /*
        Ripristina IMMEDIATAMENTE
        le funzioni vere.
      */

      if (
        oldProfileFunction
      ) {

        try {

          getPlayerProfile =
            oldProfileFunction;

        } catch {}


        window.getPlayerProfile =
          oldProfileFunction;

      }


      if (
        oldStatsFunction
      ) {

        try {

          getCardStats =
            oldStatsFunction;

        } catch {}


        window.getCardStats =
          oldStatsFunction;

      }


      /*
        Il generatore scrive
        temporaneamente nel localStorage.

        Lo annulliamo finché Supabase
        non conferma la carta reale.
      */

      mpPRRestoreRaw(
        MP_PR_LOCAL_CARDS,
        rawCardsBefore
      );


      mpPRRestoreRaw(
        MP_PR_LOCAL_PHOTOS,
        rawPhotosBefore
      );

    }


    if (
      !candidate?.id
    ) {

      throw new Error(
        "La carta promo non è stata generata"
      );

    }


    return {

      ...candidate,

      /*
        La data ufficiale non è
        quando l'utente riapre l'app.
      */

      createdAt:
        promo.release_at,

      releasedAt:
        promo.release_at,

      snapshotId:
        snapshot.id,

      snapshotCapturedAt:
        snapshot.captured_at,

      realPromo:
        true,

      frozen:
        true,

      /*
        Serve per ricostruire la
        foto anche sull'altro dispositivo.
      */

      frozenPhotoUrl:
        snapshot.profile?.photo ||
        "profile.jpg",

      frozenPhotoPath:
        snapshot.photo_path ||
        ""

    };

  }



  /* =======================================================
     IMPORTA CARTE ONLINE NEL LOCALSTORAGE
     ======================================================= */

  function mpPRMergeRemoteRows(
    rows
  ) {

    if (
      !Array.isArray(rows) ||
      !rows.length
    ) {
      return;
    }


    let localCards =
      mpPRJson(
        MP_PR_LOCAL_CARDS,
        []
      );


    if (
      !Array.isArray(
        localCards
      )
    ) {

      localCards = [];

    }


    let photoLibrary =
      mpPRJson(
        MP_PR_LOCAL_PHOTOS,
        {}
      );


    if (
      !photoLibrary ||
      typeof photoLibrary !==
        "object" ||
      Array.isArray(
        photoLibrary
      )
    ) {

      photoLibrary = {};

    }


    rows.forEach(
      row => {

        if (
          !row?.card
        ) {
          return;
        }


        const card = {

          ...row.card,

          releasedAt:
            row.release_at ||
            row.card.releasedAt,

          snapshotId:
            row.snapshot_id ||
            row.card.snapshotId,

          frozenPhotoPath:
            row.photo_path ||
            row.card.frozenPhotoPath ||
            "",

          realPromo:
            true,

          frozen:
            true

        };


        const index =
          localCards.findIndex(
            item =>

              item?.season ===
                card.season &&

              item?.promoId ===
                card.promoId
          );


        if (
          index >= 0
        ) {

          localCards[index] =
            card;

        } else {

          localCards.push(
            card
          );

        }


        /*
          Ricostruisce la libreria foto
          sul telefono / altro PC.
        */

        if (
          card.photoRef &&
          card.frozenPhotoUrl
        ) {

          photoLibrary[
            card.photoRef
          ] =
            card.frozenPhotoUrl;

        }

      }
    );


    localCards.sort(
      (a, b) =>
        Number(
          a?.order || 99
        ) -
        Number(
          b?.order || 99
        )
    );


    localStorage.setItem(
      MP_PR_LOCAL_CARDS,
      JSON.stringify(
        localCards
      )
    );


    localStorage.setItem(
      MP_PR_LOCAL_PHOTOS,
      JSON.stringify(
        photoLibrary
      )
    );


    if (
      typeof route !==
        "undefined" &&
      route ===
        "promos" &&
      typeof window
        .renderPromos ===
        "function"
    ) {

      window.renderPromos();

    }

  }



  /* =======================================================
     SCARICA PROMO REALI ESISTENTI
     ======================================================= */

  async function mpPRSyncRealCards() {

    const user =
      await mpPRUser();


    const {
      data,
      error
    } =
      await matchpulseSupabase
        .from(
          MP_PR_CARD_TABLE
        )
        .select(
          `
            season,
            promo_id,
            release_at,
            snapshot_id,
            card,
            photo_path
          `
        )
        .eq(
          "user_id",
          user.id
        )
        .eq(
          "season",
          MP_PR_SEASON
        )
        .order(
          "release_at",
          {
            ascending:
              true
          }
        );


    if (error) {
      throw error;
    }


    mpPRMergeRemoteRows(
      data || []
    );


    return (
      data || []
    );

  }



  /* =======================================================
     PROCESSA LE PROMO USCITE
     ======================================================= */

  async function mpPRProcessReleased(
    options = {}
  ) {

    if (
      MP_PR_RELEASE_RUNNING
    ) {
      return [];
    }


    MP_PR_RELEASE_RUNNING =
      true;


    const obtained =
      [];


    try {

      const user =
        await mpPRUser();


      /*
        Prima sincronizza eventuali
        carte create sull'altro dispositivo.
      */

      await mpPRSyncRealCards();


      const {
        data: duePromos,
        error: dueError
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_get_due_promos",
            {
              p_season:
                MP_PR_SEASON
            }
          );


      if (dueError) {
        throw dueError;
      }


      for (
        const promo of
          duePromos || []
      ) {

        /*
          Cerca L'ULTIMA carta base
          salvata PRIMA dell'orario
          ufficiale.
        */

        const snapshot =
          await mpPRSnapshotForRelease(

            user.id,

            promo.release_at

          );


        /*
          Se non esiste uno snapshot
          precedente, il giocatore
          NON era ancora eleggibile.
        */

        if (!snapshot) {

          console.log(
            `Promo ${promo.promo_id}: nessuno snapshot precedente alla release`
          );

          continue;

        }


        const candidate =
          mpPRGenerateFromSnapshot(
            promo,
            snapshot
          );


        /*
          Supabase controlla nuovamente:
          - promo davvero uscita
          - snapshot dell'utente
          - snapshot precedente alla release
          - promo non già ottenuta
        */

        const {
          data: claimData,
          error: claimError
        } =
          await matchpulseSupabase
            .rpc(
              "matchpulse_claim_promo_card",
              {

                p_season:
                  MP_PR_SEASON,

                p_promo_id:
                  promo.promo_id,

                p_snapshot_id:
                  snapshot.id,

                p_card:
                  candidate,

                p_photo_path:
                  snapshot.photo_path ||
                  null

              }
            );


        if (claimError) {
          throw claimError;
        }


        const row =
          Array.isArray(
            claimData
          )
            ? claimData[0]
            : claimData;


        if (
          !row?.promo_card
        ) {
          continue;
        }


        const canonicalRow = {

          season:
            MP_PR_SEASON,

          promo_id:
            promo.promo_id,

          release_at:
            row.official_release_at,

          snapshot_id:
            row.used_snapshot_id,

          card:
            row.promo_card,

          photo_path:
            row.frozen_photo_path

        };


        /*
          IMPORTANTE:
          usiamo sempre la versione
          restituita dal server.

          Se PC e telefono hanno provato
          nello stesso momento,
          entrambi ricevono la stessa carta.
        */

        mpPRMergeRemoteRows([
          canonicalRow
        ]);


        obtained.push(
          row.promo_card
        );

      }


      if (
        obtained.length &&
        options.silent !==
          true
      ) {

        mpPRToast(
          obtained.length === 1

            ? `${obtained[0].promoName} disponibile!`

            : `${obtained.length} nuove carte promo disponibili!`
        );

      }


      await mpPRRefreshFounderStatus();


      return obtained;


    } finally {

      MP_PR_RELEASE_RUNNING =
        false;

    }

  }



  /* =======================================================
     FOUNDER - STATUS MOTORE
     ======================================================= */

  function mpPRInstallFounderStatus() {

    const panel =
      document.getElementById(
        "mpPromoSecureAdmin"
      );


    if (
      !panel ||
      panel.querySelector(
        "#mpPromoRealEngine"
      )
    ) {
      return;
    }


    const tools =
      panel.querySelector(
        "#mpFounderTools"
      );


    const target =
      tools ||
      panel.querySelector(
        ".mp-promo-secure-head"
      );


    if (!target) {
      return;
    }


    target.insertAdjacentHTML(
      "afterend",
      `
        <section
          id="mpPromoRealEngine"
          class="mp-promo-real-engine"
        >

          <div>

            <span>
              MOTORE RELEASE
            </span>

            <strong>
              Snapshot + carte congelate
            </strong>

            <small
              id="mpPromoRealEngineInfo"
            >
              Controllo in corso...
            </small>

          </div>


          <div
            class="mp-promo-real-engine-actions"
          >

            <button
              type="button"
              class="secondary-btn"

              onclick="
                mpPRFounderSnapshotNow()
              "
            >
              SNAPSHOT ORA
            </button>


            <button
              type="button"
              class="primary-btn"

              onclick="
                mpPRFounderCheckNow()
              "
            >
              CONTROLLA RELEASE
            </button>

          </div>

        </section>
      `
    );


    mpPRRefreshFounderStatus();

  }



  async function mpPRRefreshFounderStatus() {

    const info =
      document.getElementById(
        "mpPromoRealEngineInfo"
      );


    if (!info) {
      return;
    }


    try {

      const user =
        await mpPRUser();


      const {
        data: snapshot
      } =
        await matchpulseSupabase
          .from(
            MP_PR_SNAPSHOT_TABLE
          )
          .select(
            "captured_at"
          )
          .eq(
            "user_id",
            user.id
          )
          .order(
            "captured_at",
            {
              ascending:
                false
            }
          )
          .limit(1)
          .maybeSingle();


      const {
        count
      } =
        await matchpulseSupabase
          .from(
            MP_PR_CARD_TABLE
          )
          .select(
            "promo_id",
            {
              count:
                "exact",

              head:
                true
            }
          )
          .eq(
            "user_id",
            user.id
          )
          .eq(
            "season",
            MP_PR_SEASON
          );


      const snapshotText =
        snapshot?.captured_at

          ? new Date(
              snapshot.captured_at
            ).toLocaleString(
              "it-IT"
            )

          : "nessuno";


      info.textContent =
        `Ultimo snapshot: ${snapshotText} · ` +
        `Promo reali online: ${count || 0}`;

    } catch (
      error
    ) {

      info.textContent =
        `Errore motore: ${
          error?.message ||
          "sconosciuto"
        }`;

    }

  }



  async function mpPRFounderSnapshotNow() {

    try {

      await mpPRCaptureSnapshot({
  silent: false,
  force: true
});


      await mpPRRefreshFounderStatus();


    } catch (
      error
    ) {

      console.error(
        error
      );


      mpPRToast(
        error?.message ||
        "Errore snapshot"
      );

    }

  }



  async function mpPRFounderCheckNow() {

    try {

      const cards =
        await mpPRProcessReleased({
          silent: false
        });


      if (
        !cards.length
      ) {

        mpPRToast(
          "Nessuna nuova promo da rilasciare"
        );

      }


    } catch (
      error
    ) {

      console.error(
        error
      );


      mpPRToast(
        error?.message ||
        "Errore controllo release"
      );

    }

  }



  /* =======================================================
     OSSERVATORE PANNELLO FOUNDER
     ======================================================= */

  const mpPROserver =
    new MutationObserver(
      () => {

        mpPRInstallFounderStatus();

      }
    );


  mpPROserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );



  /* =======================================================
     QUANDO TORNI NELL'APP
     ======================================================= */

  document.addEventListener(
    "visibilitychange",
    () => {

      if (
        document.visibilityState ===
          "visible"
      ) {

        setTimeout(
          () => {

            mpPRSyncRealCards()
              .then(
                () =>
                  mpPRProcessReleased({
                    silent: false
                  })
              )
              .catch(
                error =>
                  console.warn(
                    "Promo visibility:",
                    error
                  )
              );

          },
          500
        );

      }

    }
  );


  window.addEventListener(
    "focus",
    () => {

      setTimeout(
        () => {

          mpPRProcessReleased({
            silent: false
          })
          .catch(
            error =>
              console.warn(
                "Promo focus:",
                error
              )
          );

        },
        500
      );

    }
  );



  /* =======================================================
     CONTROLLO PERIODICO

     Se MatchPulse è aperta,
     una release viene rilevata
     entro circa 30 secondi.
     ======================================================= */

  setInterval(
    () => {

      if (
        document.visibilityState !==
          "visible"
      ) {
        return;
      }


      mpPRProcessReleased({
        silent: false
      })
      .catch(
        error =>
          console.warn(
            "Promo interval:",
            error
          )
      );

    },
    30000
  );



  /* =======================================================
     GLOBALI
     ======================================================= */

  window.mpPRCaptureSnapshot =
    mpPRCaptureSnapshot;


  window.mpPRProcessReleased =
    mpPRProcessReleased;


  window.mpPRSyncRealCards =
    mpPRSyncRealCards;


  window.mpPRFounderSnapshotNow =
    mpPRFounderSnapshotNow;


  window.mpPRFounderCheckNow =
    mpPRFounderCheckNow;


  window.mpPRRefreshFounderStatus =
    mpPRRefreshFounderStatus;



  /* =======================================================
     BOOT
     ======================================================= */

  setTimeout(
    async () => {

      try {

        /*
          1. importa eventuali promo
          ottenute sull'altro dispositivo
        */

        await mpPRSyncRealCards();


        /*
          2. garantisce che esista
          almeno uno snapshot attuale
        */

        await mpPRCaptureSnapshot({
          silent: true
        });


        /*
          3. controlla il calendario
        */

        await mpPRProcessReleased({
          silent: false
        });


        mpPRInstallFounderStatus();


      } catch (
        error
      ) {

        console.warn(
          "Avvio Promo Real Engine:",
          error
        );

      }

    },
    1800
  );

})();

/* =========================================================
   MATCHPULSE
   WEB PUSH CLIENT V1
   ========================================================= */

(function () {

  if (
    window.MP_WEB_PUSH_V1_READY
  ) {
    return;
  }


  window.MP_WEB_PUSH_V1_READY =
    true;


  /* =======================================================
     SUPPORTO
     ======================================================= */

  function mpPushToast(
    text
  ) {

    if (
      typeof mpClubToast ===
        "function"
    ) {

      mpClubToast(text);

      return;

    }


    if (
      typeof toast ===
        "function"
    ) {

      toast(text);

    }

  }


  function mpPushSupported() {

    return (

      "serviceWorker" in
        navigator &&

      "PushManager" in
        window &&

      "Notification" in
        window

    );

  }



  /* =======================================================
     VAPID BASE64URL -> UINT8ARRAY
     ======================================================= */

  function mpPushUrlBase64ToUint8Array(
    base64String
  ) {

    const padding =
      "=".repeat(
        (
          4 -
          base64String.length %
          4
        ) %
        4
      );


    const base64 =
      (
        base64String +
        padding
      )
        .replace(
          /-/g,
          "+"
        )
        .replace(
          /_/g,
          "/"
        );


    const raw =
      window.atob(
        base64
      );


    return Uint8Array.from(
      [...raw]
        .map(
          character =>
            character.charCodeAt(
              0
            )
        )
    );

  }



  /* =======================================================
     SERVICE WORKER
     ======================================================= */

  async function mpPushRegisterWorker() {

    if (
      !("serviceWorker" in navigator)
    ) {

      throw new Error(
        "Service Worker non supportato"
      );

    }


    const registration =
      await navigator
        .serviceWorker
        .register(
          "/sw.js",
          {

            scope:
              "/",

            updateViaCache:
              "none"

          }
        );


    try {

      await registration
        .update();

    } catch {}


    return registration;

  }



  /* =======================================================
     CHIAVE PUBBLICA
     ======================================================= */

  async function mpPushGetPublicKey() {

    const {
      data,
      error
    } =
      await matchpulseSupabase
        .rpc(
          "matchpulse_get_vapid_public_key"
        );


    if (error) {
      throw error;
    }


    if (!data) {

      throw new Error(
        "VAPID Public Key non configurata"
      );

    }


    return String(data);

  }



  /* =======================================================
     STATO
     ======================================================= */

  async function mpPushGetStatus() {

    if (
      !mpPushSupported()
    ) {

      return {
        supported:
          false,

        permission:
          "unsupported",

        subscribed:
          false
      };

    }


    const registration =
      await mpPushRegisterWorker();


    const subscription =
      await registration
        .pushManager
        .getSubscription();


    return {

      supported:
        true,

      permission:
        Notification.permission,

      subscribed:
        Boolean(
          subscription
        ),

      subscription

    };

  }



  /* =======================================================
     ATTIVA
     ======================================================= */

  async function mpPushEnable() {

    try {

      if (
        !mpPushSupported()
      ) {

        throw new Error(
          "Le notifiche push non sono disponibili su questo dispositivo/browser"
        );

      }


      /*
        IMPORTANTE:
        questa funzione viene chiamata
        direttamente dal click dell'utente.
      */

      const permission =
        await Notification
          .requestPermission();


      if (
        permission !==
          "granted"
      ) {

        if (
          permission ===
            "denied"
        ) {

          throw new Error(
            "Permesso notifiche negato nelle impostazioni del dispositivo"
          );

        }


        throw new Error(
          "Permesso notifiche non concesso"
        );

      }


      if (
        typeof window
          .mpEnsureClubAuth ===
          "function"
      ) {

        await window
          .mpEnsureClubAuth();

      }


      const registration =
        await mpPushRegisterWorker();


      let subscription =
        await registration
          .pushManager
          .getSubscription();


      if (!subscription) {

        const publicKey =
          await mpPushGetPublicKey();


        subscription =
          await registration
            .pushManager
            .subscribe({

              userVisibleOnly:
                true,

              applicationServerKey:
                mpPushUrlBase64ToUint8Array(
                  publicKey
                )

            });

      }


      const json =
        subscription.toJSON();


      const endpoint =
        json.endpoint;


      const p256dh =
        json.keys?.p256dh;


      const authKey =
        json.keys?.auth;


      if (
        !endpoint ||
        !p256dh ||
        !authKey
      ) {

        throw new Error(
          "Dati della sottoscrizione push incompleti"
        );

      }


      const deviceLabel =
        navigator.userAgent
          .includes(
            "Mobile"
          )

          ? "Telefono"

          : "Computer";


      const {
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_save_push_subscription",
            {

              p_endpoint:
                endpoint,

              p_p256dh:
                p256dh,

              p_auth_key:
                authKey,

              p_user_agent:
                navigator.userAgent,

              p_device_label:
                deviceLabel

            }
          );


      if (error) {
        throw error;
      }


      mpPushToast(
        "Notifiche MatchPulse attivate"
      );


      await mpPushRefreshUi();


    } catch (
      error
    ) {

      console.error(
        "MATCHPULSE PUSH:",
        error
      );


      mpPushToast(
        error?.message ||
        "Errore attivazione notifiche"
      );

    }

  }



  /* =======================================================
     DISATTIVA
     ======================================================= */

  async function mpPushDisable() {

    try {

      const registration =
        await mpPushRegisterWorker();


      const subscription =
        await registration
          .pushManager
          .getSubscription();


      if (!subscription) {

        mpPushToast(
          "Le notifiche sono già disattivate"
        );


        await mpPushRefreshUi();

        return;

      }


      const endpoint =
        subscription.endpoint;


      const {
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_remove_push_subscription",
            {
              p_endpoint:
                endpoint
            }
          );


      if (error) {
        throw error;
      }


      await subscription
        .unsubscribe();


      mpPushToast(
        "Notifiche MatchPulse disattivate"
      );


      await mpPushRefreshUi();


    } catch (
      error
    ) {

      console.error(
        "DISATTIVA PUSH:",
        error
      );


      mpPushToast(
        error?.message ||
        "Errore disattivazione notifiche"
      );

    }

  }



  /* =======================================================
     UI
     ======================================================= */

  async function mpPushRefreshUi() {

    const card =
      document.getElementById(
        "mpPushSettingsCard"
      );


    if (!card) {
      return;
    }


    const status =
      card.querySelector(
        ".mp-push-status"
      );


    const enable =
      card.querySelector(
        ".mp-push-enable"
      );


    const disable =
      card.querySelector(
        ".mp-push-disable"
      );


    try {

      const state =
        await mpPushGetStatus();


      if (
        !state.supported
      ) {

        status.textContent =
          "NON SUPPORTATE";


        enable.hidden =
          true;


        disable.hidden =
          true;


        return;

      }


      if (
        state.permission ===
          "denied"
      ) {

        status.textContent =
          "BLOCCATE DAL DISPOSITIVO";


        enable.hidden =
          false;


        enable.disabled =
          true;


        disable.hidden =
          true;


        return;

      }


      if (
        state.subscribed
      ) {

        status.textContent =
          "ATTIVE";


        status.classList.add(
          "is-active"
        );


        enable.hidden =
          true;


        disable.hidden =
          false;


        return;

      }


      status.textContent =
        "DISATTIVATE";


      status.classList.remove(
        "is-active"
      );


      enable.hidden =
        false;


      enable.disabled =
        false;


      disable.hidden =
        true;


    } catch (
      error
    ) {

      status.textContent =
        "ERRORE CONTROLLO";

    }

  }



  function mpPushInjectSettings() {

    const panel =
      document.querySelector(
        ".profile-hub-panel"
      );


    if (
      !panel ||
      panel.querySelector(
        "#mpPushSettingsCard"
      )
    ) {
      return;
    }


    panel.insertAdjacentHTML(
      "beforeend",
      `
        <section
          id="mpPushSettingsCard"
          class="mp-push-settings-card"
        >

          <div
            class="mp-push-settings-copy"
          >

            <span>
              🔔 NOTIFICHE
            </span>

            <strong>
              Release Promo
            </strong>

            <small>
              Ricevi una notifica quando
              una nuova carta promo viene
              ufficialmente rilasciata.
            </small>

          </div>


          <div
            class="mp-push-settings-actions"
          >

            <b
              class="mp-push-status"
            >
              CONTROLLO...
            </b>


            <button
              type="button"
              class="
                primary-btn
                mp-push-enable
              "

              onclick="
                mpPushEnable()
              "
            >
              ATTIVA NOTIFICHE
            </button>


            <button
              type="button"
              class="
                secondary-btn
                mp-push-disable
              "

              onclick="
                mpPushDisable()
              "

              hidden
            >
              DISATTIVA
            </button>

          </div>

        </section>
      `
    );


    mpPushRefreshUi();

  }



  /* =======================================================
     CLICK NOTIFICA -> PAGINA PROMO
     ======================================================= */

  function mpPushOpenPromos() {

    if (
      typeof setRoute ===
        "function"
    ) {

      setRoute(
        "promos"
      );

    }

  }


  navigator
    .serviceWorker
    ?.addEventListener(
      "message",
      event => {

        if (
          event.data?.type ===
            "MATCHPULSE_OPEN_PROMOS"
        ) {

          mpPushOpenPromos();

        }

      }
    );


  const startupUrl =
    new URL(
      location.href
    );


  if (
    startupUrl
      .searchParams
      .get(
        "mpOpen"
      ) ===
        "promos"
  ) {

    setTimeout(
      mpPushOpenPromos,
      700
    );


    startupUrl
      .searchParams
      .delete(
        "mpOpen"
      );


    history.replaceState(
      {},
      document.title,
      startupUrl.pathname +
      startupUrl.search +
      startupUrl.hash
    );

  }



  /* =======================================================
     OSSERVA HUB PROFILO
     ======================================================= */

  const observer =
    new MutationObserver(
      () => {

        mpPushInjectSettings();

      }
    );


  observer.observe(
    document.body,
    {
      childList:
        true,

      subtree:
        true
    }
  );



  /* =======================================================
     BOOT
     ======================================================= */

  mpPushRegisterWorker()
    .catch(
      error => {

        console.warn(
          "Service Worker MatchPulse:",
          error
        );

      }
    );


  window.mpPushEnable =
    mpPushEnable;


  window.mpPushDisable =
    mpPushDisable;


  window.mpPushGetStatus =
    mpPushGetStatus;


  window.mpPushRefreshUi =
    mpPushRefreshUi;

})();

/* =========================================================
   MATCHPULSE
   FOUNDER RELEASE SAVE V2
   SALVATAGGIO VERIFICATO DAL SERVER
   ========================================================= */

(function () {

  if (
    window.MP_FOUNDER_RELEASE_SAVE_V2_READY
  ) {
    return;
  }


  window.MP_FOUNDER_RELEASE_SAVE_V2_READY =
    true;


  const MP_FRS_SEASON =
    "2026-27";


  function mpFRSToLocalInput(
    value
  ) {

    if (!value) {
      return "";
    }


    const date =
      new Date(
        value
      );


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "";
    }


    const local =
      new Date(

        date.getTime() -

        date.getTimezoneOffset() *
        60000

      );


    return local
      .toISOString()
      .slice(
        0,
        16
      );

  }


  function mpFRSPretty(
    value
  ) {

    const date =
      new Date(
        value
      );


    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "—";
    }


    return date
      .toLocaleString(
        "it-IT",
        {

          day:
            "2-digit",

          month:
            "2-digit",

          year:
            "numeric",

          hour:
            "2-digit",

          minute:
            "2-digit"

        }
      );

  }


  function mpFRSToast(
    text
  ) {

    if (
      typeof mpClubToast ===
        "function"
    ) {

      mpClubToast(
        text
      );

      return;

    }


    if (
      typeof toast ===
        "function"
    ) {

      toast(
        text
      );

    }

  }


  async function mpFRSSaveRelease(
    promoId
  ) {

    const input =
      document
        .getElementById(
          `mpPromoRelease-${promoId}`
        );


    const enabledInput =
      document
        .getElementById(
          `mpPromoEnabled-${promoId}`
        );


    const button =
      document
        .getElementById(
          `mpPromoSave-${promoId}`
        );


    if (
      !input ||
      !input.value
    ) {

      mpFRSToast(
        "Inserisci data e ora"
      );

      return;

    }


    try {

      const admin =
        typeof window
          .mpPromoSecureIsAdmin ===
          "function"

          ? await window
              .mpPromoSecureIsAdmin(
                true
              )

          : false;


      if (!admin) {

        throw new Error(
          "Accesso founder richiesto"
        );

      }


      const date =
        new Date(
          input.value
        );


      if (
        Number.isNaN(
          date.getTime()
        )
      ) {

        throw new Error(
          "Data non valida"
        );

      }


      if (button) {

        button.disabled =
          true;


        button.textContent =
          "SALVATAGGIO...";

      }


      /* ===============================================
         SALVA E RICEVE LA RIGA DAL SERVER
         =============================================== */

      const {
        data,
        error
      } =
        await matchpulseSupabase
          .rpc(
            "matchpulse_admin_set_promo_release_v2",
            {

              p_season:
                MP_FRS_SEASON,

              p_promo_id:
                promoId,

              p_release_at:
                date.toISOString(),

              p_enabled:
                enabledInput
                  ?.checked !==
                  false

            }
          );


      if (error) {
        throw error;
      }


      /*
        NON consideriamo il salvataggio
        riuscito finché Supabase non
        restituisce davvero release_at.
      */

      if (
        !data ||
        !data.release_at
      ) {

        throw new Error(
          "Supabase non ha salvato release_at"
        );

      }


      /* ===============================================
         RIPORTA NELL'INPUT IL VALORE DEL DATABASE
         =============================================== */

      input.value =
        mpFRSToLocalInput(
          data.release_at
        );


      if (enabledInput) {

        enabledInput.checked =
          data.enabled !==
          false;

      }


      /* ===============================================
         AGGIORNA SUBITO LA RIGA VISIVA
         =============================================== */

      const row =
        input.closest(
          ".mp-promo-secure-row"
        );


      const alreadyReleased =
        new Date(
          data.release_at
        ).getTime() <=
        Date.now();


      if (row) {

        row.classList.toggle(
          "is-released",
          alreadyReleased
        );


        const status =
          row.querySelector(
            ".mp-promo-secure-name small"
          );


        if (status) {

          status.textContent =
            alreadyReleased
              ? "RILASCIATA"
              : "PROGRAMMATA";

        }

      }


      if (button) {

        button.textContent =
          "SALVATA ✓";

      }


      mpFRSToast(
        `Release salvata: ${
          mpFRSPretty(
            data.release_at
          )
        }`
      );


      /*
        Aggiorna soltanto le release
        visibili, SENZA distruggere
        e ricreare il pannello.
      */

      if (
        typeof window
          .mpPromoSecureGetReleased ===
          "function"
      ) {

        await window
          .mpPromoSecureGetReleased();

      }


      setTimeout(
        () => {

          if (button) {

            button.disabled =
              false;

            button.textContent =
              "SALVA";

          }

        },
        1300
      );


    } catch (
      error
    ) {

      console.error(
        "MATCHPULSE RELEASE SAVE V2:",
        error
      );


      if (button) {

        button.disabled =
          false;

        button.textContent =
          "SALVA";

      }


      mpFRSToast(
        error?.message ||
        "Errore salvataggio release"
      );

    }

  }


  /*
    Gli onclick del calendario
    chiamano questo nome globale.
  */

  window.mpPromoSecureSaveRelease =
    mpFRSSaveRelease;

})();


/* =========================================================
   MATCHPULSE - CARD EVOLUTION V8.1

   - Migrazione OVR esistente
   - OVR da prestazioni pesate per ruolo
   - Crescita moderata delle statistiche
   - Bonus gol/assist diversi per ruolo
   - Downgrade più incisivi
   - Ricalcolo storico senza cancellare partite
   - Compatibilità Club / PlayStyle / Promo

   INCOLLARE ALLA FINE DI app.js
   ========================================================= */

(function () {
  "use strict";

  if (window.MP_CARD_EVOLUTION_V8_READY) {
    return;
  }

  const KEY = "matchpulse_card_evolution_v8_1";
  const CARD_KEY = "matchpulse_card_stats";

  const STATS = [
    "pac", "sho", "pas", "dri", "def", "phy"
  ];

  /* =======================================================
     PESI PER RUOLO

     Ordine:
     PAC, SHO, PAS, DRI, DEF, PHY

     I pesi si applicano alle autovalutazioni
     per calcolare la progressione dell'OVR.
     ======================================================= */

  const ROLE_WEIGHTS = {
    ATT: [
      0.16, 0.33, 0.10,
      0.23, 0.03, 0.15
    ],

    ALA: [
      0.25, 0.19, 0.14,
      0.25, 0.04, 0.13
    ],

    COC: [
      0.10, 0.15, 0.32,
      0.27, 0.04, 0.12
    ],

    CC: [
      0.13, 0.10, 0.30,
      0.18, 0.15, 0.14
    ],

    CDC: [
      0.10, 0.05, 0.24,
      0.12, 0.30, 0.19
    ],

    DC: [
      0.11, 0.04, 0.14,
      0.07, 0.42, 0.22
    ],

    TERZINO: [
      0.22, 0.05, 0.19,
      0.16, 0.24, 0.14
    ]
  };

  /* =======================================================
     BONUS GOL PER RUOLO

     [moltiplicatore, limite bonus]

     Il gol di un difensore ha più peso
     del gol di un attaccante.
     ======================================================= */

  const GOAL_BONUS = {
    ATT: [0.12, 0.30],
    ALA: [0.16, 0.38],
    COC: [0.20, 0.46],
    CC: [0.25, 0.52],
    CDC: [0.34, 0.62],
    DC: [0.43, 0.75],
    TERZINO: [0.33, 0.62]
  };

  /* =======================================================
     BONUS ASSIST PER RUOLO
     ======================================================= */

  const ASSIST_BONUS = {
    ATT: [0.18, 0.42],
    ALA: [0.13, 0.36],
    COC: [0.12, 0.34],
    CC: [0.13, 0.36],
    CDC: [0.25, 0.54],
    DC: [0.38, 0.68],
    TERZINO: [0.27, 0.56]
  };

  /* =======================================================
     CURVA VALUTAZIONI

     Upgrade moderati.
     Downgrade più pesanti.

     I voti intermedi sono interpolati:
     9.5 non viene arrotondato a 10.
     ======================================================= */

  const GROWTH_CURVE = {
    1: -3.40,
    2: -2.70,
    3: -2.05,
    4: -1.45,
    5: -0.85,
    6: 0,
    7: 0.23,
    8: 0.56,
    9: 0.89,
    10: 1.18
  };

  /* =======================================================
     STATISTICHE PRINCIPALI DEI RUOLI
     ======================================================= */

  const ROLE_FOCUS = {
    ATT: ["sho", "dri"],
    ALA: ["pac", "dri"],
    COC: ["pas", "dri"],
    CC: ["pas", "dri"],
    CDC: ["def", "pas"],
    DC: ["def", "phy"],
    TERZINO: ["pac", "def"]
  };

  const STYLE_FOCUS = {
    Finalizzatore: "sho",
    Regista: "pas",
    Dribblatore: "dri",
    Difensore: "def",
    Motore: "phy",
    Velocista: "pac",
    Boa: "phy"
  };

  /* =======================================================
     FUNZIONI DI SUPPORTO
     ======================================================= */

  const n = (value, fallback = 0) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return fallback;
    }

    const number = Number(
      String(value).replace(",", ".")
    );

    return Number.isFinite(number)
      ? number
      : fallback;
  };

  const clamp = (value, min, max) =>
    Math.min(max, Math.max(min, value));

  const round3 = value =>
    Math.round(value * 1000) / 1000;

  const role = value => {
    const normalized =
      String(value || "").toUpperCase();

    return ROLE_WEIGHTS[normalized]
      ? normalized
      : "CC";
  };

  const profile = () =>
    typeof getPlayerProfile === "function"
      ? getPlayerProfile()
      : {
          role: "CC",
          playStyle: "Equilibrato"
        };

  const matches = () => {
    if (typeof getMatches !== "function") {
      return [];
    }

    const result = getMatches();

    return Array.isArray(result)
      ? result
      : [];
  };

  const ordered = list =>
    [...list].sort((a, b) => {
      return (
        String(a.date || "")
          .localeCompare(String(b.date || "")) ||

        String(a.createdAt || a.id || "")
          .localeCompare(
            String(b.createdAt || b.id || "")
          )
      );
    });

  const read = (match, keys, fallback) => {
    for (const key of keys) {
      const value = match?.[key];

      if (
        value !== null &&
        value !== undefined &&
        value !== ""
      ) {
        return n(value, fallback);
      }
    }

    return fallback;
  };

  const legacyBaseProvider = window.mpV7BaseStats;
  const base = () =>
    typeof legacyBaseProvider === "function"
      ? legacyBaseProvider()
      : {
          pac: 60,
          sho: 60,
          pas: 60,
          dri: 60,
          def: 60,
          phy: 60
        };

  const specific = (match, stat, fallback) => {
    const keys = {
      pac: ["selfPac", "pacRating", "ratingPac"],
      sho: ["selfSho", "shoRating", "ratingSho"],
      pas: ["selfPas", "pasRating", "ratingPas"],
      dri: ["selfDri", "driRating", "ratingDri"],
      def: ["selfDef", "defRating", "ratingDef"],
      phy: ["selfPhy", "phyRating", "ratingPhy"]
    };

    return read(match, keys[stat], fallback);
  };

  const interpolate = score => {
    const value = clamp(score, 1, 10);

    const lower = Math.floor(value);
    const upper = Math.ceil(value);

    return (
      GROWTH_CURVE[lower] +
      (
        GROWTH_CURVE[upper] -
        GROWTH_CURVE[lower]
      ) * (value - lower)
    );
  };

  /* =======================================================
     VALUTAZIONE COMPLESSIVA PESATA

     72% voto generale
     28% autovalutazioni pesate per ruolo

     L'OVR NON è più la media semplice
     delle sei statistiche della carta.
     ======================================================= */

  const weightedRating = (match, playerRole) => {
    const general = clamp(
      read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        6
      ),
      1,
      10
    );

    const weights = ROLE_WEIGHTS[playerRole];

    const weightedSelf = STATS.reduce(
      (total, stat, index) => {
        const vote = clamp(
          specific(match, stat, general),
          1,
          10
        );

        return total + weights[index] * vote;
      },
      0
    );

    return (
      general * 0.72 +
      weightedSelf * 0.28
    );
  };

  /* =======================================================
     PUNTI EVOLUZIONE OVR

     Prestazioni negative penalizzate
     più di quanto premi una prestazione
     positiva equivalente.
     ======================================================= */

  const matchPoints = (match, playerRole) => {
    const score = weightedRating(
      match,
      playerRole
    );

    return score >= 6
      ? 0.47 * (score - 6)
      : 0.77 * (score - 6);
  };

  const points = (list, playerRole) =>
    list.reduce(
      (total, match) =>
        total + matchPoints(match, playerRole),
      0
    );

  /* =======================================================
     STATO V8 PERSISTENTE
     ======================================================= */

  const readState = () => {
    try {
      const result = JSON.parse(
        localStorage.getItem(KEY) || "null"
      );

      return (
        result?.version === 8 &&
        Number.isFinite(result.anchorOvr)
      )
        ? result
        : null;

    } catch {
      return null;
    }
  };

  const saveState = value => {
    localStorage.setItem(
      KEY,
      JSON.stringify(value)
    );
  };

  /* =======================================================
     MIGRAZIONE DAL V7

     IMPORTANTE:
     Il file originale esegue anche
     un vecchio rebuild V6 all'avvio.

     Per catturare l'OVR corretto,
     ricostruiamo prima il V7 definitivo.
     ======================================================= */

  const previousCalculateOVR =
    calculateOVR;

  const previousPlayerRatings =
    typeof playerRatings === "function"
      ? playerRatings
      : null;

  const existingMigration = readState();

  if (
    !existingMigration &&
    typeof window.mpV7RebuildFromHistory ===
      "function"
  ) {
    window.mpV7RebuildFromHistory();
  }

  const originalStats =
    typeof getCardStats === "function"
      ? getCardStats()
      : base();

  const originalOVR = clamp(
    n(previousCalculateOVR(originalStats), 60),
    60,
    99
  );

  const initialMatches = ordered(matches());

  const initialRole = role(
    profile().role
  );

  let state = existingMigration;

  if (!state) {
    state = {
      version: 8,

      anchorOvr: originalOVR,

      anchorPoints: points(
        initialMatches,
        initialRole
      ),

      migratedMatchCount:
        initialMatches.length,

      migratedAt:
        new Date().toISOString(),

      oldStats: Object.fromEntries(
        STATS.map(stat => [
          stat,
          n(originalStats?.[stat], 60)
        ])
      )
    };

    saveState(state);
  }

  
/* =====================================================
   V8 - SNAPSHOT DELLE PARTITE ALLA MIGRAZIONE

   Conserva i voti originari utilizzati
   come riferimento dell'OVR.

   Cambiare ruolo non modifica retroattivamente
   il valore già conquistato.
   ===================================================== */

if (!Array.isArray(state.anchorMatches)) {
  state.anchorMatches = initialMatches
    .slice(
      0,
      Math.max(
        0,
        Math.floor(
          n(state.migratedMatchCount, 0)
        )
      )
    )
    .map(match => {
      const general = read(
        match,
        [
          "rating",
          "voto",
          "valutazione",
          "matchRating"
        ],
        6
      );

      const frozen = {
        rating: general
      };

      for (const stat of STATS) {
        const key =
          "self" +
          stat[0].toUpperCase() +
          stat.slice(1);

        frozen[key] =
          specific(match, stat, general);
      }

      return frozen;
    });

  saveState(state);
}


  let currentOVR =
    Math.round(state.anchorOvr);

  let rebuilding = false;

  let syncTimer = null;

  /* =======================================================
     NUOVO OVR

     L'OVR precedente è il riferimento.

     Le partite vecchie non vengono
     conteggiate due volte.

     I risultati futuri possono aumentare
     o diminuire l'OVR.

     Più è alto l'OVR, più serve costanza
     per continuare a salire.
     ======================================================= */

  
const computeOVR = list => {
  const currentRole = role(
    profile().role
  );

  const frozenPoints = points(
    state.anchorMatches,
    currentRole
  );

  const adjustment =
    points(list, currentRole) -
    frozenPoints;

  const slowdown =
    1 +
    Math.max(
      0,
      state.anchorOvr - 60
    ) / 16;

  const delta = adjustment >= 0
    ? adjustment /
      (slowdown + adjustment / 24)

    : adjustment * 1.05;

  return clamp(
    Math.floor(
      state.anchorOvr +
      delta +
      0.00001
    ),
    60,
    99
  );
};


  /* =======================================================
     SALVA LE SEI STATISTICHE
     ======================================================= */

  const writeStats = result => {
    const clean = {};

    for (const stat of STATS) {
      clean[stat] = round3(
        clamp(
          n(result[stat], base()[stat]),
          20,
          99
        )
      );
    }

    localStorage.setItem(
      CARD_KEY,
      JSON.stringify(clean)
    );

    return clean;
  };

  const getCurrentStats = () => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(CARD_KEY) ||
        "null"
      );

      if (
        saved &&
        STATS.every(
          stat =>
            Number.isFinite(
              Number(saved[stat])
            )
        )
      ) {
        return Object.fromEntries(
          STATS.map(stat => [
            stat,
            n(saved[stat])
          ])
        );
      }

    } catch {}

    return base();
  };

  /* =======================================================
     RICOSTRUISCE LE STATISTICHE DALLO STORICO

     Nessuna partita viene modificata.
     Nessuna statistica viene generata
     casualmente.

     Lo stesso storico produce
     sempre lo stesso risultato.
     ======================================================= */

  // Pure V8.1 replay, used only to capture the pre-migration card.
  function legacySnapshot() {
    {
      const history = ordered(matches());

      const player = profile();

      const permanentRole =
        role(player.role);

      const initial = base();

      const data = {
        ...initial
      };

      const recent = Object.fromEntries(
        STATS.map(stat => [
          stat,
          []
        ])
      );

      const finalOvr =
        computeOVR(history);

      const migrationLength = Math.max(
        1,
        state.migratedMatchCount || 1
      );

      history.forEach((match, index) => {
        const playingRole = role(
          match.role ||
          match.matchRole ||
          permanentRole
        );

        const general = clamp(
          read(
            match,
            [
              "rating",
              "voto",
              "valutazione",
              "matchRating"
            ],
            6
          ),
          1,
          10
        );

        const goals = Math.max(
          0,
          read(
            match,
            ["goals", "goal", "gol"],
            0
          )
        );

        const assists = Math.max(
          0,
          read(
            match,
            ["assists", "assist"],
            0
          )
        );

        /* OVR indicativo durante il replay */

        const contextOvr =
          index < migrationLength

            ? 60 +
              (state.anchorOvr - 60) *
              (index + 1) /
              migrationLength

            : finalOvr;

        for (const stat of STATS) {
          const vote = clamp(
            specific(
              match,
              stat,
              general
            ),
            1,
            10
          );

          const before =
            data[stat];

          let change =
            interpolate(vote);

          const previous =
            recent[stat];

          /* =============================================
             DOWNGRADE DA CALO DI FORMA

             Se nelle ultime partite il voto
             era alto e ora scende a 6 o meno,
             aggiungiamo una penalità.
             ============================================= */

          if (
            vote <= 6 &&
            previous.length >= 2
          ) {
            const average =
              previous.reduce(
                (a, b) => a + b,
                0
              ) / previous.length;

            if (average >= 8) {
              change -= Math.min(
                0.60,
                (average - vote) * 0.15
              );
            }
          }

          /* =============================================
             UPGRADE POSITIVI
             ============================================= */

          if (change > 0) {
            const roleFactor =
              ROLE_FOCUS[playingRole]
                .includes(stat)
                ? 1.07
                : 1;

            const styleFactor =
              STYLE_FOCUS[player.playStyle] ===
                stat
                ? 1.06
                : 1;

            const generalFactor = clamp(
              0.95 +
              (general - 7) * 0.035,
              0.82,
              1.06
            );

            change *= (
              roleFactor *
              styleFactor *
              generalFactor
            );

            /* ===========================================
               BONUS GOL AL TIRO

               Un gol del DC pesa più
               di un gol dell'ATT.

               Non annulla un voto SHO
               pari a 6 o inferiore.
               =========================================== */

            if (
              stat === "sho" &&
              vote > 6
            ) {
              const [perGoal, cap] =
                GOAL_BONUS[playingRole];

              change += Math.min(
                cap,
                perGoal *
                Math.log2(1 + goals)
              );
            }

            /* ===========================================
               BONUS ASSIST AL PASSAGGIO
               =========================================== */

            if (
              stat === "pas" &&
              vote > 6
            ) {
              const [perAssist, cap] =
                ASSIST_BONUS[playingRole];

              change += Math.min(
                cap,
                perAssist *
                Math.log2(1 + assists)
              );
            }

            /* Bonus secondario dribbling */

            if (
              stat === "dri" &&
              vote > 6
            ) {
              change += Math.min(
                0.10,
                0.025 *
                Math.log2(1 + assists)
              );
            }

            /* ===========================================
               RALLENTAMENTO CONTINUO

               Una statistica molto alta cresce
               più lentamente, soprattutto
               se supera molto l'OVR.

               Nessun blocco per fascia.
               =========================================== */

            const high = Math.max(
              0,
              before - 78
            );

            const gap = Math.max(
              0,
              before - contextOvr - 8
            );

            change /= (
              (1 + Math.pow(high / 18, 2)) *
              (1 + Math.pow(gap / 12, 2))
            );

          } else if (change < 0) {

            /* ===========================================
               DOWNGRADE

               Nessun rallentamento delle perdite.

               Una valutazione generale negativa
               rende la perdita più importante.
               =========================================== */

            change *= general < 6
              ? 1.12
              : 1;
          }

          data[stat] = round3(
            clamp(
              before +
              clamp(
                change,
                -3.8,
                1.5
              ),
              20,
              99
            )
          );

          previous.push(vote);

          if (previous.length > 4) {
            previous.shift();
          }
        }
      });

      return { ovr: finalOvr, stats: data };
    }
  }

  /* MATCHPULSE V8.2 — SEASONAL POWER CURVE
     Existing V8 storage key retained for seasonal archive compatibility.
     Legacy replay is read-only. Migration is captured once, never reapplied. */
  const SEASONAL_RATES = {
    ATT: [1,1.07,.65,.85,.65,1],
    ALA: [1.07,1,.85,1.07,.65,.85],
    COC: [.85,1,1.07,1.07,.65,.85],
    CC: [.85,.85,1.07,1.07,1,.85],
    CDC: [.85,.65,1.07,.85,1.07,1],
    DC: [.85,.65,.85,.85,1.07,1.07],
    TERZINO: [1.07,.65,1,1,1.07,.85]
  };
  const ROLE_REFERENCE = {
    ATT: [0,2,-12,-4,-30,-4],
    ALA: [5,-7,-7,2,-32,-12],
    COC: [-6,-7,3,1,-29,-14],
    CC: [-10,-12,2,-3,-10,-9],
    CDC: [-12,-26,-4,-10,2,-1],
    DC: [-8,-29,-12,-10,2,0],
    TERZINO: [2,-25,-6,-5,-1,-6]
  };
  const OVR_THRESHOLDS = [[60,0],[65,6.5],[70,14],[75,23],[80,33],[85,44],[90,56],[95,78],[99,105]];
  const POSITIVE_POINTS = [0,.4,.8,.95,1.1,1.25,1.45,1.65,1.85];
  const STAT_CURVE = [0,-3.4,-2.7,-2.05,-1.45,-.85,0,.55,.80,.98,1.23];
  const SPECIALIZATION = [0,1,2,2.8,3.5,4,4.5,6,7.5];
  const lerpCurve = (values,x) => {
    x=clamp(x,0,values.length-1);
    const lo=Math.floor(x), hi=Math.ceil(x);
    return values[lo]+(values[hi]-values[lo])*(x-lo);
  };
  const seasonalPoints = (match,playerRole) => {
    const score=clamp(weightedRating(match,playerRole),1,10);
    return score<6 ? .77*(score-6) : lerpCurve(POSITIVE_POINTS,(score-6)*2);
  };
  function seasonalOvr(p) {
    for(let i=1;i<OVR_THRESHOLDS.length;i++){
      const [r,b]=OVR_THRESHOLDS[i],[l,a]=OVR_THRESHOLDS[i-1];
      if(p<=b)return clamp(Math.floor(l+(r-l)*(p-a)/(b-a)+1e-8),60,99);
    }
    return 99;
  }
  function pointsForOvr(o) {
    for(let i=1;i<OVR_THRESHOLDS.length;i++){
      const [r,b]=OVR_THRESHOLDS[i],[l,a]=OVR_THRESHOLDS[i-1];
      if(o<=r)return a+(b-a)*(o-l)/(r-l);
    }
    return 105;
  }
  // Match identity survives edits, deletion, and chronological sorting.
  // Very old records without IDs use their creation date + occurrence.
  function identified(list) {
    const seen=new Map();
    return ordered(list).map(match=>{
      const root=match.id!=null && String(match.id)!=="" ? "id:"+String(match.id)
        : "legacy:"+String(match.createdAt||match.date||"");
      const occurrence=seen.get(root)||0;
      seen.set(root,occurrence+1);
      const general=clamp(read(match,["rating","voto","valutazione","matchRating"],6),1,10);
      const out={key:root+"#"+occurrence,date:match.date||"",createdAt:match.createdAt||"",
        rating:general,role:match.role||match.matchRole||"",
        goals:Math.max(0,read(match,["goals","goal","gol"],0)),
        assists:Math.max(0,read(match,["assists","assist"],0))};
      for(const stat of STATS)out["self"+stat[0].toUpperCase()+stat.slice(1)]=clamp(specific(match,stat,general),1,10);
      return out;
    });
  }
  function makeReplay(initial) {
    return {p:0,stats:{...initial},count:0,sumGen:0,
      sums:Object.fromEntries(STATS.map(s=>[s,0])),
      recent:Object.fromEntries(STATS.map(s=>[s,[]]))};
  }
  // V8.3: all 56 starting cards have 360 points and no stat above 68.
  const BALANCED_BASES = {
    ATT:[64,64,60,63,48,61], ALA:[65,61,61,64,51,58],
    COC:[63,61,63,64,52,57], CC:[60,57,64,62,59,58],
    CDC:[58,52,62,58,65,65], DC:[64,49,62,55,65,65],
    TERZINO:[65,53,61,61,64,56]
  };
  const BALANCED_STYLES = {
    Equilibrato:[0,0,0,0,0,0], Finalizzatore:[-1,3,-1,1,-1,-1],
    Regista:[-1,-1,3,1,-1,-1], Dribblatore:[1,-1,-1,3,-1,-1],
    Difensore:[0,-1,0,-1,2,0], Motore:[1,-1,0,1,-2,1],
    Velocista:[3,-1,-1,1,-1,-1], Boa:[-2,1,0,-1,-2,4]
  };
  const BALANCED_SLOPES = {
    ATT:[.65,.85,.50,.78,.42,.65], ALA:[.87,.69,.65,.85,.43,.60],
    COC:[.65,.64,.85,.82,.43,.62], CC:[.65,.62,.86,.79,.72,.72],
    CDC:[.65,.42,.80,.65,.87,.82], DC:[.52,.38,.44,.68,.85,.83],
    TERZINO:[.85,.42,.73,.71,.85,.65]
  };
  const normalizedStyle = value => Object.keys(BALANCED_STYLES).find(s =>
    s.toLowerCase()===String(value||"").trim().toLowerCase())||"Equilibrato";
  function balancedBase(player=profile()) {
    const r=role(player.role), style=normalizedStyle(player.playStyle);
    const values=BALANCED_BASES[r].map((v,j)=>v+BALANCED_STYLES[style][j]);
    // Redistribute only starting-card excess; this is not a career stat cap.
    let excess=0;
    for(let j=0;j<values.length;j++){excess+=Math.max(0,values[j]-68);values[j]=Math.min(68,values[j]);}
    while(excess>0){const j=values.indexOf(Math.min(...values));values[j]++;excess--;}
    return Object.fromEntries(STATS.map((s,j)=>[s,values[j]]));
  }
  function balancedReference(stat,j,o,acc,player,initial) {
    const r=role(player.role), style=normalizedStyle(player.playStyle);
    const avg=acc.count?acc.sums[stat]/acc.count:6;
    const avgGen=acc.count?acc.sumGen/acc.count:6;
    const primaries=ROLE_FOCUS[r];
    const primaryAvg=acc.count?primaries.reduce((sum,s)=>sum+acc.sums[s]/acc.count,0)/primaries.length:6;
    const primary=primaries.includes(stat);
    const earned=Math.min(1,acc.count/12);
    const specialization=earned*Math.min(9,Math.max(0,avg-7)*(primary ? .75 : 1.0)
      +Math.max(0,avg-avgGen)*2.5+Math.max(0,avg-primaryAvg)*1.25);
    const slope=BALANCED_SLOPES[r][j]+(STYLE_FOCUS[style]===stat&&!primary ? .05 : 0);
    return Math.min(99,initial[stat]+Math.max(0,o-60)*slope+specialization);
  }
  function replaySeasonal(list,acc,player,initial,balanced=true) {
    const permanentRole=role(player.role);
    for(const match of list){
      const playingRole=role(match.role||permanentRole);
      const gen=clamp(match.rating,1,10);
      acc.p=Math.max(0,acc.p+seasonalPoints(match,permanentRole));
      const o=seasonalOvr(acc.p);
      acc.count++;
      acc.sumGen+=gen;
      STATS.forEach((stat,j)=>{
        const vote=clamp(specific(match,stat,gen),1,10);
        acc.sums[stat]+=vote;
        const before=acc.stats[stat],recent=acc.recent[stat];
        let change=lerpCurve(STAT_CURVE,vote);
        if(vote<=6&&recent.length>=2){
          const avg=recent.reduce((a,b)=>a+b,0)/recent.length;
          if(avg>=8)change-=Math.min(.6,(avg-vote)*.15);
        }
        if(change>0){
          change*=SEASONAL_RATES[playingRole][j]*(STYLE_FOCUS[balanced?normalizedStyle(player.playStyle):player.playStyle]===stat?1.06:1)
            *clamp(.95+(gen-7)*.035,.82,1.06);
          if(stat==="sho"&&vote>6){
            const [per,cap]=GOAL_BONUS[playingRole];change+=Math.min(cap,per*Math.log2(1+match.goals));
          }
          if(stat==="pas"&&vote>6){
            const [per,cap]=ASSIST_BONUS[playingRole];change+=Math.min(cap,per*Math.log2(1+match.assists));
          }
          if(stat==="dri"&&vote>6)change+=Math.min(.10,.025*Math.log2(1+match.assists));
          const avg=acc.sums[stat]/acc.count, avgGen=acc.sumGen/acc.count;
          const offset=ROLE_REFERENCE[permanentRole][j];
          const extra=offset<0?Math.min(8,lerpCurve(SPECIALIZATION,(clamp(avg,6,10)-6)*2)+Math.max(0,avg-avgGen)*2):0;
          const floor=initial[stat]+Math.min(5,(o-60)*.4);
          const reference=Math.max(floor,o+offset+extra);
          if(balanced){
            const target=balancedReference(stat,j,o,acc,player,initial);
            change/=(1+Math.pow(Math.max(0,before-78)/8,2)+Math.pow(Math.max(0,before-90)/3.2,4))*Math.exp(Math.max(0,before-target+1)/2.2);
          }else{
            change/=(1+Math.pow(Math.max(0,before-78)/8,2))*Math.exp(Math.max(0,before-reference+2)/2.2);
          }
        }else if(change<0&&gen<6)change*=1.12;
        acc.stats[stat]=round3(clamp(before+clamp(change,-3.8,1.5),20,99));
        recent.push(vote);if(recent.length>4)recent.shift();
      });
    }
    return acc;
  }
  function ensureSeasonalMigrationV82() {
    if(state.seasonal?.engine==="8.2"&&Array.isArray(state.seasonal.frozen)&&
      STATS.every(s=>Number.isFinite(state.seasonal.stats?.[s]))&&Number.isFinite(state.seasonal.points))return;
    const history=identified(matches()), initial=base();
    const previous=history.length?legacySnapshot():{ovr:60,stats:initial};
    const anchorOvr=clamp(Math.round(previous.ovr),60,99);
    const original=Object.fromEntries(STATS.map(s=>[s,round3(clamp(n(previous.stats[s],initial[s]),20,99))]));
    const stats=Object.fromEntries(STATS.map(s=>[s,Math.min(original[s],Math.max(initial[s],anchorOvr+7))]));
    state.seasonal={engine:"8.2",anchorOvr,points:pointsForOvr(anchorOvr),frozen:history,stats,
      originalStats:original,migratedAt:new Date().toISOString()};
    state.lastOvr=anchorOvr;
    saveState(state);
  }
  // Replay an existing anchor with the corresponding engine. Historical matches
  // are not rewarded twice; edits and deletions only contribute their delta.
  function replayFromAnchor(history,anchor,player,initial,balanced) {
    if(!anchor.frozen.length || !history.length)
      return replaySeasonal(history,makeReplay(initial),player,initial,balanced);
    const keys=new Set(anchor.frozen.map(m=>m.key));
    const historic=history.filter(m=>keys.has(m.key));
    const future=history.filter(m=>!keys.has(m.key));
    if(!historic.length)return replaySeasonal(future,makeReplay(initial),player,initial,balanced);
    const oldReplay=replaySeasonal(anchor.frozen,makeReplay(initial),player,initial,balanced);
    const actualReplay=replaySeasonal(historic,makeReplay(initial),player,initial,balanced);
    actualReplay.p=Math.max(0,anchor.points+actualReplay.p-oldReplay.p);
    for(const stat of STATS){
      const identityDelta=balanced&&anchor.base?initial[stat]-anchor.base[stat]:0;
      actualReplay.stats[stat]=round3(clamp(anchor.stats[stat]+identityDelta+
        actualReplay.stats[stat]-oldReplay.stats[stat],20,99));
    }
    return replaySeasonal(future,actualReplay,player,initial,balanced);
  }
  function validAnchor(anchor,version){
    return anchor?.engine===version&&Array.isArray(anchor.frozen)&&
      STATS.every(s=>Number.isFinite(anchor.stats?.[s]))&&Number.isFinite(anchor.points);
  }
  function migrateBalancedStats(previous,fresh,player,initial){
    const o=seasonalOvr(previous.p);
    const early=o<=66?clamp((10-fresh.count)/5,0,1):0;
    return Object.fromEntries(STATS.map((stat,j)=>{
      const old=previous.stats[stat];
      // Early cards mainly reflect starting attributes, not earned growth.
      // Established careers lose at most five points per excessive attribute.
      const target=balancedReference(stat,j,o,fresh,player,initial);
      const reduction=Math.min(5,Math.max(0,old-target-2),Math.max(0,old-initial[stat]));
      const conservative=old-reduction;
      const value=conservative*(1-early)+fresh.stats[stat]*early;
      return [stat,round3(clamp(value,20,99))];
    }));
  }
  function ensureSeasonalMigration(history,player,initial) {
    if(validAnchor(state.seasonal,"8.3"))return;
    if(validAnchor(state.seasonal,"8.2")&&state.seasonal.frozen.length&&!history.length){
      // A temporarily empty load must not overwrite an established migration.
      return;
    }
    ensureSeasonalMigrationV82();
    const previousAnchor=state.seasonal;
    const previous=replayFromAnchor(history,previousAnchor,player,base(),false);
    const fresh=replaySeasonal(history,makeReplay(initial),player,initial,true);
    const anchorOvr=seasonalOvr(previous.p);
    const stats=migrateBalancedStats(previous,fresh,player,initial);
    state.seasonal={
      engine:"8.3",anchorOvr,points:previous.p,frozen:history,stats,base:{...initial},
      originalStats:{...previous.stats},previousEngine:previousAnchor.engine,
      migratedAt:new Date().toISOString()
    };
    state.lastOvr=anchorOvr;
    saveState(state);
  }
  function rebuildV8(){
    if(rebuilding)return getCurrentStats();
    rebuilding=true;
    try{
      const player=profile(),initial=balancedBase(player),history=identified(matches());
      ensureSeasonalMigration(history,player,initial);
      const anchor=state.seasonal;
      const balanced=validAnchor(anchor,"8.3");
      const acc=replayFromAnchor(history,anchor,player,balanced?initial:base(),balanced);
      currentOVR=seasonalOvr(acc.p);
      const saved=writeStats(acc.stats);
      if(state.lastOvr!==currentOVR){state.lastOvr=currentOVR;saveState(state);}
      if(typeof renderPlayerCardStats==="function")renderPlayerCardStats();
      return saved;
    }finally{rebuilding=false;}
  }

  /* =======================================================
     OVR UNIFICATO

     Per la carta base restituisce V8.
     Per oggetti estranei continua a usare
     la precedente funzione.

     Questo evita di trasformare
     l'OVR di una vecchia promo.
     ======================================================= */

  function calculateV8(stats) {
    if (
      stats &&
      Number.isFinite(
        Number(stats._mpV8OVR)
      )
    ) {
      return clamp(
        Math.round(
          Number(stats._mpV8OVR)
        ),
        60,
        99
      );
    }

    if (
      stats &&
      !Number.isFinite(
        Number(stats.promoOvr)
      )
    ) {
      const current =
        getCurrentStats();

      const sameStats = STATS.every(
        stat =>
          Math.round(
            n(stats[stat], -1)
          ) ===
          Math.round(
            n(current[stat], -2)
          )
      );

      if (sameStats) {
        return currentOVR;
      }
    }

    return previousCalculateOVR(stats);
  }

  /* =======================================================
     GETTER CARTA BASE

     Il metadato _mpV8OVR serve
     allo snapshot delle promo reali.

     NON è una settima statistica.
     ======================================================= */

  const getBaseCardStats = () => ({
    ...getCurrentStats(),
    _mpV8OVR: currentOVR
  });

  /* =======================================================
     SOSTITUISCE LE FUNZIONI GENERALI
     ======================================================= */

  calculateOVR =
    calculateV8;

  window.calculateOVR =
    calculateV8;

  getCardStats =
    getBaseCardStats;

  window.getCardStats =
    getBaseCardStats;

  saveCardStats =
    writeStats;

  window.saveCardStats =
    writeStats;

  rebuildCardStatsFromHistory =
    rebuildV8;

  window.rebuildCardStatsFromHistory =
    rebuildV8;

  applyMatchUpgrades =
    function () {
      return rebuildV8();
    };

  window.applyMatchUpgrades =
    applyMatchUpgrades;

  /* =======================================================
     AGGIORNA ANCHE I RIEPILOGHI OVR
     ======================================================= */

  
if (previousPlayerRatings) {
  playerRatings = function (...args) {
    const output =
      previousPlayerRatings(...args);

    const ovr = currentOVR;

    const currentStats =
      getCurrentStats();

    return {
      ...output,

      pac: Math.round(currentStats.pac),
      sho: Math.round(currentStats.sho),
      pas: Math.round(currentStats.pas),
      dri: Math.round(currentStats.dri),
      def: Math.round(currentStats.def),
      phy: Math.round(currentStats.phy),

      ovr,

      tier:
        ovr < 65
          ? "Bronzo"
          : ovr < 75
            ? "Argento"
            : ovr < 90
              ? "Oro"
              : "Icona",

      tierClass:
        ovr < 65
          ? "tier-bronze"
          : ovr < 75
            ? "tier-silver"
            : ovr < 90
              ? "tier-gold"
              : "tier-icon"
    };
  };

  window.playerRatings =
    playerRatings;
}


  /* =======================================================
     CLUB

     Porta l'OVR V8 dentro card_stats
     senza aggiungere colonne Supabase.
     ======================================================= */

  if (
    typeof mpClubGetCardStats ===
    "function"
  ) {
    const oldClubStats =
      mpClubGetCardStats;

    mpClubGetCardStats =
      function (...args) {
        const shared = oldClubStats(...args);
        const profile = getPlayerProfile();
        const baseStats = getBaseCardStats();
        let basePlaystyles = {};
        try {
          basePlaystyles = typeof mpGetPsData === "function"
            ? (mpGetPsData() || {})
            : JSON.parse(localStorage.getItem("matchpulse_playstyles_v1") || "{}");
        } catch {}
        // Preserve the existing shared promo format for older clients;
        // the independent live career snapshot is used by M7.2.
        return {
          ...shared,
          _mpV8OVR: currentOVR,
          mpCareerCardV1: {
            card_stats: baseStats,
            ovr: currentOVR,
            tier: mpClubTierFromOvr(currentOVR),
            player_name: profile.name,
            role: profile.role,
            shirt_number: profile.shirtNumber,
            preferred_foot: profile.foot,
            profile_style: profile.playStyle,
            weak_foot: profile.weakFoot ?? 3,
            skill_moves: profile.skillMoves ?? 3,
            photo_x: profile.photoX ?? 50,
            photo_y: profile.photoY ?? 8,
            photo_zoom: profile.photoZoom ?? 1.02,
            playstyles: basePlaystyles
          }
        };
      };

    window.mpClubGetCardStats =
      mpClubGetCardStats;
  }

  /* =======================================================
     PROMO FUTURE

     Usa l'OVR base V8 congelato nello
     snapshot per la nuova promo.

     La riparazione V4 viene applicata
     SOLTANTO alla carta appena generata.

     Le promo precedenti non vengono
     modificate da questa operazione.
     ======================================================= */

  if (
    typeof window.mpPromoGenerateCard ===
      "function" &&

    typeof window.mpPromoRepairCardsV4 ===
      "function"
  ) {
    const oldGeneratePromo =
      window.mpPromoGenerateCard;

    window.mpPromoGenerateCard =
      function (...args) {
        const source =
          typeof getCardStats === "function"
            ? getCardStats()
            : null;

        const baseOvr = n(
          source?._mpV8OVR,
          NaN
        );

        // Distinguish a newly generated snapshot from an existing card
        // returned when regeneration was declined.
        let priorCards = [];
        try {
          const value = JSON.parse(localStorage.getItem("matchpulse_promo_cards_v1") || "[]");
          if (Array.isArray(value)) priorCards = value;
        } catch {}
        const generated = oldGeneratePromo.apply(this, args);
        const prior = priorCards.find(card => card?.id === generated?.id);
        if (prior && !args[1] && prior.createdAt === generated.createdAt) return prior;

        if (
          !generated?.id ||
          !Number.isFinite(baseOvr)
        ) {
          return generated;
        }

        const cardsKey =
          "matchpulse_promo_cards_v1";

        let allCards;

        try {
          allCards = JSON.parse(
            localStorage.getItem(
              cardsKey
            ) || "[]"
          );

          if (!Array.isArray(allCards)) {
            return generated;
          }

          const index = allCards.findIndex(
            card =>
              card?.id === generated.id
          );

          if (index < 0) {
            return generated;
          }

        } catch {
          return generated;
        }

        const index =
          allCards.findIndex(
            card =>
              card?.id === generated.id
          );

        let corrected = {
          ...allCards[index],

          baseOvr:
            Math.round(baseOvr)
        };

        try {
          /* Isola la sola nuova promo */

          localStorage.setItem(
            cardsKey,
            JSON.stringify([corrected])
          );

          const rebuilt =
            window.mpPromoRepairCardsV4(false, generated.id);

          corrected =
            rebuilt?.find(
              card =>
                card?.id === generated.id
            ) || corrected;

        } catch (error) {
          console.warn(
            "MATCHPULSE V8 PROMO",
            error
          );

        } finally {
          allCards[index] =
            corrected;

          localStorage.setItem(
            cardsKey,
            JSON.stringify(allCards)
          );
        }

        return corrected;
      };
  }

  /* =======================================================
     CAMBIO RUOLO O STILE

     Il V7 contiene un vecchio rebuild
     differito.

     Facciamo seguire sempre il nuovo
     calcolo V8.
     ======================================================= */

  if (
    typeof window.savePlayerProfile ===
    "function"
  ) {
    const previousSaveProfile =
      window.savePlayerProfile;

    window.savePlayerProfile =
      function (...args) {
        const result =
          previousSaveProfile.apply(
            this,
            args
          );

        setTimeout(
          () => {
            rebuildV8();
            scheduleSync();
          },
          350
        );

        return result;
      };

    savePlayerProfile =
      window.savePlayerProfile;
  }

  /* =======================================================
     SINCRONIZZAZIONE CLOUD CLUB
     ======================================================= */

  function scheduleSync() {
    clearTimeout(syncTimer);

    syncTimer = setTimeout(
      async () => {
        try {
          if (
            typeof window.mpSyncMyClubProfile !==
              "function" ||

            typeof mpGetMyClub !==
              "function"
          ) {
            return;
          }

          const club =
            await mpGetMyClub();

          if (club?.club_id) {
            await window.mpSyncMyClubProfile(
              club.club_id
            );
          }

        } catch (error) {
          console.warn(
            "MATCHPULSE V8 CLUB SYNC",
            error
          );
        }
      },
      600
    );
  }

  /* =======================================================
     AVVIO

     Il V6 e il V7 hanno timer propri.

     La migrazione V8 è già salvata.
     Dopo i vecchi timer, ricostruiamo
     definitivamente la nuova carta.
     ======================================================= */

  
  /* =======================================================
     MATCHPULSE V8 - AVVIO IMMEDIATO

     Ricostruisce subito la carta prima
     del primo aggiornamento visibile.

     Nessuna attesa di 900ms.
     ======================================================= */

  // Keep the V7 provider captured above for an accurate one-time legacy replay;
  // other modules (including future Promo generation) now see the V8.3 base.
  window.mpV7BaseStats = () => balancedBase(profile());
  window.mpFinalBaseStats = window.mpV7BaseStats;
  mpFinalBaseStats = window.mpV7BaseStats;
  resetCardStats = rebuildV8;
  window.resetCardStats = rebuildV8;
  rebuildV8();

  if (typeof render === "function") {
    render();
  }

  if (
    typeof renderPlayerCardStats === "function"
  ) {
    renderPlayerCardStats();
  }

  scheduleSync();


  /* =======================================================
     FUNZIONI DI CONTROLLO
     ======================================================= */

  window.mpV8RebuildFromHistory =
    function () {
      const result =
        rebuildV8();

      scheduleSync();

      return result;
    };

  window.mpV8Inspect =
    function () {
      return {
        version: 8.3,

        ovr: currentOVR,

        stats: getCurrentStats(),

        migration: {
          ...state
        },

        matches:
          matches().length
      };
    };

  window.MP_CARD_EVOLUTION_V8_READY = true;
  window.MP_CARD_EVOLUTION_V82_READY = true;
  window.MP_CARD_EVOLUTION_V83_READY = true;

})();