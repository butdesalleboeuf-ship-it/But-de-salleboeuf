import {club} from './beta.js?v=41';
const {db}=club;
const $=id=>document.getElementById(id);
const owner=()=>club.profile?.role==='proprietaire';
const admin=()=>['proprietaire','admin'].includes(club.profile?.role);
const state={uid:null,sections:new Set(),weather:false,ready:false,favs:new Set(),entries:[],names:new Map(),busy:false,stamp:0};
const cats=['Qualification','Concours','CDC','CDC – Amical','Provençal','Promotion','Ouvert à tous','Fête','Alerte','Entraînement'];
const sections=[['calendar','Calendrier'],['entries','Inscriptions'],['favorites','Favoris'],['contact','Contacter les admins'],['teams','Équipes'],['stats','Statistiques'],['social','Actualités du club']];
const allowed=s=>state.ready&&state.sections.has(s);
const el=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const note=(d,t)=>d.append(el('p',t,'meta'));
const btn=(d,t,fn,primary=false)=>{const b=el('button',t,primary?'primary':'secondary');b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){alert(e.message||'Action impossible.')}finally{b.disabled=false;}};d.append(b);return b};
const field=(d,label,{type='text',value='',options=null,max=300}={})=>{const l=el('label',label);const i=el(options?'select':type==='textarea'?'textarea':'input');if(options){for(const [v,t] of options){let o=el('option',t);o.value=v;i.append(o)}}else if(type!=='textarea')i.type=type;if(type==='checkbox')i.checked=!!value;else i.value=value===''&&options?options[0]?.[0]??'':value??'';i.maxLength=max;l.append(i);d.append(l);return i};
const rpc=async(name,args={})=>{const {data,error}=await db.rpc(name,args);if(error)throw error;return data};
const query=async(q)=>{const {data,error}=await q;if(error)throw error;return data||[]};
const iso=()=>new Date().toLocaleDateString('sv-SE');
const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const eventName=id=>{const e=club.events.find(e=>String(e.id)===String(id));const m=club.meta.get(String(id));return e?(m?.title||e.titre)+' · '+e.date_evenement+' · '+e.lieu:'Événement supprimé'};
const person=id=>state.names.get(id)||'Membre du club';
const panel=(title,section)=>{window.clubDrawerOpen?.(false);if(!club.profile)return null;if(section&&!allowed(section)){alert(state.ready?'Accès réservé selon votre invitation.':'La base finale n’est pas encore activée.');return null;}const d=club.dialog('finalDialog',title);btn(d,'Fermer',()=>d.close());d.showModal();return d};
const row=(d,title,details)=>{const c=el('div',null,'final-card');c.append(el('strong',title),el('p',details,'meta'));d.append(c);return c};
const safeLink=(d,url,label)=>{try{const u=new URL(url);if(u.protocol!=='https:')return;const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';d.append(a)}catch{}};
const refresh=()=>club.refresh(true);
function menu(){
 const n=$('finalMenu');if(!n)return;n.replaceChildren();
 const items=[['Calendrier et favoris',()=>window.finalOpenFavorites(),'favorites'],['Recherche de partenaires',()=>window.finalPartnerList(),'entries'],['Actualités du club',()=>window.finalOpenSocial(),'social'],['Contacter les admins',()=>window.finalOpenMessages(),'contact'],['Météo locale',()=>window.finalOpenWeather(),null],['Mon compte',()=>window.finalOpenAccount(),null]];
 if(admin())items.push(['Proposer une modification',()=>window.finalRequests(),null]);
 if(owner())items.push(['Invitations',()=>window.finalOpenInvitations(),null],['Accès et tarifs',()=>window.finalSettings(),null],['Importer le calendrier',()=>window.finalImport(),null]);
 for(const [label,action,s] of items)if(!s||allowed(s))btn(n,label,action);
 if(!state.ready)note(n,'Modules supplémentaires : activation Supabase nécessaire.');
}
function addFilters(){
 if($('finalFilters'))return;
 const f=el('div',null,'card final-filters');f.id='finalFilters';const anchor=$('eventsList');anchor.before(f);
 const q=field(f,'Ville ou concours',{max:100});q.id='clubSearch';
 const dep=field(f,'Département',{options:[['','Tous'],...['33','17','40','24','47','16','64','32','65','99'].map(x=>[x,x==='99'?'Autre':x]),['unknown','Non renseigné']]});
 const cat=field(f,'Type de concours',{options:[['','Tous'],...cats.filter(x=>!['Alerte','Entraînement'].includes(x)).map(x=>[x,x])]});
 const mode=field(f,'Afficher',{options:[['day','Jour sélectionné'],['all','Tous les prochains'],['fav','Mes favoris']]});mode.id='clubFilterMode';
 window.clubCalendarFilter=c=>{
  const id=c.dataset.eventId,dept=c.dataset.department||'unknown';
  return (!q.value||normalize(c.dataset.place+' '+c.dataset.title).includes(normalize(q.value)))&&(!dep.value||dep.value===dept)&&(!cat.value||cat.value===c.dataset.category)&&(mode.value!=='fav'||state.favs.has(id));
 };
 const apply=()=>{window.clubCalendarAll=mode.value!=='day';window.clubReformat?.()};
 [q,dep,cat,mode].forEach(i=>i.addEventListener('input',apply));
 btn(f,'Réinitialiser les filtres',()=>{q.value=dep.value=cat.value='';mode.value='day';apply()});
 f.addEventListener('change',apply);
 window.finalOpenFavorites=()=>{if(!allowed('favorites')){alert('Favoris non autorisés ou base non activée.');return;}window.clubDrawerOpen(false);window.show('concours');mode.value='fav';apply();f.scrollIntoView({block:'start'})};
}
function enhance(){
 addFilters();
 for(const c of document.querySelectorAll('.card[data-event-id]')){
   c.querySelector('.final-tools')?.remove();
   const id=c.dataset.eventId,e=club.events.find(e=>String(e.id)===id);if(!e)continue;
   const m=club.meta.get(id),tools=el('div',null,'final-tools');
   if(m?.source_url)safeLink(tools,m.source_url,'Source officielle');
   if(allowed('favorites')&&!['Alerte','Entraînement'].includes(c.dataset.category)){
    const b=btn(tools,state.favs.has(id)?'★ Favori':'☆ Favori',async()=>{if(state.favs.has(id)){await query(db.from('bs_favorites').delete().eq('event_id',id).eq('member_id',state.uid));state.favs.delete(id)}else{await query(db.from('bs_favorites').insert({event_id:id,member_id:state.uid}));state.favs.add(id)}updateFavorites()});b.dataset.favorite=id;b.setAttribute('aria-pressed',String(state.favs.has(id)));
   }
   if(allowed('entries')&&!['Alerte','Entraînement'].includes(c.dataset.category))btn(tools,'Équipe / partenaires',()=>openEntry(e));
   btn(tools,'☁ Météo',()=>openWeather(e.lieu,e.date_evenement));
   c.append(tools);
 }
 function updateFavorites(){for(const b of document.querySelectorAll('[data-favorite]')){const on=state.favs.has(b.dataset.favorite);b.textContent=on?'★ Favori':'☆ Favori';b.setAttribute('aria-pressed',String(on))}window.clubReformat?.()}
 updateFavorites();
}
async function loadNames(){const list=await rpc('bs_names');state.names=new Map(list.map(m=>[m.id,m.prenom+' '+m.nom]));}
async function sync(){
 if(!club.profile||state.busy)return;state.busy=true;const uid=club.profile.id;
 try{
  if(state.uid!==uid){state.uid=uid;state.ready=false;state.sections.clear();state.names.clear();state.favs.clear()}
  const options=await rpc('bs_options');if(club.profile?.id!==uid)return;if(!options)throw Error('Profil non activé');
  state.ready=true;state.sections=new Set(options.sections||[]);state.weather=!!options.weather;
  const [favs]=await Promise.all([allowed('favorites')?query(db.from('bs_favorites').select('event_id').eq('member_id',uid)):[],loadNames()]);
  if(club.profile?.id!==uid)return;
  state.favs=new Set(favs.map(x=>x.event_id));state.stamp=Date.now();$('clubSync').textContent='Synchronisé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 }catch(e){if(club.profile?.id===uid){state.ready=false;state.sections.clear();$('clubSync').textContent='Bêta : base finale non activée ou connexion indisponible.'}}
 finally{state.busy=false;if(club.profile?.id===uid){menu();enhance();applyPermissions();}}
}
function applyPermissions(){
 const r=$('concours');if(r)r.dataset.restricted=String(state.ready&&!allowed('calendar'));
 if(state.ready&&!allowed('entries'))document.querySelectorAll('.card[data-event-id] .actions button').forEach(b=>b.disabled=true);
 if(state.ready&&!allowed('calendar'))document.querySelectorAll('nav [data-page="concours"]').forEach(b=>b.hidden=true);
 else document.querySelectorAll('nav [data-page="concours"]').forEach(b=>b.hidden=false);
}
const syncError=()=>{$('clubSync').textContent='Connexion interrompue — réessai automatique.'};
document.addEventListener('club-data',()=>{if(club.profile){enhance();sync()}});
document.addEventListener('club-sync-error',syncError);
document.addEventListener('club-lock',()=>{state.uid=null;state.ready=false;state.sections.clear();state.favs.clear();state.names.clear();$('finalDialog')?.remove();$('finalMenu')?.replaceChildren();for(const id of ['finalTeams','finalStats','finalDocuments','finalPartners'])$(id)?.replaceChildren();});
async function openEntry(event){
 const d=panel(eventName(event.id),'entries');if(!d)return;const id=String(event.id),uid=state.uid;
 const render=async()=>{
  const results=await query(db.from('bs_entries').select('*').eq('event_id',id));
  if(!d.isConnected||state.uid!==uid)return;
  const own=results.find(x=>x.member_id===uid);
  const old=d.querySelector('.final-content');old?.remove();const n=el('div',null,'final-content');d.append(n);
  const mode=field(n,'Mon équipe',{options:[['recherche','Je recherche des partenaires'],['complete','Équipe complète']],value:own?.mode||'recherche'});
  const partners=field(n,'Noms et prénoms de mes partenaires (y compris extérieurs)',{type:'textarea',value:own?.partners||'',max:300});
  btn(n,'Enregistrer mon équipe',async()=>{if(mode.value==='complete'&&!partners.value.trim())throw Error('Indiquez les partenaires.');await query(db.from('bs_entries').upsert({event_id:id,member_id:uid,mode:mode.value,partners:partners.value.trim(),updated_at:new Date().toISOString()}));await db.from('inscriptions').upsert({evenement_id:event.id,membre_id:uid,statut:'interesse'}).then(r=>{if(r.error)throw r.error});await refresh();await render()},true);
  if(own)btn(n,'Retirer ma recherche / équipe',async()=>{await query(db.from('bs_entries').delete().eq('event_id',id).eq('member_id',uid));await render()});
  n.append(el('h3','Joueurs et équipes'));
  if(!results.length)note(n,'Aucune équipe enregistrée.');
  for(const a of results)row(n,person(a.member_id), (a.mode==='complete'?'Équipe complète':'Recherche de partenaires')+(a.partners?' · '+a.partners:''));
 };await render();
}
window.finalPartnerList=async()=>{const d=panel('Recherche de partenaires','entries');if(!d)return;const rows=await query(db.from('bs_entries').select('*').eq('mode','recherche'));const active=rows.filter(x=>club.events.some(e=>String(e.id)===x.event_id&&e.date_evenement>=iso()));if(!active.length)note(d,'Aucune recherche en cours.');for(const r of active){const c=row(d,eventName(r.event_id),person(r.member_id)+' · '+(r.partners||'Recherche de partenaires'));btn(c,'Voir ce concours',()=>{d.close();const e=club.events.find(e=>String(e.id)===r.event_id);if(e)openEntry(e)})}};
function eventOptions(){return club.events.filter(e=>e.categorie!=='Alerte').map(e=>[String(e.id),eventName(e.id)])}
async function fillTeams(n){
 n.replaceChildren();if(!allowed('teams')){note(n,'Accès non disponible.');return;}
 const data=await query(db.from('bs_teams').select('*').order('name'));if(!n.isConnected)return;if(!data.length)note(n,'Aucune équipe créée.');
 for(const t of data){const r=row(n,t.name,eventName(t.event_id)+' · '+t.roster+(t.result?' · Résultat : '+t.result:''));if(owner()){btn(r,'Modifier',()=>editTeam(n,t));btn(r,'Supprimer',async()=>{if(confirm('Supprimer cette équipe ?')){await query(db.from('bs_teams').delete().eq('id',t.id));await fillTeams(n)}})}}
 if(owner())btn(n,'Ajouter une équipe / convocation',()=>editTeam(n),true);
}
function editTeam(n,t=null){const d=panel(t?'Modifier l’équipe':'Nouvelle équipe','teams');if(!d)return;
 const e=field(d,'Concours / CDC',{options:eventOptions(),value:t?.event_id}),name=field(d,'Nom de l’équipe',{value:t?.name,max:120}),roster=field(d,'Joueurs et éventuelles convocations',{type:'textarea',value:t?.roster,max:600}),result=field(d,'Résultat (facultatif)',{value:t?.result,max:250});
 btn(d,'Enregistrer',async()=>{if(!e.value||!name.value.trim()||!roster.value.trim())throw Error('Complétez le concours, le nom et les joueurs.');const data={event_id:e.value,name:name.value.trim(),roster:roster.value.trim(),result:result.value.trim()};await query(t?db.from('bs_teams').update(data).eq('id',t.id):db.from('bs_teams').insert(data));d.close();await fillTeams(n)},true);
}
async function fillStats(n){
 n.replaceChildren();if(!allowed('stats')){note(n,'Accès non disponible.');return;}const r=await query(db.from('bs_results').select('*'));if(!n.isConnected)return;
 const map=new Map();for(const x of r){const y=map.get(x.member_id)||{p:0,w:0,l:0};y.p++;y.w+=x.wins;y.l+=x.losses;map.set(x.member_id,y)}
 if(!r.length)note(n,'Aucun résultat publié.');
 for(const [id,x] of [...map].sort((a,b)=>b[1].w-a[1].w))row(n,person(id),x.p+' concours · '+x.w+' victoires · '+x.l+' défaites');
 n.append(el('h3','Palmarès'));
 for(const x of r){const c=row(n,person(x.member_id),eventName(x.event_id)+' · '+x.wins+' V / '+x.losses+' D'+(x.placement?' · '+x.placement:''));if(owner())btn(c,'Retirer le résultat',async()=>{if(confirm('Retirer ce résultat ?')){await query(db.from('bs_results').delete().eq('id',x.id));await fillStats(n)}})}
 if(owner())btn(n,'Ajouter ou corriger un résultat',()=>{const d=panel('Saisir le résultat','stats');if(!d)return;const e=field(d,'Événement',{options:eventOptions()}),m=field(d,'Joueur',{options:[...state.names].map(([id,name])=>[id,name])}),w=field(d,'Victoires',{type:'number',value:0}),l=field(d,'Défaites',{type:'number',value:0}),p=field(d,'Classement ou palmarès',{max:100});for(const i of [w,l]){i.min=0;i.max=100;i.step=1}btn(d,'Publier le résultat',async()=>{if(!e.value||!m.value||!w.checkValidity()||!l.checkValidity()||w.value===''||l.value==='')throw Error('Résultat incomplet.');await query(db.from('bs_results').upsert({event_id:e.value,member_id:m.value,wins:Number(w.value),losses:Number(l.value),placement:p.value.trim()}));d.close();await fillStats(n)},true)},true);
}
window.finalOpenSocial=async()=>{const d=panel('Actualités du club','social');if(!d)return;const render=async()=>{d.querySelector('.final-content')?.remove();const n=el('div',null,'final-content');d.append(n);const [posts,likes]=await Promise.all([query(db.from('bs_posts').select('*').order('created_at',{ascending:false})),query(db.from('bs_reactions').select('*'))]);if(!n.isConnected)return;
 const title=field(n,'Titre',{max:140}),body=field(n,'Actualité ou photo/document : lien HTTPS public facultatif dans le texte',{type:'textarea',max:2000});
 btn(n,owner()?'Publier':'Soumettre à validation',async()=>{if(!title.value.trim()||!body.value.trim())throw Error('Titre et contenu nécessaires.');await query(db.from('bs_posts').insert({title:title.value.trim(),body:body.value.trim(),state:owner()?'approved':'pending'}));await render()},true);
 for(const p of posts){const c=row(n,p.title,person(p.author_id)+' · '+(p.state==='approved'?'Publié':p.state==='pending'?'En attente':'Refusé'));c.append(el('p',p.body,'final-body'));for(const link of p.body.match(/https:\/\/[^\s]+/g)||[])safeLink(c,link,'Ouvrir le lien');if(p.state==='approved'){const mine=likes.some(x=>x.post_id===p.id&&x.member_id===state.uid);btn(c,(mine?'♥':'♡')+' '+likes.filter(x=>x.post_id===p.id).length,async()=>{if(mine)await query(db.from('bs_reactions').delete().eq('post_id',p.id).eq('member_id',state.uid));else await query(db.from('bs_reactions').insert({post_id:p.id,member_id:state.uid}));await render()})}if(owner()){if(p.state==='pending')for(const [v,label] of [['approved','Valider'],['rejected','Refuser']])btn(c,label,async()=>{await query(db.from('bs_posts').update({state:v}).eq('id',p.id));await render()});btn(c,'Supprimer',async()=>{if(confirm('Supprimer cette actualité ?')){await query(db.from('bs_posts').delete().eq('id',p.id));await render()}})}}
 };await render()};
window.finalOpenMessages=async()=>{const d=panel('Messages aux admins','contact');if(!d)return;let thread=state.uid;
 const render=async()=>{d.querySelector('.final-content')?.remove();const n=el('div',null,'final-content');d.append(n);const data=await query(db.from('bs_messages').select('*').order('created_at'));if(!n.isConnected)return;if(admin()){const opts=[...new Set([state.uid,...data.map(x=>x.thread_owner)])].map(id=>[id,id===state.uid?'Mes messages':person(id)]);const select=field(n,'Conversation',{options:opts,value:thread});select.onchange=()=>{thread=select.value;render().catch(e=>alert(e.message))}}
 for(const m of data.filter(m=>m.thread_owner===thread))row(n,m.sender_id===state.uid?'Moi':person(m.sender_id),m.body+' · '+new Date(m.created_at).toLocaleString('fr-FR'));
 const input=field(n,'Votre message',{type:'textarea',max:1500});btn(n,'Envoyer',async()=>{if(!input.value.trim())throw Error('Écrivez un message.');await query(db.from('bs_messages').insert({thread_owner:thread,body:input.value.trim()}));await render()},true);btn(n,'Actualiser les messages',render);
 };await render()};
window.finalRequests=async()=>{const d=panel('Demandes de modification');if(!d)return;if(!admin()){note(d,'Réservé aux admins.');return;}if(!state.ready){note(d,'Base finale à activer.');return;}
 const render=async()=>{d.querySelector('.final-content')?.remove();const n=el('div',null,'final-content');d.append(n);const requests=await query(db.from('bs_requests').select('*').order('created_at',{ascending:false}));const input=field(n,'Décrivez la modification ou l’affiche à valider',{type:'textarea',max:1500});btn(n,'Envoyer la demande',async()=>{if(!input.value.trim())throw Error('Écrivez votre demande.');await query(db.from('bs_requests').insert({body:input.value.trim()}));await render()},true);
 for(const x of requests){const c=row(n,person(x.author_id)+' · '+({pending:'En attente',approved:'Validée',rejected:'Refusée'}[x.state]),x.body);if(owner()&&x.state==='pending')for(const [v,label] of [['approved','Accepter'],['rejected','Refuser']])btn(c,label,async()=>{await query(db.from('bs_requests').update({state:v}).eq('id',x.id));await render()})}note(n,'Une demande acceptée autorise la modification ; seul le propriétaire applique ensuite le changement.');};await render()};
window.finalSettings=async()=>{const d=panel('Accès et tarifs');if(!d||!owner())return;if(!state.ready){note(d,'Installez la migration Supabase avant ce réglage.');return;}const [c]=await query(db.from('bs_config').select('*').eq('id',true));if(!c)return;
 const fee=field(d,'Tarif annuel club (€)',{type:'number',value:c.club_fee}),ext=field(d,'Tarif extérieur (€)',{type:'number',value:c.external_fee});for(const x of [fee,ext]){x.min=0;x.max=99999;x.step='0.01'}note(d,'Enregistrés à titre informatif. Aucun paiement ni prélèvement automatique.');
 const weather=field(d,'Autoriser Open-Meteo pour un usage non commercial',{type:'checkbox',value:c.weather_enabled});note(d,'Vérifier les conditions du fournisseur si l’application est monétisée.');
 safeLink(d,'https://open-meteo.com/en/terms','Conditions météo');
 const flags={};for(const [cat,label] of [['external_sections','Accès extérieurs'],['free_sections','Accès gratuits']]){d.append(el('h3',label));flags[cat]=sections.map(([key,text])=>[key,field(d,text,{type:'checkbox',value:c[cat].includes(key)})]);}
 btn(d,'Enregistrer les paramètres',async()=>{if(!fee.value||!ext.value||!fee.checkValidity()||!ext.checkValidity())throw Error('Tarifs invalides.');const data={club_fee:Number(fee.value),external_fee:Number(ext.value),weather_enabled:weather.checked};for(const k of Object.keys(flags))data[k]=flags[k].filter(([,i])=>i.checked).map(([v])=>v);await query(db.from('bs_config').update(data).eq('id',true));d.close();await sync()},true);
};
window.finalOpenInvitations=async()=>{const d=panel('Invitations');if(!d)return;if(!owner()){note(d,'Seul le propriétaire crée les invitations définitives.');return;}if(!state.ready){note(d,'Migration Supabase nécessaire pour les invitations vérifiées.');btn(d,'Créer une invitation de test existante',()=>{d.close();window.openBetaInvites()});return;}
 const email=field(d,'Adresse e-mail du destinataire',{type:'email',max:254}),first=field(d,'Prénom',{max:100}),last=field(d,'Nom',{max:100}),role=field(d,'Droits',{options:[['membre','Membre'],['admin','Admin']]}),cat=field(d,'Type d’accès',{options:[['club','Club'],['exterieur','Extérieur'],['gratuit','Gratuit']]});
 note(d,'Lien valable 48 heures, utilisable une seule fois après confirmation de l’adresse e-mail.');
 btn(d,'Créer le lien',async()=>{if(!email.value||!email.checkValidity()||!first.value.trim()||!last.value.trim())throw Error('E-mail, nom et prénom nécessaires.');const token=await rpc('bs_create_invite',{p_email:email.value.trim(),p_first:first.value.trim(),p_last:last.value.trim(),p_role:role.value,p_category:cat.value});const u=new URL('./',location.href);u.searchParams.set('invitation',token);const input=field(d,'Lien d’invitation',{value:u.href,max:1000});input.readOnly=true;btn(d,'Copier',async()=>{await navigator.clipboard.writeText(u.href);alert('Lien copié.')});if(navigator.share)btn(d,'Partager',()=>navigator.share({title:'Invitation BUT DE SALLEBOEUF',url:u.href}));},true);
 for(const i of await rpc('bs_list_invites')){const c=row(d,i.email,i.used_at?'Utilisée':i.revoked_at?'Révoquée':new Date(i.expires_at)<new Date()?'Expirée':'Expire '+new Date(i.expires_at).toLocaleString('fr-FR'));if(!i.used_at&&!i.revoked_at&&new Date(i.expires_at)>new Date())btn(c,'Révoquer',async()=>{await rpc('bs_revoke_invite',{p_id:i.id});d.close();await window.finalOpenInvitations()})}
};
window.finalOpenAccount=async()=>{const d=panel('Mon compte');if(!d)return;note(d,person(state.uid));const session=(await db.auth.getSession()).data.session;if(session?.user?.email){note(d,'E-mail : '+session.user.email);const p=field(d,'Nouveau mot de passe',{type:'password',max:100});btn(d,'Changer mon mot de passe',async()=>{if(p.value.length<8)throw Error('Utilisez au moins 8 caractères.');const {error}=await db.auth.updateUser({password:p.value});if(error)throw error;p.value='';alert('Mot de passe modifié.')},true)}else note(d,'Ce compte est un compte bêta anonyme. Demandez une invitation vérifiée au propriétaire.');};
const seniorSource='https://www.comitepetanquegironde.fr/en-savoir-plus/concours-seniors-decembre-2026-janvier-2027-165347';
const veteranSource='https://comitepetanquegironde.fr/en-savoir-plus/concours-veterans-decembre-2026-janvier-2027-135312';
const data2027=[
 ['2027-01-09','Concours','Pétanque Civracaise','Concours seniors – Pétanque Civracaise',seniorSource],
 ['2027-01-16','Concours','Bassens','Concours seniors – CMO Bassens',seniorSource],
 ['2027-01-23','Concours','Saint Seurin Pétanque Club','Concours mixte seniors',seniorSource],
 ['2027-01-24','Concours','Cochonnet Sablonnais','Concours seniors – Cochonnet Sablonnais',seniorSource],
 ['2027-01-26','Concours','Saint Seurin Pétanque Club','Concours vétérans',veteranSource],
 ['2027-01-30','Promotion','Canéjan','Concours promotion – Boule Canéjanaise',seniorSource],
 ['2027-01-30','Concours','Bassens','Challenge Christian Orgueil',seniorSource]
].map(([date,category,place,title,source])=>({date,category,place,title,department:'33',source,major:false}));
window.finalOpenSources=()=>{const d=panel('Calendriers officiels','calendar');if(!d)return;safeLink(d,'https://comitepetanquegironde.fr/','Comité 33 — Gironde');d.append(el('p',''));safeLink(d,'https://comitepetanquegironde.fr/en-savoir-plus/championnats-2027-161513','Championnats 2027');d.append(el('p',''));safeLink(d,seniorSource,'Concours seniors janvier 2027');d.append(el('p',''));safeLink(d,veteranSource,'Concours vétérans janvier 2027');d.append(el('p',''));safeLink(d,'https://www.ffpjp-cd17.com/','Comité 17 — Charente-Maritime');d.append(el('p',''));safeLink(d,'https://cd40petanque.sportsregions.fr/','Comité 40 — Landes');note(d,'Calendrier indicatif : vérifiez toute modification auprès des comités. Le département 40 reste à compléter.')};
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
function parseRows(text){
 return text.trim().split(/\r?\n/).filter(Boolean).map((line,i)=>{const [date,department,category,place,title,source,major='non',...rest]=line.split(';').map(s=>s.trim());if(rest.length||!validDate(date)||!/^\d{2}$/.test(department)||!cats.includes(category)||!place||!title||!source?.startsWith('https://')||!['oui','non'].includes(major))throw Error('Ligne '+(i+1)+' invalide.');return {date,department,category,place,title,source,major:major==='oui'}})
}
async function publish(e){return rpc('bs_publish_event',{p_title:e.title,p_day:e.date,p_place:e.place,p_category:e.category,p_department:e.department,p_major:e.major,p_source:e.source})}
window.finalImport=()=>{const d=panel('Importer les concours');if(!d||!owner())return;if(!state.ready){note(d,'Migration Supabase nécessaire.');return;}
 note(d,'Une ligne par concours : date AAAA-MM-JJ ; département ; catégorie ; ville/club ; titre ; URL officielle ; grand concours (oui/non).');
 const input=field(d,'Données du calendrier',{type:'textarea',max:16000});input.rows=8;
 btn(d,'Préparer les 7 concours CD33 de janvier 2027',()=>{input.value=data2027.map(e=>[e.date,e.department,e.category,e.place,e.title,e.source,'non'].join(';')).join('\n')});
 btn(d,'Vérifier avant publication',()=>{const rows=parseRows(input.value);if(!rows.length||rows.length>150)throw Error('Importez entre 1 et 150 lignes.');d.querySelector('.final-preview')?.remove();const p=el('div',null,'final-preview');d.append(p);for(const r of rows){const c=row(p,r.date+' · '+r.title,r.department+' · '+r.place+' · '+r.category);safeLink(c,r.source,'Vérifier la source')}
 btn(p,'Publier ces '+rows.length+' événements',async()=>{if(!confirm('Confirmer les dates et sources officielles ?'))return;let n=0;try{for(const r of rows){await publish(r);n++}}catch(e){note(p,n+' ligne(s) traitée(s). Import interrompu : '+e.message);return}note(p,n+' lignes traitées (les doublons existants sont conservés sans recréation).');await refresh()},true)},true);
};
const previousAdd=window.addEvent;
window.addEvent=async()=>{
 if(!state.ready){if(!['Qualification','Concours','CDC','CDC – Amical','Alerte','Entraînement'].includes($('category').value)){alert('Activez la base finale pour cette catégorie.');return;}return previousAdd()}
 if(!owner())return;const button=document.querySelector('button[onclick="addEvent()"]');if(button?.disabled)return;
 try{const row={title:$('eventTitle').value.trim()||$('category').value,date:$('eventDate').value,place:$('eventPlace').value.trim(),category:$('category').value,department:$('eventDept').value,major:$('eventMajor').checked,source:$('eventSource').value.trim()};if(!validDate(row.date)||!row.place||!row.title||(row.source&&!row.source.startsWith('https://')))throw Error('Date, lieu ou source invalide.');button.disabled=true;await publish(row);$('eventEditor').close();$('eventTitle').value=$('eventSource').value='';$('eventMajor').checked=false;await refresh();alert('Événement enregistré.')}catch(e){alert(e.message)}finally{button.disabled=false}
};
const weatherCache=new Map();
async function openWeather(place='',date=iso()){
 const d=panel('Météo du concours');if(!d)return;
 if(!state.weather){note(d,'Prévisions intégrées désactivées. Le propriétaire doit autoriser le service météo après vérification de ses conditions.');safeLink(d,'https://meteofrance.com/','Consulter Météo-France');return;}
 const city=field(d,'Ville précise',{value:place,max:100}),day=field(d,'Date',{type:'date',value:date});const results=el('div');d.append(results);
 const choose=async()=>{
  results.replaceChildren();if(!city.value.trim()||!day.value)throw Error('Indiquez une ville et une date.');const delta=(Date.parse(day.value)-Date.parse(iso()))/86400000;if(delta<0||delta>14){note(results,'Prévision indisponible : consultez cette date à moins de 15 jours.');return;}
  const url=new URL('https://geocoding-api.open-meteo.com/v1/search');for(const [k,v] of Object.entries({name:city.value.trim(),count:8,language:'fr',countryCode:'FR',format:'json'}))url.searchParams.set(k,v);
  const response=await fetch(url);if(!response.ok)throw Error('Recherche météo indisponible.');const data=await response.json();if(!data.results?.length){note(results,'Ville introuvable. Saisissez seulement la commune.');return;}for(const m of data.results)btn(results,[m.name,m.admin2,m.admin1].filter(Boolean).join(' · '),async()=>{const key=[m.latitude,m.longitude,day.value].join('|');let cached=weatherCache.get(key);const ttl=delta<=1?3600000:delta<=7?10800000:21600000;
   if(!cached||Date.now()-cached.time>ttl){const forecast=new URL('https://api.open-meteo.com/v1/forecast');for(const [k,v] of Object.entries({latitude:m.latitude,longitude:m.longitude,daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',timezone:'Europe/Paris',forecast_days:16}))forecast.searchParams.set(k,v);const r=await fetch(forecast);if(!r.ok)throw Error('Prévision indisponible.');cached={data:await r.json(),time:Date.now()};weatherCache.set(key,cached)}
   const x=cached.data.daily,i=x?.time.indexOf(day.value)??-1;if(i<0){note(results,'Prévision indisponible pour cette date.');return;}const previous=results.querySelector('.final-weather');previous?.remove();const box=el('div',null,'final-card final-weather');results.append(box);const code=x.weather_code[i],description=code===0?'☀️ Soleil':code<=3?'☁️ Nuageux':code<=48?'🌫 Brouillard':code>=95?'⛈ Orage':code>=71&&code<=77?'❄ Neige':'🌧 Précipitations';row(box,m.name+' · '+day.value,description);note(box,'Température : '+x.temperature_2m_min[i]+' à '+x.temperature_2m_max[i]+' °C');note(box,'Pluie : '+x.precipitation_sum[i]+' mm');note(box,'Vent maximum : '+x.wind_speed_10m_max[i]+' km/h');note(box,'Actualisé '+new Date(cached.time).toLocaleString('fr-FR'));safeLink(box,'https://open-meteo.com/','Source : Open-Meteo');});
 };
 btn(d,'Rechercher les prévisions',choose,true);safeLink(d,'https://meteofrance.com/','Météo-France');
}
window.finalOpenWeather=()=>openWeather('Salleboeuf',iso());
window.finalWeatherFor=(place,day)=>openWeather(place,day);
const oldDetail=window.openClubSection;
window.openClubSection=function(i){oldDetail?.(i);if(i===1)fillTeams($('finalTeams')).catch(e=>note($('finalTeams'),e.message));if(i===2)fillStats($('finalStats')).catch(e=>note($('finalStats'),e.message));if(i===3){const n=$('finalDocuments');n.replaceChildren();note(n,'Les liens vers documents et photos du club sont dans les actualités approuvées.');btn(n,'Ouvrir les actualités',window.finalOpenSocial);}if(i===4){const n=$('finalPartners');n.replaceChildren();note(n,'Découvrez les joueurs qui recherchent des partenaires. Contactez un admin pour organiser un déplacement.');btn(n,'Voir les recherches',window.finalPartnerList);}};
const persistAccess=()=>{try{localStorage.setItem('club-ui-large',String(document.body.classList.contains('large')));localStorage.setItem('club-ui-contrast',String(document.body.classList.contains('high-contrast')))}catch{}};
try{document.body.classList.toggle('large',localStorage.getItem('club-ui-large')==='true');document.body.classList.toggle('high-contrast',localStorage.getItem('club-ui-contrast')==='true')}catch{};$('accessSettings')?.addEventListener('click',()=>setTimeout(persistAccess,0));$('contrastToggle').onclick=()=>document.body.classList.toggle('high-contrast');
addFilters();menu();if(club.profile){enhance();sync()}
