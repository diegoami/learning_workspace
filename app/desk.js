const el = id => document.getElementById(id)
const form = document.querySelector('form')
const statusLine = document.querySelector('[role=status]')
const dateKey = d => new Date(+d - d.getTimezoneOffset()*60000).toISOString().slice(0,10)
let session
async function load(id) {
  session = await (await fetch('/session')).json()
  el('mode').textContent = session.mode
  el('pick').replaceChildren()
  for (const lesson of session.lessons) {
    const last = session.history.find(row => row.id === lesson.id)
    const suffix = last ? (last.due <= dateKey(new Date()) ? ' · Due' : ' · '+last.due) : ' · New'
    el('pick').add(new Option(lesson.title + suffix,lesson.id))
  }
  if (id) el('pick').value = id
  show()
}
function show() {
  const lesson = session.lessons.find(item => item.id === el('pick').value)
  for (const field of ['title','topic','source','passage','recall','task','answer'])
    el(field).textContent = lesson[field]
  form.reset()
  form.hidden = el('review').hidden = true
  el('read').hidden = el('reveal').hidden = false
  statusLine.textContent = ''
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate()+1)
  form.elements.due.value = dateKey(tomorrow)
  el('history').replaceChildren()
  for (const row of session.history.filter(row => row.id === lesson.id)) {
    const record = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = new Date(row.saved).toLocaleDateString()+' · '+row.result+' · Review '+row.due
    record.append(summary, document.createTextNode(row.recall+'\n\n'+row.evidence))
    el('history').append(record)
  }
}
el('pick').onchange = show
el('start').onclick = () => {
  el('read').hidden = true
  form.hidden = false
  form.elements.recall.focus()
}
el('reveal').onclick = () => {
  for (const input of form.querySelectorAll('textarea')) {
    if (!input.value.trim()) { input.focus(); return }
  }
  el('review').hidden = false
  el('reveal').hidden = true
  el('review').scrollIntoView()
}
form.onsubmit = async event => {
  event.preventDefault()
  const id = el('pick').value
  el('save').disabled = el('pick').disabled = true
  try {
    const result = await fetch('/attempt',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,...Object.fromEntries(new FormData(form))})})
    if (!result.ok) throw Error()
    await load(id)
    statusLine.textContent = 'Attempt saved. Open the record below to review it.'
  } catch { statusLine.textContent = 'Could not confirm save. Check the records before retrying.' }
  finally { el('save').disabled = el('pick').disabled = false }
}
load().catch(() => { statusLine.textContent = 'Could not load lessons. Check the local server.' })
