const list=document.getElementById('eventsList');
if(list){
const today=new Date();
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
let selected=iso(today),month=new Date(today.getFullYear(),today.getMonth(),1);
const cal=document.createElement('section');cal.className='card';
cal.innerHTML='<div class="cal-head"><button type="button" class="secondary" id="prevMonth" aria-label="Mois précédent">‹</button><strong id="calMonth"></strong><button type="button" class="secondary" id="nextMonth" aria-label="Mois suivant">›</button></div><div class="cal-grid" id="calGrid"></div><button type="button" class="secondary" id="calToday">Aujourd’hui</button>';
list.before(cal);
const heading=document.createElement('h3');list.before(heading);
const empty=document.createElement('p');empty.className='empty';empty.textContent='Aucun concours enregistré pour cette journée.';list.after(empty);
const admin=document.getElementById('eventName')?.closest('.card');
if(admin){const details=document.createElement('details');details.className='admin-events';const summary=document.createElement('summary');summary.textContent='Administration — ajouter un événement';admin.before(details);details.append(summary,admin);}
const note=document.querySelector('#concours > p.empty');if(note)note.textContent='Sélectionnez une journée. Calendrier de test, dates officielles non connectées.';
const style=document.createElement('style');style.textContent='header{border-bottom:5px solid #d52b35}.actions .primary{background:#d52b35;color:white}.large .meta,.large button{font-size:19px}.brand img{border-radius:12px;object-fit:contain}.cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.cal-head strong{text-transform:capitalize;text-align:center}.cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:12px;text-align:center}.cal-grid button{padding:4px 0;min-height:44px;background:#edf1f7;color:#123d78;position:relative}.cal-grid button[aria-pressed=true]{background:#123d78;color:white}.cal-grid button.has-event:after{content:"";display:block;width:6px;height:6px;background:#d52b35;border-radius:50%;margin:2px auto}.cal-grid .weekday{font-size:12px;color:#667085}.admin-events{margin-top:24px}.admin-events summary{cursor:pointer;color:#123d78;font-weight:700;padding:12px 0}.admin-events:has(>.card[hidden]){display:none}';
document.head.append(style);
function format(){
for(const el of document.querySelectorAll('.meta')){
const m=el.textContent.match(/^(\d{4})-(\d{2})-(\d{2})/);
if(m){el.dataset.date=m[0];el.textContent=el.textContent.replace(m[0],m[3]+'/'+m[2]+'/'+m[1]);}
}
const cards=[...list.children];
const isContest=c=>!c.querySelector('.meta')?.textContent.endsWith(' · Alerte');
const dates=new Set(cards.filter(isContest).map(c=>c.querySelector('.meta')?.dataset.date));
let count=0;
for(const c of cards){c.hidden=!(isContest(c)&&c.querySelector('.meta')?.dataset.date===selected);if(!c.hidden)count++;}
empty.hidden=count>0;
heading.textContent=new Date(selected+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
document.getElementById('calMonth').textContent=month.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
const grid=document.getElementById('calGrid');grid.replaceChildren();
for(const day of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']){const s=document.createElement('span');s.className='weekday';s.textContent=day;grid.append(s);}
for(let i=0;i<(month.getDay()+6)%7;i++)grid.append(document.createElement('span'));
const n=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
for(let i=1;i<=n;i++){const date=iso(new Date(month.getFullYear(),month.getMonth(),i));const b=document.createElement('button');b.type='button';b.textContent=i;b.setAttribute('aria-pressed',String(date===selected));b.setAttribute('aria-label',date+(dates.has(date)?' — concours disponibles':''));if(dates.has(date))b.classList.add('has-event');b.onclick=()=>{selected=date;format();};grid.append(b);}
}
function move(n){month=new Date(month.getFullYear(),month.getMonth()+n,1);selected=iso(month);format();}
document.getElementById('prevMonth').onclick=()=>move(-1);
document.getElementById('nextMonth').onclick=()=>move(1);
document.getElementById('calToday').onclick=()=>{const d=new Date();month=new Date(d.getFullYear(),d.getMonth(),1);selected=iso(d);format();};
for(const id of ['eventsList','homeEvents','alertsList','cdcList']){const el=document.getElementById(id);if(el)new MutationObserver(format).observe(el,{childList:true,subtree:true});}
format();
}
