'use strict';
// Was darf und soll in den Essensplan: Saison, Abwechslung, nur Weight Watchers, Bekanntes und Neues.

/* Nur in diesen Monaten (heimische Saison). Konserven, Tiefkühl- und Trockenware gelten immer. */
const NUR_SAISON=[
  [/spargel/i,[4,5,6]],[/rhabarber/i,[4,5,6]],[/erdbeer/i,[5,6,7]],[/himbeer|heidelbeer|beeren/i,[6,7,8,9]],
  [/brombeer/i,[7,8,9]],[/johannisbeer|stachelbeer|kirschen?\b|aprikose/i,[6,7,8]],[/pfirsich|nektarine|melone/i,[6,7,8,9]],
  [/pflaume|zwetsch|mirabelle/i,[7,8,9,10]],[/feigen?\b/i,[8,9,10]],[/pfifferling/i,[6,7,8,9,10]],[/kürbis(?!kern)/i,[8,9,10,11,12,1]],
  [/grünkohl/i,[10,11,12,1,2]],[/rosenkohl/i,[9,10,11,12,1,2]]];
const LAGERFAEHIG=/\bTK\b|tiefgek|gefr|konserve|dose|marmelade|konfitüre|gelee|sauce|saft|sirup|getrocknet|wacholder|kirschtomate|kürbiskern/i;
/* Kein Muss, aber jetzt besonders passend. */
const PASST=[[/porree|lauch|wirsing|rotkohl|weißkohl|spitzkohl|feldsalat|pastinake|steckrübe|möhre|karotte/i,[10,11,12,1,2,3]],[/zucchin|aubergine|paprika|tomate|gurke/i,[6,7,8,9]]];
const zeilenVon=r=>[r.titel,...String(r.zutaten||'').split('\n')];
function saisonFehlt(r,d){
  const m=d.getMonth()+1,zutaten=String(r.zutaten||'').trim();
  /* Der Titel zählt nur, wenn keine Zutaten hinterlegt sind. */
  for(const z of zutaten?zutaten.split('\n'):[r.titel]){
    if(LAGERFAEHIG.test(z))continue;
    const s=NUR_SAISON.find(s=>s[0].test(z.replace(/wacholderbeeren/i,'')));
    if(s&&!s[1].includes(m))return z.replace(/^[\d.,½¼¾ ]+((g|kg|ml|EL|TL) )?/,'');
  }
  return '';
}
function saisonBonus(r,d){
  const m=d.getMonth()+1,t=zeilenVon(r).join(' ');
  let g=1;
  if(PASST[0][0].test(t)&&PASST[0][1].includes(m))g*=1.4;
  if(/zucchin|aubergine/i.test(t))g*=PASST[1][1].includes(m)?1.5:0.6;
  return g;
}

/* Eiweißquelle und Beilage, damit sich nicht alles wiederholt. */
const ART=[['fisch',/lachs|fisch|kabeljau|garnele|thunfisch|forelle|krabbe/i],['gefluegel',/hähnchen|hühnchen|puten|geflügel(?!brühe|fond)|ente/i],['fleisch',/hackfleisch|rind(?!erbrühe|erfond)|schwein|kalb|lamm|schinken|salami|speck|wurst|würstchen/i]];
const BEILAGE=[['nudeln',/nudel|spaghetti|penne|tagliatelle|lasagne|gnocchi|spätzle|tortellini|pasta/i],['reis',/reis\b|risotto|quinoa|couscous|bulgur/i],['kartoffeln',/kartoffel/i],['brot',/brot|brötchen|wrap|toast|bagel|pizza|flammkuchen|teig/i]];
const gruppe=(liste,r,sonst)=>(liste.find(([,re])=>re.test(zeilenVon(r).join(' ')))||[sonst])[0];
const eiweiss=r=>gruppe(ART,r,'vegetarisch'),beilage=r=>gruppe(BEILAGE,r,'gemuese');

const nurWW=()=>S.basis.nurWW!==false;
/* Wählt ein Gericht für den Tag i. verlauf: bisher geplante [{i,r}]. */
function waehleGericht(d,i,bedarf,verlauf){
  let alle=S.rezepte.filter(r=>r.imPlan!==false&&(!nurWW()||r.id.startsWith('ww'))&&!saisonFehlt(r,d));
  const frisch=alle.filter(r=>!zuSpaet(r,d));if(frisch.length)alle=frisch;
  const davor=verlauf.filter(v=>v.i<i).sort((a,b)=>b.i-a.i);
  const kuerzlich=new Set(verlauf.filter(v=>Math.abs(i-v.i)<14).map(v=>v.r.id));
  const woche=davor.filter(v=>i-v.i<7).map(v=>v.r);
  /* Höchstens ein neues Gericht je Woche, sofern genug bewährte da sind. */
  const gut=alle.filter(r=>r.sterne>=3&&!kuerzlich.has(r.id)),neu=alle.filter(r=>!r.sterne&&!kuerzlich.has(r.id));
  let topf=[...gut,...neu];
  if(gut.length>=4&&neu.length){const schonNeu=woche.some(r=>!r.sterne);topf=!schonNeu&&Math.random()<0.34?neu:gut}
  if(!topf.length)topf=alle;
  const kand=topf.map(r=>{
    let g=r.sterne?[0,0.02,0.1,1,3,5][r.sterne]:1;
    g*=(r.reichtTage||1)>=bedarf?3:(r.reichtTage||1)/bedarf;
    g*=saisonBonus(r,d);
    const e=eiweiss(r),b=beilage(r);
    davor.slice(0,2).forEach((v,n)=>{if(eiweiss(v.r)===e)g*=n?0.6:0.25;if(beilage(v.r)===b&&b!=='gemuese')g*=n?0.7:0.35});
    if(e==='fleisch'&&woche.some(w=>eiweiss(w)==='fleisch'))g*=0.15;
    if(e==='vegetarisch'&&!woche.some(w=>eiweiss(w)==='vegetarisch'))g*=1.5;
    return{r,g}});
  let z=Math.random()*kand.reduce((a,c)=>a+c.g,0);
  return (kand.find(c=>(z-=c.g)<=0)||kand[0])?.r;
}
