import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.4';
const db=createClient('https://wreaylfnbgzcsxwnemtx.supabase.co','sb_publishable_leV36fR-EsIq3GdFVqSBbA_LXB9wiZN');

// Turnstile: a fresh token for each authentication attempt.
let turnstileLoad;
async function captchaToken(){
 if(!turnstileLoad)turnstileLoad=new Promise((resolve,reject)=>{
  if(window.turnstile){resolve();return;}
  const script=document.createElement('script');
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onload=resolve;script.onerror=()=>{turnstileLoad=null;reject(new Error('Protection indisponible'));};
  document.head.append(script);
 });
 await turnstileLoad;
 return new Promise((resolve,reject)=>{
  const host=document.createElement('div');host.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:99999;background:white;border-radius:8px';document.body.append(host);
  let id,done=false;
  const finish=(error,token)=>{if(done)return;done=true;clearTimeout(timer);if(id!==undefined)window.turnstile.remove(id);host.remove();error?reject(error):resolve(token);};
  const timer=setTimeout(()=>finish(new Error('Vérification trop longue')),60000);
  try{id=window.turnstile.render(host,{sitekey:'0x4AAAAAAGyq1CMD3N0rXTJ1',callback:t=>finish(null,t),'error-callback':()=>finish(new Error('Vérification impossible')),'expired-callback':()=>finish(new Error('Vérification expirée'))});}catch(e){finish(e);}
 });
}

const $=id=>document.getElementById(id);
let profile=null,events=[],responses=[],masked=[],notices=[];
let metadata=new Map(), refreshing=false, generation=0;
const status=t=>{$('loginStatus').textContent=t};
function lock(){generation++;metadata.clear();document.dispatchEvent(new Event('club-lock'));document.getElementById('eventEditor')?.close();document.getElementById('manageMembersButton')?.setAttribute('hidden','');document.getElementById('manageMembersDialog')?.remove();document.getElementById('betaInviteDialog')?.remove();$('memberList')?.replaceChildren();if($('memberSearch'))$('memberSearch').value='';$('memberStatus')&&( $('memberStatus').textContent='');document.getElementById('memberDetailDialog')?.remove();profile=null;events=[];responses=[];masked=[];notices=[];document.querySelectorAll('#clubActionDialog,#clubNoticeDialog').forEach(x=>x.remove());$('privateApp').hidden=true;$('login').hidden=false;document.querySelector('nav').style.display='none';$('eventsList').replaceChildren();$('homeEvents').replaceChildren();}
function fail(e){alert('Action impossible : '+(e?.message||'connexion indisponible'))}
window.show=id=>{document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));window.scrollTo(0,0)};
function card(e){const c=document.createElement('div');const meta=metadata.get(String(e.id));c.dataset.eventId=String(e.id);c.dataset.date=e.date_evenement;c.dataset.category=meta?.category||e.categorie;c.dataset.department=meta?.department||'';c.dataset.place=e.lieu;c.dataset.title=meta?.title||e.titre;c.className='card';c.dataset.eventType=meta?.category||(['Entraînement','CDC – Amical'].includes(e.titre)?e.titre:e.categorie);const palette={'Qualification':['#e1ebff','#123d78'],'Concours':['#ffebc9','#85450b'],'Entraînement':['#dcefe1','#245c35'],'CDC':['#eee1fa','#61368c'],'CDC – Amical':['#d9f1f3','#17616a'],'Alerte':['#ffe0e0','#a51e2d'],'Provençal':['#fff4bf','#123d78'],'Promotion':['#dcefe1','#245c35'],'Ouvert à tous':['#e6f4ff','#123d78'],'Fête':['#ffe3ec','#9c3154']};const colors=palette[c.dataset.eventType];if(colors){c.style.setProperty('background',colors[0],'important');c.style.setProperty('border-left','5px solid '+colors[1],'important');}const h=document.createElement('div');h.className='item-title';if(colors)h.style.setProperty('color',colors[1],'important');h.textContent=meta?.title||e.titre;c.append(h);c.style.position='relative';h.style.paddingRight='48px';const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','Gérer '+e.titre);x.style.cssText='position:absolute;right:8px;top:8px;color:#c91e32;background:#fff0f1;min-width:44px;min-height:44px;font-size:24px;padding:4px';x.onclick=()=>manageEvent(e);c.append(x);const m=document.createElement('div');m.className='meta';m.textContent=e.date_evenement+' · '+e.lieu+' · '+(meta?.category||e.categorie)+(meta?.department?' · '+meta.department:'');c.append(m);if(e.categorie!=='Alerte'||c.dataset.eventType==='Entraînement'){const a=document.createElement('div');a.className='actions';for(const [v,label] of [['interesse',c.dataset.eventType==='Entraînement'?'Présent':'Intéressé / Inscription'],['non_interesse',c.dataset.eventType==='Entraînement'?'Absent':'Non intéressé']]){const b=document.createElement('button');b.className=v==='interesse'?'primary':'secondary';b.textContent=label+(responses.some(r=>r.evenement_id===e.id&&r.membre_id===profile.id&&r.statut===v)?' ✓':'');b.onclick=async()=>{const {error}=await db.from('inscriptions').upsert({evenement_id:e.id,membre_id:profile.id,statut:v});if(error)return fail(error);await refresh()};a.append(b)}c.append(a);if(profile.role==='proprietaire'){const p=document.createElement('p');p.textContent='Intéressés : '+responses.filter(r=>r.evenement_id===e.id&&r.statut==='interesse').length;c.append(p)}}return c}
async function refresh(quiet=false){
 if(!profile||refreshing)return; refreshing=true; const uid=profile.id, gen=generation;
 try {
 const [a,b,c,d,meta,p]=await Promise.all([db.from('evenements').select('*').order('date_evenement'),db.from('inscriptions').select('*'),db.from('evenements_masques').select('evenement_id'),db.from('notifications_club').select('*').order('created_at',{ascending:false}),db.from('bs_event_meta').select('*'),db.from('membres').select('id,role,actif').eq('id',uid).maybeSingle()]);
 if(gen!==generation||profile?.id!==uid)return;
 if(p.error)throw p.error;if(!p.data?.actif){await db.auth.signOut();lock();status('Accès désactivé.');return;}
 if(p.data.role!==profile.role){profile=p.data;$('manageMembersButton').hidden=profile.role!=='proprietaire';$('eventName').closest('.card').hidden=profile.role!=='proprietaire';}
 if(a.error||b.error||c.error||d.error)throw a.error||b.error||c.error||d.error;
 metadata=new Map((meta.data||[]).map(x=>[String(x.event_id),x]));
 masked=c.data.map(x=>x.evenement_id);events=a.data;responses=b.data;notices=d.data;
 const visible=events.filter(e=>!masked.includes(e.id));const today=new Date().toLocaleDateString('sv-SE');updateBell();
 $('eventsList').replaceChildren(...visible.map(card));
 $('homeEvents').replaceChildren(...visible.filter(e=>e.date_evenement>=today&&(e.categorie==='Qualification'||metadata.get(String(e.id))?.major)&&e.categorie!=='Alerte'&&e.categorie!=='CDC').map(card));
 for(const [id,cat] of [['alertsList','Alerte'],['cdcList','CDC']]){const el=$(id);if(el)el.replaceChildren(...visible.filter(e=>e.date_evenement>=today&&e.categorie===cat).map(card));}
 document.dispatchEvent(new Event('club-data')); 
 }catch(e){if(!quiet)fail(e);else document.dispatchEvent(new Event('club-sync-error'))}finally{refreshing=false;}
}
async function enter(session){lock();if(!session)return;const {data,error}=await db.from('membres').select('id,role,actif').eq('id',session.user.id).maybeSingle();if(error||!data?.actif){status('Accès non autorisé ou profil non activé.');await db.auth.signOut();return}profile=data; if($('manageMembersButton'))$('manageMembersButton').hidden=profile.role!=='proprietaire';$('login').hidden=true;$('privateApp').hidden=false;document.querySelector('nav').style.display='flex';$('eventName').closest('.card').hidden=profile.role!=='proprietaire';await refresh()}
$('loginForm').onsubmit=async e=>{e.preventDefault();status('Connexion…');let captchaTokenValue;try{captchaTokenValue=await captchaToken()}catch(e){return status('Vérification de sécurité impossible. Réessaie.')}const {data,error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value,options:{captchaToken:captchaTokenValue}});$('password').value='';if(error)return status(error.code==='invalid_credentials'?'Identifiants incorrects.':'Connexion impossible — '+(error.code||error.status||'erreur')+' : '+error.message);await enter(data.session)};
window.logout=async()=>{await db.auth.signOut();lock();status('Déconnecté.')};
let publishing=false;
window.addEvent=async()=>{if(profile?.role!=='proprietaire'||publishing)return;const titre=$('category').value,date_evenement=$('eventDate').value,lieu=$('eventPlace').value.trim(),categorie=titre==='Entraînement'?'Alerte':titre==='CDC – Amical'?'CDC':titre;if(!titre||!date_evenement||!lieu)return alert('Remplis tous les champs.');const btn=document.querySelector('button[onclick="addEvent()"]');publishing=true;const label=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Publication en cours…'}try{const {data,error:checkError}=await db.from('evenements').select('id').eq('titre',titre).eq('date_evenement',date_evenement).eq('lieu',lieu).eq('categorie',categorie).limit(1);if(checkError)return fail(checkError);if(data.length)return alert('Cet événement existe déjà.');const {error}=await db.from('evenements').insert({titre,date_evenement,lieu,categorie});if(error)return fail(error);$('eventDate').value='';$('eventPlace').value=titre==='Entraînement'?'Terrain de foot – Salleboeuf':'';document.getElementById('eventEditor')?.close();window.show('home');document.getElementById('publishSuccess')?.remove();const msg=document.createElement('div');msg.id='publishSuccess';msg.setAttribute('role','status');msg.textContent='✓ Événement ajouté avec succès';msg.style.cssText='background:#e5f5e9;color:#176332;padding:14px;border-radius:10px;margin:12px 0;font-weight:bold';$('home').prepend(msg);setTimeout(()=>msg.remove(),6000);await refresh()}catch(e){fail(e)}finally{publishing=false;if(btn){btn.disabled=false;btn.textContent=label}}};

function dialog(id,title){document.getElementById(id)?.remove();const d=document.createElement('dialog');d.id=id;d.style.cssText='width:min(90vw,440px);max-height:80vh;overflow:auto;border:0;border-radius:18px;padding:20px;color:#17243a;box-shadow:0 12px 40px #0005';const h=document.createElement('h2');h.textContent=title;d.append(h);document.body.append(d);d.addEventListener('close',()=>d.remove());return d}
function action(d,label,fn,red=false){const b=document.createElement('button');b.textContent=label;b.className=red?'primary':'secondary';b.style.cssText='display:block;width:100%;margin:10px 0;min-height:44px;'+(red?'background:#d52235;color:white':'');b.onclick=fn;d.append(b);return b}
function manageEvent(e){if(!profile)return;const d=dialog('clubActionDialog','Gestion : '+e.titre);const p=document.createElement('p');p.textContent='Choisissez une action. Masquer ne modifie pas votre inscription.';d.append(p);action(d,'Masquer uniquement pour moi',async()=>{if(!confirm('Masquer cet événement pour vous uniquement ?'))return;const {error}=await db.from('evenements_masques').insert({evenement_id:e.id});if(error)return fail(error);d.close();await refresh()});if(profile.role==='proprietaire')action(d,'Supprimer pour tout le monde',async()=>{if(!confirm('Supprimer définitivement '+e.titre+' pour tous les membres, avec ses inscriptions ? Une notification sera publiée.'))return;let {error}=await db.rpc('bs_delete_event',{p_event:String(e.id)});if(error?.code==='PGRST202'){({error}=await db.rpc('supprimer_evenement',{p_evenement_id:e.id}));}if(error)return fail(error);d.close();await refresh()},true);action(d,'Annuler',()=>d.close());d.showModal()}
function updateBell(){const b=$('clubBell');if(!b)return;b.onclick=()=>openNotices();b.setAttribute('aria-label','Notifications du club');}
function openNotices(){if(!profile)return;const d=dialog('clubNoticeDialog','Notifications du club');if(!notices.length){const p=document.createElement('p');p.textContent='Aucune notification collective.';d.append(p)}for(const n of notices){const p=document.createElement('p');p.textContent=n.message+' — '+new Date(n.created_at).toLocaleString('fr-FR');p.style.cssText='padding:12px 0;border-bottom:1px solid #ddd';d.append(p)}action(d,'Fermer',()=>d.close());d.showModal()}
window.openMaskedEvents=()=>{if(!profile)return;const d=dialog('clubActionDialog','Événements masqués');const list=events.filter(e=>masked.includes(e.id));if(!list.length){const p=document.createElement('p');p.textContent='Aucun événement masqué.';d.append(p)}for(const e of list)action(d,'Réafficher : '+e.titre+' — '+e.date_evenement,async()=>{const {error}=await db.from('evenements_masques').delete().eq('membre_id',profile.id).eq('evenement_id',e.id);if(error)return fail(error);d.close();await refresh()});action(d,'Fermer',()=>d.close());d.showModal()};

lock();
async function startClub(){
 const token=new URLSearchParams(location.hash.slice(1)).get('invitation');
 const {data,error}=await db.auth.getSession();
 if(error){status('Connexion indisponible. Réessaie.');return;}
 if(!token){await enter(data.session);return;}
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)){status('Lien invalide.');return;}
 let session=data.session;
 if(session){
  const {data:existing,error:check}=await db.from('membres').select('id,actif').eq('id',session.user.id).maybeSingle();
  if(check){status('Vérification indisponible.');return;}
  if(existing||!session.user.is_anonymous){history.replaceState(null,'',location.pathname+location.search);await enter(session);alert('Un compte existe déjà sur ce navigateur. Invitation non utilisée.');return;}
 }else{
  status('Activation de ton accès bêta…');
  let captchaTokenValue;try{captchaTokenValue=await captchaToken()}catch(e){status('Vérification de sécurité impossible. Réessaie.');return;}const result=await db.auth.signInAnonymously({options:{captchaToken:captchaTokenValue}});
  if(result.error){status('Activation indisponible — '+(result.error.code||result.error.status||'erreur')+' : '+result.error.message);return;}
  session=result.data.session;
 }
 const result=await db.rpc('utiliser_invitation_beta',{p_jeton:token});
 if(result.error){status('Invitation invalide, expirée ou indisponible. Contacte le responsable.');await db.auth.signOut();return;}
 history.replaceState(null,'',location.pathname+location.search);
 await enter(session);
}
// Le nouveau parcours invitation par e-mail est traité avant le parcours bêta.
async function startFinalInvite(){
 const token=new URLSearchParams(location.search).get('invitation');
 if(!token)return false;
 if(!/^[a-f0-9-]{72}$/i.test(token)){status('Lien d’invitation invalide.');return true;}
 const result=await db.auth.getSession();const session=result.data?.session;
 if(session){
   const existing=await db.from('membres').select('id,actif').eq('id',session.user.id).maybeSingle();
   if(existing.data){status('Déconnectez votre compte actuel avant d’utiliser une nouvelle invitation.');await db.auth.signOut();}
   else {const claimed=await db.rpc('bs_claim_invite',{p_token:token});if(!claimed.error){const u=new URL(location.href);u.searchParams.delete('invitation');history.replaceState(null,'',u.pathname+u.search);await enter(session);return true;}status('Invitation non activée : vérifiez votre adresse e-mail et le lien.');await db.auth.signOut();}
 }
 const f=$('loginForm');const intro=document.createElement('p');intro.textContent='Invitation du club : saisissez l’adresse e-mail invitée. Choisissez un mot de passe puis créez votre compte. Si vous avez déjà confirmé votre e-mail, connectez-vous.';f.before(intro);
 const mode=document.createElement('button');mode.type='button';mode.className='secondary';mode.textContent='Créer mon compte';f.append(mode);
 mode.onclick=async()=>{if(mode.disabled)return;const email=$('email').value.trim(),password=$('password').value;if(!email||password.length<8){status('E-mail et mot de passe d’au moins 8 caractères nécessaires.');return;}mode.disabled=true;try{const captcha=await captchaToken();const {error}=await db.auth.signUp({email,password,options:{captchaToken:captcha,emailRedirectTo:location.origin+location.pathname+'?invitation='+encodeURIComponent(token)}});$('password').value='';status(error?'Création impossible : '+error.message:'Vérifiez votre boîte e-mail puis ouvrez le lien de confirmation.');}catch(e){status(e.message)}finally{mode.disabled=false}};
 f.onsubmit=async e=>{e.preventDefault();try{const captcha=await captchaToken();const {data,error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value,options:{captchaToken:captcha}});$('password').value='';if(error)throw error;const r=await db.rpc('bs_claim_invite',{p_token:token});if(r.error){await db.auth.signOut();throw r.error;}const u=new URL(location.href);u.searchParams.delete('invitation');history.replaceState(null,'',u.pathname+u.search);location.reload();}catch(e){status(e.message||'Invitation impossible');}};
 return true;
}
if(!await startFinalInvite())await startClub();
db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')lock()});
window.addEventListener('focus',()=>{if(profile)refresh(true)});setInterval(()=>{if(profile&&!document.hidden)refresh(true)},30000);document.addEventListener('visibilitychange',()=>{if(profile&&!document.hidden)refresh(true)});
if('serviceWorker' in navigator){let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{window.addEventListener('focus',()=>reg.update().catch(()=>{}));}).catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController){hadController=true;return;}if(document.getElementById('clubUpdate'))return;const banner=document.createElement('button');banner.id='clubUpdate';banner.className='primary';banner.textContent='Nouvelle version disponible — Actualiser';banner.style.cssText='display:block;width:100%;margin:12px 0';banner.onclick=()=>location.reload();document.querySelector('main').prepend(banner);});}
let directoryRequest=0;
window.loadClubMembers=async()=>{if(!profile)return;const request=++directoryRequest,uid=profile.id;const list=$('memberList'),status=$('memberStatus'),search=$('memberSearch');list.replaceChildren();status.textContent='Chargement…';const {data,error}=await db.rpc('annuaire_club');if(request!==directoryRequest||profile?.id!==uid)return;if(error){status.textContent='Annuaire indisponible : activation nécessaire.';return;}const members=(data||[]).sort((a,b)=>(a.nom+' '+a.prenom).localeCompare(b.nom+' '+b.prenom,'fr'));const render=()=>{if(profile?.id!==uid)return;const q=search.value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const found=members.filter(m=>(m.nom+' '+m.prenom).toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q));list.replaceChildren();status.textContent=found.length?found.length+' membre(s)':'Aucun membre trouvé.';for(const m of found){const b=document.createElement('button');b.type='button';b.className='card club-entry';b.textContent=m.nom+' '+m.prenom+' ›';b.onclick=()=>{const d=dialog('memberDetailDialog',m.nom+' '+m.prenom);action(d,'Retour aux membres',()=>d.close());d.showModal()};list.append(b)}};search.oninput=render;render()};

window.manageClubMembers=async()=>{if(profile?.role!=='proprietaire')return;const uid=profile.id;const {data,error}=await db.rpc('gestion_membres');if(profile?.id!==uid)return;if(error)return fail(error);const d=dialog('manageMembersDialog','Gérer les membres');for(const m of data||[]){const b=action(d,m.nom+' '+m.prenom+' — '+(m.actif?'Actif':'Désactivé'),()=>{d.close();editClubMember(m)});if(m.role==='proprietaire'){b.disabled=true;b.textContent+=' · Compte propriétaire protégé';}}action(d,'Fermer',()=>d.close());d.showModal()};
function editClubMember(m){if(profile?.role!=='proprietaire'||m.role==='proprietaire')return;const d=dialog('manageMembersDialog','Modifier le membre');const fields={};for(const [key,label,value,options] of [['nom','Nom',m.nom],['prenom','Prénom',m.prenom],['role','Droits',m.role,[['membre','Membre'],['admin','Admin']]],['categorie','Catégorie',m.categorie_acces,[['club','Club'],['exterieur','Extérieur'],['gratuit','Gratuit']]],['actif','Accès',String(m.actif),[['true','Actif'],['false','Désactivé']]]]){const l=document.createElement('label');l.textContent=label;const el=document.createElement(options?'select':'input');if(options){for(const [v,t] of options){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}}else{el.maxLength=100;el.required=true}el.value=value;l.append(el);d.append(l);fields[key]=el}const save=action(d,'Enregistrer',async()=>{if(save.disabled||profile?.role!=='proprietaire')return;if(!fields.nom.value.trim()||!fields.prenom.value.trim())return alert('Nom et prénom obligatoires.');if(!confirm('Confirmer les modifications de ce membre ?'))return;save.disabled=true;try{const {error}=await db.rpc('modifier_membre',{p_id:m.id,p_nom:fields.nom.value.trim(),p_prenom:fields.prenom.value.trim(),p_role:fields.role.value,p_actif:fields.actif.value==='true',p_categorie:fields.categorie.value});if(error)return fail(error);d.close();await window.loadClubMembers();await window.manageClubMembers()}finally{save.disabled=false}});action(d,'Annuler',()=>d.close());d.showModal()}

window.openBetaInvites=()=>{
 if(profile?.role!=='proprietaire'){alert('Réservé au propriétaire.');return;}
 const d=dialog('betaInviteDialog','Invitations bêta');
 const heading=d.querySelector('h2');heading.style.paddingRight='48px';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Fermer les invitations');close.style.cssText='position:absolute;top:8px;right:8px;width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;border-radius:12px;background:#f4eee8;color:#17243a;font-size:32px;line-height:1;cursor:pointer';close.onclick=()=>d.close();d.prepend(close);

 const p=document.createElement('p');p.textContent='Gratuit · Usage unique · 48 heures. Les droits admin testeur restent provisoirement limités aux droits membre.';d.append(p);
 const select=document.createElement('select');for(const [v,t] of [['membre','Testeur'],['admin','Admin testeur']]){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)}d.append(select);
 const b=action(d,'Créer le lien bêta',async()=>{
 if(b.disabled||profile?.role!=='proprietaire')return;
 b.disabled=true;try{
 const {data,error}=await db.rpc('creer_invitation_beta',{p_role:select.value});
 if(error)return fail(error);
 const url=new URL('./',location.href);url.hash='invitation='+data;
 const input=document.createElement('input');input.readOnly=true;input.value=url.href;input.style.width='100%';d.append(input);
 action(d,'Copier le lien',async()=>{try{await navigator.clipboard.writeText(url.href);alert('Lien copié.')}catch{input.select();alert('Sélectionne et copie le lien.')}});
 if(navigator.share)action(d,'Partager le lien',async()=>{try{await navigator.share({title:'BUT DE SALLEBOEUF – Bêta',url:url.href})}catch{}});
 select.disabled=true;
 }catch(e){fail(e)}finally{if(!select.disabled)b.disabled=false}
 });
 action(d,'Fermer',()=>d.close());d.showModal();
};

export const club={db, get profile(){return profile},get events(){return events},get visible(){return events.filter(e=>!masked.includes(e.id))},get meta(){return metadata},refresh,dialog,action,fail};
