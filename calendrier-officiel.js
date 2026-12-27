import {club} from './beta.js?v=41';
import {calendarRecords} from './calendrier-2027.js?v=20261228';
const list=document.getElementById('eventsList');
const node=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const norm=s=>String(s||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const logical=(day,place,title,category)=>[day,place,title,category].map(norm).join('|');
const departments=[['33','Gironde'],['17','Charente-Maritime'],['40','Landes']];
const sourceLinks=[['33 – Championnats et qualifications','https://comitepetanquegironde.fr/en-savoir-plus/championnats-2027-161513'],['17 – Calendrier annuel','https://www.ffpjp-cd17.com/'],['40 – Calendrier du comité','https://cd40petanque.sportsregions.fr/']];
const line=e=>[e.formation,e.division].filter(Boolean).join(' · ');
const start=e=>e.hour||'Horaire à confirmer';
const fmtDate=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const source=(t,url)=>{const a=node('a',t);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const button=(title,fn)=>{const b=node('button',title,'secondary');b.type='button';b.onclick=fn;return b};
let lastSignature='';
function prep(e){
 if(club.profile?.role!=='proprietaire'||e.deadline)return;
 const set=(id,v)=>{const n=document.getElementById(id);if(n)n.value=v};
 set('category',e.category);set('eventTitle',e.title);set('eventDate',e.date);set('eventDept',e.department);set('eventPlace',e.place);set('eventSource',e.source);
 document.getElementById('eventMajor').checked=e.major;
 window.openEventEditor?.();
}
function render(){
 if(!list||!club.profile)return;
 const published=new Map(club.events.map(e=>{const m=club.meta.get(String(e.id));return [logical(e.date_evenement,e.lieu,m?.title||e.titre,m?.category||e.categorie),String(e.id)]}));
 const role=club.profile.role;
 const matches=calendarRecords.filter(e=>published.has(logical(e.date,e.place,e.title,e.category)));
 const signature=role+'|'+matches.map(e=>e.key+':'+published.get(logical(e.date,e.place,e.title,e.category))).join(',');
 // The existing beta refresh redraws club cards; annotate them on every refresh.
 for(const e of matches){
  const id=published.get(logical(e.date,e.place,e.title,e.category));
  for(const c of document.querySelectorAll('.card[data-event-id]')){
   if(c.dataset.eventId!==id||c.querySelector('.official-extra'))continue;
   c.append(node('p',[line(e),start(e)].filter(Boolean).join(' · '),'official-extra'));
  }
 }
 if(signature===lastSignature&&document.getElementById('officialEventsList')){window.clubReformat?.();return;}
 lastSignature=signature;
 document.getElementById('officialEventsList')?.remove();
 const root=node('div');root.id='officialEventsList';list.after(root);
 const info=node('details',null,'official-coverage');info.append(node('summary','Calendriers officiels · sources et couverture'));
 info.append(node('p','Données vérifiées le 28/12/2026. Gironde : concours publiés en janvier, championnats et qualifications 2027. Charente-Maritime : calendrier annuel 2027. Landes : calendrier à compléter. Une journée vide ne signifie pas qu’aucun concours n’existe. Consultez le comité avant de vous déplacer.'));
 for(const [t,u] of sourceLinks)info.append(source(t,u));root.append(info);
 root.append(node('h3','Concours des comités','official-title'));
 const groups=new Map();
 for(const [dep,name] of departments){
  const g=node('section',null,'official-group');g.dataset.officialGroup=dep;
  g.append(node('h4',dep+' – '+name,'official-dept'));root.append(g);groups.set(dep,g);
 }
 for(const e of calendarRecords){
  if(published.has(logical(e.date,e.place,e.title,e.category)))continue;
  const g=groups.get(e.department);if(!g)continue;
  const c=node('article',null,'card official-event');
  Object.assign(c.dataset,{officialEvent:e.key,date:e.date,department:e.department,category:e.category,place:e.place,title:[e.title,e.formation,e.division].filter(Boolean).join(' '),eventType:e.division==='Jeu provençal'?'Provençal':e.category});
  c.hidden=true;
  const head=node('div',null,'official-event-head');
  head.append(node('strong',e.place),node('span',fmtDate(e.date),'official-date'));c.append(head);
  c.append(node('p',e.title,'official-name'));
  if(line(e)&&line(e)!==e.title)c.append(node('p',line(e),'official-format'));
  c.append(node('p',start(e),'official-time'));
  if(e.deadline)c.append(node('p','Date butoir – ce n’est pas nécessairement la date de la rencontre.','official-warning'));
  const actions=node('div',null,'official-actions');actions.append(source('Source officielle',e.source));
  if(!e.deadline&&e.place!=='Lieu à confirmer'&&e.place!=='Selon tirage'&&!e.place.startsWith('Selon secteur'))actions.append(button('Météo',()=>window.finalWeatherFor?.(e.place,e.date)));
  if(role==='proprietaire'&&!e.deadline)actions.append(button('Préparer l’ajout au club',()=>prep(e)));
  c.append(actions);g.append(c);
 }
 const foot=node('p','Les concours des comités sont consultables sans inscription automatique. Les inscriptions et favoris synchronisés s’utilisent après publication du concours par le propriétaire.','official-foot');root.append(foot);
 window.clubReformat?.();
}
document.addEventListener('club-data',render);
document.addEventListener('club-lock',()=>{lastSignature='';document.getElementById('officialEventsList')?.remove()});
if(club.profile)render();
