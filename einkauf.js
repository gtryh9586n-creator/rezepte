'use strict';
// Einkaufsliste von einer Lieferung bis zur nächsten (sonst Samstag bis Freitag) aus dem Essensplan, plus täglicher Joghurt mit Saisonobst.
const LAGER=['Äpfel','Birnen'];
const WINTER=['Orangen','Mandarinen','Clementinen','Kiwi','Grapefruit','Granatapfel','Kaki'];
// Je Monat: [regional (auch Lagerware), sonst gerade Saison (Import)]
const SAISON=[
  [LAGER,[...WINTER,'Blutorangen']],[LAGER,['Orangen','Blutorangen','Mandarinen','Kiwi','Grapefruit']],
  [['Äpfel'],['Orangen','Blutorangen','Kiwi','Grapefruit']],[['Äpfel','Rhabarber'],['Orangen','Kiwi']],
  [['Erdbeeren','Rhabarber'],['Aprikosen']],[['Erdbeeren','Kirschen','Himbeeren','Johannisbeeren','Stachelbeeren','Heidelbeeren'],['Aprikosen','Melone']],
  [['Kirschen','Himbeeren','Heidelbeeren','Johannisbeeren','Brombeeren','Aprikosen'],['Pfirsiche','Nektarinen','Melone']],
  [['Pflaumen','Mirabellen','Äpfel','Birnen','Brombeeren','Heidelbeeren','Himbeeren'],['Pfirsiche','Nektarinen','Melone']],
  [['Äpfel','Birnen','Pflaumen','Trauben','Brombeeren'],['Feigen']],[['Äpfel','Birnen','Quitten','Trauben'],['Feigen','Kaki']],
  [['Äpfel','Birnen','Quitten'],['Mandarinen','Clementinen','Kaki','Granatapfel','Kiwi']],[LAGER,WINTER]];

/* Geliefert wird freitags. S.einkauf.liefer verschiebt einzelne Wochen: {normaler Freitag: tatsächlicher Tag}, von Montag bis Sonntag derselben Woche. */
const plusTage=(k,n)=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const freitagAb=k=>plusTage(k,(5-new Date(k+'T12:00').getDay()+7)%7);
const lieferung=f=>S.einkauf?.liefer?.[f]||f;
/* Der Freitag, zu dem die gezeigte Liste gehört: die nächste Lieferung ab heute. */
function einkaufFreitag(){
  const h=iso(new Date());let f=freitagAb(plusTage(h,-2));
  while(lieferung(f)<h)f=plusTage(f,7);
  return plusTage(f,(S.wocheNr||0)*7);
}
/* Alle Tage nach einer Lieferung bis einschließlich der nächsten. */
function einkaufWoche(f=einkaufFreitag()){
  const l=[],bis=lieferung(plusTage(f,7));
  for(let k=plusTage(lieferung(f),1);k<=bis;k=plusTage(k,1))l.push(k);
  return l;
}
const EINHEIT='kg|g|ml|l|EL|El|TL|Prisen?|Dosen?|Bund|Zehen?|Scheiben?|Stängel|Stiele?|Päckchen|Packung(?:en)?|Handvoll|Becher|Glas';
const ZEILE=new RegExp(`^(?:-\\s*)?(\\d+\\/\\d+|\\d+(?:[.,]\\d+)?|[½¼¾])?\\s*(?:(${EINHEIT})(?=\\s))?\\s*(.+)$`);
const BRUCH={'½':0.5,'¼':0.25,'¾':0.75};
/* Zusammengezählt wird nur, was in Name und Einheit genau übereinstimmt. */
function zutatenListe(gerichte){
  const m=new Map();
  for(const r of gerichte)for(const z of String(r.zutaten||'').split('\n').map(t=>t.trim()).filter(Boolean)){
    const t=z.match(ZEILE),menge=t[1]?BRUCH[t[1]]??(t[1].includes('/')?t[1].split('/')[0]/t[1].split('/')[1]:parseFloat(t[1].replace(',','.'))):null,einheit=t[2]||'',name=t[3];
    const k=(einheit+'|'+name).toLowerCase(),e=m.get(k)||{k,name,einheit,menge:null,ohne:false,fuer:new Set()};
    if(menge===null)e.ohne=true;else e.menge=(e.menge||0)+menge;
    e.fuer.add(r.titel);m.set(k,e);
  }
  return [...m.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
}
/* Vorrat: Was normalerweise im Haus ist, kommt nicht auf die Liste, sondern wird nur zum Prüfen gesammelt. */
const VORRAT=/^((meer|rauch)?salz(flocken)?|([a-zäöü]+ )?\S*pfeffer(körner)?|\S*öl|\S*brühe|\S*fond|(puder|rohr|vanille|vanillin)?zucker|\S*mehl( typ \d+)?|(speise|kartoffel)stärke|\S*essig|balsamico( essig)?|sojaso?[sß]e|sojasauce|worcester\S*( sauce)?|tabasco|\S*senf|senf(saat|körner|samen)|\S*honig|\S*sirup|tomatenmark|sambal( oelek)?|harissa(paste)?|currypaste|\S*pulver|paprika edelsüß|muskat(nuss)?|(kreuz)?kümmel(samen)?|zimt(stangen?)?|curry|oregano|thymian|majoran|rosmarin|lorbeer(blatt|blätter)?|kurkuma|safran|chiliflocken|trockenhefe|([a-zäöü]+ )?\S*gewürz(mischung)?|italienische kräuter|kräuter der provence)$/;
const BEIWORT=/^(etwas|eine?|prise|msp\.?|tropfen|spritzer|pck\.?|pkt\.?|tassen?|cl|tube|gehäufte[rs]?|teelöffel|esslöffel|feine?[sr]?|grobe?[sr]?|schwarze[rns]?|weiße[rns]?|brauner?|neutrales|dunkler|flüssiger|mildes?|gemahlene[rns]?|getrocknete[rns]?|geräuchertes)\s+/;
const NEBENWORT=/^(optional|ganz|gemahlen|fein|mild|braun|edelsüß|aus der mühle|nach bedarf|zum \S+)?$/;
/* Gibt die Vorratsnamen einer Zeile zurück, oder null, wenn sie auf die Einkaufsliste gehört. */
function vorratNamen(p){
  if(/frisch|zweig|getrocknete tomaten|knoblauch(?!pulver)|zwiebel(?!pulver)/i.test(p.name)||/^(Bund|Stängel|Stiele?)/i.test(p.einheit))return null;
  const namen=[];
  for(let t of p.name.replace(/\([^)]*\)/g,'').split(/,|\/| und | oder /)){
    t=t.trim();let n=t.toLowerCase().replace(/ (aus der mühle|zum .*|nach bedarf)$/,'');
    n=n.replace(/^[\d½¼¾\/ -]*(el|tl) /,'').replace(/^salz pfeffer$/,'salz');
    while(BEIWORT.test(n))n=n.replace(BEIWORT,'');
    if(NEBENWORT.test(n))continue;
    if(!(VORRAT.test(n)||(/^(TL|Prisen?)$/.test(p.einheit)&&/^(paprika|chili|ingwer)$/.test(n))))return null;
    namen.push(n==='italienische kräuter'?'Italienische Kräuter':n.replace(/(^| )(?!der )([a-zäöü])/g,(m,a,b)=>a+b.toUpperCase()));
  }
  return namen.length?namen:null;
}
const postenText=e=>[e.menge===null?'':String(Math.round(e.menge*100)/100).replace('.',','),e.einheit,e.name].filter(Boolean).join(' ');
function einkaufDaten(f=einkaufFreitag()){
  const tage=einkaufWoche(f),von=plusTage(f,1); // von ist nur der Schlüssel der Woche und bleibt beim Verschieben gleich
  const koch=simuliere(S.plan.eintraege).filter(x=>x.art==='koch'&&tage.includes(x.k));
  const stand=S.einkauf?.[von]||{weg:[],obst:[]};
  const posten=[],vorrat=new Map();
  for(const p of zutatenListe(koch.map(x=>x.r))){
    const n=vorratNamen(p);
    if(!n){posten.push(p);continue}
    for(const name of n){const k='vorrat|'+name.toLowerCase(),e=vorrat.get(k)||{k,name,fuer:new Set()};p.fuer.forEach(t=>e.fuer.add(t));vorrat.set(k,e)}
  }
  return{tage,von,koch,stand,posten,vorrat:[...vorrat.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'))};
}
/* Joghurt steht jede Woche wieder drin, eine Portion pro Tag; Anzahl und Haken gelten nur für die jeweilige Woche. */
const joghurtZahl=(stand,tage)=>stand.joghurt??tage.length;
function joghurtText(stand,tage){const n=joghurtZahl(stand,tage),g=S.einkauf?.gramm;return g?`Joghurt 0,1 %: ${n*g} g (${n} × ${g} g)`:`Joghurt 0,1 %: ${n} ${n===1?'Portion':'Portionen'}`}
function einkaufText(){
  const{stand,posten,tage,vorrat}=einkaufDaten(),dazu=vorrat.filter(p=>stand.vorrat?.includes(p.k)&&!stand.weg.includes(p.k)).map(p=>p.name);
  return [...posten.filter(p=>!stand.weg.includes(p.k)).map(postenText),...(stand.weg.includes('joghurt')?[]:[joghurtText(stand,tage)]),...stand.obst.filter(o=>!stand.weg.includes('obst|'+o)),...dazu].join('\n');
}
function lieferKarte(){
  const f=einkaufFreitag(),l=lieferung(f),h=iso(new Date()),lang=k=>new Date(k+'T12:00').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
  return `<div class="liste"><button data-a="lieferauf" aria-expanded="${!!S.lieferAuf}"><span class="mitte"><b>Lieferung am ${lang(l)}</b><small class="${l===f?'neben':'warn'}">${l===f?'Dein fester Tag':'Nur diese Woche, sonst freitags'}</small></span><em>Ändern</em></button>
  ${S.lieferAuf?`<div style="display:block"><div class="tage">${WT.map((n,i)=>{const k=plusTage(f,i-4);return `<button data-a="liefer" data-v="${k}" class="liefertag ${k===l?'an':''}" aria-pressed="${k===l}" aria-label="${lang(k)}" ${k<h?'disabled':''}>${n}<b>${+k.slice(8)}</b></button>`}).join('')}</div><div class="neben" style="margin-top:8px">Gilt nur für diese eine Lieferung. Die Liste rechnet sich neu, auch die der Woche davor.</div></div>`:''}</div>`;
}
/* Neuer Liefertag: Joghurt wieder einer pro Tag. Haken fallen weg, wo sich die Menge geändert hat. */
function setzeLieferung(tag){
  const f=einkaufFreitag(),wochen=[plusTage(f,-7),f];
  const mengen=()=>wochen.map(w=>{const d=einkaufDaten(w);return Object.fromEntries([['joghurt',String(joghurtZahl(d.stand,d.tage))],...d.posten.map(p=>[p.k,postenText(p)])])});
  const vorher=mengen(),liefer={...S.einkauf?.liefer};
  tag===f?delete liefer[f]:liefer[f]=tag;
  S.einkauf={...S.einkauf,liefer};
  for(const w of wochen){const v=plusTage(w,1),st=S.einkauf[v];if(st){const{joghurt,...rest}=st;S.einkauf[v]=rest}}
  const nachher=mengen();
  wochen.forEach((w,i)=>{const v=plusTage(w,1),st=S.einkauf[v];if(st)S.einkauf[v]={...st,weg:st.weg.filter(k=>k.startsWith('obst|')||vorher[i][k]===nachher[i][k])}});
  S.lieferAuf=false;speichereEinkauf();
}
function vEinkauf(){
  if(!bereit())return '';
  const{tage,koch,stand,posten,vorrat}=einkaufDaten();
  const dazu=vorrat.filter(p=>stand.vorrat?.includes(p.k));
  const fehlt=koch.filter(x=>!String(x.r.zutaten||'').trim());
  const monate=[...new Set([tage[0],tage[tage.length-1]].map(k=>+k.slice(5,7)-1))];
  const obst=i=>[...new Set(monate.flatMap(m=>SAISON[m][i]))];
  const knoepfe=l=>`<div class="chips">${l.map(o=>`<button data-a="obst" data-v="${o}" class="${stand.obst.includes(o)?'an':''}" aria-pressed="${stand.obst.includes(o)}">${o}</button>`).join('')}</div>`;
  const zahl=joghurtZahl(stand,tage),alle=['joghurt',...stand.obst.map(o=>'obst|'+o),...posten.map(p=>p.k),...dazu.map(p=>p.k)];
  const haken=(k,titel,sub)=>{const da=stand.weg.includes(k);return `<button data-a="habich" data-v="${esc(k)}" aria-pressed="${da}" class="${da?'da':''}"><span class="kreis">${ic('haken')}</span><span class="mitte"><b>${titel}</b><small class="neben">${sub}</small></span></button>`};
  const regional=obst(0),sonst=obst(1).filter(o=>!regional.includes(o));
  return `<div class="reihe">${['Nächste Woche','Übernächste'].map((t,i)=>`<button data-a="wocheNr" data-v="${i}" class="${(S.wocheNr||0)===i?'an':''}">${t}</button>`).join('')}</div>
  ${lieferKarte()}
  <p class="neben">Einkauf für ${tagName(tage[0])} bis ${tagName(tage[tage.length-1])} · ${tage.length} Tage</p>
  <h2>Gekocht wird</h2>${koch.length?`<div class="liste">${koch.map(x=>`<div><span class="datum">${WT[wtag(x.d)]}<b>${x.d.getDate()}</b></span><span class="mitte"><b>${esc(x.r.titel)}</b><small class="neben">${x.r.portionen?'Mengen für '+esc(x.r.portionen)+' Portionen':'Portionen unbekannt'}</small>${frischeHinweis(x.r,new Date(x.k+'T12:00'))}</span></div>`).join('')}</div>`:'<div class="neben">Noch nichts geplant.</div>'}
  ${fehlt.length?`<p class="warn">Zutaten fehlen bei: ${fehlt.map(x=>esc(x.r.titel)).join(', ')}</p>`:''}
  <div class="karte"><b>Obst zum Joghurt</b><div class="neben">Aus der Region oder vom Lager</div>${knoepfe(regional)}<div class="neben" style="margin-top:8px">Importiert, gerade Saison</div>${knoepfe(sonst)}
  <label for="gramm">Joghurt pro Tag in Gramm (optional)</label><input id="gramm" inputmode="numeric" value="${esc(S.einkauf?.gramm||'')}"></div>
  <h2>Einkaufsliste</h2><div class="neben">${alle.filter(k=>stand.weg.includes(k)).length} von ${alle.length} abgehakt. Tippe an, was du schon hast oder nicht brauchst.</div>
  <div class="liste"><div class="joghurt${stand.weg.includes('joghurt')?' da':''}"><button data-a="habich" data-v="joghurt" aria-pressed="${stand.weg.includes('joghurt')}"><span class="kreis">${ic('haken')}</span><span class="mitte"><b>Joghurt 0,1 %</b><small class="neben">${zahl} ${zahl===1?'Portion':'Portionen'}${S.einkauf?.gramm?' · '+zahl*S.einkauf.gramm+' g':''}</small></span></button><button data-a="joghurt" data-v="-1" aria-label="Eine Portion Joghurt weniger" ${zahl>1?'':'disabled'}>−</button><span class="anzahl">${zahl}</span><button data-a="joghurt" data-v="1" aria-label="Eine Portion Joghurt mehr" ${zahl<30?'':'disabled'}>+</button></div>
  ${stand.obst.map(o=>haken('obst|'+o,esc(o),'Zum Joghurt')).join('')}
  ${posten.map(p=>haken(p.k,esc(postenText(p))+(p.ohne&&p.menge!==null?' + etwas':''),esc([...p.fuer].join(', ')))).join('')}
  ${dazu.map(p=>haken(p.k,esc(p.name),'Vorrat nachkaufen')).join('')}</div>
  ${vorrat.length?`<div class="karte"><b>Vorrat kurz prüfen</b><div class="neben">Davon gehe ich aus, dass du es hast. Geht etwas zur Neige, tippe es an, dann kommt es auf die Liste.</div><div class="chips">${vorrat.map(p=>`<button data-a="vorrat" data-v="${esc(p.k)}" class="${stand.vorrat?.includes(p.k)?'an':''}" aria-pressed="${!!stand.vorrat?.includes(p.k)}">${esc(p.name)}</button>`).join('')}</div></div>`:''}
  <button class="haupt" data-a="kopieren" style="width:100%;margin-top:12px">Liste kopieren</button>`;
}
async function einkaufAktion(a,v){
  if(a==='lieferauf'){S.lieferAuf=!S.lieferAuf;return zeichne()}
  if(a==='liefer'){setzeLieferung(v);return zeichne()}
  if(a==='wocheNr'){S.lieferAuf=false;S.wocheNr=+v;S.meldung='';return zeichne()}
  if(a==='kopieren'){
    try{await navigator.clipboard.writeText(einkaufText());S.meldung='Liste kopiert.'}catch(e){S.meldung='Kopieren hat nicht geklappt.'}
    zeichne();return scrollTo(0,0);
  }
  if(a==='frost'){const[k,id]=v.split('|'),frost={...S.einkauf.frost};frost[k]===id?delete frost[k]:frost[k]=id;S.einkauf={...S.einkauf,frost};speichereEinkauf();return zeichne()}
  if(a==='joghurt'){const{von,stand,tage}=einkaufDaten();S.einkauf={...S.einkauf,[von]:{...stand,joghurt:Math.min(30,Math.max(1,joghurtZahl(stand,tage)+ +v))}};speichereEinkauf();return zeichne()}
  if(a==='vorrat'){const{von,stand}=einkaufDaten();S.einkauf={...S.einkauf,[von]:{...stand,vorrat:um(stand.vorrat||[],v),weg:stand.weg.filter(k=>k!==v)}};speichereEinkauf();return zeichne()}
  const{von,stand}=einkaufDaten(),feld=a==='obst'?'obst':'weg';
  S.einkauf={...S.einkauf,[von]:{...stand,[feld]:um(stand[feld],v)}};
  speichereEinkauf();zeichne();
}
function speichereEinkauf(){
  const alt=iso(new Date(Date.now()-21*864e5));
  for(const k in S.einkauf)if(k!=='gramm'&&k!=='frost'&&k!=='liefer'&&k<alt)delete S.einkauf[k];
  for(const k in S.einkauf.liefer)if(k<alt)delete S.einkauf.liefer[k];
  merkeOp({teil:'einkauf',wert:S.einkauf});
}

/* Haltbarkeit: Tage nach der letzten Lieferung davor (bei Freitag: Samstag = 1). Richtwerte. Fisch ist immer Tiefkühlware. */
const FRISCHE=[
  [3,'Hackfleisch',/hackfleisch|schweinhack|rinderhack|gehacktes|tatar/i],
  [3,'Frisches Fleisch',/hähnchen|hühnchen|hühnerbr[uü]|entrecôte|puten|entenbrust|rinder|rumpsteak|schwein|kalbs|lamm|schnitzel/i],
  [4,'Empfindliches Grünzeug, Pilze oder Beeren',/spinat|rucola|feldsalat|friséesalat|eichblatt|sprossen|champignon|pilze|erdbeer|himbeer|brombeer|heidelbeer|johannisbeer|beeren/i],
  [6,'Blattsalat',/salat/i]];
const HAELT=/\bTK\b|gefr|konserve|dose|räucher|stremel|schinken|aufschnitt|salami|würstchen|brühe|fond|sauce|dressing|stäbchen|vegan|wacholder|krautsalat/i;
function frische(r){
  let knapp=null;
  for(const z of String(r.zutaten||'').split('\n')){
    if(HAELT.test(z))continue;
    const f=FRISCHE.find(f=>f[2].test(z));
    if(f&&(!knapp||f[0]<knapp[0]))knapp=f;
  }
  return knapp&&{tage:knapp[0],was:knapp[1]};
}
const nachLieferung=d=>{
  const k=iso(d);let f=freitagAb(plusTage(k,-2));
  while(lieferung(f)>=k)f=plusTage(f,-7);
  return Math.round((new Date(k+'T12:00')-new Date(lieferung(f)+'T12:00'))/864e5);
};
const zuSpaet=(r,d)=>{const f=frische(r);return f&&nachLieferung(d)>f.tage?f:null};
function frischeHinweis(r,d){
  const f=zuSpaet(r,d);if(!f)return '';
  const k=iso(d),an=S.einkauf?.frost?.[k]===r.id;
  return `<div class="neben${an?'':' warn'}">${an?f.was+': nach der Lieferung einfrieren.':f.was+': bis hierhin evtl. nicht mehr frisch.'}</div>${frostKnopf(r,k)}`;
}

function frostKnopf(r,k){const an=S.einkauf?.frost?.[k]===r.id;return `<button data-a="frost" data-v="${k}|${esc(r.id)}" class="${an?'an':''}" aria-pressed="${an}" style="width:100%;margin-top:6px">${an?'Wird eingefroren':'Ich friere es ein'}</button>`}
