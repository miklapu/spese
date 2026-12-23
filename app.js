const DB_NAME = 'lash-studio-local';
const DB_VERSION = 1;
let db;
let clients = [];
let activeClientId = null;
let clientPhotoBlob = null;
let treatmentPhotoBlob = null;

const $ = id => document.getElementById(id);
const today = () => new Date().toISOString().slice(0,10);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fullName = c => `${c.firstName} ${c.lastName}`.trim();
const formatDate = d => { if(!d) return 'Data non indicata'; const [y,m,day]=d.split('-'); return `${day}/${m}/${y}`; };

function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{ const database=req.result; if(!database.objectStoreNames.contains('clients')) database.createObjectStore('clients',{keyPath:'id'}); };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
function store(mode='readonly'){ return db.transaction('clients',mode).objectStore('clients'); }
function getAll(){ return new Promise((resolve,reject)=>{const r=store().getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
function putClient(c){return new Promise((resolve,reject)=>{const r=store('readwrite').put(c);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
function deleteClient(id){return new Promise((resolve,reject)=>{const r=store('readwrite').delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
async function refresh(){clients=await getAll();clients.sort((a,b)=>a.number-b.number);renderHome();}
function photoURL(blob){return blob ? URL.createObjectURL(blob) : '';}
function showToast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400);}
function showView(which){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$(which).classList.add('active');$('navClients').classList.toggle('active',which==='homeView');window.scrollTo(0,0);}
function renderHome(){
  $('clientCount').textContent=clients.length;
  $('treatmentCount').textContent=clients.reduce((n,c)=>n+(c.treatments||[]).length,0);
  const query=$('searchInput').value.trim().toLocaleLowerCase('it');
  const filtered=clients.filter(c=>`${c.number} ${fullName(c)}`.toLocaleLowerCase('it').includes(query));
  $('clientGrid').innerHTML=filtered.map(c=>{
    const url=photoURL(c.photo);
    const count=(c.treatments||[]).length;
    return `<article class="client-card" data-id="${c.id}"><div class="client-photo">${url?`<img src="${url}" alt="Foto di ${escapeHTML(fullName(c))}">`:'<span class="photo-placeholder">♡</span>'}<span class="client-number">N. ${String(c.number).padStart(3,'0')}</span><span class="photo-heart" aria-hidden="true">♡</span></div><div class="client-info"><div class="client-name">${escapeHTML(fullName(c))}</div><div class="client-card-foot"><span class="client-last">${count} trattament${count===1?'o':'i'}</span><span class="card-arrow">↗</span></div></div></article>`;
  }).join('');
  $('emptyState').classList.toggle('hidden',clients.length>0);
  $('clientGrid').querySelectorAll('.client-card').forEach(el=>el.addEventListener('click',()=>openDetail(el.dataset.id)));
  if(clients.length && !filtered.length) $('clientGrid').innerHTML='<p class="muted">Nessuna cliente trovata.</p>';
}
function openDetail(id){
  const c=clients.find(x=>x.id===id); if(!c)return; activeClientId=id;
  const url=photoURL(c.photo);
  const treatments=[...(c.treatments||[])].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  $('detailContent').innerHTML=`
    <div class="detail-hero"><div class="detail-photo">${url?`<img src="${url}" alt="">`:'♡'}</div><div><p class="eyebrow">CLIENTE N. ${String(c.number).padStart(3,'0')}</p><h1 class="detail-title">${escapeHTML(fullName(c))}</h1><div class="detail-actions"><button class="small-btn" id="editClientBtn">Modifica</button><button class="small-btn" id="deleteClientBtn">Elimina</button></div></div></div>
    <section class="detail-section"><h3>Note personali</h3><p class="notes-text">${escapeHTML(c.notes||'Nessuna nota inserita.')}</p></section>
    <div class="section-heading"><div><p class="eyebrow">STORICO</p><h2>Trattamenti</h2></div><button class="primary-btn compact" id="addTreatmentBtn">＋ Nuovo</button></div>
    <section class="detail-section">${treatments.length?treatments.map(t=>treatmentHTML(t)).join(''):'<p class="muted">Non ci sono ancora trattamenti registrati.</p>'}</section>`;
  $('editClientBtn').onclick=()=>openClientForm(c);
  $('deleteClientBtn').onclick=async()=>{if(confirm(`Eliminare ${fullName(c)} e tutte le sue schede?`)){await deleteClient(c.id);await refresh();showView('homeView');showToast('Cliente eliminata');}};
  $('addTreatmentBtn').onclick=()=>openTreatmentForm();
  $('detailContent').querySelectorAll('[data-treatment-edit]').forEach(b=>b.onclick=()=>openTreatmentForm(treatments.find(t=>t.id===b.dataset.treatmentEdit)));
  $('detailContent').querySelectorAll('[data-treatment-delete]').forEach(b=>b.onclick=async()=>{if(confirm('Eliminare questo trattamento?')){c.treatments=(c.treatments||[]).filter(t=>t.id!==b.dataset.treatmentDelete);await putClient(c);await refresh();openDetail(c.id);showToast('Trattamento eliminato');}});
  showView('detailView');
}
function treatmentHTML(t){
 const maps=[['Interno',t.mapInner],['Centro int.',t.mapInnerMid],['Centro',t.mapCenter],['Centro est.',t.mapOuterMid],['Esterno',t.mapOuter]].filter(x=>x[1]);
 const photo= t.photo ? `<img class="treatment-image" src="${photoURL(t.photo)}" alt="Foto trattamento">` : '';
 return `<div class="treatment-item"><div class="treatment-top"><span class="treatment-date">${formatDate(t.date)}</span><div><button class="small-btn" data-treatment-edit="${t.id}">Modifica</button> <button class="small-btn" data-treatment-delete="${t.id}">×</button></div></div><div class="treatment-name">${escapeHTML(t.technique||'Trattamento')} · ${escapeHTML(t.effect||'')}</div><span class="tag">Curvatura ${escapeHTML(t.curl||'—')}</span><span class="tag">Spessore ${escapeHTML(t.thickness||'—')}</span>${maps.length?`<div class="map-chips">${maps.map(([n,v])=>`<div class="map-chip">${n}<b>${escapeHTML(v)} mm</b></div>`).join('')}</div>`:''}${t.mappingExtra?`<p class="notes-text">${escapeHTML(t.mappingExtra)}</p>`:''}${t.notes?`<p class="notes-text">${escapeHTML(t.notes)}</p>`:''}${photo}</div>`;
}
function openClientForm(c=null){
 $('clientForm').reset();clientPhotoBlob=null;$('photoPreview').innerHTML='';$('clientId').value=c?.id||'';
 $('clientDialogTitle').textContent=c?'Modifica cliente':'Aggiungi cliente';
 if(c){$('firstName').value=c.firstName;$('lastName').value=c.lastName;$('generalNotes').value=c.notes||'';if(c.photo)$('photoPreview').innerHTML=`<img src="${photoURL(c.photo)}" alt="Anteprima">`;}
 $('clientDialog').showModal();
}
function openTreatmentForm(t=null){
 $('treatmentForm').reset();treatmentPhotoBlob=null;$('treatmentPhotoPreview').innerHTML='';$('treatmentId').value=t?.id||'';$('treatmentDialogTitle').textContent=t?'Modifica trattamento':'Nuovo trattamento';
 $('treatmentDate').value=t?.date||today();
 ['technique','effect','curl','thickness','mapInner','mapInnerMid','mapCenter','mapOuterMid','mapOuter','mappingExtra','treatmentNotes'].forEach(id=>{if(t){const key=id==='treatmentNotes'?'notes':id;$ (id).value=t[key]??'';}});
 if(t?.photo)$('treatmentPhotoPreview').innerHTML=`<img src="${photoURL(t.photo)}" alt="Anteprima">`;
 $('treatmentDialog').showModal();
}
$('clientForm').addEventListener('submit',async e=>{
 e.preventDefault();const id=$('clientId').value;const old=clients.find(c=>c.id===id);
 const c={id:id||uid(),number:old?.number||Math.max(0,...clients.map(x=>x.number||0))+1,firstName:$('firstName').value.trim(),lastName:$('lastName').value.trim(),notes:$('generalNotes').value.trim(),photo:clientPhotoBlob||old?.photo||null,treatments:old?.treatments||[],createdAt:old?.createdAt||new Date().toISOString()};
 await putClient(c);$('clientDialog').close();await refresh();showToast('Cliente salvata');if(old)openDetail(c.id);
});
$('treatmentForm').addEventListener('submit',async e=>{
 e.preventDefault();const c=clients.find(x=>x.id===activeClientId);if(!c)return;const id=$('treatmentId').value;const old=(c.treatments||[]).find(t=>t.id===id);
 const t={id:id||uid(),date:$('treatmentDate').value,technique:$('technique').value,effect:$('effect').value,curl:$('curl').value,thickness:$('thickness').value.trim(),mapInner:$('mapInner').value.trim(),mapInnerMid:$('mapInnerMid').value.trim(),mapCenter:$('mapCenter').value.trim(),mapOuterMid:$('mapOuterMid').value.trim(),mapOuter:$('mapOuter').value.trim(),mappingExtra:$('mappingExtra').value.trim(),notes:$('treatmentNotes').value.trim(),photo:treatmentPhotoBlob||old?.photo||null};
 c.treatments=c.treatments||[];if(old)c.treatments=c.treatments.map(x=>x.id===id?t:x);else c.treatments.push(t);
 await putClient(c);$('treatmentDialog').close();await refresh();openDetail(c.id);showToast('Scheda tecnica salvata');
});
$('clientPhoto').addEventListener('change',async e=>{clientPhotoBlob=await compressImage(e.target.files[0]);$('photoPreview').innerHTML=clientPhotoBlob?`<img src="${photoURL(clientPhotoBlob)}" alt="Anteprima">`:'';});
$('treatmentPhoto').addEventListener('change',async e=>{treatmentPhotoBlob=await compressImage(e.target.files[0]);$('treatmentPhotoPreview').innerHTML=treatmentPhotoBlob?`<img src="${photoURL(treatmentPhotoBlob)}" alt="Anteprima">`:'';});
async function compressImage(file){
 if(!file)return null;if(!file.type.startsWith('image/')){showToast('Seleziona un file immagine');return null;}
 try{const img=await createImageBitmap(file);const max=1500,scale=Math.min(1,max/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.82));return blob||file;}catch{return file;}
}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
$('addClientBtn').onclick=$('emptyAddBtn').onclick=()=>openClientForm();
$('searchInput').addEventListener('input',renderHome);
$('backBtn').onclick=()=>showView('homeView');
$('homeBrand').onclick=e=>{e.preventDefault();showView('homeView');};
$('navClients').onclick=()=>showView('homeView');
function openBackup(){$('backupDialog').showModal();$('navBackup').classList.add('active');}
$('backupBtn').onclick=$('navBackup').onclick=openBackup;
async function blobToData(blob){if(!blob)return null;return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});}
function dataToBlob(data){if(!data)return null;const [meta,b64]=data.split(',');const mime=(meta.match(/data:(.*?);base64/)||[])[1]||'image/jpeg';const raw=atob(b64);const arr=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i);return new Blob([arr],{type:mime});}
async function exportBackup(){
 const data=[];for(const c of clients){const item={...c,photo:await blobToData(c.photo),treatments:[]};for(const t of c.treatments||[])item.treatments.push({...t,photo:await blobToData(t.photo)});data.push(item);}
 const blob=new Blob([JSON.stringify({app:'Lash Studio',version:1,exportedAt:new Date().toISOString(),clients:data},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`lash-studio-backup-${today()}.json`;a.click();URL.revokeObjectURL(url);showToast('Backup esportato');
}
$('exportBtn').onclick=exportBackup;
$('importFile').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const payload=JSON.parse(await file.text());if(!Array.isArray(payload.clients))throw new Error('Formato non valido');if(!confirm('Il ripristino sostituirà tutte le clienti presenti. Continuare?'))return;
 const tx=db.transaction('clients','readwrite');const s=tx.objectStore('clients');s.clear();
 for(const raw of payload.clients){const c={...raw,photo:dataToBlob(raw.photo),treatments:(raw.treatments||[]).map(t=>({...t,photo:dataToBlob(t.photo)}))};s.put(c);}
 await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});
 await refresh();$('backupDialog').close();showView('homeView');showToast('Backup ripristinato');
 }catch(err){alert('Impossibile leggere il backup. Verifica di aver selezionato un file Lash Studio valido.');}finally{e.target.value='';}
});
window.addEventListener('load',async()=>{
 try{db=await openDB();await refresh();}catch(e){alert('Non riesco ad aprire l’archivio locale. Prova con Chrome aggiornato.');}
 if('serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js').catch(()=>{});}
});
