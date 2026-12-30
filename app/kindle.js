const el = id => document.getElementById(id)
const source = el('source')
let cards = [], drafts = [], index = 0, study
function message(text) {
  el('status').textContent = text
  window.scrollTo(0, 0)
}
function view(id) {
  for (const section of ['importer','inbox','review']) el(section).hidden = id !== section
  el('sources').setAttribute('aria-pressed', id !== 'review')
  el('library').setAttribute('aria-pressed', id === 'review')
  message('')
}
async function api(path, body) {
  const res = await fetch(path, body ? {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {})
  if (!res.ok) throw Error('Request failed. Check the server and keep imports under 2 MB.')
  const result = await res.json()
  if (result.error) throw Error(result.error)
  return result
}
function fail(error) { message(error.message) }
function field(name) { return source.elements.namedItem(name) }
function setSource(data) {
  for (const key of ['title','author','url','text']) field(key).value = data[key] || ''
}
el('example').onclick = () => setSource({title:'Island crossings · Demo',author:'Training team',
  text:'Yellow highlight | Location: 15\nBoarding closes ten minutes before departure.\n\nAqua Markierung | Stelle: 15\nBicycles need a separate ticket.'})
function renderDraft(row) {
  const article = el('draft').content.firstElementChild.cloneNode(true)
  article.querySelector('strong').textContent = [row.position,row.color,row.duplicate?'Already included':''].filter(Boolean).join(' · ')
  const check = article.querySelector('input')
  check.checked = !row.duplicate
  check.disabled = row.duplicate
  const quote = article.querySelector('blockquote')
  quote.textContent = row.text
  article.querySelector('.note').textContent = row.note
  for (const input of article.querySelectorAll('[name]')) {
    input.value = row[input.name]
    input.disabled = row.duplicate
    input.oninput = () => row[input.name] = input.value
  }
  const hide = article.querySelector('button')
  hide.disabled = row.duplicate
  let selected
  function capture() {
    const s = getSelection()
    if (!s.rangeCount || !quote.contains(s.anchorNode) || !quote.contains(s.focusNode)) return
    const range = s.getRangeAt(0)
    selected = range.startContainer === quote.firstChild ? [range.startOffset,range.endOffset] : null
  }
  quote.onpointerup = capture
  quote.ontouchend = capture
  hide.onmousedown = e => e.preventDefault()
  hide.onclick = () => {
    capture()
    const [start,end] = selected || [0,0]
    const answer = row.text.slice(start,end)
    if (!answer.trim() || answer.trim() === row.text.trim()) {
      article.querySelector('.note').textContent = 'Select part of the passage first. '+row.note
      return
    }
    row.prompt = row.text.slice(0,start)+'[…]'+row.text.slice(end)
    row.answer = answer
    article.querySelector('[name=prompt]').value = row.prompt
    article.querySelector('[name=answer]').value = answer
    article.querySelector('.note').textContent = row.note
  }
  return article
}
async function preview(data) {
  const result = await api('/preview',data)
  drafts = result.rows
  if (!drafts.length) throw Error('No highlights found.')
  const fresh = drafts.filter(r=>!r.duplicate).length
  el('summary').textContent = fresh+' new · '+(drafts.length-fresh)+' duplicates'
  el('warnings').textContent = [drafts[0].title,...result.warnings].join('\n')
  el('drafts').replaceChildren(...drafts.map(renderDraft))
  el('approve').disabled = !fresh
  view('inbox')
}
source.onsubmit = event => {
  event.preventDefault()
  preview(Object.fromEntries(new FormData(source))).catch(fail)
}
el('file').onchange = async event => {
  const file = event.target.files[0]
  if (!file) return
  try {
    const text = await file.text()
    if (/\.json$/i.test(file.name)) await preview(JSON.parse(text))
    else field('text').value = text
  } catch (error) { fail(error) }
  finally { event.target.value = '' }
}
el('sources').onclick = el('back').onclick = () => view('importer')
el('approve').onclick = async () => {
  const rows = drafts.filter((row,i)=>el('drafts').children[i].querySelector('input').checked)
  if (!rows.length) return message('Select at least one highlight.')
  el('approve').disabled = true
  try {
    const {added} = await api('/approve',{rows})
    await load()
    show(Math.max(cards.length-added,0))
    message('Saved '+added+' questions locally.')
    setSource(study.book || {})
  } catch(error) { fail(error) }
  finally { el('approve').disabled = false }
}
function link(label, url) {
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noreferrer'
  a.textContent = label+' ↗'
  const p = document.createElement('p')
  p.append(a)
  el('links').append(p)
}
function show(i) {
  if (!cards.length) return message('Approve a highlight to begin reviewing.')
  index = (i+cards.length)%cards.length
  const card = cards[index]
  view('review')
  el('count').textContent = (index+1)+' / '+cards.length+' · '+card.reviews+(card.reviews===1?" rating":" ratings")
  for (const name of ['title','author','prompt','answer','note']) el(name).textContent = card[name]
  el('solution').hidden = true
  el('reveal').hidden = false
  el('context').open = false
  el('location').textContent = 'View original highlight · '+card.position
  el('quote').textContent = card.text
  el('links').replaceChildren()
  if (card.direct) link('Open linked passage',card.direct)
  link('Open Kindle notebook or book',card.url)
  if (card.related) link('Related reading',card.related)
}
el('reveal').onclick = () => {
  el('solution').hidden = false
  el('reveal').hidden = true
}
el('library').onclick = () => show(index)
el('next').onclick = () => show(index+1)
el('prev').onclick = () => show(index-1)
for (const grade of ['Again','Hard','Good','Easy']) {
  const b = document.createElement('button')
  b.textContent = grade
  b.onclick = async () => {
    const card = cards[index]
    for (const btn of el('ratings').children) btn.disabled = true
    try {
      await api('/rate',{id:card.id,grade})
      card.reviews++
      if (cards[index]===card && !el('review').hidden) show(index+1)
    } catch (error) { fail(error) }
    finally { for (const btn of el('ratings').children) btn.disabled = false }
  }
  el('ratings').append(b)
}
async function load() {
  const state = await api('/cards')
  cards = state.cards
  study = state.study
  el('name').textContent = study.name
  el('library').textContent = 'Review · '+cards.length
}
load().then(()=>{
  setSource(study.book || {})
  if (cards.length) show(0)
  else view('importer')
}).catch(fail)
