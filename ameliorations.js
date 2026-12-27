const list=document.getElementById('eventsList');
if(list){
const today=new Date();
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
let selected=iso(today),month=new Date(today.getFullYear(),today.getMonth(),1);
const cal=document.createElement('section');cal.className='card';
cal.innerHTML='<div class="cal-head"><button type="button" class="secondary" id="prevMonth" aria-label="Mois précédent">‹</button><strong id="calMonth"></strong><button type="button" class="secondary" id="nextMonth" aria-label="Mois suivant">›</button></div><div class="cal-grid" id="calGrid"></div><button type="button" class="secondary" id="calToday">Aujourd’hui</button>';
list.before(cal);
const heading=document.createElement('h3');heading.id='clubCalendarResults';heading.setAttribute('aria-live','polite');list.before(heading);
const empty=document.createElement('p');empty.className='empty';empty.textContent='Aucun concours trouvé dans les sources disponibles. Consultez le comité pour les dates manquantes.';list.after(empty);
const admin=document.getElementById('eventName')?.closest('.card');
if(admin&&!document.getElementById('eventEditor')){const details=document.createElement('details');details.className='admin-events';const summary=document.createElement('summary');summary.textContent='Administration — ajouter un événement';admin.before(details);details.append(summary,admin);}
const note=document.querySelector('#concours > p.empty');if(note)note.textContent='Sélectionnez une journée pour consulter les concours.';
const style=document.createElement('style');style.textContent='header{border-bottom:5px solid #d52b35}.actions .primary{background:#d52b35;color:white}.large .meta,.large button{font-size:19px}.brand img{border-radius:12px;object-fit:contain}.cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.cal-head strong{text-transform:capitalize;text-align:center}.cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:12px;text-align:center}.cal-grid button{padding:4px 0;min-height:44px;background:#edf1f7;color:#123d78;position:relative}.cal-grid button[aria-pressed=true]{background:#123d78;color:white}.cal-grid button.has-event:after{content:"";display:block;width:6px;height:6px;background:#d52b35;border-radius:50%;margin:2px auto}.cal-grid .weekday{font-size:12px;color:#667085}.admin-events{margin-top:24px}.admin-events summary{cursor:pointer;color:#123d78;font-weight:700;padding:12px 0}.admin-events:has(>.card[hidden]){display:none}';
style.textContent+='#concours .cal-grid{gap:0;border-top:1px solid #cbd4e1;border-left:1px solid #cbd4e1}#concours .cal-grid>*{border-right:1px solid #cbd4e1;border-bottom:1px solid #cbd4e1;border-radius:0}#concours .cal-grid button{background:white;color:#17243a;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:18px;font-weight:500}#concours .cal-grid button[aria-pressed=true]{background:#dbe8ff;box-shadow:inset 0 0 0 2px #123d78}#concours .cal-grid .weekday{padding:8px 0;font-size:13px}.cal-dots{color:#123d78;font-size:8px;letter-spacing:1px;line-height:14px}#concours .cal-grid button[aria-pressed=true] .cal-dots{color:#123d78}#eventsList .card{border-radius:4px;border-left:6px solid #123d78;margin:4px 0;padding:10px}#eventsList .card[data-category=Qualification]{border-left-color:#d52b35}#eventsList .card[data-category=CDC]{border-left-color:#7654a5}#concours .cal-head strong{font-size:20px}#concours .cal-head button{font-size:24px;padding:4px 14px}';style.textContent+='#concours .cal-head{background:#123d78;color:white;padding:8px;border-radius:10px}#concours .cal-grid button{background:#edf3fc}#concours .cal-grid button.weekend{background:#fbe1e3}#concours .cal-grid button[aria-pressed=true]{background:#123d78;color:white}#concours .cal-grid button[aria-pressed=true] .cal-dots{color:white}#concours .cal-grid .weekday{background:#dce8f7;color:#123d78}#eventsList .card{background:#e0ebfc}#eventsList .card[data-category=Qualification]{background:#fce8e8}#eventsList .card[data-category=CDC]{background:#eee5fa}';style.textContent+='body{background:#dce8f7}#concours>.card{background:#c5d9f2;border-color:#9bb9df}#concours .cal-grid button{background:#dbe9fb}#concours .cal-grid button.weekend{background:#f7d1d6}#concours .cal-grid button[aria-pressed=true]{background:#123d78;color:white}#concours .cal-grid .weekday{background:#24538c;color:white}#concours .cal-grid>span:not(.weekday){background:#b8cfea}#calToday{background:#123d78;color:white}#concours .cal-head button{background:#dce8f7;color:#123d78}';document.head.append(style);
function format(){
for(const el of document.querySelectorAll('.meta')){
const m=el.textContent.match(/^(\d{4})-(\d{2})-(\d{2})/);
if(m){el.dataset.date=m[0];el.textContent=el.textContent.replace(m[0],m[3]+'/'+m[2]+'/'+m[1]);}
}
const cards=[...list.children,...document.querySelectorAll('#officialEventsList [data-official-event]')];
for(const c of list.children){
 const m=c.querySelector('.meta');if(!m)continue;
 c.dataset.date=m.dataset.date||'';c.dataset.title=c.querySelector('.item-title')?.textContent||'';
 const parts=m.textContent.split(' · ');c.dataset.place=parts.slice(1,-1).join(' · ');
 c.dataset.category=parts.at(-1)||'';c.dataset.department='';c.dataset.division='';
}
const isContest=c=>!!c.dataset.date&&!['Alerte','Entraînement'].includes(c.dataset.category)&&c.dataset.eventType!=='Entraînement';
const matches=c=>isContest(c)&&(!window.clubCalendarFilter||window.clubCalendarFilter(c));
const dates=new Map();for(const c of cards.filter(matches)){const d=c.dataset.date;dates.set(d,(dates.get(d)||0)+1);}
const mode=window.clubCalendarMode||'day';
const prefix=iso(month).slice(0,7);
const matchDate=c=>mode==='month'?c.dataset.date.startsWith(prefix):mode==='upcoming'?c.dataset.date>=iso(new Date()):c.dataset.date===selected;
let count=0;for(const c of cards){c.hidden=!(matches(c)&&matchDate(c));if(!c.hidden)count++;}
const clubTitle=document.getElementById('clubCalendarEventsTitle');if(clubTitle)clubTitle.hidden=!Array.from(list.children).some(c=>!c.hidden);
for(const group of document.querySelectorAll('[data-official-group]'))group.hidden=!Array.from(group.querySelectorAll('[data-official-event]')).some(c=>!c.hidden);
const foot=document.getElementById('officialCalendarFoot');if(foot)foot.hidden=!Array.from(document.querySelectorAll('[data-official-event]')).some(c=>!c.hidden);
empty.hidden=count>0;
heading.textContent=mode==='upcoming'?'Prochains concours':mode==='month'?month.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):new Date(selected+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
document.getElementById('calMonth').textContent=month.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
const grid=document.getElementById('calGrid');grid.replaceChildren();
for(const day of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim']){const s=document.createElement('span');s.className='weekday';s.textContent=day;grid.append(s);}
for(let i=0;i<(month.getDay()+6)%7;i++)grid.append(document.createElement('span'));
const n=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
for(let i=1;i<=n;i++){const date=iso(new Date(month.getFullYear(),month.getMonth(),i));const b=document.createElement('button');b.type='button';b.textContent=i;if([0,6].includes(new Date(month.getFullYear(),month.getMonth(),i).getDay()))b.classList.add('weekend');b.setAttribute('aria-pressed',String(date===selected));b.setAttribute('aria-label',date+(dates.has(date)?' — '+dates.get(date)+' concours ou échéances':''));if(dates.has(date)){const dots=document.createElement('span');dots.className='cal-dots';dots.textContent='●'.repeat(Math.min(5,dates.get(date)))+(dates.get(date)>5?'+':'');b.append(dots);}b.onclick=()=>{window.clubCalendarMode='day';const filter=document.getElementById('clubCalendarMode');if(filter)filter.value='day';selected=date;format();window.clubCalendarScrollToResults?.();};grid.append(b);}
}
function move(n){if(window.clubCalendarMode==='upcoming'){window.clubCalendarMode='month';const f=document.getElementById('clubCalendarMode');if(f)f.value='month';}month=new Date(month.getFullYear(),month.getMonth()+n,1);selected=iso(month);format();}
document.getElementById('prevMonth').onclick=()=>move(-1);
document.getElementById('nextMonth').onclick=()=>move(1);
document.getElementById('calToday').onclick=()=>{window.clubCalendarMode='day';const f=document.getElementById('clubCalendarMode');if(f)f.value='day';const d=new Date();month=new Date(d.getFullYear(),d.getMonth(),1);selected=iso(d);format();};
for(const id of ['eventsList','homeEvents','alertsList','cdcList']){const el=document.getElementById(id);if(el)new MutationObserver(format).observe(el,{childList:true,subtree:true});}
window.clubReformat=()=>format();
window.clubCalendarScrollToResults=()=>{const header=document.querySelector('header');heading.style.scrollMarginTop=((header?.getBoundingClientRect().height||0)+12)+'px';requestAnimationFrame(()=>heading.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));};
window.clubCalendarJump=(year,m,d=1)=>{month=new Date(year,m-1,1);selected=iso(new Date(year,m-1,d));window.clubCalendarMode='day';const f=document.getElementById('clubCalendarMode');if(f)f.value='day';format();};
format();
}
