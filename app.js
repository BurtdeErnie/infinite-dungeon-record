const GEAR=[["weapon","Weapon"],["shield","Shield"],["helm","Helm or cap"],["body","Body armour"],["cloak","Cloak"],["other1","Boots, bracers or belt"],["w1","Wondrous item 1"],["w2","Wondrous item 2"]];
const TYPES={Barbarian:[3,2,8,2],Dwarf:[2,2,7,3],Elf:[2,2,6,4],Wizard:[1,2,4,6]};
const KEY="infinite-dungeon-record",SAVED="Saved on this phone.";
let tab="hero",current=null;
const $=id=>document.getElementById(id);
const say=t=>$("status").textContent=t;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
let docs=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(docs));say(SAVED)}catch(e){say("Not saved: the phone refused storage.")}}
function change(id,key,val){docs[id]={...docs[id],[key]:val};save()}

function el(tag,attrs={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k.startsWith("on"))e[k]=v;else e.setAttribute(k,v)}e.append(...kids);return e}
const heroIds=()=>Object.keys(docs).filter(k=>k.startsWith("hero")).sort();

function field(id,key,label,opts={}){
  const i=el(opts.area?"textarea":opts.options?"select":"input",{"data-key":key});
  if(opts.options)for(const o of opts.options)i.append(el("option",{value:o},o||"—"));
  i.value=docs[id]?.[key]??"";
  i.oninput=()=>change(id,key,i.value);
  return el("label",{},label,i);
}
function stepper(id,key,label,by=1,max=99999,min=0){
  const i=el("input",{type:"number",inputmode:"numeric","data-key":key,"aria-label":label});
  i.value=docs[id]?.[key]??min;
  const set=v=>{v=Math.max(min,Math.min(max,v||0));i.value=v;change(id,key,v)};
  i.onchange=()=>set(+i.value);
  return el("div",{class:"step"},el("span",{},label),
    el("button",{type:"button","aria-label":"Less "+label,onclick:()=>set(+i.value-by)},"−"),i,
    el("button",{type:"button","aria-label":"More "+label,onclick:()=>set(+i.value+by)},"+"));
}
const box=(title,...kids)=>el("section",{class:"box"},...(title?[el("h2",{},title)]:[]),...kids);
function twoTap(label,confirm,fn){const b=el("button",{type:"button"},label);let t;b.onclick=()=>{if(b.textContent===confirm){clearTimeout(t);fn()}else{b.textContent=confirm;t=setTimeout(()=>b.textContent=label,3000)}};return b}

function addHero(type){
  const[atk,def,bp,mp]=TYPES[type];
  const solo=heroIds().length===0;
  const id="hero"+Date.now().toString(36);
  docs[id]={name:"",kind:type,atk,def,move:"2d6",bpMax:bp+(solo?2:0),mpMax:mp+(solo?1:0),bp:bp+(solo?2:0),mp:mp+(solo?1:0),potions:solo?1:0,gold:0,fame:0};
  current=id;save();render();
}
function heroView(v){
  const ids=heroIds();
  if(!ids.includes(current))current=ids[0]||null;
  if(ids.length)v.append(el("div",{class:"row box"},...ids.map(id=>el("button",{type:"button","aria-pressed":String(id===current),onclick:()=>{current=id;render()}},docs[id].name||docs[id].kind||"Hero"))));
  if(current){
    const id=current;
    v.append(
      box("During the quest",stepper(id,"bp","Body Points"),stepper(id,"mp","Mind Points"),stepper(id,"potions","Healing potions"),
        el("div",{class:"row"},el("button",{type:"button",onclick:()=>{change(id,"bp",docs[id].bpMax);change(id,"mp",docs[id].mpMax);render()}},"Restore Body and Mind"))),
      box("Gold and Fame",stepper(id,"gold","Gold",25),stepper(id,"fame","Fame (retire at 7)",1,7)),
      box("Hero",field(id,"name","Hero name"),field(id,"kind","Hero type"),field(id,"player","Player"),
        stepper(id,"atk","Attack dice"),stepper(id,"def","Defend dice"),field(id,"move","Movement"),stepper(id,"bpMax","Body maximum"),stepper(id,"mpMax","Mind maximum")),
      box("Worn and carried",...GEAR.map(([k,l])=>field(id,k,l)),field(id,"items","Other items",{area:true})),
      box("Skills",field(id,"s1","1st skill (300 gold)"),field(id,"s2","2nd skill (500 gold)"),field(id,"s3","3rd skill (700 gold)")));
  }
  v.append(box(ids.length?"Add another hero":"Choose your first hero",el("div",{class:"row"},...Object.keys(TYPES).map(t=>el("button",{type:"button",onclick:()=>addHero(t)},t))),
    ...(current?[el("div",{class:"row",style:"margin-top:10px"},twoTap("Delete this hero","Tap again to delete",()=>{delete docs[current];current=null;save();render()}))]:[])));
}

function campView(v){
  const c="campaign",q=[];
  for(let n=1;n<=9;n++){
    const d=docs[c]||{};
    const sum=el("summary",{},"Quest "+n+(d["q"+n+"name"]?": "+d["q"+n+"name"]:"")+(d["q"+n+"result"]?" ("+d["q"+n+"result"]+")":""));
    q.push(el("details",{id:"q"+n},sum,field(c,"q"+n+"name","Quest"),field(c,"q"+n+"side","Side quest"),
      el("div",{class:"two"},field(c,"q"+n+"result","Result",{options:["","Won","Lost"]}),field(c,"q"+n+"doom","Doom reached",{options:["","1","2","3","4","5","6"]})),
      field(c,"q"+n+"note","What happened",{area:true})));
  }
  v.append(
    box("This quest",stepper(c,"doom","Doom die (starts at 1)",1,6,1),stepper(c,"clues","Clues found",1,4),
      el("div",{class:"row"},el("button",{type:"button",onclick:()=>{change(c,"doom",1);change(c,"clues",0);render()}},"Start a new quest"))),
    box("Campaign",field(c,"mastermind","Evil Mastermind"),field(c,"length","Quests in this campaign",{options:["","7","8","9"]}),field(c,"hunt","Mastermind hunt",{options:["","Slain","Escaped"]})),
    box("Quest log",...q),
    box("Notes",field(c,"town","Town benefits for the next quest",{area:true}),field(c,"notes","Playtest notes (confusing, slow or unfair)",{area:true})),
    box("",twoTap("Clear the campaign","Tap again to clear everything here",()=>{delete docs[c];save();render()})),
    box("Backup",el("div",{class:"row"},
      el("button",{type:"button",onclick:backup},"Save a backup file"),
      el("button",{type:"button",onclick:()=>$("restore").click()},"Restore from a file"))));
}

function backup(){
  const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify(docs)],{type:"application/json"})),download:"infinite-dungeon-backup.json"});
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  say("Backup sent to your Downloads folder.");
}
$("restore").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  try{
    const next=JSON.parse(await f.text());
    const ok=next&&typeof next==="object"&&!Array.isArray(next)&&Object.entries(next).every(([k,v])=>/^(hero[a-z0-9]+|campaign)$/.test(k)&&v&&typeof v==="object");
    if(!ok)throw 0;
    if(!confirm("Replace everything on this phone with the backup?"))return;
    docs=next;current=null;save();render();
  }catch(err){say("That file is not a record backup.")}
};

function render(){
  const v=$("view"),y=scrollY,open=[...v.querySelectorAll("details[open]")].map(d=>d.id);
  $("tabHero").setAttribute("aria-pressed",String(tab==="hero"));
  $("tabCamp").setAttribute("aria-pressed",String(tab==="camp"));
  v.replaceChildren();
  (tab==="hero"?heroView:campView)(v);
  open.forEach(i=>{const d=$(i);if(d)d.open=true});
  scrollTo(0,y);
}
$("tabHero").onclick=()=>{tab="hero";render()};
$("tabCamp").onclick=()=>{tab="camp";render()};
say(SAVED);render();
navigator.storage?.persist?.();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(()=>say("Ready to use offline. "+SAVED)).catch(()=>{});
