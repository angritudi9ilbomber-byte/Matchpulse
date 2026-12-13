/* ===========================================================
   MATCHPULSE ULTIMATE TEAM — MACROBLOCCO 1
   Navigazione, Home, Sfide, Token, Traguardi.
   Caricare DOPO app.js. Non modifica il motore V8.
   =========================================================== */
(function () {
  "use strict";
  if (window.MP_M1_READY) return;

  const CLIENT_VERSION = "M1.1-archive";
  const NAV = document.querySelector(".bottom-nav");
  const MAIN = document.querySelector("#app");
  const AUTH_TABLES = {
    challenges: "matchpulse_m1_challenges",
    events: "matchpulse_m1_matches",
    locks: "matchpulse_m1_role_locks",
    manual: "matchpulse_m1_manual_progress",
    claims: "matchpulse_m1_claims",
    ledger: "matchpulse_m1_wallet_ledger"
  };
  const ROLE_LABELS = {
    ATT: "Attaccante", ALA: "Ala", COC: "Trequartista",
    CC: "Centrocampista", CDC: "Mediano", DC: "Difensore",
    TERZINO: "Terzino"
  };
  const store = {
    tab: "weekly", ready: false, busy: false, loading: false,
    error: "", userId: null, lastLoad: 0, catalogue: [], bonusPacks: [],
    events: [], locks: [], manual: [], claims: [], ledger: [],
    archiveWeek:null, archiveRows:[], archiveBusy:false, archiveError:"", archiveRequest:0
  };

  function html(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c =>
      ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
  }
  function digits(value) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  }
  function italianDateParts() {
    const entries = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", year: "numeric"
    }).formatToParts(new Date());
    return Object.fromEntries(entries.map(x => [x.type, x.value]));
  }
  function timeContext() {
    const x = italianDateParts();
    const year = Number(x.year), month = Number(x.month), day = Number(x.day);
    const utc = new Date(Date.UTC(year, month - 1, day));
    const iso = utc.toISOString().slice(0, 10);
    const weekday = utc.getUTCDay();
    utc.setUTCDate(utc.getUTCDate() - ((weekday + 6) % 7));
    const week = utc.toISOString().slice(0, 10);
    const seasonStartYear = month >= 9 ? year : year - 1;
    return {
      date: iso, week, season: `${seasonStartYear}-${seasonStartYear + 1}`,
      seasonStart: `${seasonStartYear}-09-01`,
      seasonEnd: `${seasonStartYear + 1}-09-01`
    };
  }
  function currentRole() {
    const p = typeof getPlayerProfile === "function" ? getPlayerProfile() : {};
    const r = String(p.role || "CC").toUpperCase();
    return ROLE_LABELS[r] ? r : "CC";
  }
  function client() {
    return typeof matchpulseSupabase !== "undefined" ? matchpulseSupabase : null;
  }
  async function identity() {
    const db = client();
    if (!db || typeof mpEnsureClubAuth !== "function") {
      throw Error("Supabase non è disponibile: verifica la connessione del Club.");
    }
    const user = await mpEnsureClubAuth();
    if (!user?.id) throw Error("Sessione Supabase non disponibile.");
    return user.id;
  }
  function localEvents() {
    const input = typeof getMatches === "function" ? getMatches() : [];
    if (!Array.isArray(input)) return [];
    const ids = new Set();
    return input.map(m => {
      const id = String(m?.id ?? "");
      const date = String(m?.date || "").slice(0,10);
      const check = new Date(`${date}T12:00:00Z`);
      if (!id || ids.has(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)
          || !Number.isFinite(check.getTime())
          || check.toISOString().slice(0,10) !== date) return null;
      ids.add(id);
      return {
        match_id: id, match_date: date,
        outcome: String(m.outcome || "").slice(0,32),
        goals: Math.min(99, digits(m.goals)),
        assists: Math.min(99, digits(m.assists)),
        role: String(m.role || m.matchRole || currentRole()).toUpperCase().slice(0,16)
      };
    }).filter(Boolean);
  }
  async function syncExistingMatches(userId) {
    const db = client();
    const events = localEvents();
    // Solo merge: NON cancella partite remote presenti su un altro dispositivo.
    for (let i = 0; i < events.length; i += 100) {
      const page = events.slice(i, i + 100).map(m => ({ user_id: userId, ...m }));
      const { error } = await db.from(AUTH_TABLES.events)
        .upsert(page, { onConflict: "user_id,match_id" });
      if (error) throw error;
    }
    const ctx = timeContext();
    // Nessun UPDATE o DELETE per il ruolo settimanale: si blocca alla prima visita.
    const { error: lockError } = await db.from(AUTH_TABLES.locks).upsert({
      user_id: userId, season_id: ctx.season,
      week_key: ctx.week, role: currentRole()
    }, { onConflict: "user_id,season_id,week_key", ignoreDuplicates: true });
    if (lockError) throw lockError;
  }
  async function fetchAll() {
    const db = client();
    const { error: publishError } =
  await db.rpc('mp_m1_publish_due');

if (publishError) throw publishError;
    const cols = ["challenges", "events", "locks", "manual", "claims", "ledger"];
    const answers = await Promise.all(cols.map(k => db.from(AUTH_TABLES[k]).select("*")));
    for (let i = 0; i < answers.length; i++) {
      if (answers[i].error) throw answers[i].error;
      store[cols[i] === "challenges" ? "catalogue" : cols[i]] = answers[i].data || [];
    }
    const ctx=timeContext();
    const bonus=await db.from("matchpulse_m1_bonus_packs").select("*")
      .eq("user_id",store.userId).eq("season_id",ctx.season)
      .is("opened_at",null).order("created_at");
    if(bonus.error)throw bonus.error;
    store.bonusPacks=bonus.data||[];
    await window.mpM8Refresh?.({render:false,quiet:true});
  }
  async function load(force = false) {
    if (store.loading || store.busy) return;
    if (!force && store.ready && Date.now() - store.lastLoad < 45000) return;
    store.loading = true; store.error = "";
    if (route === "challenges") renderChallengesUI();
    try {
      const userId = await identity();
      store.userId = userId;
      await syncExistingMatches(userId);
      await fetchAll();
      store.ready = true;
      store.lastLoad = Date.now();
    } catch (e) {
      console.error("MATCHPULSE M1", e);
      store.error = e?.message || "Impossibile collegarsi a Supabase.";
    } finally {
      store.loading = false;
      if (route === "challenges") renderChallengesUI();
      if (route === "home") refreshHomeWallet();
      refreshArchive();
    }
  }
  function roleLock(ctx) {
    const lock = store.locks.find(x => x.user_id === store.userId
      && x.season_id === ctx.season && x.week_key === ctx.week);
    return lock?.role || currentRole();
  }
  function periodicKey(ch, ctx) {
    return ch.scope === "milestone" ? ctx.season : ctx.week;
  }
  function isClaimed(ch, ctx) {
    const key = periodicKey(ch, ctx);
    return store.claims.some(x => x.challenge_id === ch.id && x.season_id === ctx.season
      && x.period_key === key && x.user_id === store.userId);
  }
  function eligibleEvents(ch, ctx) {
    return store.events.filter(m => m.user_id === store.userId
      && m.match_date >= ctx.seasonStart && m.match_date < ctx.seasonEnd
      && (ch.scope === "milestone" || (m.match_date >= ctx.week && m.match_date < isoPlusDays(ctx.week,7))));
  }
  function isoPlusDays(date, days) {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0,10);
  }
  function progress(ch, ctx) {
    if (ch.metric === "manual") {
      const row = store.manual.find(x => x.challenge_id === ch.id
        && x.season_id === ctx.season && x.period_key === periodicKey(ch,ctx)
        && x.user_id === store.userId);
      return digits(row?.progress);
    }
    const events = eligibleEvents(ch, ctx);
    const lock = roleLock(ctx);
    const filtered = ch.metric.startsWith("role_")
      ? events.filter(m => m.role === lock) : events;
    const count = (fn) => filtered.reduce((acc,m) => acc + fn(m), 0);
    switch (ch.metric) {
      case "played": case "role_played": return filtered.length;
      case "wins": case "role_wins": return count(m => m.outcome === "Vittoria" ? 1 : 0);
      case "goals": case "role_goals": return count(m => digits(m.goals));
      case "assists": case "role_assists": return count(m => digits(m.assists));
      case "contributions": case "role_contributions":
        return count(m => digits(m.goals) + digits(m.assists));
      default: return 0;
    }
  }
  function wallet(ctx) {
    return store.ledger.filter(x => x.user_id === store.userId && x.season_id === ctx.season)
      .reduce((sum,x) => sum + (Number(x.amount) || 0), 0);
  }

  const MP_SKIN_ART={
    mp_gold_dynasty:"fc_comune.webp",mp_icebreak:"fc_rara.webp",
    mp_neon_pulse:"fc_epica.webp",mp_blackout:"fc_leggendaria.webp",
    op_straw:"onepiece.png",op_nakama:"op_rara.webp",
    op_ocean_epic:"op_epica.webp",op_gear:"op_leggendaria.webp",
    db_kame:"dragonball.png",db_saiyan:"db_rara.webp",
    db_aura_epic:"db_epica.webp",db_ultra:"db_leggendaria.webp",
    cp_night:"cyberpunk.png",cp_edge:"cp_rara.webp",
    cp_neon_epic:"cp_epica.webp",cp_samurai:"cp_leggendaria.webp",
    f1_grid:"formula1.png",f1_pole:"f1_rara.webp",
    f1_racing_epic:"f1_epica.webp",f1_champ:"f1_leggendaria.webp"
  };
  const MP_REWARD_PACKS={
    pack_classic:["Classico"],
    pack_fc_originals:["FC Originals"],
    pack_collaborazioni:["Collaborazioni"]
  };
  function prizeArt(id){
    const file=MP_SKIN_ART[id];
    if(!file)return "";
    const folder=["op_straw","db_kame","cp_night","f1_grid"].includes(id)
      ?"mp-m4-art/":"mp-m5-art/";
    return folder+file;
  }
  function rewardDetails(ch){
    const r=ch.reward_config||{};
    const tokens=Number.isFinite(Number(r.tokens))?Math.max(0,Number(r.tokens)):digits(ch.reward);
    return {tokens,pack:r.identity_pack?"identity_pack":r.pack_id||"",skin:r.skin_id||"",emblem:r.emblem_id||"",title:r.title_id||"",plate:r.plate_id||""};
  }
  function rewardDisplay(ch){
    const r=rewardDetails(ch), out=[];
    if(r.tokens)out.push('<span class="mp-m1-prize">✦ '+r.tokens+' token</span>');
    if(r.pack){
      const meta=r.pack==="identity_pack"?["Identity Pack"]:(MP_REWARD_PACKS[r.pack]||[r.pack]);
      out.push('<span class="mp-m1-prize"><span class="mp-m1-pack-ico" aria-hidden="true">📦</span>Pacchetto '+html(meta[0])+'</span>');
    }
    for(const [key,kind] of [["skin","Skin"],["emblem","Emblema"]]){
      if(!r[key])continue;
      const item=window.mpM6Catalog?.().skins?.find(x=>x.id===r[key]);
      const src=prizeArt(r[key]);
      out.push('<span class="mp-m1-prize">'+(src?'<img src="'+src+'" alt="">':'')+html(item?.title||kind+" "+r[key])+'</span>');
    }
    for(const [key,kind] of [["title","Titolo"],["plate","Targhetta"]]){
      if(r[key])out.push('<span class="mp-m1-prize">'+kind+' · '+html(window.mpM8Label?.(r[key])||"Cosmetico identità")+'</span>');
    }
    return out.join("")||'<span class="mp-m1-prize">Premio da configurare</span>';
  }
  function dualProgress(ch,ctx){
    const role=ch.metric.startsWith("role_"),events=eligibleEvents(ch,ctx)
      .filter(m=>!role||m.role===roleLock(ctx));
    const goals=events.reduce((a,m)=>a+digits(m.goals),0);
    const assists=events.reduce((a,m)=>a+digits(m.assists),0);
    const gt=Math.max(1,digits(ch.goals_target||ch.target));
    const at=Math.max(1,digits(ch.assists_target||ch.target));
    const goalRatio=Math.min(1,goals/gt),assistRatio=Math.min(1,assists/at);
    const both=ch.goal_logic==="both";
    return {
      ready:both?goals>=gt&&assists>=at:goals>=gt||assists>=at,
      percent:Math.floor((both?(goalRatio+assistRatio)/2:Math.max(goalRatio,assistRatio))*100),
      label:goals+" / "+gt+" gol "+(both?"E":"O")+" "+assists+" / "+at+" assist"
    };
  }
  function wonPackList(){
    const list=store.bonusPacks||[];
    if(!list.length)return window.mpM8BonusMarkup?.()||"";
    return '<section class="mp-m1-bonus"><h3>🎁 PACCHETTI VINTI · '+list.length+'</h3>'+
      list.map(p=>{
        const pack=MP_REWARD_PACKS[p.pack_id]||[p.pack_id];
        return '<div class="mp-m1-bonus-item"><span class="mp-m1-pack-ico" aria-hidden="true">📦</span><strong>Pacchetto '+html(pack[0])+'</strong>'+
          '<button type="button" onclick="mpM1OpenRewardPack(\''+html(p.id)+'\')">APRI GRATIS</button></div>';
      }).join('')+'</section>'+(window.mpM8BonusMarkup?.()||'');
  }
  function challengeCards(scope, ctx) {
    const lockedRole = roleLock(ctx);
    const list = store.catalogue.filter(ch => ch.active !== false && ch.scope === scope
      && (scope !== "role" || ch.role === lockedRole))
      .sort((a,b) => (a.sort_order || 0) - (b.sort_order || 0));
    if (!list.length) return '<div class="mp-m1-empty">Nessuna sfida disponibile in questa categoria.</div>';
    return list.map(ch => {
      const value = progress(ch, ctx);
      const goal = Math.max(1, digits(ch.target));
      const done = isClaimed(ch, ctx);
      const dual=ch.goal_logic==="both"||ch.goal_logic==="either"
        ?dualProgress(ch,ctx):null;
      const reached=dual?dual.ready:value>=goal;
      const ratio=dual?dual.percent:Math.min(100,Math.floor(value/goal*100));
      return `<article class="mp-m1-challenge ${done ? "is-claimed" : ""}">
        <div class="mp-m1-challenge-head">
          <div><strong>${html(ch.title)}</strong><p>${html(ch.description)}</p></div>
          <div class="mp-m1-prizes">${rewardDisplay(ch)}</div>
        </div>
        <div class="mp-m1-progress-line"><span style="width:${ratio}%"></span></div>
        <div class="mp-m1-challenge-foot">
          <span class="mp-m1-count">${dual?html(dual.label):Math.min(value,goal)+" / "+goal}</span>
          ${ch.metric === "manual" && !done ? `<div class="mp-m1-stepper">
            <button type="button" ${store.busy || !value ? "disabled" : ""} onclick="mpM1Adjust('${ch.id}',-1)" aria-label="Sottrai una azione">−</button>
            <button type="button" ${store.busy || value >= goal ? "disabled" : ""} onclick="mpM1Adjust('${ch.id}',1)" aria-label="Aggiungi una azione">+</button>
            </div>` : ""}
          <button class="mp-m1-redeem" type="button" ${store.busy || done || !reached ? "disabled" : ""}
            onclick="mpM1Claim('${ch.id}')">${done ? "Riscattato ✓" : "Riscatta"}</button>
        </div>
      </article>`;
    }).join("");
  }
  // Archive is deliberately server-authoritative: historical progress,
  // role lock, goal version and claim eligibility come from the same RPC.
  function archiveWeeks(ctx) {
    const out=[];
    const d=new Date(ctx.seasonStart+"T12:00:00Z");
    d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
    const first=d.toISOString().slice(0,10);
    for(let w=isoPlusDays(ctx.week,-7);w>=first;w=isoPlusDays(w,-7))out.push(w);
    return out;
  }
  function weekLabel(w){
    const fmt=new Intl.DateTimeFormat("it-IT",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"});
    return fmt.format(new Date(w+"T12:00:00Z"))+" – "+fmt.format(new Date(isoPlusDays(w,6)+"T12:00:00Z"));
  }
  async function loadArchive(week){
    const ctx=timeContext();
    if(store.busy||!archiveWeeks(ctx).includes(week))return;
    const req=++store.archiveRequest;
    store.archiveWeek=week;store.archiveBusy=true;store.archiveError="";store.archiveRows=[];
    if(route==="challenges"&&store.tab==="archive")renderChallengesUI();
    try{
      // Always merge late registrations before asking the server for historical progress.
      const userId=await identity();store.userId=userId;
      await syncExistingMatches(userId);
      const {data,error}=await client().rpc("mp_m1_archive_week",{p_week:week});
      if(error)throw error;
      if(req!==store.archiveRequest)return;
      if(!Array.isArray(data))throw Error("Risposta archivio non valida.");
      store.archiveRows=data;
    }catch(e){
      if(req!==store.archiveRequest)return;
      store.archiveError=["PGRST202","42883"].includes(e?.code)?"Archivio non ancora abilitato sul server. Nessun premio è stato modificato.":(e?.message||"Archivio non disponibile.");
    }finally{
      if(req===store.archiveRequest){
        store.archiveBusy=false;
        if(route==="challenges"&&store.tab==="archive")renderChallengesUI();
      }
    }
  }
  function refreshArchive(){
    if(route!=="challenges"||store.tab!=="archive"||!store.ready||store.loading||store.busy||store.archiveBusy)return;
    const weeks=archiveWeeks(timeContext());
    if(weeks.length)void loadArchive(weeks.includes(store.archiveWeek)?store.archiveWeek:weeks[0]);
  }
  window.mpM1ArchiveWeek=week=>{if(!store.busy)void loadArchive(week);};
  function archiveMarkup(ctx){
    const weeks=archiveWeeks(ctx);
    if(!weeks.length)return '<div class="mp-m1-empty">Non ci sono ancora settimane concluse in questa stagione.</div>';
    const week=weeks.includes(store.archiveWeek)?store.archiveWeek:weeks[0];
    const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
    const cards=(store.archiveWeek===week?store.archiveRows:[]).map((ch,index)=>{
      const reached=ch.eligible===true, done=ch.claimed===true;
      const ratio=Math.max(0,Math.min(100,Number(ch.percent)||0));
      return '<article class="mp-m1-challenge '+(done?'is-claimed':'')+'">'+
        '<div class="mp-m1-challenge-head"><div><small>'+html(ch.scope==="role"?"DI RUOLO":"SETTIMANALE")+'</small><strong>'+html(ch.title)+'</strong><p>'+html(ch.description)+'</p></div><div class="mp-m1-prizes">'+(ch.details_verified===true?rewardDisplay(ch):'<span class="mp-m1-count">Premio storico da verificare</span>')+'</div></div>'+
        '<div class="mp-m1-progress-line"><span style="width:'+ratio+'%"></span></div>'+
        '<div class="mp-m1-challenge-foot"><span class="mp-m1-count">'+html(ch.progress_label||"")+'</span>'+
        (ch.manual_editable===true?'<div class="mp-m1-stepper"><button type="button" aria-label="Rimuovi una azione" '+(store.busy||store.archiveBusy||Number(ch.manual_progress)<=0?'disabled':'')+' onclick="mpM1ArchiveAdjust('+index+',-1)">−</button><button type="button" aria-label="Aggiungi una azione" '+(store.busy||store.archiveBusy||Number(ch.manual_progress)>=Number(ch.target)?'disabled':'')+' onclick="mpM1ArchiveAdjust('+index+',1)">+</button></div>':'')+
        '<button class="mp-m1-redeem" type="button" '+(store.busy||store.archiveBusy||done||!reached||!validId(ch.id)?'disabled':'')+' onclick="mpM1ArchiveClaim('+index+')">'+(done?'Riscattato ✓':reached?'Riscatta':ch.details_verified!==true?'Da verificare':'Non completato')+'</button></div></article>';
    }).join("");
    return '<div class="mp-m1-hint">Gli obiettivi seguono la data della partita. Puoi riscattare i premi delle settimane concluse della stagione corrente.</div>'+
      '<label>Settimana conclusa <select aria-label="Settimana conclusa" onchange="mpM1ArchiveWeek(this.value)" '+(store.busy?'disabled':'')+'>'+weeks.map(w=>'<option value="'+w+'" '+(week===w?'selected':'')+'>'+html(weekLabel(w))+'</option>').join("")+'</select></label>'+
      (store.archiveBusy?'<div class="mp-m1-loading">Caricamento archivio…</div>':store.archiveError?'<div class="mp-m1-error">'+html(store.archiveError)+' <button type="button" onclick="mpM1ArchiveWeek(\''+week+'\')">Riprova</button></div>':cards||'<div class="mp-m1-empty">Nessun obiettivo storico disponibile per questa settimana.</div>');
  }
  window.mpM1ArchiveAdjust=(index,delta)=>{
    const row=store.archiveRows[index],week=store.archiveWeek;
    if(store.busy||store.loading||store.archiveBusy||!row||row.claimed||!row.manual_editable||![-1,1].includes(delta)||!archiveWeeks(timeContext()).includes(week))return;
    void perform(async()=>{
      const {error}=await client().rpc("mp_m1_adjust_archived",{p_challenge_id:row.id,p_week:week,p_delta:delta});
      if(error)throw error;
    }).then(()=>{if(route==="challenges"&&store.tab==="archive")void loadArchive(week);});
  };
  window.mpM1ArchiveClaim=index=>{
    const row=store.archiveRows[index],week=store.archiveWeek;
    if(store.busy||store.loading||store.archiveBusy||!row||row.claimed||!row.eligible||!archiveWeeks(timeContext()).includes(week))return;
    void perform(async()=>{
      const {data,error}=await client().rpc("mp_m1_claim_archived",{p_challenge_id:row.id,p_week:week});
      if(error)throw error;
      if(typeof toast==="function")toast("Premio storico riscattato"+(data?.tokens?": "+data.tokens+" token":""));
    }).then(()=>loadArchive(week));
  };
  function renderChallengesUI() {
    if (!MAIN) return;
    const ctx = timeContext();
    const tabs = [
      ["weekly", "Settimanali"], ["role", "Di ruolo"], ["milestone", "Traguardi"], ["archive", "Archivio"]
    ];
    MAIN.innerHTML = `<section class="mp-m1-page mp-m1-challenges-page">
      <div class="mp-m1-heading"><div><p class="mp-m1-kicker">MATCHPULSE / OBIETTIVI</p>
       <h2>LE TUE SFIDE</h2><p>Gioca, completa gli obiettivi e riscatta token.</p></div>
       <div class="mp-m1-token"><small>SALDO STAGIONALE</small><strong>✦ ${store.ready ? wallet(ctx) : "—"}</strong></div></div>
      <div class="mp-m1-overview">
       <span>STAGIONE ${ctx.season.replace("-","/")}</span>
       <span>${store.tab === "milestone" ? "Nessuna scadenza nella stagione" : store.tab === "archive" ? "Settimane concluse" : "Reset settimanale: lunedì 00:00 · Roma"}</span>
      </div>
      <div id="mpM1FounderSlot"></div>
      <div class="mp-m1-tabs" role="tablist">${tabs.map(([id,label]) =>
        `<button type="button" role="tab" aria-selected="${store.tab === id}" class="${store.tab === id ? "active" : ""}" onclick="mpM1Tab('${id}')">${label}</button>`).join("")}</div>
      ${store.error ? `<div class="mp-m1-error"><strong>Configurazione sfide necessaria</strong><p>${html(store.error)}</p><button type="button" onclick="mpM1Retry()">Riprova</button></div>` : ""}
      ${store.loading && !store.ready ? '<div class="mp-m1-loading">Caricamento delle sfide…</div>' : ""}
      ${store.ready ? wonPackList()+`<div class="mp-m1-challenges-list">${store.tab==="archive"?archiveMarkup(ctx):challengeCards(store.tab,ctx)}</div>` : ""}
      ${store.ready && store.tab === "role" ? `<div class="mp-m1-hint">Ruolo di questa settimana: <strong>${html(ROLE_LABELS[roleLock(ctx)])}</strong>. Rimane bloccato fino al prossimo lunedì per evitare riscatti multipli.</div>` : ""}
      ${store.ready && store.tab === "milestone" ? '<div class="mp-m1-hint">Le azioni speciali si registrano con i pulsanti + e −. I traguardi si riscattano una sola volta per stagione.</div>' : ""}
        </section>`;
    window.mpM1FounderMount?.();
  }
  window.mpM1RefreshIdentityUI=()=>{if(route==='challenges'&&!MAIN.querySelector('.mp-founder-hub'))renderChallengesUI();};
  function refreshHomeWallet() {
    const el = document.querySelector("[data-m1-wallet]");
    if (el) el.textContent = store.ready ? String(wallet(timeContext())) : "—";
  }
  async function perform(fn) {
    if (store.busy || store.loading) return;
    store.busy = true;
    if (route === "challenges") renderChallengesUI();
    try {
      await fn();
      await fetchAll();
      store.ready = true; store.error = ""; store.lastLoad = Date.now();
    } catch (e) {
      console.error("MATCHPULSE M1 action", e);
      if (typeof toast === "function") toast(e.message || "Operazione non riuscita");
    } finally {
      store.busy = false;
      if (route === "challenges") renderChallengesUI();
      refreshHomeWallet();
      if (typeof window.mpM2AfterWalletChange === "function") window.mpM2AfterWalletChange();
    }
  }
  window.mpM1Tab = id => {
    if (!["weekly", "role", "milestone", "archive"].includes(id)) return;
    store.tab = id;
    renderChallengesUI();
    if(id==="archive"){if(store.ready)refreshArchive();else void load(true);}
  };
  window.mpM1Adjust = (id, delta) => perform(async () => {
    if (!store.catalogue.some(ch => ch.id === id && ch.metric === "manual")) return;
    const {error} = await client().rpc("mp_m1_adjust_manual", {
      p_challenge_id: id, p_delta: delta
    });
    if (error) throw error;
  });
  window.mpM1Claim = id => perform(async () => {
    const {data,error}=await client().rpc("mp_m1_claim_rewards",{p_challenge_id:id});
    if(error)throw error;
    const parts=[];
    if(data?.tokens)parts.push(data.tokens+" token");
    if(data?.skin_awarded?.length)parts.push("skin/emblema");
    const rewards=store.catalogue.find(c=>c.id===id)?.reward_config||{};
    if(rewards.title_id)parts.push("titolo");
    if(rewards.plate_id)parts.push("targhetta");
    if(rewards.identity_pack)parts.push("Identity Pack gratuito");
    if(data?.pack_id)parts.push("pacchetto gratuito");
    if(data?.already_owned?.length)parts.push("cosmetico già posseduto");
    if(typeof toast==="function")toast("Riscattato: "+(parts.join(", ")||"premio registrato"));
  });
  window.mpM1OpenRewardPack=id=>{
    let opened=null;
    void perform(async()=>{
      const {data,error}=await client().rpc("mp_m1_open_reward_pack",{p_reward_id:id});
      if(error)throw error;
      opened=data;
    }).then(()=>{
      if(opened)void window.mpM2RevealWonPack?.(opened);
    });
  };
  window.mpM1Retry = () => load(true);
  function renderChallenges() {
    renderChallengesUI();
    void load(false).then(refreshArchive);
  }
  function renderMatchesHub() {
    const all = typeof getMatches === "function" ? getMatches() : [];
    const ordered = [...all].sort((a,b) => String(b.date||"").localeCompare(String(a.date||"")));
    const last = ordered[0];
    MAIN.innerHTML = `<section class="mp-m1-page">
      <div class="mp-m1-heading"><div><p class="mp-m1-kicker">MATCHPULSE / CARRIERA</p><h2>PARTITE</h2>
      <p>Tutte le tue prestazioni, in un unico posto.</p></div></div>
      <div class="mp-m1-hub-grid">
        <button class="mp-m1-hub-primary" onclick="setRoute('new')"><span>＋</span><strong>NUOVA PARTITA</strong><small>Registra la prestazione</small></button>
        <button class="mp-m1-hub-tile" onclick="setRoute('history')"><span>▤</span><strong>STORICO</strong><small>${all.length} partite registrate</small></button>
        <button class="mp-m1-hub-tile" onclick="setRoute('stats')"><span>◫</span><strong>STATISTICHE</strong><small>Grafici e record</small></button>
      </div>
      ${last ? `<div class="mp-m1-panel"><span class="mp-m1-kicker">ULTIMA PARTITA</span>
        <h3>${html(last.result || "Partita giocata")}</h3>
        <p>${html(last.date || "")}${last.outcome ? ` · ${html(last.outcome)}` : ""}</p>
        <div class="mp-m1-inline-stats"><span>${digits(last.goals)} GOL</span><span>${digits(last.assists)} ASSIST</span></div>
        <button class="mp-m1-link" onclick="setRoute('history')">Apri lo storico →</button></div>` : ""}
    </section>`;
  }
  function renderStorePreview() {
    MAIN.innerHTML = `<section class="mp-m1-page mp-m1-store-preview">
      <div class="mp-m1-heading"><div><p class="mp-m1-kicker">MATCHPULSE / MARKET</p>
      <h2>NEGOZIO</h2><p>Le estetiche e i pacchetti arriveranno con il Macroblocco 2.</p></div>
      <div class="mp-m1-token"><small>I TUOI TOKEN</small><strong>✦ <span data-m1-wallet>${store.ready ? wallet(timeContext()) : "—"}</span></strong></div></div>
      <div class="mp-m1-panel mp-m1-store-hero"><span class="mp-m1-kicker">PROSSIMAMENTE</span>
      <h3>LA TUA CARTA. IL TUO STILE.</h3><p>Skin, collezioni tematiche e pacchetti animati. Nessun boost alle statistiche.</p>
      <button type="button" onclick="setRoute('challenges')">Guadagna token dalle Sfide →</button></div>
    </section>`;
    if (!store.ready) void load(false);
  }
  function mountHome() {
    const home = MAIN.querySelector(".premium-home");
    if (!home) return;
    home.classList.add("mp-m1-home");
    home.querySelectorAll(".home-achievements-card, .home-trend-card, .home-action-grid, .action-grid-premium").forEach(el => el.remove());
    const title = `<div class="mp-m1-home-top"><div><p class="mp-m1-kicker">MATCHPULSE ULTIMATE TEAM</p>
      <h2>LA TUA CARRIERA</h2><span>La tua carta. Le tue partite. Le tue sfide.</span></div>
      <div class="mp-m1-token"><small>TOKEN</small><strong>✦ <span data-m1-wallet>${store.ready ? wallet(timeContext()) : "—"}</span></strong></div></div>`;
    home.insertAdjacentHTML("afterbegin", title);
    home.insertAdjacentHTML("beforeend", `<div class="mp-m1-home-links">
      <button onclick="setRoute('matches')"><span>⚽</span><strong>PARTITE</strong><small>Registra e consulta</small></button>
      <button onclick="setRoute('challenges')"><span>✦</span><strong>SFIDE</strong><small>Ottieni token</small></button>
      <button onclick="setRoute('playstyles')"><span>◇</span><strong>PLAYSTYLE</strong><small>La tua specialità</small></button>
      <button onclick="setRoute('promos')"><span>✧</span><strong>PROMO</strong><small>Le tue carte speciali</small></button>
    </div>`);
    const month = home.querySelector(".home-mini-grid");
    if (month) month.insertAdjacentHTML("beforebegin", '<div class="mp-m1-section-caption">IL TUO RIEPILOGO</div>');
    if (!store.ready) void load(false);
  }

  // Il progetto originale contiene render() concatenati per Club/Promo/PlayStyles.
  // Li preserviamo delegando solo le nuove rotte e pulendo la Home DOPO i vecchi wrapper.
  // I record personali erano nella vecchia pagina Focus: li trasferiamo in Stats.
  const previousStats = renderStats;
  renderStats = function (...args) {
    const result = previousStats.apply(this, args);
    if (typeof goalsPageRecords === "function" && MAIN &&
        !MAIN.querySelector(".mp-m1-records")) {
      const records = goalsPageRecords(getMatches());
      MAIN.insertAdjacentHTML("beforeend", `<section class="mp-m1-records">
        <p class="mp-m1-kicker">ARCHIVIO CARRIERA</p><h2>RECORD PERSONALI</h2>
        ${records}</section>`);
    }
    return result;
  };
  window.renderStats = renderStats;
  const previousHome = renderHome;
  renderHome = function (...args) {
    const result = previousHome.apply(this, args);
    mountHome();
    return result;
  };
  window.renderHome = renderHome;
  const previousRender = render;
  render = function (...args) {
    if (route === "matches") return renderMatchesHub();
    if (route === "challenges" || route === "goals") return renderChallenges();
    if (route === "store") return renderStorePreview();
    return previousRender.apply(this, args);
  };
  window.render = render;
  // Mantiene attiva Partite anche nelle pagine figlie (Nuova/Storico/Stats/Dettaglio).
  const previousSetRoute = setRoute;
  setRoute = function (next, id = null) {
    const newRoute = next === "goals" ? "challenges" : next;
    const result = previousSetRoute(newRoute, id);
    if (NAV) {
      const tab = ["new","history","stats","detail"].includes(newRoute) ? "matches" : newRoute;
      NAV.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.route === tab));
    }
    return result;
  };
  window.setRoute = setRoute;
  // Se una partita viene eliminata, rimuoviamo il solo mirror Sfide su Supabase.
  if (typeof deleteMatch === "function") {
    const previousDelete = deleteMatch;
    deleteMatch = async function (id, ...args) {
      const existed = (getMatches() || []).some(m => String(m.id) === String(id));
      const result = await previousDelete.call(this, id, ...args);
      if (existed && !(getMatches() || []).some(m => String(m.id) === String(id))) {
        try {
          const userId = await identity();
          const {error} = await client().from(AUTH_TABLES.events).delete()
            .eq("user_id", userId).eq("match_id", String(id));
          if (error) throw error;
          store.ready = false; store.lastLoad = 0;
        } catch (e) { console.warn("Mirror Sfide: partita non rimossa dal cloud", e); }
      }
      return result;
    };
    window.deleteMatch = deleteMatch;
  }
  if (NAV) NAV.classList.add("mp-m1-nav");
  window.mpM1RefreshWallet = async function () {
    store.lastLoad = 0;
    store.ready = false;
    await load(true);
    return wallet(timeContext());
  };
  window.MP_M1_READY = true;
  window.mpM1Inspect = () => ({ version: CLIENT_VERSION, season: timeContext().season,
    week: timeContext().week, role: roleLock(timeContext()),
    backendReady: store.ready, backendError: store.error,
    challenges: store.catalogue.length, wallet: wallet(timeContext()) });
  if (typeof render === "function") render();
})();


/* MATCHPULSE — FOUNDER SFIDE MOBILE */
(function(){
  'use strict';
  if(window.MP_M1_FOUNDER_READY)return;

  const F={
    admin:false,checking:false,open:false,loaded:false,
    goals:[],players:[],products:[],
    editing:'',player:'',product:'',productCategory:'originals',titleId:'',tab:'goals',clubNames:new Map(),monitorLoaded:false
  };

  const db=()=>window.matchpulseSupabase;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  }[c]));

  const inputStyle=
    'width:100%;box-sizing:border-box;min-height:44px;padding:10px;' +
    'border-radius:10px;border:1px solid #77608e;' +
    'background:#171126;color:white;font-size:16px';

  const buttonStyle=
    'padding:11px 14px;border:1px solid #9a56d0;' +
    'border-radius:10px;background:#7128ac;color:white;font-weight:800';

  const roles=[
    ['ATT','Attaccante'],['ALA','Ala'],['COC','Trequartista'],
    ['CC','Centrocampista'],['CDC','Mediano'],
    ['DC','Difensore'],['TERZINO','Terzino']
  ];

  const types=[
    ['weekly','Settimanale'],
    ['role','Di ruolo'],
    ['milestone','Traguardo stagionale']
  ];

  const metrics=[
    ['played','Partite giocate'],
    ['wins','Vittorie'],
    ['goals','Gol'],
    ['assists','Assist'],
    ['contributions','Contributi totali (somma)'],
    ['goals_both','Gol + Assist (entrambi)'],
    ['goals_either','Gol O Assist (alternativi)'],
    ['role_played','Partite nel ruolo'],
    ['role_wins','Vittorie nel ruolo'],
    ['role_goals','Gol nel ruolo'],
    ['role_assists','Assist nel ruolo'],
    ['role_contributions','Contributi totali nel ruolo (somma)'],
    ['role_goals_both','Gol + Assist nel ruolo (entrambi)'],
    ['role_goals_either','Gol O Assist nel ruolo (alternativi)'],
    ['manual','Manuale +1 / −1']
  ];

  const opts=(list,current)=>list.map(([v,t])=>
    `<option value="${esc(v)}" ${v===current?'selected':''}>${esc(t)}</option>`
  ).join('');

  const entry=()=>document.getElementById('mpM1FounderSlot');
  const selectedGoal=()=>F.goals.find(x=>x.id===F.editing);
  const selectedPlayer=()=>F.players.find(x=>x.id===F.player);
  const message=e=>alert(e?.message||String(e));

  const founderTabs=[
    ['goals','Sfide','Crea e modifica obiettivi'],
    ['monitor','Giocatori','Controlla progressi e riscatti'],
    ['tokens','Token','Gestisci i saldi reali'],
    ['prices','Negozio','Prezzi e probabilità pacchetti'],
    ['schedule','Programmazione','Stop degli obiettivi'],
    ['identity','Titoli','Crea, modifica ed elimina titoli'],
    ['gifts','Regali','Consegna gratuita a un giocatore'],
    ['lab','Founder Lab','Anteprime e test virtuali']
  ];
  async function clubNames(){
    try{
      if(typeof window.mpGetMyClub!=='function'&&typeof mpGetMyClub!=='function')return F.clubNames;
      const club=await (window.mpGetMyClub||mpGetMyClub)();
      if(!club?.club_id)return new Map();
      const {data,error}=await db().from('matchpulse_club_members')
        .select('user_id,player_name').eq('club_id',club.club_id);
      if(error)throw error;
      return new Map((data||[]).filter(p=>p.user_id&&String(p.player_name||'').trim())
        .map(p=>[String(p.user_id),String(p.player_name).trim()]));
    }catch(error){
      console.warn('Founder: nomi Club non disponibili',error);
      return F.clubNames;
    }
  }
  window.mpM1FounderDisplayName=(id,fallback)=>{
    const actual=F.clubNames.get(String(id));
    return actual || fallback || 'Account non associato al Club';
  };
  window.mpM1FounderRefreshNames=async()=>{
    F.clubNames=await clubNames();
    return F.clubNames;
  };
  const oddsRarities=[['common','Comune'],['rare','Rara'],['epic','Epica'],['legendary','Leggendaria']];
  function packPercentages(p){
    const weights=oddsRarities.map(([r])=>Math.max(0,Number(p?.[r+'_weight'])||0));
    const total=weights.reduce((a,b)=>a+b,0);
    if(!total)return [0,0,0,0];
    const raw=weights.map(w=>w*10000/total), rounded=raw.map(Math.floor);
    const order=raw.map((v,i)=>[i,v-rounded[i]]).sort((a,b)=>b[1]-a[1]);
    const missing=10000-rounded.reduce((a,b)=>a+b,0);
    for(let i=0;i<missing;i++)rounded[order[i][0]]++;
    return rounded.map(v=>v/100);
  }

  const shopCategories=[['originals','FC Originals'],['collabs','Collaborazioni'],['emblems','Emblemi'],['plates','Targhette'],['titles','Titoli'],['packs','Pacchetti']];
  const emblemIds=new Set(['op_straw','db_kame','cp_night','f1_grid']);
  const shopProducts=()=>[...F.products,...(window.mpM8FounderProducts?.()||[])];
  const categoryOf=p=>p.type==='pack'||p.type==='identity_pack'?'packs':p.type==='plate'?'plates':p.type==='title'?'titles':emblemIds.has(p.id)?'emblems':p.theme==='matchpulse'?'originals':'collabs';
  const productsInCategory=()=>shopProducts().filter(p=>categoryOf(p)===F.productCategory);
  const productKey=p=>p.type+'|'+p.id;
  const isPack=p=>p?.type==='pack'||p?.type==='identity_pack';
  const normalizeProduct=()=>{const all=productsInCategory();if(!all.some(p=>productKey(p)===F.product))F.product=all[0]?productKey(all[0]):'';};

  async function refresh(){
    const [goals,players,skins,packs,names]=await Promise.all([
      db().from('matchpulse_m1_challenges')
        .select('*').order('sort_order'),
      db().rpc('mp_m1_founder_players'),
      db().from('matchpulse_m2_skins')
        .select('id,title,price,theme,rarity,active').order('sort_order'),
      db().from('matchpulse_m2_packs')
        .select('id,title,price,active,common_weight,rare_weight,epic_weight,legendary_weight').order('sort_order'),
      clubNames()
    ]);

    for(const r of [goals,players,skins,packs]){
      if(r.error)throw r.error;
    }

    await window.mpM8Refresh?.({render:false,quiet:true});
    F.goals=(goals.data||[]).filter(g=>!g.founder_deleted);
    F.clubNames=names;
    F.players=(players.data||[]).map(p=>({...p,displayName:window.mpM1FounderDisplayName(p.id,p.name)}));
    F.products=[
      ...(skins.data||[]).map(p=>({...p,type:'skin'})),
      ...(packs.data||[]).map(p=>({...p,type:'pack'}))
    ];
    F.loaded=true;

    if(!F.players.some(x=>x.id===F.player))
      F.player=F.players[0]?.id||'';

    normalizeProduct();

    paint();
  }

  function paint(){
    const slot=entry();
    if(!slot||!F.admin)return;

    if(!F.open){
      slot.innerHTML=`
        <button type="button" onclick="mpM1FounderToggle()"
          style="${buttonStyle};width:100%;margin:12px 0">
          ✦ FOUNDER · CENTRO DI CONTROLLO
        </button>`;
      return;
    }

    if(!F.loaded){
      slot.innerHTML='<p>Caricamento Founder…</p>';
      void refresh().catch(message);
      return;
    }

    const ch=selectedGoal()||{};
    const rc=ch.reward_config||{};
    const editMetric=(ch.goal_logic==="both"||ch.goal_logic==="either")?
      (ch.metric.startsWith("role_")?"role_":"")+"goals_"+ch.goal_logic:ch.metric;
    const isDual=editMetric==="goals_both"||editMetric==="goals_either"||
      editMetric==="role_goals_both"||editMetric==="role_goals_either";
    const player=selectedPlayer();
    normalizeProduct();
    const product=productsInCategory().find(p=>productKey(p)===F.product);
    const titles=(window.mpM8Catalogue?.()||[]).filter(x=>x.kind==='title');
    const chosenTitle=titles.find(x=>x.id===F.titleId);
    if(F.titleId&&!chosenTitle)F.titleId='';

    slot.innerHTML=`
    <section class="mp-founder-hub">

      <div style="display:flex;align-items:center;
        justify-content:space-between;gap:8px">
        <strong>✦ CENTRO FOUNDER</strong>
        <button type="button" style="${buttonStyle}"
          onclick="mpM1FounderToggle()">Chiudi</button>
      </div>

      <p style="font-size:12px;opacity:.8;margin:0">
        Gestione riservata. Le modifiche sono condivise con tutti i giocatori.
      </p>

      <nav class="mp-founder-tabs" aria-label="Sezioni Founder">
        ${founderTabs.map(([id,label,description])=>`<button type="button" data-founder-tab="${id}" aria-pressed="${F.tab===id}" onclick="mpM1FounderTab('${id}')"><strong>${label}</strong><small>${description}</small></button>`).join('')}
      </nav>
      <section class="mp-founder-pane" data-founder-pane="goals" ${F.tab==='goals'?'':'hidden'}>
      <h3>Gestione sfide</h3>
      <label>Obiettivo da modificare
        <select style="${inputStyle}"
          onchange="mpM1FounderChoose(this.value)">
          <option value="">＋ CREA NUOVO OBIETTIVO</option>
          ${F.goals.map(g=>`
            <option value="${esc(g.id)}"
              ${g.id===F.editing?'selected':''}>
              ${g.active?'':'[DISATTIVO] '}
              ${esc(g.title)} · ${esc(g.scope)}
            </option>`).join('')}
        </select>
      </label>

      ${F.editing ? `
  <button type="button"
    onclick="mpM1FounderDelete()"
    style="${buttonStyle};background:#8b233b">
    🗑 ELIMINA OBIETTIVO SELEZIONATO
  </button>
` : ''}
      <form id="mfGoalForm" onsubmit="mpM1FounderSave(event)"
        style="display:grid;gap:9px">

        <label>Nome obiettivo
          <input name="title" required maxlength="90"
            style="${inputStyle}" value="${esc(ch.title||'')}"
            placeholder="Es. Muro difensivo">
        </label>

        <label>Descrizione
          <textarea name="description" required maxlength="350"
            style="${inputStyle};min-height:70px"
            placeholder="Come si completa">${esc(ch.description||'')}</textarea>
        </label>

        <label>Categoria
          <select name="scope" id="mfScope" style="${inputStyle}"
            onchange="mpM1FounderScope()">
            ${opts(types,ch.scope||'weekly')}
          </select>
        </label>

        <label>Ruolo (solo sfide di ruolo)
          <select name="role" style="${inputStyle}">
            ${opts(roles,ch.role||'DC')}
          </select>
        </label>

        <label>Modalità di avanzamento
          <select name="metric" id="mfMetric" style="${inputStyle}"
            onchange="mpM1FounderMetric()">
            ${opts(metrics,editMetric||'played')}
          </select>
        </label>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">
          <label>Quantità richiesta
            <input name="target" type="number" min="1" max="1000"
              required style="${inputStyle}"
              value="${esc(ch.target||1)}">
          </label>

          <label>Token premio
            <input name="reward" type="number" min="0" max="2000"
              required style="${inputStyle}"
              value="${esc(rc.tokens??ch.reward??10)}">
          </label>
        </div>

        <div id="mfDualGoals" style="display:${isDual?'grid':'none'};grid-template-columns:1fr 1fr;gap:9px">
          <label>Gol richiesti
            <input name="goals_target" type="number" min="1" max="1000"
              style="${inputStyle}" value="${esc(ch.goals_target||10)}">
          </label>
          <label>Assist richiesti
            <input name="assists_target" type="number" min="1" max="1000"
              style="${inputStyle}" value="${esc(ch.assists_target||10)}">
          </label>
        </div>
        <strong>🎁 RICOMPENSE AGGIUNTIVE (COMBINABILI)</strong>
        <label>Pacchetto gratuito
          <select name="pack_id" style="${inputStyle}">
            ${opts([["","Nessun pacchetto"],...F.products
              .filter(p=>p.type==="pack"&&p.active!==false)
              .map(p=>[p.id,p.title]),...(window.mpM8Ready?.()?[["identity_pack","Identity Pack"]]:[])],rc.identity_pack?"identity_pack":rc.pack_id||"")}
          </select>
        </label>
        <label>Skin o decorazione
          <select name="skin_id" style="${inputStyle}">
            ${opts([["","Nessuna skin"],...F.products
              .filter(p=>p.type==="skin"&&p.active!==false&&
                !(p.rarity==="common"&&p.theme!=="matchpulse"))
              .map(p=>[p.id,p.title])],rc.skin_id||"")}
          </select>
        </label>
        <label>Emblema
          <select name="emblem_id" style="${inputStyle}">
            ${opts([["","Nessun emblema"],...F.products
              .filter(p=>p.type==="skin"&&p.rarity==="common"&&p.theme!=="matchpulse")
              .map(p=>[p.id,p.title])],rc.emblem_id||"")}
          </select>
        </label>
        ${window.mpM8Ready?.()?`<label>Titolo
          <select name="title_id" style="${inputStyle}">${opts([["","Nessun titolo"],...(window.mpM8Catalogue?.()||[]).filter(x=>x.kind==="title").map(x=>[x.id,x.title])],rc.title_id||"")}</select>
        </label><label>Targhetta
          <select name="plate_id" style="${inputStyle}">${opts([["","Nessuna targhetta"],...(window.mpM8Catalogue?.()||[]).filter(x=>x.kind==="plate").map(x=>[x.id,x.title])],rc.plate_id||"")}</select>
        </label>`:''}
        <small>Puoi assegnare 0 token e soltanto un cosmetico o un pacchetto.
          Il pacchetto arriverà nelle Sfide e si aprirà senza spesa.</small>
        <label style="display:flex;align-items:center;gap:8px">
          <input name="active" type="checkbox"
            ${ch.active===false?'':'checked'}>
          Obiettivo attivo
        </label>

        <button type="submit" style="${buttonStyle}">
          SALVA ORA
        </button>
      </form>

      </section>
      <section class="mp-founder-pane" data-founder-pane="monitor" ${F.tab==='monitor'?'':'hidden'}>
<h3>Monitoraggio giocatori</h3>

<button type="button"
  onclick="mpM1FounderMonitorOpen()"
  style="${buttonStyle}">
  APRI MONITORAGGIO OBIETTIVI
</button>

<div id="mpM1FounderMonitor"></div>
      </section>
      <section class="mp-founder-pane" data-founder-pane="tokens" ${F.tab==='tokens'?'':'hidden'}>
      <h3>Gestione token</h3>

      <label>Account
        <select style="${inputStyle}"
          onchange="mpM1FounderPlayer(this.value)">
          ${F.players.map(p=>`
            <option value="${esc(p.id)}"
              ${p.id===F.player?'selected':''}>
              ${esc(p.displayName)} · ${esc(p.balance)} token
            </option>`).join('')}
        </select>
      </label>

      <label>Imposta saldo a
        <input id="mfBalance" type="number" min="0" max="50000"
          style="${inputStyle}" value="${esc(player?.balance??0)}">
      </label>

      <button type="button" style="${buttonStyle}"
        onclick="mpM1FounderSetBalance()">
        CONFERMA NUOVO SALDO
      </button>

      <small>Inserendo 0 azzeri il saldo disponibile.
        Inventario e acquisti restano conservati.</small>

      </section>
      <section class="mp-founder-pane" data-founder-pane="prices" ${F.tab==='prices'?'':'hidden'}>
      <h3>Gestione negozio</h3>
      <small>Seleziona il reparto e poi il prodotto. Qui trovi anche targhette, titoli e Identity Pack.</small>
      <label>Reparto<select style="${inputStyle}" onchange="mpM1FounderCategory(this.value)">${opts(shopCategories,F.productCategory)}</select></label>

      <label>Prodotto
        <select style="${inputStyle}"
          onchange="mpM1FounderProduct(this.value)">
          ${productsInCategory().length?opts(productsInCategory().map(p=>[productKey(p),p.title]),F.product):'<option value="">Nessun prodotto disponibile</option>'}
        </select>
      </label>

      <label>Prezzo in token
        <input id="mfPrice" type="number" min="${['plate','title','identity_pack'].includes(product?.type)?0:1}" max="${['plate','title','identity_pack'].includes(product?.type)?50000:9999}"
          style="${inputStyle}" value="${esc(product?.price??'')}" ${product?'':'disabled'}>
      </label>

      ${product?.type==='plate'?`<label>Rarità<select id="mfProductRarity" style="${inputStyle}">${opts(oddsRarities,product.rarity)}</select></label>`:''}
      ${product?.type==='plate'||product?.type==='identity_pack'?`<label style="display:flex;align-items:center;gap:8px"><input id="mfProductActive" type="checkbox" ${(product.type==='plate'?product.shop_active:product.active)?'checked':''}> Disponibile nel negozio</label>`:''}
      <button type="button" style="${buttonStyle}"
        onclick="mpM1FounderSetPrice()" ${product?'':'disabled'}>
        ${product?.type==='plate'||product?.type==='identity_pack'?'SALVA PRODOTTO':'SALVA PREZZO'}
      </button>

      ${isPack(product)?`
      <section class="mp-founder-odds">
        <h3>Probabilità del pacchetto</h3>
        <p>Percentuali di base prima dell'esclusione delle rarità esaurite. Nessun doppione: le probabilità effettive possono variare per inventario.</p>
        <div class="mp-founder-odds-grid">
          ${oddsRarities.map(([r,label],i)=>`<label>${label} (%)<input type="number" id="mfOdds_${r}" min="0" max="100" step="0.01" inputmode="decimal" style="${inputStyle}" value="${packPercentages(product)[i]}" oninput="mpM1FounderOddsTotal()"></label>`).join('')}
        </div>
        <strong id="mfOddsTotal" role="status">Totale: ${packPercentages(product).reduce((a,b)=>a+b,0).toFixed(2)}%</strong>
        <button id="mfOddsSave" type="button" style="${buttonStyle}" onclick="mpM1FounderSetOdds()" ${packPercentages(product).every(x=>x===0)?'disabled':''}>SALVA PROBABILITÀ</button>
        <small>La modifica riguarda le prossime aperture, anche dei pacchetti premio. Non modifica gli oggetti già ottenuti.</small>
      </section>`:'<small>Seleziona un pacchetto nel menu Prodotto per modificare le probabilità delle rarità.</small>'}

      </section>
      <section class="mp-founder-pane" data-founder-pane="schedule" ${F.tab==='schedule'?'':'hidden'}>
      <h3>Programmazione obiettivi</h3>
      <button type="button" onclick="mpM1FounderPauseAll()"
        style="${buttonStyle};background:#7b253b">
        PROGRAMMA STOP SETTIMANALI E DI RUOLO
      </button>

      <small>Questa operazione conserva lo storico delle ricompense
        e non cancella le partite.</small>
      </section>
      <section class="mp-founder-pane" data-founder-pane="identity" ${F.tab==='identity'?'':'hidden'}>
        <h3>Gestione titoli</h3>
        <p>Creali qui; puoi assegnarli da Regali o usarli nelle Sfide e nei Traguardi anche se non sono in vendita.</p>
        ${window.mpM8Ready?.()?`<form onsubmit="mpM1FounderSaveTitle(event)">
          <label>Titolo<select style="${inputStyle}" onchange="mpM1FounderChooseTitle(this.value)">${opts([['','＋ CREA NUOVO TITOLO'],...titles.map(t=>[t.id,t.title])],F.titleId)}</select></label>
          <label>Nome<input name="title" maxlength="42" required style="${inputStyle}" value="${esc(chosenTitle?.title||'')}"></label>
          <label>Rarità<select name="rarity" style="${inputStyle}">${opts(oddsRarities,chosenTitle?.rarity||'common')}</select></label>
          <label>Prezzo in token<input name="price" type="number" min="0" max="50000" step="1" required style="${inputStyle}" value="${chosenTitle?.price??25}"></label>
          <label style="display:flex;align-items:center;gap:8px"><input name="active" type="checkbox" ${chosenTitle?.shop_active?'checked':''}> Disponibile nel negozio</label>
          <small>Se non è in vendita, rimane assegnabile gratuitamente e come ricompensa.</small>
          <button type="submit" style="${buttonStyle}">SALVA TITOLO</button>
          ${chosenTitle?`<button type="button" style="${buttonStyle};background:#7b253b" onclick="mpM1FounderDeleteTitle()">ELIMINA TITOLO</button><small>Eliminazione consentita solo per titoli mai assegnati e non collegati a sfide.</small>`:''}
        </form>`:'<small>Catalogo titoli non disponibile. Riapri il Centro Founder.</small>'}
      </section>
      <section class="mp-founder-pane" data-founder-pane="gifts" ${F.tab==='gifts'?'':'hidden'}>
        <h3>Consegna regali</h3><p>Scegli il giocatore, il reparto e l'oggetto. Nessun costo in token.</p><div id="mp9GiftForm"></div>
      </section>
      <section class="mp-founder-pane" data-founder-pane="lab" ${F.tab==='lab'?'':'hidden'}>
        <h3>Founder Lab</h3>
        <button type="button" style="${buttonStyle}" onclick="window.mpM8OpenIdentity?.('lab')">TITOLI E TARGHETTE · ANTEPRIMA</button>
        <small>Prova titoli e targhette senza modificare saldo, inventario o equipaggiamento reale.</small>
        <small>Laboratorio virtuale per provare le skin e i pacchetti già disponibili, senza modificare i saldi reali.</small>
        <button type="button" style="${buttonStyle}" onclick="setRoute('store')">APRI IL NEGOZIO</button>
        <small>Nel Negozio puoi aprire il Founder Lab esistente.</small>
      </section>
    </section>`;
  }

  async function mount(){
    if(!entry()||!db()||
      typeof window.mpPromoSecureIsAdmin!=='function')return;

    if(!F.admin&&!F.checking){
      F.checking=true;
      try{
        F.admin=(await window.mpPromoSecureIsAdmin(true))===true;
      }catch(e){
        console.warn('M1 Founder: verifica fallita',e);
      }finally{
        F.checking=false;
      }
    }

    if(F.admin)paint();
  }

  window.mpM1FounderMount=()=>{void mount();};

  window.mpM1FounderToggle=()=>{
    F.open=!F.open;
    paint();
  };

  window.mpM1FounderTab=id=>{
    if(!founderTabs.some(([key])=>key===id))return;
    F.tab=id;
    const slot=entry();
    if(!slot)return;
    slot.querySelectorAll('[data-founder-tab]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.founderTab===id));
    });
    slot.querySelectorAll('[data-founder-pane]').forEach(pane=>{
      pane.hidden=pane.dataset.founderPane!==id;
    });
  };

  window.mpM1FounderChoose=id=>{
    F.editing=id;
    paint();
  };

  window.mpM1FounderPlayer=id=>{
    F.player=id;
    paint();
  };

  window.mpM1FounderProduct=id=>{
    F.product=id;
    paint();
  };
  window.mpM1FounderCategory=id=>{if(!shopCategories.some(([k])=>k===id))return;F.productCategory=id;F.product='';paint();};
  window.mpM1FounderChooseTitle=id=>{F.titleId=id;paint();};
  window.mpM1FounderSaveTitle=async event=>{
    event.preventDefault();
    const form=event.currentTarget;if(!form.reportValidity())return;
    const data=new FormData(form),title=String(data.get('title')||'').trim(),price=Number(data.get('price'));
    if(!title||!Number.isInteger(price)||price<0||price>50000){alert('Nome o prezzo non valido.');return;}
    const b=form.querySelector('button[type=submit]');b.disabled=true;
    try{
      const {data:id,error}=await db().rpc('mp_m8_founder_item',{p_id:F.titleId||null,p_title:title,p_rarity:data.get('rarity'),p_price:price,p_active:data.has('active')});
      if(error)throw error;F.titleId=id;await refresh();window.mpM2AfterWalletChange?.();alert('Titolo salvato.');
    }catch(e){message(e);}finally{b.disabled=false;}
  };
  window.mpM1FounderDeleteTitle=async()=>{
    const t=(window.mpM8Catalogue?.()||[]).find(x=>x.kind==='title'&&x.id===F.titleId);
    if(!t||!confirm('Eliminare definitivamente il titolo '+t.title+'?'))return;
    try{const {error}=await db().rpc('mp_m8_founder_delete_title',{p_id:t.id});if(error)throw error;F.titleId='';await refresh();window.mpM2AfterWalletChange?.();alert('Titolo eliminato.');}catch(e){message(e);}
  };

  window.mpM1FounderMetric=()=>{
    const v=document.getElementById("mfMetric")?.value||"";
    const dual=v.endsWith("_both")||v.endsWith("_either");
    const el=document.getElementById("mfDualGoals");
    if(el)el.style.display=dual?"grid":"none";
  };
  window.mpM1FounderScope=()=>{
    document.getElementById('mfMetric').value=
      document.getElementById('mfScope').value==='role'
        ?'role_played':'played';
    window.mpM1FounderMetric();
  };


  window.mpM1GiftContext=()=>({players:F.players.map(p=>({id:p.id,name:p.displayName})),products:F.products.map(p=>({...p}))});
  window.mpM1FounderSave=async event=>{
    event.preventDefault();

    const form=event.currentTarget;
    const o=Object.fromEntries(new FormData(form).entries());

    o.id=F.editing||null;
    o.active=form.elements.active.checked;
    o.sort_order=selectedGoal()?.sort_order??500;
    const selectedMetric=o.metric;
    o.goal_logic=selectedMetric.endsWith("_both")?"both":
      selectedMetric.endsWith("_either")?"either":"legacy";
    if(o.goal_logic!=="legacy"){
      o.metric=selectedMetric.startsWith("role_")?
        "role_contributions":"contributions";
    }
    const tokens=Number(o.reward);
    if(!Number.isInteger(tokens)||tokens<0||tokens>2000){
      alert("Token premio non validi.");return;
    }
    o.reward_config={
      tokens,
      pack_id:o.pack_id||null,
      skin_id:o.skin_id||null,
      emblem_id:o.emblem_id||null,
      title_id:o.title_id||null,
      plate_id:o.plate_id||null
    };
    o.reward=Math.max(1,tokens);
    if(!o.reward_config.tokens&&!o.reward_config.pack_id&&
       !o.reward_config.skin_id&&!o.reward_config.emblem_id&&!o.reward_config.title_id&&!o.reward_config.plate_id){
      alert("Seleziona almeno una ricompensa.");return;
    }
    if(o.goal_logic==="legacy"){o.goals_target=null;o.assists_target=null;}

    try{
      const hasIdentity=!!window.mpM8Ready?.();
      if(!hasIdentity&&(selectedGoal()?.reward_config?.title_id||selectedGoal()?.reward_config?.plate_id||selectedGoal()?.reward_config?.identity_pack))throw Error('Identità non disponibile. Riprova prima di modificare questa sfida.');
      const {data,error}=await db().rpc(hasIdentity?'mp_m8_founder_save_goal':'mp_m1_founder_save_v2',{
        p_goal:o
      });
      if(error)throw error;

      F.editing=data;
      await refresh();
      window.mpM1Retry?.();
      alert('Obiettivo salvato e pubblicato subito!');
    }catch(e){
      message(e);
    }
  };

  window.mpM1FounderSetBalance=async()=>{
    const value=Number(document.getElementById('mfBalance')?.value);

    if(!F.player||!Number.isInteger(value)||
      value<0||value>50000){
      alert('Saldo non valido.');
      return;
    }

    const player=selectedPlayer();
    if(!confirm('Impostare il saldo di '+(player?.displayName||player?.name||'questo account')+' a '+value+' token?'))return;

    try{
      const {error}=await db().rpc('mp_m1_founder_set_balance',{
        p_user:F.player,
        p_balance:value
      });
      if(error)throw error;

      await refresh();
      window.mpM1Retry?.();
      await window.mpM1RefreshWallet?.();
      window.mpM2AfterWalletChange?.();

      alert('Saldo aggiornato.');
    }catch(e){
      message(e);
    }
  };

  window.mpM1FounderSetPrice=async()=>{
    const p=productsInCategory().find(x=>productKey(x)===F.product);

    const priceInput=document.getElementById('mfPrice');
    const price=priceInput?.value.trim()?Number(priceInput.value):NaN;

    const identity=['plate','title','identity_pack'].includes(p?.type);
    if(!p||!Number.isInteger(price)||price<(identity?0:1)||price>(identity?50000:9999)){
      alert('Prezzo non valido.');
      return;
    }

    if(!confirm('Cambiare il prezzo di '+p.title+
      ' a '+price+' token?'))return;

    try{
      const active=!!document.getElementById('mfProductActive')?.checked;
      const result=p.type==='title'?await db().rpc('mp_m8_founder_item',{p_id:p.id,p_title:p.title,p_rarity:p.rarity,p_price:price,p_active:p.shop_active}):p.type==='plate'?await db().rpc('mp_m8_founder_item',{p_id:p.id,p_title:p.title,p_rarity:document.getElementById('mfProductRarity').value,p_price:price,p_active:active}):p.type==='identity_pack'?await db().rpc('mp_m8_founder_pack',{p_price:price,p_active:active,p_common:p.common_weight,p_rare:p.rare_weight,p_epic:p.epic_weight,p_legendary:p.legendary_weight}):await db().rpc('mp_m1_founder_set_price',{p_type:p.type,p_id:p.id,p_price:price});
      const {error}=result;
      if(error)throw error;

      await refresh();
      window.mpM2AfterWalletChange?.();

      alert('Prezzo aggiornato.');
    }catch(e){
      message(e);
    }
  };

  function readOdds(){
    const inputs=oddsRarities.map(([r])=>document.getElementById('mfOdds_'+r));
    if(inputs.some(el=>!el||el.value.trim()===''||!el.validity.valid))return null;
    const points=inputs.map(el=>Math.round(Number(el.value)*100));
    return points.every(v=>Number.isInteger(v)&&v>=0&&v<=10000)?points:null;
  }
  window.mpM1FounderOddsTotal=()=>{
    const points=readOdds(), total=points?.reduce((a,b)=>a+b,0);
    const out=document.getElementById('mfOddsTotal'), button=document.getElementById('mfOddsSave');
    if(out)out.textContent=points?'Totale: '+(total/100).toFixed(2)+'%'+(total===10000?' · valido':' · deve essere 100%'):'Inserisci quattro percentuali valide';
    if(button)button.disabled=total!==10000;
  };
  window.mpM1FounderSetOdds=async()=>{
    const p=productsInCategory().find(x=>isPack(x)&&productKey(x)===F.product);
    const points=readOdds();
    if(!p||!points||points.reduce((a,b)=>a+b,0)!==10000){alert('Le quattro percentuali devono sommare al 100%.');return;}
    if(!confirm('Salvare le nuove probabilità di '+p.title+' per tutti i giocatori?'))return;
    const button=document.getElementById('mfOddsSave');if(button)button.disabled=true;
    try{
      const {error}=p.type==='identity_pack'?await db().rpc('mp_m8_founder_pack',{p_price:p.price,p_active:p.active,p_common:points[0],p_rare:points[1],p_epic:points[2],p_legendary:points[3]}):await db().rpc('mp_m1_founder_set_pack_odds',{p_pack_id:p.id,p_common:points[0],p_rare:points[1],p_epic:points[2],p_legendary:points[3]});
      if(error)throw error;
      await refresh();
      window.mpM2AfterWalletChange?.();
      alert('Probabilità aggiornate.');
    }catch(error){
      if(error?.code==='PGRST202'||error?.code==='42883')alert('Funzione server non ancora installata. Nessuna probabilità modificata.');
      else message(error);
    }finally{window.mpM1FounderOddsTotal();}
  };

  window.mpM1FounderPauseAll=async()=>{
    if(!confirm(
      'Disattivare tutti gli obiettivi attuali per tutti i giocatori?'
    ))return;

    try{
      const {data,error}=await db().rpc(
        'mp_m1_founder_pause_all'
      );
      if(error)throw error;

      F.editing='';
      await refresh();
      window.mpM1Retry?.();

      alert(
  data+' obiettivi programmati per la disattivazione di lunedì.'
);
    }catch(e){
      message(e);
    }
  };


window.mpM1FounderDelete = async () => {
  const goal = selectedGoal();

  if (!goal) {
    alert('Seleziona prima un obiettivo.');
    return;
  }

  if (!confirm(
    'Eliminare definitivamente dalla lista "' +
    goal.title + '"?\n\n' +
    'L’obiettivo sparirà subito per tutti. ' +
    'I token già riscattati resteranno invariati.'
  )) return;

  try {
    const { error } = await db().rpc(
      'mp_m1_founder_delete',
      { p_id: goal.id }
    );

    if (error) throw error;

    F.editing = '';

    await refresh();
    window.mpM1Retry?.();

    alert('Obiettivo eliminato.');
  } catch (e) {
    alert(
      'Eliminazione non riuscita: ' +
      (e?.message || String(e))
    );
  }
};

  window.MP_M1_FOUNDER_READY=true;
  if(entry())window.mpM1FounderMount();
})();


/* MATCHPULSE — FOUNDER MONITOR SFIDE */
(function(){
  'use strict';

  if(window.MP_M1_FOUNDER_MONITOR_READY)return;
  window.MP_M1_FOUNDER_MONITOR_READY=true;

  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  }[c]));

  const R={
    ATT:'Attaccante',
    ALA:'Ala',
    COC:'Trequartista',
    CC:'Centrocampista',
    CDC:'Mediano',
    DC:'Difensore',
    TERZINO:'Terzino'
  };

  const count=n=>
    Math.max(0,Math.floor(Number(n)||0));

  function mondayDate(offset=0){
    const p=Object.fromEntries(
      new Intl.DateTimeFormat('en-GB',{
        timeZone:'Europe/Rome',
        year:'numeric',
        month:'2-digit',
        day:'2-digit'
      }).formatToParts(new Date())
        .map(x=>[x.type,x.value])
    );

    const d=new Date(
      Date.UTC(+p.year,+p.month-1,+p.day,12)
    );

    d.setUTCDate(
      d.getUTCDate()
      -((d.getUTCDay()+6)%7)
      -offset*7
    );

    return d.toISOString().slice(0,10);
  }

  function progress(goal,p,info){
    const ms=(info.matches||[])
      .filter(m=>m.user_id===p.user_id);

    const filtered=
      String(goal.metric).startsWith('role_')
        ?ms.filter(m=>m.role===p.role)
        :ms;

    const num=fn=>
      filtered.reduce((acc,m)=>acc+fn(m),0);

    if(goal.metric==='manual'){
      return count(
        (info.manual||[]).find(x=>
          x.user_id===p.user_id &&
          x.challenge_id===goal.id
        )?.progress
      );
    }

    switch(goal.metric){
      case 'played':
      case 'role_played':
        return filtered.length;

      case 'wins':
      case 'role_wins':
        return num(m=>
          m.outcome==='Vittoria'?1:0
        );

      case 'goals':
      case 'role_goals':
        return num(m=>count(m.goals));

      case 'assists':
      case 'role_assists':
        return num(m=>count(m.assists));

      case 'contributions':
      case 'role_contributions':
        return num(m=>
          count(m.goals)+count(m.assists)
        );

      default:
        return 0;
    }
  }

  function render(info,week){
    const el=document.getElementById(
      'mpM1FounderMonitor'
    );

    if(!el)return;

    const people=info.players||[];
    const goals=info.goals||[];
    const claims=info.claims||[];

    const names=new Map(
      people.map(p=>[p.user_id,window.mpM1FounderDisplayName?.(p.user_id,p.name)||p.name])
    );

    const goalNames=new Map(
      goals.map(g=>[g.id,g.title])
    );

    const recent=claims.slice().sort(
      (a,b)=>String(b.claimed_at)
        .localeCompare(String(a.claimed_at))
    );

    const card=p=>{
      const list=goals.filter(g=>
        g.scope==='role' &&
        g.role===p.role
      );

      const finished=list.filter(g=>
        claims.some(c=>
          c.user_id===p.user_id &&
          c.challenge_id===g.id
        )
      ).length;

      return `
      <section style="
        padding:12px;
        margin:10px 0;
        background:#171225;
        border:1px solid #54456b;
        border-radius:12px">

        <strong>
          ${E(names.get(p.user_id)||p.name)} ·
          ${E(R[p.role]||p.role||'Ruolo non impostato')}
        </strong>

        <p style="margin:3px 0 9px;font-size:12px;opacity:.75">
          ${finished}/${list.length} riscattati
          ${p.role_locked?'':'· ruolo indicativo, non ancora bloccato'}
        </p>

        ${list.length
          ?list.map(g=>{
            const claim=claims.find(c=>
              c.user_id===p.user_id &&
              c.challenge_id===g.id
            );

            const value=progress(g,p,info);
            const target=count(g.target);

            const status=claim
              ?'✅ RISCATTATO'
              :value>=target
                ?'🟡 COMPLETATO, NON RISCATTATO'
                :'IN CORSO';

            return `
              <div style="
                padding:7px 0;
                border-top:1px solid #423450;
                font-size:13px">

                <div>
                  <strong>${E(g.title)}</strong>
                  · ${E(g.reward)} token
                </div>

                <div style="opacity:.85">
                  ${Math.min(value,target)}/${target}
                  · ${status}
                </div>
              </div>
            `;
          }).join('')
          :'<p style="font-size:12px">Nessun obiettivo di ruolo assegnato.</p>'
        }
      </section>`;
    };

    const options=
      Array.from({length:13},(_,i)=>mondayDate(i))
      .map(w=>`
        <option value="${w}" ${w===week?'selected':''}>
          Settimana del ${w.split('-').reverse().join('/')}
        </option>
      `).join('');

    el.innerHTML=`
      <section style="margin-top:12px;display:grid;gap:10px">

        <h3 style="margin:0">Monitoraggio giocatori</h3>

        <label>
          Settimana

          <select
            onchange="mpM1FounderMonitorWeek(this.value)"
            style="
              display:block;
              width:100%;
              padding:10px;
              background:#241a37;
              color:white;
              border:1px solid #75638a;
              border-radius:8px">
            ${options}
          </select>
        </label>

        <button type="button"
          onclick="mpM1FounderMonitorWeek('${E(week)}')">
          ↻ AGGIORNA RISCATTI
        </button>

        <div style="
          padding:10px;
          background:#201a30;
          border-radius:10px">

          <strong>Ultimi obiettivi riscattati</strong>

          ${recent.length
            ?recent.map(c=>`
              <p style="font-size:12px;margin:6px 0">
                ✅ ${E(names.get(c.user_id)||'Giocatore')}
                ha riscattato
                <strong>
                  ${E(goalNames.get(c.challenge_id)||c.challenge_id)}
                </strong>
                (+${E(c.tokens)} token)
                · ${E(new Date(c.claimed_at).toLocaleString(
                  'it-IT',{timeZone:'Europe/Rome'}
                ))}
              </p>
            `).join('')
            :'<p style="font-size:12px">Nessun riscatto in questa settimana.</p>'
          }
        </div>

        ${people.length
          ?people.map(card).join('')
          :'<p>Nessun giocatore trovato nel Club.</p>'
        }

        <small>
          I progressi si aggiornano quando i giocatori
          sincronizzano le proprie partite. Lo stato
          RISCATTATO indica un premio effettivamente ottenuto.
        </small>

      </section>`;
  }

  window.mpM1FounderMonitorWeek=async week=>{
    const el=document.getElementById(
      'mpM1FounderMonitor'
    );

    if(!el)return;

    el.textContent='Caricamento dei progressi…';

    try{
      const db=window.matchpulseSupabase;

      if(!db){
        throw Error('Supabase non disponibile');
      }

      const {data,error}=await db.rpc(
        'mp_m1_founder_report',
        {p_week:week}
      );

      if(error)throw error;

      await window.mpM1FounderRefreshNames?.();
      render(data||{},week);

    }catch(e){
      el.textContent=
        'Impossibile caricare il monitoraggio: '+
        (e?.message||String(e));
    }
  };

  window.mpM1FounderMonitorOpen=()=>
    window.mpM1FounderMonitorWeek(mondayDate());

  // Se MatchPulse rimane aperto oltre la mezzanotte,
  // controlla il cambio di settimana e aggiorna le Sfide.
  let lastWeek=mondayDate();

  function checkWeek(){
    const next=mondayDate();

    if(next!==lastWeek){
      lastWeek=next;
      window.mpM1Retry?.();
    }
  }

  document.addEventListener(
    'visibilitychange',
    ()=>{
      if(!document.hidden)checkWeek();
    }
  );

  setInterval(checkWeek,60000);
})();

