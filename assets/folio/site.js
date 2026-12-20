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
  const topics = document.querySelectorAll('[data-filter]')
  const groups = document.querySelectorAll('.pub-group')
  const empty = document.querySelector('#empty')
  function filter(){
    const type = document.querySelector('[data-filter][aria-pressed="true"]').dataset.filter
    const query = search.value.trim().toLowerCase()
    let count = 0
    for(const group of groups){
      let n=0
      for(const paper of group.querySelectorAll('.pub-card')){
        paper.hidden = !!((type && paper.dataset.type!==type) || !paper.textContent.toLowerCase().includes(query))
        if(!paper.hidden)n++
      }
      group.querySelector('.pub-group__count').textContent=n
      group.hidden=!n
      count+=n
    }
    empty.hidden=!!count
    document.querySelector('#result-count').textContent=count
  }
  for(const b of topics)b.onclick=()=>{
    for(const t of topics)t.setAttribute('aria-pressed',String(t===b))
    filter()
  }
  search.oninput=filter
  document.querySelector('#clear').onclick=()=>{search.value='';topics[0].click();search.focus()}
  filter()
})()
