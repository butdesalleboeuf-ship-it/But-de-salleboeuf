// Publication du calendrier : consultation seule, aucune écriture Supabase.
import {calendarRecords} from './calendrier-2027.js?v=20261228';
const list=document.getElementById('eventsList');
const app=document.getElementById('privateApp');
const $=id=>document.getElementById(id);
const node=(tag,t,cls)=>{let n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const link=(text,url)=>{const a=node('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const deps=[['33','Gironde'],['17','Charente-Maritime'],['40','Landes']];
const typeLabels=['Qualification','Concours','CDC','CDC – Amical','Provençal','Promotion','Ouvert à tous','Fête'];
function setup(){
 if(!list||!app||app.hidden||$('officialEventsList'))return;
 const filters=node('div',null,'card official-filters');filters.id='officialFilters';
 const field=(label,id,opts)=>{const l=node('label',label);l.htmlFor=id;const input=node(opts?'select':'input');input.id=id;if(opts)for(const [v,t] of opts){const o=node('option',t);o.value=v;input.append(o)}else{input.type='search';input.placeholder='Ville, club, concours…';input.maxLength=100;}l.append(input);filters.append(l);return input};
 const q=field('Rechercher','officialSearch');
 const dept=field('Département du comité','officialDept',[['','Tous'],...deps.map(([d,n])=>[d,d+' – '+n]),['unknown','Club / non renseigné']]);
 const cat=field('Type de concours','officialType',[['','Tous'],...typeLabels.map(x=>[x,x])]);
 const mode=field('Afficher','clubCalendarMode',[['day','Jour sélectionné'],['month','Mois sélectionné'],['upcoming','Tous les prochains']]);
 const apply=()=>{window.clubCalendarMode=mode.value;window.clubReformat?.()};
 window.clubCalendarFilter=c=>{
  const hay=norm([c.dataset.title,c.dataset.place,c.dataset.category,c.dataset.division].join(' '));
  const category=c.dataset.category||'';
  return (!q.value||hay.includes(norm(q.value.trim())))&&(!dept.value||dept.value===(c.dataset.department||'unknown'))&&(!cat.value||cat.value===category||(cat.value==='Provençal'&&/proven[cç]al/i.test(c.dataset.division||c.dataset.title||''))||(cat.value==='Promotion'&&/promotion/i.test(c.dataset.division||c.dataset.title||'')));
 };
 [q,dept,cat,mode].forEach(i=>i.addEventListener('input',apply));
 let reset=node('button','Réinitialiser les filtres','secondary');reset.type='button';reset.onclick=()=>{q.value=dept.value=cat.value='';mode.value='day';apply()};filters.append(reset);
 const grid=$('calGrid');if(grid)grid.closest('.card').after(filters);else list.before(filters);
 const title=node('h3','Concours du club — inscriptions','official-title');title.id='clubCalendarEventsTitle';title.hidden=true;list.before(title);
 const root=node('div');root.id='officialEventsList';list.after(root);
 const coverage=node('details',null,'official-coverage');coverage.append(node('summary','Calendriers officiels 2027 · sources et couverture'));
 coverage.append(node('p','Relevé du 28 décembre 2026. Gironde : concours publiés en janvier, championnats et qualifications 2027. Charente-Maritime : calendrier annuel 2027. Landes : calendrier à compléter. Une journée vide ne signifie pas qu’aucun concours n’existe. Consultez la source avant de vous déplacer.'));
 coverage.append(link('Comité 33 — championnats et qualifications','https://comitepetanquegironde.fr/en-savoir-plus/championnats-2027-161513'),link('Comité 17 — calendrier annuel','https://www.ffpjp-cd17.com/'),link('Comité 40 — calendrier officiel','https://cd40petanque.sportsregions.fr/'));
 root.append(coverage);
 if(new Date().getFullYear()<2027){const jump=node('button','Voir janvier 2027','secondary');jump.type='button';jump.onclick=()=>window.clubCalendarJump?.(2027,1);root.append(jump);}
 const heading=node('h3','Concours des comités','official-title');heading.id='officialCalendarTitle';heading.hidden=true;root.append(heading);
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
 root.append(node('p','Les concours des comités sont consultables ici. Pour vous inscrire, utilisez un événement publié par le club.','official-foot'));
 window.clubReformat?.();
}
function teardown(){for(const id of ['officialFilters','officialEventsList','clubCalendarEventsTitle'])$(id)?.remove();window.clubCalendarFilter=null;window.clubCalendarMode='day';window.clubReformat?.();}
function sync(){if(app?.hidden)teardown();else setup()}
if(app){new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden']});sync();}
