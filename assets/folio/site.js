(() => {
  const root = document.documentElement, theme = document.getElementById('theme')
  theme.setAttribute('aria-pressed', String(root.dataset.theme==='dark'))
  theme.onclick=()=>{
    const dark = root.dataset.theme!=='dark'
    root.dataset.theme = dark ? 'dark' : 'light'
    theme.setAttribute('aria-pressed',String(dark))
    try { localStorage.setItem('folio-theme',root.dataset.theme) } catch(e){}
    document.dispatchEvent(new Event('themechange'))
  }
  // The address stays human-readable without leaving a mailto URL in the page.
  for (const link of document.querySelectorAll('[data-compose]')) {
    link.addEventListener('click', event => {
      event.preventDefault()
      const address = document.getElementById('contact').textContent.trim().replace(' [at] ', '@')
      const subject = link.dataset.subject
      location.href = 'mailto:' + address + (subject ? '?subject=' + encodeURIComponent(subject) : '')
    })
  }
  const search = document.querySelector('#find')
  if(!search)return
  const buttons = [...document.querySelectorAll('[data-filter]')]
  const list = document.querySelector('.publication-list')
  const groups = [...list.querySelectorAll('.pub-group')].map(group => ({
    group,
    papers: [...group.querySelectorAll('.pub-card')].map(card => ({
      card,
      tags: [...card.querySelectorAll('[data-topic]')],
      text: [...card.querySelectorAll('.pub-card__title, .pub-card__authors, .pub-card__venue, .pub-card__status')]
        .map(el => el.textContent).join(' ').toLowerCase()
    }))
  }))
  const empty = document.querySelector('#empty')
  const language = document.querySelector('.language')
  const requested = new URLSearchParams(location.search).get('topics')?.split(',') || []
  const selected = new Set(buttons.map(b => b.dataset.filter).filter(id => id && requested.includes(id)))

  // Keep topic links shareable in either language. Search text stays local.
  function withTopics(href){
    const url = new URL(href)
    if (selected.size) url.searchParams.set('topics', [...selected].join(','))
    else url.searchParams.delete('topics')
    return url.href
  }

  function filter(){
    const query = search.value.trim().toLowerCase()
    const required = [...selected]
    let count = 0
    for(const {group, papers} of groups){
      let n=0
      for(const {card, tags, text} of papers){
        const matches = required.every(id => tags.some(tag => tag.dataset.topic === id))
        card.hidden = !matches || !text.includes(query)
        if(!card.hidden)n++
      }
      group.querySelector('.pub-group__count').textContent=n
      group.hidden=!n
      count+=n
    }
    empty.hidden=!!count
    list.hidden=!count
    document.querySelector('#result-count').textContent=count
  }

  function updateTopics(){
    for(const button of buttons){
      const id = button.dataset.filter
      button.setAttribute('aria-pressed', String(id ? selected.has(id) : !selected.size))
    }
    for(const tag of list.querySelectorAll('[data-topic]')){
      tag.classList.toggle('matched', selected.has(tag.dataset.topic))
    }
    const url = withTopics(location.href)
    if (url !== location.href) history.replaceState(history.state, '', url)
    language.href = withTopics(language.href)
    filter()
  }
  for(const button of buttons)button.onclick=()=>{
    const id = button.dataset.filter
    if(!id) selected.clear()
    else if(selected.has(id)) selected.delete(id)
    else selected.add(id)
    updateTopics()
  }
  search.oninput=filter
  // Back navigation can restore the search field after the script runs.
  window.addEventListener('pageshow', filter)
  document.querySelector('#clear').onclick=()=>{search.value='';buttons[0].click();search.focus()}
  updateTopics()
})()
