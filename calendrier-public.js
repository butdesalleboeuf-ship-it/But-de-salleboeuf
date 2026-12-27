// Publication du calendrier : consultation seule, aucune écriture Supabase.
import {calendarRecords} from './calendrier-2027.js?v=20261228-2';
const list=document.getElementById('eventsList');
const app=document.getElementById('privateApp');
const $=id=>document.getElementById(id);
const node=(tag,t,cls)=>{let n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const link=(text,url)=>{const a=node('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const deps=[['33','Gironde'],['17','Charente-Maritime'],['40','Landes (à compléter)']];
const typeLabels=['Qualification','Concours','CDC','CDC – Amical','Provençal','Promotion','Ouvert à tous','Fête'];
function setup(){
 if(!list||!app||app.hidden||$('officialEventsList'))return;
 const searchBox=node('details',null,'card official-search-box');searchBox.id='officialFilters';
 const summary=node('summary','Recherche de concours');summary.className='official-search-summary';searchBox.append(summary);
 const filters=node('form',null,'official-filters');searchBox.append(filters);
 let active={q:'',dept:'',cat:''};
 const field=(label,id,opts)=>{const l=node('label',label);l.htmlFor=id;const input=node(opts?'select':'input');input.id=id;if(opts)for(const [v,t] of opts){const o=node('option',t);o.value=v;input.append(o)}else{input.type='search';input.placeholder='Ville, club, concours…';input.maxLength=100;}l.append(input);filters.append(l);return input};
 const q=field('Rechercher','officialSearch');
 const dept=field('Département du comité','officialDept',[['','Tous'],...deps.map(([d,n])=>[d,d+' – '+n]),['unknown','Club / non renseigné']]);
 const cat=field('Type de concours','officialType',[['','Tous'],...typeLabels.map(x=>[x,x])]);
 const mode=field('Afficher','clubCalendarMode',[['day','Jour sélectionné'],['month','Mois sélectionné'],['upcoming','Tous les prochains']]);
 const apply=(showResults=false)=>{
  active={q:q.value.trim(),dept:dept.value,cat:cat.value};
  window.clubCalendarMode=mode.value;
  summary.textContent='Recherche de concours'+(active.q||active.dept||active.cat?' · filtres actifs':'');
  if(showResults)searchBox.open=false;
  window.clubReformat?.();
  if(showResults)window.clubCalendarScrollToResults?.();
 };
 window.clubCalendarFilter=c=>{
  const hay=norm([c.dataset.title,c.dataset.place,c.dataset.category,c.dataset.division].join(' '));
  const category=c.dataset.category||'';
  return (!active.q||hay.includes(norm(active.q)))&&(!active.dept||active.dept===(c.dataset.department||'unknown'))&&(!active.cat||active.cat===category||(active.cat==='Provençal'&&/proven[cç]al/i.test(c.dataset.division||c.dataset.title||''))||(active.cat==='Promotion'&&/promotion/i.test(c.dataset.division||c.dataset.title||'')));
 };
 const validate=node('button','Valider la recherche','primary');validate.type='submit';filters.append(validate);
 filters.addEventListener('submit',event=>{event.preventDefault();apply(true)});
 const reset=node('button','Réinitialiser les filtres','secondary');reset.type='button';reset.onclick=()=>{q.value=dept.value=cat.value='';mode.value='day';apply(false)};filters.append(reset);
 const grid=$('calGrid');if(grid)grid.closest('.card').before(searchBox);else list.before(searchBox);
 const title=node('h3','Concours du club — inscriptions','official-title');title.id='clubCalendarEventsTitle';title.hidden=true;list.before(title);
 const root=node('div');root.id='officialEventsList';list.after(root);
 const groups=new Map();
 for(const [d,n] of deps){const g=node('section',null,'official-group');g.dataset.officialGroup=d;g.hidden=true;g.append(node('h4',d+' – '+n,'official-dept'));root.append(g);groups.set(d,g);}
 for(const e of calendarRecords){
  const g=groups.get(e.department);if(!g)continue;
  const c=node('article',null,'card official-event');c.hidden=true;
  Object.assign(c.dataset,{officialEvent:e.key,date:e.date,department:e.department,category:e.category,place:e.place,title:[e.title,e.formation].filter(Boolean).join(' '),division:e.division,eventType:e.division==='Jeu provençal'?'Provençal':e.category});
  const header=node('div',null,'official-event-head');header.append(node('strong',e.place),node('span',dateLabel(e.date),'official-date'));c.append(header);
  c.append(node('p',e.title,'official-name'));
  const detail=[e.formation,e.division].filter(Boolean).join(' · ');if(detail&&detail!==e.title)c.append(node('p',detail,'official-format'));
  c.append(node('p',e.hour||'Horaire à confirmer','official-time'));
  if(e.deadline)c.append(node('p','Date butoir – ce n’est pas nécessairement la date de la rencontre.','official-warning'));
  c.append(link('Source officielle',e.source));
  g.append(c);
 }
 const foot=node('p','Pour vous inscrire, utilisez un événement publié par le club.','official-foot');foot.id='officialCalendarFoot';foot.hidden=true;root.append(foot);
 window.clubReformat?.();
}
function teardown(){for(const id of ['officialFilters','officialEventsList','clubCalendarEventsTitle'])$(id)?.remove();window.clubCalendarFilter=null;window.clubCalendarMode='day';window.clubReformat?.();}
function sync(){if(app?.hidden)teardown();else setup()}
if(app){new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden']});sync();}
