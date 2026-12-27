'use strict';
/* Kalender-Abo: Die App legt die Gerichte als Kalenderdatei in einem geheimen Gist ab. Wer den Link kennt, kann mitlesen; drin stehen nur Gerichtnamen. */
const GISTS='https://api.github.com/gists',ICS='essensplan.ics';
const icsText=t=>String(t).replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,' ');
/* Zeilen dürfen höchstens 75 Bytes lang sein. */
function falte(z){let aus='',n=0;for(const c of z){const l=new TextEncoder().encode(c).length;if(n+l>74){aus+='\r\n ';n=1}aus+=c;n+=l}return aus}
function kalenderTermine(){
  return simuliere(S.plan.eintraege).filter(x=>x.r&&(x.art==='koch'||x.art==='rest')).map(x=>{
    const ende=new Date(x.d);ende.setDate(ende.getDate()+1);
    return{k:x.k,bis:iso(ende),titel:(x.art==='koch'?'Kochen: ':'Rest: ')+x.r.titel};
  });
}
function kalenderDatei(termine){
  const tag=k=>k.replace(/-/g,''),jetzt=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Waechter//Rezepte//DE','CALSCALE:GREGORIAN','X-WR-CALNAME:Essensplan','REFRESH-INTERVAL;VALUE=DURATION:PT1H','X-PUBLISHED-TTL:PT1H',
    ...termine.flatMap(t=>['BEGIN:VEVENT',`UID:essen-${t.k}@waechter-rezepte`,'DTSTAMP:'+jetzt,'DTSTART;VALUE=DATE:'+tag(t.k),'DTEND;VALUE=DATE:'+tag(t.bis),'SUMMARY:'+icsText(t.titel),'TRANSP:TRANSPARENT','END:VEVENT']),
    'END:VCALENDAR'].map(falte).join('\r\n')+'\r\n';
}
async function gist(methode,pfad,inhalt){
  const a=await fetch(GISTS+pfad,{method:methode,headers:kopf(),body:JSON.stringify(inhalt)});
  if(!a.ok)throw{status:a.status};
  return a.json();
}
let kalenderUhr=0,kalenderLaeuft=false;
/* Nach Änderungen kurz warten, dann nur hochladen, wenn sich Termine geändert haben. */
function planeKalender(){clearTimeout(kalenderUhr);kalenderUhr=setTimeout(schreibeKalender,1500)}
async function schreibeKalender(){
  if(!token||!S.geladen||!S.kalender)return;
  if(kalenderLaeuft)return planeKalender();
  const termine=kalenderTermine(),stempel=JSON.stringify([S.kalender.id,termine]);
  if(lies_('wr-kalender','')===stempel)return;
  kalenderLaeuft=true;
  try{await gist('PATCH','/'+S.kalender.id,{files:{[ICS]:{content:kalenderDatei(termine)}}});merke('wr-kalender',stempel);S.kalenderFehler=''}
  catch(e){S.kalenderFehler=e?.status===404?'Die Kalenderdatei fehlt oder der Schlüssel hat das Recht „Gists“ nicht mehr.':'Der Kalender wird beim nächsten Öffnen aktualisiert.';if(S.tab==='ein')zeichne()}
  kalenderLaeuft=false;
}
async function kalenderEinrichten(){
  if(kalenderLaeuft)return;
  kalenderLaeuft=true;S.kalenderFehler='';
  try{
    const termine=kalenderTermine();
    const g=await gist('POST','',{description:'Essensplan (Kalender-Abo)',public:false,files:{[ICS]:{content:kalenderDatei(termine)}}});
    S.kalender={id:g.id,url:`https://gist.githubusercontent.com/${g.owner.login}/${g.id}/raw/${ICS}`};
    merke('wr-kalender',JSON.stringify([g.id,termine]));merkeOp({teil:'kalender',wert:S.kalender});
  }catch(e){S.kalenderFehler=[401,403,404].includes(e?.status)?'Deinem GitHub-Schlüssel fehlt noch das Recht „Gists: Read and write“.':'Keine Verbindung. Bitte später noch einmal.'}
  kalenderLaeuft=false;zeichne();
}
async function kalenderKopieren(){
  try{await navigator.clipboard.writeText(S.kalender.url);S.meldung='Link kopiert.'}catch(e){S.meldung='Kopieren hat nicht geklappt.'}
  zeichne();scrollTo(0,0);
}
function kalenderKarte(){
  const f=S.kalenderFehler?`<div class="neben warn" style="margin-top:8px">${esc(S.kalenderFehler)}</div>`:'';
  if(!S.kalender)return `<div class="karte"><b>Kalender-Abo</b><div class="neben">Deine Gerichte als eigener Kalender. Einmalig nötig: bei GitHub deinem Schlüssel unter „Account permissions“ das Recht „Gists: Read and write“ geben.</div>${f}<p><button class="haupt" data-a="kalneu" style="width:100%">Kalender-Abo einrichten</button></p></div>`;
  return `<div class="karte"><b>Kalender-Abo</b><div class="neben">Aktualisiert sich, wenn du die App nutzt. Wer den Link kennt, sieht deine Gerichte.</div>${f}<div style="display:grid;gap:8px;margin-top:8px"><a class="knopf" href="${esc(S.kalender.url.replace(/^https:/,'webcal:'))}" style="text-decoration:none">Im Kalender abonnieren</a><button data-a="kalkopie">Link kopieren</button></div></div>`;
}
