const STORAGE_KEY = 'daily_tracker_activities_v1'
const TEMPLATE_KEY = 'daily_tracker_templates_v1'
let activities = []
let templates = []

// PWA install prompt
let deferredPrompt = null
const installBtn = document.getElementById('installBtn')
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e; installBtn.hidden = false
})
installBtn.addEventListener('click', async ()=>{
  if(!deferredPrompt) return
  deferredPrompt.prompt()
  const choice = await deferredPrompt.userChoice
  deferredPrompt = null
  installBtn.hidden = true
})

// Utilities
const $ = (id)=>document.getElementById(id)
const nowLocalDatetime = ()=>{
  const d = new Date();
  d.setSeconds(0,0)
  return d.toISOString().slice(0,16)
}
const fmtWhen = (iso)=>{
  const d = new Date(iso)
  return d.toLocaleString()
}
const msToHuman = (ms)=>{
  if(ms==null) return '-'
  const mins = Math.round(ms/60000)
  if(mins < 60) return `${mins} menit`
  const hrs = Math.floor(mins/60)
  const rmins = mins % 60
  return rmins? `${hrs} jam ${rmins} m` : `${hrs} jam`
}

// Storage
function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY)
    activities = raw? JSON.parse(raw) : []
    const tRaw = localStorage.getItem(TEMPLATE_KEY)
    templates = tRaw? JSON.parse(tRaw) : []
  }catch(e){activities=[];templates=[]}
}
function save(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activities))
}
function saveTemplates(){
  localStorage.setItem(TEMPLATE_KEY, JSON.stringify(templates))
}

function recomputeDurations(){
  activities.sort((a,b)=>new Date(a.when) - new Date(b.when))
  for(let i=0;i<activities.length;i++){
    const cur = activities[i]
    const next = activities[i+1]
    cur.durationToNext = next? (new Date(next.when) - new Date(cur.when)) : null
  }
}

// Render
function render(){
  recomputeDurations()
  save()
  const list = $('activitiesList')
  list.innerHTML = ''
  const tpl = document.getElementById('itemTpl')
  activities.slice().reverse().forEach(act=>{
    const node = tpl.content.cloneNode(true)
    node.querySelector('.title').textContent = act.title
    node.querySelector('.when').textContent = fmtWhen(act.when)
    node.querySelector('.note').textContent = act.note || ''
    node.querySelector('.duration').textContent = act.durationToNext==null? '-' : msToHuman(act.durationToNext)

    const li = node.querySelector('li')
    const editBtn = li.querySelector('.edit')
    const delBtn = li.querySelector('.delete')

    editBtn.addEventListener('click', ()=>{ openEdit(act.id) })
    delBtn.addEventListener('click', ()=>{ removeActivity(act.id) })
    list.appendChild(li)
  })
}

function renderTemplates(){
  const select = $('templateSelect')
  const list = $('templateList')
  select.innerHTML = '<option value="">-- Ketik Manual atau Pilih Template --</option>'
  list.innerHTML = ''
  templates.forEach(t=>{
    const opt = document.createElement('option')
    opt.value = t.id
    opt.textContent = t.title
    select.appendChild(opt)
    
    const li = document.createElement('li')
    li.className = 'template-item'
    li.innerHTML = `<div class="name">${t.title}</div><div class="actions"><button type="button" class="delete-tmpl">Hapus</button></div>`
    li.querySelector('.delete-tmpl').addEventListener('click', ()=>{ removeTemplate(t.id) })
    list.appendChild(li)
  })
}

// CRUD
function addActivity(data){
  activities.push({id: Date.now().toString(), title: data.title, when: data.when, note: data.note || ''})
  render()
}
function removeActivity(id){
  activities = activities.filter(a=>a.id !== id)
  render()
}
function openEdit(id){
  const act = activities.find(a=>a.id===id)
  if(!act) return
  $('title').value = act.title
  $('when').value = act.when.slice(0,16)
  $('note').value = act.note
  $('addBtn').textContent = 'Simpan Perubahan'
  $('activityForm').dataset.editId = id
}
function applyEdit(id, data){
  const idx = activities.findIndex(a=>a.id===id)
  if(idx===-1) return
  activities[idx].title = data.title
  activities[idx].when = data.when
  activities[idx].note = data.note
  render()
}

// Template CRUD
function addTemplate(title){
  templates.push({id: Date.now().toString(), title: title})
  saveTemplates()
  renderTemplates()
}
function removeTemplate(id){
  templates = templates.filter(t=>t.id !== id)
  saveTemplates()
  renderTemplates()
}
function getTemplate(id){
  return templates.find(t=>t.id === id)
}

// Events
document.addEventListener('DOMContentLoaded', ()=>{
  load()
  $('when').value = nowLocalDatetime()
  render()
  renderTemplates()

  $('activityForm').addEventListener('submit', (e)=>{
    e.preventDefault()
    const title = $('title').value.trim()
    const when = $('when').value
    const note = $('note').value.trim()
    if(!title || !when) return
    const editId = $('activityForm').dataset.editId
    if(editId){
      applyEdit(editId, {title,when,note})
      delete $('activityForm').dataset.editId
      $('addBtn').textContent = 'Tambah Aktivitas'
    }else{
      addActivity({title,when,note})
    }
    $('activityForm').reset()
    $('when').value = nowLocalDatetime()
  })

  $('saveTemplateBtn').addEventListener('click', ()=>{
    const title = $('title').value.trim()
    if(!title){ alert('Isikan judul dulu'); return }
    const exists = templates.find(t=>t.title.toLowerCase() === title.toLowerCase())
    if(exists){ alert('Template sudah ada'); return }
    addTemplate(title)
    alert(`Template "${title}" berhasil disimpan`)
  })

  $('useTemplateBtn').addEventListener('click', ()=>{
    const tmplId = $('templateSelect').value
    if(!tmplId) return
    const tmpl = getTemplate(tmplId)
    if(tmpl) $('title').value = tmpl.title
  })

  $('clearBtn').addEventListener('click', ()=>{
    if(confirm('Hapus semua aktivitas?')){ activities = []; render() }
  })

  // register service worker
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').catch(()=>{})
  }
})
