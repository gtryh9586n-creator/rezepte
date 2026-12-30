const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IC={pfeil:'M9 5l7 7-7 7',haken:'M5 12l5 5 9-10',korb:'M4 9h16l-2 11H6zM8 9l4-6 4 6M9 13v3M15 13v3',buch:'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5M9 8h7',plan:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',plus:'M12 5v14M5 12h14',rad:'M5.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 16.5L9 9h7l2.5 7.5M9 9l3.5 7.5L16 9M8 6h3',regler:'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',foto:'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',datei:'M6 3h8l4 4v14H6zM14 3v4h4',stift:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'};
const ic=(n,k='')=>`<svg class="ic ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const WT=['Mo','Di','Mi','Do','Fr','Sa','So'];

const S={folge:[],tab:'rezepte',filter:[],suche:'',offen:null,entwurf:null,rezepte:[],basis:{kochtage:[0,2,6],radtage:[],wochen:2},tage:{weg:{},rad:{}},plan:{eintraege:{}},geladen:false,meldung:'',busy:false,buchstabe:'',waehle:null,von:null,mischen:false,loeschen:false,wahlTag:null};

/* ---------- Daten: privates GitHub-Repository ---------- */
const API='https://api.github.com/repos/gtryh9586n-creator/rezepte-daten/contents/';
const lies_=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const merke=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
/* Der Schlüssel liegt nur verschlüsselt auf dem Gerät; im Klartext nur im Speicher, solange entsperrt ist. */
const b=u=>btoa(String.fromCharCode(...u)),u8=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function ableiten(pw,salz){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:salz,iterations:600000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function verschliesse(t,pw){const salz=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const d=await crypto.subtle.encrypt({name:'AES-GCM',iv},await ableiten(pw,salz),new TextEncoder().encode(t));
  if(!merke('wr-tresor',{salz:b(salz),iv:b(iv),daten:b(new Uint8Array(d))}))throw new Error('speicher');
  localStorage.removeItem('wr-token')}
async function schliesseAuf(pw){const t=lies_('wr-tresor',null);return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u8(t.iv)},await ableiten(pw,u8(t.salz)),u8(t.daten)))}
/* Face ID: derselbe Schlüssel zusätzlich mit dem Passkey verschlüsselt */
const gesicht=()=>{const r=lies_('wr-gesicht',null);return lies_('wr-tresor',null)&&GESICHT.moeglich()&&GESICHT.gilt(r)?r:null};
async function gesichtEin(){const t=wurzel;if(!t)throw new Error('gesperrt');if(!merke('wr-gesicht',await GESICHT.einrichten('Wächter Rezepte',new TextEncoder().encode(t))))throw new Error('speicher')}
async function gesichtAuf(leise){
  try{const t=new TextDecoder().decode(await GESICHT.oeffnen(gesicht()));if(!token)await oeffne(t)}
  catch(e){const m=GESICHT.meldung(e);if(m&&!token&&!(leise&&e.name==='NotAllowedError')){S.meldung=m;zeichne()}}
}
const gesichtSofort=()=>{if(!token&&gesicht())GESICHT.sofort(()=>{if(!token)gesichtAuf(true)})};
/* wurzel = erster Schlüssel, den Passwort und Face ID schützen; token = der zurzeit gültige (schluessel.js). */
let wurzel='',token='',offen=lies_('wr-offen',[]),sendet=false,stand='';
const bereit=()=>!!S.geladen;
const kopf=(t=token)=>({Authorization:'Bearer '+t,Accept:'application/vnd.github+json'});
async function hole(datei,t=token){
  const a=await fetch(API+datei,{headers:kopf(t),cache:'no-store'});
  if(!a.ok)throw{status:a.status};
  const j=await a.json();
  let b64=j.content;
  if(!b64){const g=await fetch(j.git_url,{headers:kopf(t),cache:'no-store'});if(!g.ok)throw{status:g.status};b64=(await g.json()).content}
  const roh=Uint8Array.from(atob(b64.replace(/\s/g,'')),c=>c.charCodeAt(0));
  return{sha:j.sha,wert:JSON.parse(new TextDecoder().decode(roh))};
}
function b64(text){const u=new TextEncoder().encode(text);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t)}
function wende(datei,wert,op){
  if(datei==='plan.json'){wert[op.teil]=op.wert;return wert}
  const l=wert.filter(r=>r.id!==op.id);if(op.wert)l.push(op.wert);return l;
}
const dateiVon=op=>op.teil?'plan.json':'rezepte.json';
function uebernimmStand(rezepte,plan){
  for(const op of offen)op.teil?plan=wende('plan.json',plan,op):rezepte=wende('rezepte.json',rezepte,op);
  S.rezepte=rezepte;S.basis=plan.basis;S.tage=plan.tage;S.radApp=plan.radApp||[];S.einkauf=plan.einkauf||{};S.kalender=plan.kalender||null;S.plan=plan.plan;S.geladen=true;
  merke('wr-kopie',{rezepte,...plan});
}
const fehlertext=e=>e?.status===401?'Der Zugangsschlüssel ist ungültig oder abgelaufen.':e?.status===403||e?.status===404?'Der Schlüssel darf nicht auf rezepte-daten zugreifen.':'Keine Verbindung. Änderungen werden später übertragen.';
const neuerSchluessel=()=>({repo:'rezepte-daten',tun:async neu=>{
  const w=wurzel;await hole('plan.json',neu);if(!w||w!==wurzel)throw{text:'Bitte erst entsperren.'};
  await SCHLUESSEL.setzen('wr-neu',w,neu);token=neu;stand='';lade();
}});
const pruefeAblauf=e=>{if(token&&e?.status===401)SCHLUESSEL.abgelaufen(neuerSchluessel())};
/* Schickt wartende Änderungen; bei Konflikt wird auf dem neuesten Stand neu angewendet. */
async function sende(){
  if(sendet||!token||!offen.length)return;
  sendet=true;zeigeStand();
  try{
    while(offen.length){
      const datei=dateiVon(offen[0]),paket=offen.filter(o=>dateiVon(o)===datei);
      for(let v=0;;v++){
        const{sha,wert}=await hole(datei);
        const neu=paket.reduce((w,o)=>wende(datei,w,o),wert);
        const a=await fetch(API+datei,{method:'PUT',headers:kopf(),body:JSON.stringify({message:'App: '+datei+' geändert',sha,content:b64(JSON.stringify(neu,null,1))})});
        if(a.ok)break;
        if(![409,422].includes(a.status)||v>=3)throw{status:a.status};
      }
      offen=offen.filter(o=>!paket.includes(o));merke('wr-offen',offen);
    }
    stand='';planeKalender();
  }catch(e){stand=fehlertext(e);pruefeAblauf(e)}
  sendet=false;zeigeStand();
}
function merkeOp(op){
  const gleich=o=>op.teil?o.teil===op.teil:o.id===op.id&&!o.teil;
  offen=[...offen.filter(o=>sendet||!gleich(o)),JSON.parse(JSON.stringify(op))];
  if(!merke('wr-offen',offen))S.meldung='Der Speicher des Handys ist voll.';
  merke('wr-kopie',{rezepte:S.rezepte,basis:S.basis,tage:S.tage,plan:S.plan,radApp:S.radApp,einkauf:S.einkauf,kalender:S.kalender});
  sende();return true;
}
const speichereRezept=r=>merkeOp({id:r.id,wert:r});
const speichereBasis=()=>merkeOp({teil:'basis',wert:S.basis});
const speichereTage=()=>merkeOp({teil:'tage',wert:S.tage});
const speicherePlan=()=>merkeOp({teil:'plan',wert:S.plan});
async function lade(){
  if(!token)return zeichne();
  try{await sende();const[r,p]=await Promise.all([hole('rezepte.json'),hole('plan.json')]);uebernimmStand(r.wert,p.wert);stand='';planeKalender()}
  catch(e){stand=fehlertext(e);pruefeAblauf(e)}
  if(document.activeElement?.matches('input,textarea,select'))zeigeStand();else zeichne();
}
function zeigeStand(){const el=$('#sync');el.textContent=!token?(lies_('wr-tresor',null)?'Gesperrt':'Noch nicht verbunden'):stand||(offen.length?'Übertrage …':S.geladen?heuteText():'Lade …')}
function heuteText(){const x=simuliere(S.plan.eintraege).find(x=>x.k===iso(new Date()));return !x?'':x.art==='weg'?'Heute außer Haus':x.art==='arbeit'?'Heute Essen auf der Arbeit':x.art!=='gestrichen'&&x.r?'Heute: '+x.r.titel:'Heute ist noch nichts geplant'}

/* ---------- Plan ---------- */
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/* bis = Ende des aus dem Kalender übernommenen Plans; neu geplant wird erst danach. */
const festBis=()=>S.plan.bis||'';
/* Reicht der feste Plan weiter als heute, schließt der Planzeitraum daran an. */
function datumsliste(){const h=new Date();h.setHours(12,0,0,0);const bis=festBis(),vor=bis>=iso(h)?Math.round((new Date(bis+'T12:00')-h)/864e5)+1:0;return Array.from({length:vor+S.basis.wochen*7},(_,i)=>{const d=new Date(h);d.setDate(h.getDate()+i);return d})}
const wtag=d=>(d.getDay()+6)%7;
const istWeg=d=>iso(d) in S.tage.weg;
/* radApp schreibt die Fitness-App; eine Korrektur im Plan hat Vorrang. */
const istRad=d=>S.tage.rad[iso(d)]??(S.radApp||[]).includes(iso(d));
const kannKochen=d=>!istWeg(d)&&!istRad(d)&&S.basis.kochtage.includes(wtag(d));
const rz=id=>S.rezepte.find(r=>r.id===id);
/* Rechnet Reste fort. Nach mehr als 4 Kalendertagen wird nichts mehr als Rest eingeplant. */
function simuliere(eintraege){
  let reste=[];
  return datumsliste().map((d,i)=>{
    const k=iso(d),x={d,k,art:'offen'},e=rz(eintraege[k]);
    const alt=reste.filter(a=>i-a.start>4);if(alt.length)x.verfallen=alt.map(a=>a.r.titel);
    reste=reste.filter(a=>i-a.start<=4);
    const raus=S.tage.ohneRest?.[k];x.raus=[];
    if(raus===true&&reste.length)x.raus=[reste.shift().r];
    else if(Array.isArray(raus)){x.raus=reste.filter(a=>raus.includes(a.r.id)).map(a=>a.r);reste=reste.filter(a=>!raus.includes(a.r.id))}
    x.offen=reste.map(a=>({seit:a.k,titel:a.r.titel}));
    if(istWeg(d)){x.art='weg';x.text=S.tage.weg[k]}
    else if(e&&!istRad(d)){x.art='koch';x.r=e;x.n=e.reichtTage||1;x.wartetSeit=reste.map(a=>a.k);if(x.n>1)reste.push({r:e,i:1,n:x.n,start:i,k})}
    else if(S.tage.arbeit?.[k]){x.art='arbeit';x.wartet=reste.map(a=>a.r.titel)}
    else if(reste.length){const a=reste[0];a.i++;x.art='rest';x.seit=a.k;x.r=a.r;x.i=a.i;x.n=a.n;if(a.i>=a.n)reste.shift()}
    if(x.art==='offen'&&x.raus.length)x.art='gestrichen';
    x.rad=istRad(d);return x});
}
function erstellePlan(){
  const liste=datumsliste(),fest=S.plan.fest||{},bis=festBis(),eintraege={},verlauf=[];
  for(const k in fest)if(S.plan.eintraege[k])eintraege[k]=S.plan.eintraege[k];
  const merk=(i,id)=>{const r=rz(id);if(r)verlauf.push({i,r})};
  liste.forEach((d,i)=>merk(i,eintraege[iso(d)]));
  liste.forEach((d,i)=>{
    const stand=simuliere(eintraege)[i];
    if(iso(d)<=bis||stand.art!=='offen'||!kannKochen(d))return;
    let bedarf=1;for(let j=i+1;j<liste.length&&j<=i+4&&!kannKochen(liste[j]);j++)if(!istWeg(liste[j]))bedarf++;
    const r=waehleGericht(d,i,bedarf,verlauf);
    if(r){eintraege[iso(d)]=r.id;merk(i,r.id)}
  });
  S.plan={eintraege,fest,bis:S.plan.bis};speicherePlan();zeichne();
}

/* Verschieben. Nur dieses Gericht: einen Tag weiter, belegte Folgetage weichen ebenfalls um einen Tag. */
const plusEins=k=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+1);return iso(d)};
const frei=k=>{const d=new Date(k+'T12:00');return !istWeg(d)&&!istRad(d)};
const naechstes=k=>Object.keys(S.plan.eintraege).filter(x=>x>k&&rz(S.plan.eintraege[x])).sort()[0];
const merkeStand=()=>JSON.stringify([S.plan,S.einkauf?.frost||null,S.tage]);
/* Legt Gerichte von den Tagen alt auf die Tage neu. */
function umlegen(alt,neu){
  const ein={...S.plan.eintraege},fest={...S.plan.fest},frost={...S.einkauf?.frost};
  const packen=alt.map(x=>({id:ein[x],fest:fest[x]||'ich',frost:frost[x]===ein[x]}));
  alt.forEach(x=>{delete ein[x];delete fest[x];delete frost[x]});
  packen.forEach((p,i)=>{ein[neu[i]]=p.id;fest[neu[i]]=p.fest;if(p.frost)frost[neu[i]]=p.id});
  S.plan={...S.plan,eintraege:ein,fest};speicherePlan();
  if(S.einkauf?.frost){S.einkauf={...S.einkauf,frost};speichereEinkauf()}
  return rz(packen[0].id)?.titel||'Gericht';
}
function fertig(vorher,text){S.zurueckPlan=vorher;S.verschoben=text;zeichne()}
function verschiebe(k){
  const vorher=merkeStand(),ein=S.plan.eintraege;
  const weiter=x=>{for(let n=0;n<120;n++){x=plusEins(x);if(frei(x))break}return x};
  const alt=[k],neu=[weiter(k)];
  while(ein[neu[neu.length-1]]){const x=neu[neu.length-1];alt.push(x);neu.push(weiter(x))}
  const titel=umlegen(alt,neu);fertig(vorher,`${titel} ist jetzt am ${tagName(neu[0])}`);
}
/* Früher kochen: nur möglich, wenn der Vortag frei ist. alle = auch jedes folgende Gericht rückt einen Tag vor. */
const minusEins=k=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()-1);return iso(d)};
const kochbar=k=>frei(k)&&!S.tage.arbeit?.[k];
const frueherFrei=k=>{const v=minusEins(k);return v>=iso(new Date())&&!S.plan.eintraege[v]&&kochbar(v)};
function frueher(k,alle){
  if(!frueherFrei(k))return;
  const vorher=merkeStand(),alt=alle?Object.keys(S.plan.eintraege).filter(x=>x>=k).sort():[k],neu=[];
  alt.forEach((x,i)=>{
    let z=minusEins(x);while(!kochbar(z)&&z>(neu[i-1]||''))z=minusEins(z);
    neu.push(z>(neu[i-1]||'')&&kochbar(z)?z:x);
  });
  const titel=umlegen(alt,neu);fertig(vorher,`${titel} kochst du jetzt am ${tagName(neu[0])}${alle&&alt.length>1?', die folgenden Gerichte sind mit vorgerückt':''}`);
}
function spaeter(k){
  if(S.nurDiese)return verschiebe(k);
  const vorher=merkeStand(),alt=Object.keys(S.plan.eintraege).filter(x=>x>=k).sort(),neu=[];
  alt.forEach((x,i)=>{let z=x>(neu[i-1]||'')?x:neu[i-1];for(let n=0;n<120;n++){z=plusEins(z);if(kochbar(z))break}neu.push(z)});
  const titel=umlegen(alt,neu);fertig(vorher,`${titel} ist jetzt am ${tagName(neu[0])}${alt.length>1?', die folgenden Gerichte sind mitgerückt':''}`);
}
function vorziehen(k){
  const von=naechstes(k);if(!von)return;
  const vorher=merkeStand(),titel=umlegen([von],[k]);fertig(vorher,`${titel} kochst du jetzt am ${tagName(k)}`);
}
function restStreichen(wert){
  const[k,id]=wert.split('|'),vorher=merkeStand(),ohneRest={...S.tage.ohneRest};
  const alt=Array.isArray(ohneRest[k])?ohneRest[k]:[],an=ohneRest[k]!==true&&!alt.includes(id);
  const neu=ohneRest[k]===true?[]:um(alt,id);neu.length?ohneRest[k]=neu:delete ohneRest[k];
  S.tage={...S.tage,ohneRest};speichereTage();
  const titel=rz(id)?.titel||'Rest';fertig(vorher,an?`${titel}: Rest eingefroren`:`${titel}: Rest wieder eingeplant`);
}
/* Ein Tag fällt weg (außer Haus, Radtag, Arbeit): Ein geplantes Kochen rückt einen Tag weiter. Ein Rest bleibt erhalten, dafür weichen die folgenden Gerichte. */
function ausfall(k,aendern){
  const vorher=merkeStand(),war=simuliere(S.plan.eintraege).find(x=>x.k===k);
  aendern();
  const jetzt=simuliere(S.plan.eintraege).find(x=>x.k===k);
  if(!war||war.art===jetzt?.art)return;
  if(war.art==='koch'){const am=einsWeiter(k);return fertig(vorher,`${war.r.titel} ist jetzt am ${tagName(am)}`)}
  const seit=war.art==='rest'?war.seit:war.art==='arbeit'?war.offen[0]?.seit:null;
  const titel=war.art==='rest'?war.r.titel:war.offen[0]?.titel;
  if(seit&&nachholen(k,seit))fertig(vorher,`Rest ${titel} bleibt eingeplant, die folgenden Gerichte sind nach hinten gerückt`);
}
/* Schiebt Kochtage nach hinten, solange ein Rest dahinter warten müsste. */
const wartetAn=(k,seit)=>simuliere(S.plan.eintraege).find(x=>x.k>k&&x.art==='koch'&&x.wartetSeit.includes(seit));
function einsWeiter(von){
  const ein=S.plan.eintraege,weiter=x=>{for(let n=0;n<120;n++){x=plusEins(x);if(frei(x)&&!S.tage.arbeit?.[x])break}return x};
  const alt=[von],neu=[weiter(von)];while(ein[neu[neu.length-1]]){const x=neu[neu.length-1];alt.push(x);neu.push(weiter(x))}
  umlegen(alt,neu);return neu[0];
}
function nachholen(k,seit){
  let bewegt=false;
  for(let n=0;n<6;n++){const im=wartetAn(k,seit);if(!im)break;einsWeiter(im.k);bewegt=true}
  return bewegt;
}
function restNachholen(wert){
  const[k,seit]=wert.split('|'),vorher=merkeStand();
  if(nachholen(k,seit))fertig(vorher,'Der Rest kommt jetzt zuerst, die folgenden Gerichte sind nach hinten gerückt');
}
function verschiebenZurueck(){
  const[plan,frost,tage]=JSON.parse(S.zurueckPlan);S.plan=plan;speicherePlan();S.tage=tage;speichereTage();
  if(frost){S.einkauf={...S.einkauf,frost};speichereEinkauf()}
  S.zurueckPlan=S.verschoben=null;zeichne();
}

/* ---------- Ansichten ---------- */
const sterne=n=>n?`<span class="sterne" aria-label="${n} von 5 Sternen">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`:'<span class="neben">Noch nicht gekocht</span>';
const bild=()=>'';
const KATEGORIE={haupt:'Hauptgericht',fruehstueck:'Frühstück',dessert:'Dessert & Kuchen',snack:'Snack & Vorspeise',beilage:'Beilage & Soße',getraenk:'Getränk'};
const art=r=>KATEGORIE[r.art]?r.art:'haupt';
const ARTFILTER={haupt:'Hauptgerichte',fruehstueck:'Frühstück',dessert:'Dessert & Kuchen',snack:'Snacks & Vorspeisen',beilage:'Beilagen & Soßen',getraenk:'Getränke'};
const FILTER={alle:['Alle',()=>1],s5:['5 Sterne',r=>r.sterne===5],s4:['4 Sterne',r=>r.sterne===4],s3:['3 Sterne',r=>r.sterne===3],neu:['Nie gekocht',r=>!r.sterne]};
const an=k=>k==='alle'?!S.filter.length:S.filter.includes(k);
/* Kategorien ergänzen sich, Bewertungen ergänzen sich; zwischen beiden Gruppen gilt UND. */
const passt=r=>{const a=S.filter.filter(k=>ARTFILTER[k]),st=S.filter.filter(k=>FILTER[k]);return (!a.length||a.includes(art(r)))&&(!st.length||st.some(k=>FILTER[k][1](r)))};
const katWahl=()=>S.filter.filter(k=>ARTFILTER[k]);
function katBlatt(){
  const n=S.rezepte.filter(passt).length,st=S.filter.filter(k=>FILTER[k]);
  return `<div class="blattkopf"><h2>Kategorie</h2><button data-a="katzu" aria-label="Schließen">✕</button></div><div class="chips">${Object.entries(ARTFILTER).map(([k,v])=>chip(k,`${v} <small>${S.rezepte.filter(r=>art(r)===k&&(!st.length||st.some(f=>FILTER[f][1](r)))).length}</small>`)).join('')}</div><button class="haupt" data-a="katzu">${n} ${n===1?'Rezept':'Rezepte'} zeigen</button>`;
}
const chip=(k,t)=>`<button data-a="filter" data-v="${k}" class="${an(k)?'an':''}" aria-pressed="${an(k)}">${t}</button>`;
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const anfang=r=>{const c=norm(r.titel).replace(/[^a-z0-9]/g,'').charAt(0);return /[a-z]/.test(c)?c.toUpperCase():'#'};
function vRezepte(){
  if(S.offen&&rz(S.offen))return vDetail(rz(S.offen));
  return `${S.waehle?`<div class="karte" style="border:1px solid var(--akzent);margin:0 0 12px"><b>Aussuchen für ${tagName(S.waehle)}</b><p style="margin:8px 0 0"><button data-a="abbrechen">Abbrechen</button></p></div>`:''}
  <div class="suchfeld"><input id="suche" type="search" placeholder="Titel oder Zutat suchen" aria-label="Suchen" value="${esc(S.suche)}"><button id="leeren" data-a="leeren" aria-label="Suche leeren" ${S.suche?'':'hidden'}>✕</button></div>
  <div class="filter" role="group" aria-label="Filter">${[['s5','★ 5'],['s4','★ 4'],['s3','★ 3'],['neu','Neu']].map(([k,t])=>chip(k,t)).join('')}<button data-a="kat" class="${katWahl().length?'an':''}">Kategorie</button></div>
  <div id="liste">${liste()}</div>`;
}
function liste(){
  if(!bereit())return '';
  if(!S.rezepte.length)return `<div class="karte"><b>Noch keine Rezepte</b><div class="neben">Schick mir Fotos oder PDFs im Chat, oder lege eins von Hand an.</div><p><button class="haupt" data-a="tab" data-v="neu">${ic('plus')}Erstes Rezept</button></p></div>`;
  const q=norm(S.suche);
  const alle=S.rezepte.filter(r=>passt(r)&&norm(r.titel+' '+r.zutaten).includes(q)).sort((a,b)=>a.titel.localeCompare(b.titel,'de'));
  const buchstaben=[...new Set(alle.map(anfang))].sort();
  const wahl=buchstaben.includes(S.buchstabe)?S.buchstabe:'';
  const l=wahl?alle.filter(r=>anfang(r)===wahl):alle;
  S.folge=l.map(r=>r.id);
  return `<div class="rolle eng" role="group" aria-label="Nach Buchstabe">${['',...buchstaben].map(b=>`<button data-a="abc" data-v="${b}" class="${wahl===b?'an':''}">${b||'A–Z'}</button>`).join('')}</div>
  <p class="neben" style="margin:12px 0 0">${l.length} ${l.length===1?'Rezept':'Rezepte'}${katWahl().length?' · '+katWahl().map(k=>ARTFILTER[k]).join(', '):''}${S.filter.length?' · <button class="ruecksetzen" data-a="filter" data-v="alle">Filter zurücksetzen</button>':''}</p>`+(l.length?`<div class="liste">${l.map(r=>`<button data-a="oeffne" data-v="${esc(r.id)}"><span class="mitte"><b>${esc(r.titel)}</b><small class="neben">${KATEGORIE[art(r)]} · ${r.sterne?sterne(r.sterne)+' · ':'Nie gekocht · '}${r.reichtTage} ${r.reichtTage>1?'Tage':'Tag'}${r.dauer?' · '+esc(r.dauer)+' Min.':''}</small></span>${ic('pfeil','pfeil')}</button>`).join('')}</div>`:'<p class="neben">Nichts gefunden.</p>');
}
const wahlSterne=n=>`<div class="wahl" role="group" aria-label="Bewertung">${[1,2,3,4,5].map(i=>`<button data-a="stern" data-v="${i}" class="${i<=n?'voll':''}" aria-label="${i} Sterne">★</button>`).join('')}</div><div class="neben">${n?'Erneut auf denselben Stern tippen entfernt die Bewertung.':'Noch nie gekocht – keine Bewertung.'}</div>`;
const zeilen=t=>String(t||'').split('\n').map(s=>s.trim()).filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join('');
function planWahl(r){
  if(S.waehle)return `<button class="haupt" data-a="nimm" style="width:100%;margin-top:12px">Am ${tagName(S.waehle)} kochen</button>`;
  return `<label for="intag">In den Essensplan</label><select id="intag"><option value="">Tag wählen …</option>${datumsliste().filter(d=>!istWeg(d)&&!istRad(d)).slice(0,42).map(d=>{const k=iso(d),da=rz(S.plan.eintraege[k]);return `<option value="${k}">${fmt(d)}${da?' · ersetzt '+esc(da.titel):''}</option>`}).join('')}</select>`;
}
function setze(k,id){S.plan.eintraege[k]=id;(S.plan.fest||(S.plan.fest={}))[k]='ich';speicherePlan()}
function blaettern(n){
  const i=S.folge.indexOf(S.offen),id=S.folge[i+n];
  if(i<0||!id||!rz(id))return;
  S.offen=id;S.loeschen=false;S.meldung='';zeichne();scrollTo(0,0);
}
function blaetterLeiste(r){
  const i=S.folge.indexOf(r.id),n=S.folge.length;
  return `<div class="reihe blaettern"><button data-a="blaettern" data-v="-1" ${i>0?'':'disabled'}>‹ Voriges</button><span class="neben">${i<0?'':(i+1)+' von '+n}</span><button data-a="blaettern" data-v="1" ${i>=0&&i<n-1?'':'disabled'}>Nächstes ›</button></div>`;
}
function vDetail(r){const pos=S.folge.indexOf(r.id),n=S.folge.length;return `<div class="oben blaettern" style="margin:0"><button data-a="zurueck">‹ Zurück</button><span class="neben">${pos<0?'':(pos+1)+' von '+n}</span><button data-a="blaettern" data-v="-1" aria-label="Voriges Rezept" ${pos>0?'':'disabled'}>‹</button><button data-a="blaettern" data-v="1" aria-label="Nächstes Rezept" ${pos>=0&&pos<n-1?'':'disabled'}>›</button></div>
  <div class="karte"><h2 style="margin-top:8px;font-size:22px">${esc(r.titel)}</h2><div class="neben">${[r.portionen&&esc(r.portionen)+' Portionen',r.dauer&&esc(r.dauer)+' Min.',`reicht ${r.reichtTage} Tage`.replace('1 Tage','1 Tag')].filter(Boolean).join(' · ')}</div><label for="art">Kategorie</label><select id="art">${Object.entries(KATEGORIE).map(([k,v])=>`<option value="${k}" ${art(r)===k?'selected':''}>${v}</option>`).join('')}</select>${planWahl(r)}</div>
  <div class="karte"><b>Zutaten</b><ul>${zeilen(r.zutaten)}</ul></div>
  <div class="karte"><b>Zubereitung</b><ol>${zeilen(r.schritte)}</ol></div>
  ${r.notiz?`<div class="karte"><b>Notiz</b><div>${esc(r.notiz)}</div></div>`:''}
  <div class="karte"><h2 style="margin-top:0">Deine Bewertung</h2>${wahlSterne(r.sterne)}<h2>Reicht für</h2><div class="reihe">${[1,2,3,4].map(n=>`<button data-a="tage" data-v="${n}" class="${r.reichtTage===n?'an':''}" aria-pressed="${r.reichtTage===n}" style="padding:0;white-space:nowrap">${n}&nbsp;${n>1?'Tage':'Tag'}</button>`).join('')}</div><p><button data-a="implan" class="${r.imPlan!==false?'an':''}" aria-pressed="${r.imPlan!==false}">${r.imPlan!==false?'✓ Kommt in den Essensplan':'Nicht im Essensplan'}</button></p></div>
  ${blaetterLeiste(r)}
  <div class="reihe" style="margin-top:12px"><button data-a="bearbeite">${ic('stift')}Bearbeiten</button><button data-a="loesche" class="${S.loeschen?'haupt':''}">${S.loeschen?'Wirklich löschen?':'Löschen'}</button></div>`}
function vNeu(){
  if(S.entwurf){const e=S.entwurf;return `<div class="karte"><b>Bitte prüfen und speichern</b>
   <label for="titelF">Titel</label><input id="titelF" data-f="titel" value="${esc(e.titel)}">
   <div class="reihe"><div><label for="por">Portionen</label><input id="por" data-f="portionen" inputmode="numeric" value="${esc(e.portionen)}"></div><div><label for="dau">Minuten</label><input id="dau" data-f="dauer" inputmode="numeric" value="${esc(e.dauer)}"></div></div>
   <label>Reicht für</label><div class="reihe">${[1,2,3,4].map(n=>`<button data-a="reicht" data-v="${n}" class="${e.reichtTage===n?'an':''}">${n} ${n>1?'Tage':'Tag'}</button>`).join('')}</div>
   <label for="zut">Zutaten (eine pro Zeile)</label><textarea id="zut" data-f="zutaten" rows="8">${esc(e.zutaten)}</textarea>
   <label for="sch">Zubereitung (ein Schritt pro Zeile)</label><textarea id="sch" data-f="schritte" rows="8">${esc(e.schritte)}</textarea>
   <label for="not">Notiz</label><input id="not" data-f="notiz" value="${esc(e.notiz)}">
   <label>Bewertung</label>${wahlSterne(e.sterne)}
   <div class="reihe" style="margin-top:16px"><button class="haupt" data-a="speichern" ${S.busy?'disabled':''}>Speichern</button><button data-a="verwerfen">Verwerfen</button></div></div>`}
  return `<button data-a="tab" data-v="rezepte">‹ Zurück</button><div class="karte"><b>Foto, PDF oder Rezeptbuch</b><div class="neben">Schick es mir im Claude-Chat. Ich lese es aus und trage die Rezepte hier ein.</div></div>
  <p><button class="haupt" data-a="hand" style="width:100%">${ic('stift')}Von Hand anlegen</button></p>`;
}
const fmt=d=>d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
const tagName=k=>fmt(new Date(k+'T12:00'));
const planZeile=x=>{
  const h=x.k===iso(new Date()),teil=[];let titel,klasse='leise',warn=[];
  if(x.art==='weg'){titel='Außer Haus';teil.push(esc(x.text))}
  else if(x.art==='koch'){titel=esc(x.r.titel);klasse='';teil.push('Kochen, reicht '+x.n+(x.n>1?' Tage':' Tag'));const f=S.plan.fest?.[x.k];if(f)teil.push(f==='ich'?'von dir gewählt':'aus deinem Kalender');
    if(saisonFehlt(x.r,x.d))warn.push('Gerade keine Saison: '+esc(saisonFehlt(x.r,x.d)));
    const z=zuSpaet(x.r,x.d);if(z)S.einkauf?.frost?.[x.k]===x.r.id?teil.push('wird eingefroren'):warn.push(z.was+': evtl. nicht mehr frisch')}
  else if(x.art==='rest'){titel=esc(x.r.titel);teil.push('Vorgekocht, Tag '+x.i+' von '+x.n)}
  else if(x.art==='gestrichen'){titel='Noch nichts da'}
  else if(x.art==='arbeit'){titel='Essen auf der Arbeit';if(x.wartet.length)teil.push('Rest wartet: '+esc(x.wartet.join(', ')))}
  else{titel='Noch nichts da';warn.push(x.rad?'Radtag: vorher etwas vorkochen oder Vorrat nutzen':'Kein Kochtag und keine Reste')}
  if(x.raus.length)teil.push('Eingefroren: '+esc(x.raus.map(r=>r.titel).join(', ')));
  if(x.verfallen)warn.push('Älter als 4 Tage, nicht mehr eingeplant: '+esc(x.verfallen.join(', ')));
  return{h,titel,klasse,teil:teil.join(' · '),warn}};
const wtKurz=d=>WT[wtag(d)];
function vPlan(){
  if(!bereit())return '';
  const t=simuliere(S.plan.eintraege),hat=t.some(x=>x.art==='koch');let woche='',out='';
  for(const x of t){
    const mo=new Date(x.d);mo.setDate(mo.getDate()-wtag(mo));const w=iso(mo),z=planZeile(x);
    if(w!==woche){const jetzt=new Date();jetzt.setHours(12,0,0,0);jetzt.setDate(jetzt.getDate()-wtag(jetzt));const n=Math.round((mo-jetzt)/6048e5);
      out+=(woche?'</div>':'')+`<h2>${n===0?'Diese Woche':n===1?'Nächste Woche':'Woche ab '+fmt(mo)}</h2><div class="liste">`;woche=w}
    out+=`<button data-a="wahl" data-v="${x.k}" class="${z.klasse}${z.h?' heute':''}" aria-haspopup="dialog"><span class="datum">${z.h?'Heute':wtKurz(x.d)}<b>${x.d.getDate()}</b></span><span class="mitte"><b class="t">${z.titel}</b>${z.teil?`<small class="neben">${z.teil}</small>`:''}${z.warn.map(w=>`<small class="warn">${w}</small>`).join('')}</span>${x.rad?ic('rad'):''}${ic('pfeil','pfeil')}</button>`;
  }
  const knopf=`<button class="${hat&&!S.mischen?'':'haupt'}" data-a="plan" style="width:100%;margin-top:16px" ${S.rezepte.length?'':'disabled'}>${S.mischen?'Vorschläge wirklich neu mischen?':hat?'Plan neu mischen':'Essensplan erstellen'}</button>
  <p class="neben">${S.rezepte.length?'Lieblinge kommen öfter dran. Selbst gewählte Gerichte bleiben beim Mischen stehen.'+(festBis()>=iso(new Date())?' Neue Vorschläge gibt es erst nach dem '+tagName(festBis())+'.':''):'Lege zuerst ein paar Rezepte an.'}</p>`;
  const info=S.verschoben?`<div class="karte" role="status" style="margin-top:0">${esc(S.verschoben)}<p style="margin:8px 0 0"><button data-a="vzurueck">Rückgängig</button></p></div>`:'';
  return info+(hat?out+'</div>'+knopf:knopf+out+'</div>');
}
/* Aktionen zu einem Tag, als Blatt von unten */
function tagBlatt(k){
  const x=simuliere(S.plan.eintraege).find(x=>x.k===k);if(!x)return '';
  const z=planZeile(x),koch=x.art==='koch',dann=naechstes(k),mit=!S.nurDiese;
  const knopf=(a,v,text,mehr='')=>`<button data-a="${a}" data-v="${esc(v)}" ${mehr}>${text}</button>`;
  const ort=x.art==='weg'?'weg':x.rad?'rad':x.art==='arbeit'?'arbeit':'heim';
  const orte=[['heim','Zu Hause'],['arbeit','Arbeit'],['weg','Außer Haus'],['rad','Radtag']];
  let tun='';
  if(koch)tun=`<h3>Verschieben</h3><div class="paar">${knopf('frueher',k,'‹ Tag früher',frueherFrei(k)?'':'disabled')}${knopf('spaeter',k,'Tag später ›')}</div>
    <button class="schalter" data-a="mit" data-v="${k}" role="switch" aria-checked="${mit}"><span>Folgende Gerichte mitschieben</span><i></i></button>
    ${frueherFrei(k)?'':'<div class="neben">Früher geht nicht, der Vortag ist belegt oder vorbei.</div>'}`;
  else{
    const b=[];
    if(x.art==='rest')b.push(knopf('ohnerest',k+'|'+x.r.id,'Rest einfrieren'));
    x.raus.forEach(r=>b.push(knopf('ohnerest',k+'|'+r.id,'Doch essen: '+esc(r.titel))));
    if((x.art==='weg'||x.art==='arbeit')&&x.offen[0]&&wartetAn(k,x.offen[0].seit))b.push(knopf('nachholen',k+'|'+x.offen[0].seit,'Rest '+esc(x.offen[0].titel)+' vor dem nächsten Kochen essen'));
    if(x.art!=='weg'&&!x.rad){
      if(dann)b.push(knopf('vorziehen',k,`${z.h?'Heute kochen':'Vorziehen'}: ${esc(rz(S.plan.eintraege[dann]).titel)}`));
      b.push(knopf('aussuchen',k,'Rezept aussuchen',x.r?'':'class="haupt"'));
    }
    tun=b.join('');
  }
  return `<div class="blattkopf"><span class="neben">${z.h?'Heute · ':''}${fmt(x.d)}</span><button data-a="wahl" data-v="${k}" aria-label="Schließen">✕</button></div><h2>${z.titel}</h2>${z.teil?`<div class="neben">${z.teil}</div>`:''}${z.warn.map(w=>`<div class="neben warn">${w}</div>`).join('')}
  ${x.r?knopf('oeffne',x.r.id,'Rezept ansehen','class="haupt"'):''}
  ${koch&&zuSpaet(x.r,x.d)?frostKnopf(x.r,x.k):''}
  ${tun}
  <h3>An diesem Tag</h3><div class="orte">${orte.map(([v,t])=>knopf('ort',k+'|'+v,t,`class="${ort===v?'an':''}" aria-pressed="${ort===v}" ${v==='arbeit'&&koch?'disabled':''}`)).join('')}</div>
  ${koch?`<div class="leise-reihe">${knopf('aussuchen',k,'Anderes Rezept')}${knopf('nicht',k,'Gericht streichen')}</div>`:''}`;
}
/* Ein Tag hat genau einen Zustand. Reste bleiben dabei erhalten. */
function setzeOrt(wert){
  const[k,ort]=wert.split('|');
  ausfall(k,()=>{
    const arbeit={...S.tage.arbeit},d=new Date(k+'T12:00');delete arbeit[k];
    if(ort==='arbeit')arbeit[k]=true;
    S.tage.arbeit=arbeit;
    if(ort==='weg')S.tage.weg[k]=S.tage.weg[k]||'Unterwegs';else delete S.tage.weg[k];
    if(ort==='rad')S.tage.rad[k]=true;else if(ort!=='weg'&&istRad(d))S.tage.rad[k]=false;
    speichereTage();
  });
  if(S.verschoben)S.wahlTag=null;
}
function zeigeBlatt(){
  const b=$('#blatt'),html=!token?'':S.tab==='plan'&&S.wahlTag?tagBlatt(S.wahlTag):S.tab==='rezepte'&&S.filterBlatt&&!S.offen?katBlatt():'';
  if(html){b.innerHTML=html;if(!b.open)b.showModal()}else if(b.open)b.close();
}
/* Leisten zum Wischen: das Ausgewählte bleibt sichtbar. */
const rolle=()=>document.querySelectorAll('.rolle').forEach(r=>{const a=r.querySelector('.an');if(a)r.scrollLeft=a.offsetLeft-r.offsetLeft-60});
function vVerbinden(){
  const zu=!!lies_('wr-tresor',null),alt=!!lies_('wr-token','');
  const konto='<input type="text" name="username" autocomplete="username" value="Wächter Rezepte" readonly aria-label="Konto" style="margin-top:12px">';
  const pw=(id,l,art)=>`<label for="${id}">${l}</label><input id="${id}" type="password" autocomplete="${art}" autocapitalize="off">`;
  if(zu)return `<form class="karte" id="entsperren"><b>Gesperrt</b>${gesicht()?'<button type="button" class="haupt" data-a="gesicht" style="width:100%;margin-top:12px">Mit Face ID öffnen</button>':''}<div class="neben" style="margin-top:12px">${gesicht()?'Oder mit Passwort:':'Einmal mit Passwort öffnen, danach kannst du Face ID einschalten.'}</div>${konto}${pw('pw','Passwort','current-password')}
    <p><button class="haupt" type="submit" style="width:100%">Entsperren</button></p><button type="button" data-a="trennen">Passwort vergessen: neu verbinden</button></form>`;
  return `<form class="karte" id="verbinden"><b>${alt?'App absichern':'Mit deinen Rezepten verbinden'}</b><div class="neben">${alt?'Lege ein Passwort fest und speichere es in deinem Passwortmanager.':'Einmalig: GitHub-Schlüssel für rezepte-daten einfügen und ein Passwort festlegen.'}</div>
    ${alt?'':'<label for="tok">GitHub-Schlüssel</label><input id="tok" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">'}${konto}
    ${pw('pw','Neues Passwort (mindestens 10 Zeichen)','new-password')}${pw('pw2','Passwort wiederholen','new-password')}
    <p><button class="haupt" type="submit" style="width:100%">Speichern</button></p></form>`;
}
/* Eine Zeile je Thema; antippen klappt sie auf. */
function abschnitt(k,titel,kurz,inhalt){
  const auf=S.einAuf===k;
  return `<div class="liste einst"><button data-a="einauf" data-v="${k}" aria-expanded="${auf}"><span class="mitte"><b>${titel}</b><small class="neben">${kurz}</small></span>${ic('pfeil','pfeil')}</button>${auf?`<div class="inhalt">${inhalt}</div>`:''}</div>`;
}
function vEin(){
  if(!bereit())return '';
  const h=iso(new Date()),weg=Object.entries(S.tage.weg).filter(([k])=>k>=h).sort();
  const rad=[...new Set([...(S.radApp||[]),...Object.keys(S.tage.rad)])].filter(k=>k>=h&&istRad(new Date(k+'T12:00'))).sort();
  const wahl=(a,paare,an)=>`<div class="reihe" style="margin-top:8px">${paare.map(([v,t])=>`<button style="padding:0 4px" data-a="${a}" data-v="${v}" class="${an(v)?'an':''}" aria-pressed="${an(v)}">${t}</button>`).join('')}</div>`;
  const kochen=`<label>Kochtage</label><div class="tage">${WT.map((n,i)=>`<button data-a="koch" data-v="${i}" class="${S.basis.kochtage.includes(i)?'an':''}" aria-pressed="${S.basis.kochtage.includes(i)}">${n}</button>`).join('')}</div>
    <label>Vorschläge aus</label>${wahl('nurww',[['1','Weight Watchers'],['','Allen Rezepten']],v=>nurWW()===!!v)}
    <label>Planen für</label>${wahl('wochen',[1,2,3,4].map(n=>[n,n+'&nbsp;Wo.']),v=>S.basis.wochen===v)}`;
  const ausser=`<label for="von">Von</label><input type="date" id="von" min="${h}"><label for="bis">Bis (leer = nur ein Tag)</label><input type="date" id="bis" min="${h}">
    <label for="was">Anlass</label><input id="was" placeholder="z. B. Besuch bei Freunden"><p><button class="haupt" data-a="wegneu" style="width:100%">Eintragen</button></p>
    ${weg.map(([k,v])=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px"><span>${fmt(new Date(k+'T12:00'))} · ${esc(v)}</span><button data-a="wegx" data-v="${k}" aria-label="Entfernen">✕</button></div>`).join('')}`;
  const sicher=`<div style="display:grid;gap:8px">${GESICHT.moeglich()?`<button data-a="gesichtein">${gesicht()?'Face ID neu einrichten':'Face ID einrichten'}</button>`:''}<button data-a="sperren">Jetzt sperren</button><button data-a="neuladen">Daten neu laden</button></div>
    <div class="neben" style="margin-top:16px">Nur nötig, wenn dein GitHub-Schlüssel abläuft oder du das Gerät abgibst.</div><div style="display:grid;gap:8px;margin-top:8px"><button data-a="tauschen">GitHub-Schlüssel tauschen</button><button data-a="trennfrage">${S.trennFrage?'Wirklich entfernen?':'Schlüssel entfernen'}</button></div>`;
  return abschnitt('kochen','Kochen',`${WT.filter((n,i)=>S.basis.kochtage.includes(i)).join(', ')||'Keine Kochtage'} · ${nurWW()?'Weight Watchers':'Alle Rezepte'} · ${S.basis.wochen} Wo.`,kochen)
    +abschnitt('weg','Außer Haus',weg.length?`${weg.length} ${weg.length===1?'Termin':'Termine'}`:'Keine Termine',ausser)
    +abschnitt('rad','Radtage',rad.length?`${rad.length} eingetragen`:'Keine eingetragen',`<div class="neben">Kommen automatisch aus deiner Fitness-App.</div>${rad.map(k=>`<div style="margin-top:4px">${tagName(k)}</div>`).join('')}`)
    +abschnitt('kalender','Kalender-Abo',S.kalenderFehler?'Bitte prüfen':S.kalender?'Eingerichtet':'Noch nicht eingerichtet',kalenderKarte())
    +abschnitt('sicher','Sicherheit',gesicht()?'Face ID ist an':'Passwort, Schlüssel',sicher);
}
function zeichne(){
  const T={rezepte:['Rezepte',vRezepte,'buch'],plan:['Essensplan',vPlan,'plan'],einkauf:['Einkauf',vEinkauf,'korb'],neu:[S.entwurf?.id?'Rezept bearbeiten':'Neues Rezept',vNeu],ein:['Einstellungen',vEin]};
  $('#titel').textContent=token?T[S.tab][0]:'Rezepte';
  zeigeStand();
  $('#main').innerHTML=(S.meldung?`<div class="status" role="status" style="margin:0 0 12px">${esc(S.meldung)}</div>`:'')+(token?T[S.tab][1]():vVerbinden());
  const aktiv=S.tab==='neu'?'rezepte':S.tab;
  $('#nav').innerHTML=token?Object.entries(T).filter(([,v])=>v[2]).map(([k,v])=>`<button data-a="tab" data-v="${k}" class="${aktiv===k?'an':''}" ${aktiv===k?'aria-current="page"':''}>${ic(v[2])}${v[0]}</button>`).join(''):'';
  $('#nav').style.display=token?'':'none';$('#gear').hidden=!token;$('#gear').className=S.tab==='ein'?'an':'';$('#plus').hidden=!token||!S.geladen||S.tab!=='rezepte'||!!S.offen||!!S.waehle;
  rolle();zeigeBlatt();
}
$('#blatt').addEventListener('close',()=>{if(!$('#blatt').open){S.wahlTag=null;if(S.filterBlatt){S.filterBlatt=false;zeichne()}}});
$('#blatt').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.target.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)e.target.close()}});

/* ---------- Bedienung ---------- */
const um=(l,i)=>l.includes(i)?l.filter(x=>x!==i):[...l,i];
document.querySelectorAll('header>svg,header>div').forEach(e=>e.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'})));
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a,v=b.dataset.v;
  if(a!=='loesche')S.loeschen=false;
  if(a!=='plan')S.mischen=false;
  if(a==='tab'){S.lieferAuf=false;S.einAuf=''}
  if(a==='tab'||a==='aussuchen'){S.suche='';S.buchstabe='';S.filter=a==='aussuchen'?['haupt']:[];S.filterBlatt=false}
  if(a==='leeren'){S.suche='';S.buchstabe='';const f=$('#suche');f.value='';b.hidden=true;$('#liste').innerHTML=liste();rolle();return f.focus()}
  if(a!=='trennfrage')S.trennFrage=false;
  if(!['wahl','vzurueck','spaeter','mit','vorziehen','ohnerest','nachholen','frueher'].includes(a))S.verschoben=S.zurueckPlan=null;
  if(['tab','oeffne','aussuchen','nicht','spaeter','vorziehen','ohnerest','nachholen','frueher'].includes(a))S.wahlTag=null;
  if(a==='hinzu'){S.entwurf={titel:'',portionen:'',dauer:'',zutaten:'',schritte:'',notiz:'',reichtTage:2,sterne:0,bild:null};S.meldung='';S.tab='neu';zeichne();return scrollTo(0,0)}
  if(a==='tab'){S.tab=v;S.offen=null;S.waehle=null;if(!S.busy)S.meldung='';scrollTo(0,0)}
  else if(a==='filter')S.filter=v==='alle'?[]:S.filter.includes(v)?S.filter.filter(x=>x!==v):[...S.filter,v];
  else if(a==='oeffne'){S.von={tab:S.tab,y:scrollY};if(S.tab!=='rezepte'||!S.folge.includes(v))S.folge=[...S.rezepte].sort((a,b)=>a.titel.localeCompare(b.titel,'de')).map(r=>r.id);S.tab='rezepte';S.offen=v;S.meldung='';zeichne();return scrollTo(0,0)}
  else if(a==='zurueck'){const h=S.von||{tab:'rezepte',y:0};S.tab=h.tab;S.offen=null;S.meldung='';zeichne();return scrollTo(0,h.y)}
  else if(['wocheNr','lieferauf','liefer','joghurt','obst','habich','vorrat','kopieren','frost'].includes(a))return einkaufAktion(a,v);
  else if(a==='kat')S.filterBlatt=true;
  else if(a==='katzu')S.filterBlatt=false;
  else if(a==='abc'){S.buchstabe=v;$('#liste').innerHTML=liste();return rolle()}
  else if(a==='aussuchen'){S.waehle=v;S.planY=scrollY;S.tab='rezepte';S.offen=null;scrollTo(0,0)}
  else if(a==='abbrechen'){S.waehle=null;S.tab='plan';zeichne();return scrollTo(0,S.planY||0)}
  else if(a==='nimm'){setze(S.waehle,S.offen);S.waehle=null;S.offen=null;S.tab='plan';zeichne();return scrollTo(0,S.planY||0)}
  else if(a==='spaeter'){spaeter(v);return scrollTo(0,0)}
  else if(a==='mit')S.nurDiese=!S.nurDiese;
  else if(a==='ort')setzeOrt(v);
  else if(a==='frueher'){frueher(v,!S.nurDiese);return scrollTo(0,0)}
  else if(a==='vorziehen'){vorziehen(v);return scrollTo(0,0)}
  else if(a==='ohnerest'){restStreichen(v);return scrollTo(0,0)}
  else if(a==='nachholen'){restNachholen(v);return scrollTo(0,0)}
  else if(a==='vzurueck')return verschiebenZurueck();
  else if(a==='nicht'){delete S.plan.eintraege[v];delete S.plan.fest?.[v];speicherePlan()}
  else if(a==='stern'){const z=S.tab==='neu'?S.entwurf:rz(S.offen);z.sterne=z.sterne===+v?0:+v;if(S.tab!=='neu')speichereRezept(z)}
  else if(a==='blaettern')return blaettern(+v);
  else if(a==='tage'){const z=rz(S.offen);z.reichtTage=+v;speichereRezept(z)}
  else if(a==='nurww'){S.basis.nurWW=!!v;speichereBasis()}
  else if(a==='implan'){const z=rz(S.offen);z.imPlan=z.imPlan===false;speichereRezept(z)}
  else if(a==='reicht')S.entwurf.reichtTage=+v;
  else if(a==='hand')S.entwurf={titel:'',portionen:'',dauer:'',zutaten:'',schritte:'',notiz:'',reichtTage:2,sterne:0,bild:null};
  else if(a==='bearbeite'){S.entwurf={...rz(S.offen)};S.tab='neu';scrollTo(0,0)}
  else if(a==='verwerfen'){S.entwurf=null;S.meldung='';S.tab='rezepte'}
  else if(a==='speichern'){
    const e=S.entwurf;if(!e.titel.trim()){S.meldung='Bitte gib einen Titel ein.';return zeichne()}
    if(!bereit()){S.meldung='Deine Daten laden noch.';return zeichne()}
    const r={...e,id:e.id||'r'+Date.now().toString(36)};
    S.rezepte=[...S.rezepte.filter(x=>x.id!==r.id),r];speichereRezept(r);S.entwurf=null;S.meldung='';S.tab='rezepte';S.offen=r.id;scrollTo(0,0)
  }
  else if(a==='loesche'){if(!S.loeschen)S.loeschen=true;else{const id=S.offen;S.loeschen=false;S.offen=null;S.rezepte=S.rezepte.filter(r=>r.id!==id);merkeOp({id,wert:null})}}
  else if(a==='plan'){if(!S.mischen&&simuliere(S.plan.eintraege).some(x=>x.art==='koch'&&!S.plan.fest?.[x.k]))S.mischen=true;else{S.mischen=false;return erstellePlan()}}
  else if(a==='neuladen')return lade();
  else if(a==='kalneu')return kalenderEinrichten();
  else if(a==='kalkopie')return kalenderKopieren();
  else if(a==='gesicht')return gesichtAuf();
  else if(a==='gesichtein')return GESICHT.anbieten(gesichtEin);
  else if(a==='tauschen')return SCHLUESSEL.tauschen(neuerSchluessel());
  else if(a==='sperren')return sperre();
  else if(a==='trennfrage'&&!S.trennFrage)S.trennFrage=true;
  else if(a==='trennen'||a==='trennfrage'){S.trennFrage=false;GESICHT.weg();SCHLUESSEL.zu();wurzel=token='';offen=[];S.geladen=false;S.rezepte=[];S.tab='rezepte';['wr-token','wr-neu','wr-tresor','wr-gesicht','wr-kopie','wr-offen'].forEach(k=>localStorage.removeItem(k))}
  else if(a==='wahl')S.wahlTag=S.wahlTag===v?null:v;
  else if(a==='koch'){S.basis.kochtage=um(S.basis.kochtage,+v);speichereBasis()}
  else if(a==='wochen'){S.basis.wochen=+v;speichereBasis()}
  else if(a==='wegneu'){const von=$('#von').value,bis=$('#bis').value||von;if(!von||bis<von){S.meldung='Bitte wähle ein gültiges Datum.';return zeichne()}
    const was=$('#was').value.trim()||'Unterwegs';const vorher=merkeStand();for(let d=new Date(von+'T12:00'),n=0;iso(d)<=bis&&n<90;d.setDate(d.getDate()+1),n++){const k=iso(d);ausfall(k,()=>{S.tage.weg[k]=was;speichereTage()})}if(S.verschoben)S.zurueckPlan=vorher;S.meldung=''}
  else if(a==='einauf')S.einAuf=S.einAuf===v?'':v;
  else if(a==='wegx'){delete S.tage.weg[v];speichereTage()}
  zeichne();
});
/* Wischen blättert wie im Kochbuch. */
let wisch=null;
document.addEventListener('touchstart',e=>{wisch=S.offen&&S.tab==='rezepte'&&e.touches.length===1&&!e.target.closest('input,select,textarea,.blaettern')?e.touches[0]:null},{passive:true});
document.addEventListener('touchend',e=>{if(!wisch)return;const t=e.changedTouches[0],x=t.clientX-wisch.clientX,y=t.clientY-wisch.clientY;wisch=null;if(Math.abs(x)>70&&Math.abs(y)<45)blaettern(x<0?1:-1)},{passive:true});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.f&&S.entwurf)S.entwurf[t.dataset.f]=t.value;
  if(t.id==='suche'){S.suche=t.value;S.buchstabe='';$('#leeren').hidden=!t.value;$('#liste').innerHTML=liste()}
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='gramm'){const g=parseInt(t.value);S.einkauf={...S.einkauf};g>0?S.einkauf.gramm=g:delete S.einkauf.gramm;speichereEinkauf();return zeichne()}
  if(t.id==='art'){const z=rz(S.offen);z.art=t.value;z.imPlan=t.value==='haupt';speichereRezept(z);return zeichne()}
  if(t.id==='intag'&&t.value){setze(t.value,S.offen);S.meldung='Eingeplant am '+tagName(t.value)+'.';zeichne();return scrollTo(0,0)}
});

/* ---------- Start ---------- */
async function oeffne(t){
  const gueltig=await SCHLUESSEL.lesen('wr-neu',t);
  wurzel=t;token=gueltig;S.meldung='';
  const k=lies_('wr-kopie',null);if(k)uebernimmStand(k.rezepte,{basis:k.basis,tage:k.tage,plan:k.plan,radApp:k.radApp,einkauf:k.einkauf,kalender:k.kalender});
  zeichne();lade();
}
/* Ein begonnener Entwurf bleibt erhalten und erscheint nach dem Entsperren wieder. */
function sperre(){GESICHT.weg();SCHLUESSEL.zu();wurzel=token='';S.meldung='';zeichne()}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const form=e.target.id,pw=$('#pw').value,knopf=e.target.querySelector('[type=submit]');
  const melde=m=>{S.meldung=m;zeichne()};
  if(form==='entsperren'){
    knopf.disabled=true;
    try{const t=await schliesseAuf(pw);GESICHT.abbrechen();await oeffne(t);if(!gesicht())GESICHT.anbieten(gesichtEin)}catch(x){melde('Das Passwort stimmt nicht.')}
    return;
  }
  const t=lies_('wr-token','')||$('#tok').value.trim();
  if(!t)return;
  if(pw.length<10||pw!==$('#pw2').value){const el=$('#pwfehler')||e.target.appendChild(document.createElement('div'));el.id='pwfehler';el.className='status';el.textContent=pw.length<10?'Das Passwort braucht mindestens 10 Zeichen.':'Die Passwörter sind nicht gleich.';return}
  knopf.disabled=true;
  if(!lies_('wr-token','')){token=t;try{await hole('plan.json')}catch(x){token='';return melde(fehlertext(x))}token=''}
  try{await verschliesse(t,pw);localStorage.removeItem('wr-neu')}catch(x){return melde('Speichern hat nicht geklappt.')}
  await oeffne(t);GESICHT.anbieten(gesichtEin);
});
zeichne();gesichtSofort();
let weg=0;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){weg=Date.now();return}
  if(token&&weg&&Date.now()-weg>5*60000){sperre();return gesichtSofort()}
  if(!S.entwurf)lade()});
addEventListener('online',lade);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
