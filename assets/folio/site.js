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
      topics: card.dataset.topics.split(' '),
      text: [...card.querySelectorAll('.pub-card__title, .pub-card__authors, .pub-card__venue, .pub-card__status')]
        .map(el => el.textContent).join(' ').toLowerCase()
    }))
  }))
  const empty = document.querySelector('#empty')
  const language = document.querySelector('.language')
  let selected = ''

  // Keep topic links shareable in either language. Search text stays local.
  function withTopic(href){
    const url = new URL(href)
    if (selected) url.searchParams.set('topics', selected)
    else url.searchParams.delete('topics')
    return url.href
  }

  function filter(){
    const query = search.value.trim().toLowerCase()
    let count = 0
    for(const {group, papers} of groups){
      let n=0
      for(const {card, topics, text} of papers){
        const matches = !selected || topics.includes(selected)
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

  function selectTopic(topic){
    selected = topic
    for(const button of buttons){
      button.setAttribute('aria-pressed', String(button.dataset.filter === selected))
    }
    const url = withTopic(location.href)
    if (url !== location.href) history.replaceState(history.state, '', url)
    language.href = withTopic(language.href)
    filter()
  }
  for(const button of buttons)button.onclick=()=>selectTopic(button.dataset.filter)
  search.oninput=filter
  // Back navigation can restore the search field after the script runs.
  window.addEventListener('pageshow', filter)
  document.querySelector('#clear').onclick=()=>{search.value='';selectTopic('');search.focus()}
  // Older links can contain a list. Open only the first recognized topic.
  const requested = new URLSearchParams(location.search).get('topics')?.split(',') || []
  selectTopic(requested.find(id => id && buttons.some(b => b.dataset.filter === id)) || '')
})()
