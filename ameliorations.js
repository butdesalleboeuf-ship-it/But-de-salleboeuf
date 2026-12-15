const list=document.getElementById('eventsList');
if(list){
const filters=document.createElement('div');
filters.className='card';
filters.innerHTML='<label>Rechercher un concours ou une ville</label><input id="searchEvent" type="search"><label>Choisir un mois</label><input id="monthEvent" type="month">';
list.before(filters);
function format(){
for(const el of document.querySelectorAll('.meta')){
const m=el.textContent.match(/^(\d{4})-(\d{2})-(\d{2})/);
if(m){
el.dataset.date=m[0];
el.textContent=el.textContent.replace(m[0],`${m[3]}/${m[2]}/${m[1]}`);
}}
const q=document.getElementById('searchEvent').value.toLowerCase();
const month=document.getElementById('monthEvent').value;
for(const c of list.children){
const date=c.querySelector('.meta')?.dataset.date||'';
c.hidden=!(c.textContent.toLowerCase().includes(q)&&(!month||date.startsWith(month)));
}}
for(const id of ['eventsList','homeEvents','alertsList','cdcList']){
const el=document.getElementById(id);
if(el)new MutationObserver(format).observe(el,{childList:true,subtree:true});
}
filters.addEventListener('input',format);
format();
const style=document.createElement('style');
style.textContent='header{border-bottom:5px solid #d52b35}.actions .primary{background:#d52b35;color:white}.large .meta,.large button{font-size:19px}.brand img{border-radius:12px;object-fit:contain}';
document.head.append(style);
}
