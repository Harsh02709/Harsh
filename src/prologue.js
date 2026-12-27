// Keep play() on the original tap. A new page cannot rely on receiving
// transient user activation, especially on mobile Safari.
const reduce = '(prefers-reduced-motion: reduce)'

export function bindNovel(root) {
  for (const link of root.querySelectorAll('a[href="?work=book"]')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || matchMedia(reduce).matches || navigator.connection?.saveData) return
      if (!window.HTMLDialogElement?.prototype.showModal) return
      event.preventDefault()
      showFilm(() => location.assign(link.href))
    })
  }
}

// Direct links, data saving and reduced motion lead straight to the artwork.
// Playback from the article is always an explicit choice.
export function prologue(root) {
  if (!window.HTMLDialogElement?.prototype.showModal) return
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'prologue-play'
  button.textContent = 'Play film with sound'
  button.setAttribute('aria-haspopup', 'dialog')
  const status = root.querySelector('.feedback')
  button.onclick = () => {
    status.textContent = ''
    showFilm(null, () => { status.textContent = 'The film could not load. Try again in a moment.' })
  }
  root.querySelector('.links').append(button)
}

function showFilm(enter, unavailable) {
  if (document.querySelector('dialog.prologue')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'prologue'
  dialog.setAttribute('aria-label', 'Emptyness of the Darkness · Short film')
  const film = document.createElement('video')
  film.setAttribute('aria-label', 'At sunset, a boy sits with his face turned away. His chair disappears. He falls to the floor and lies still as a curtain moves.')
  film.playsInline = true
  film.disablePictureInPicture = true
  film.muted = false
  dialog.append(film)
  document.body.append(dialog)
  const motion = matchMedia(reduce)
  let timer, finished = false, attempt = 0

  function remove() {
    clearTimeout(timer)
    window.removeEventListener('pagehide', leave)
    if (dialog.open) dialog.close()
    dialog.remove()
    document.documentElement.classList.remove('playing-prologue')
  }

  function end(navigate = true, failed = false) {
    if (finished) return
    finished = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', visibility)
    motion.removeEventListener('change', preference)
    film.ontimeupdate = film.onended = film.onerror = null
    film.pause()
    film.removeAttribute('src')
    film.load()
    if (enter && navigate) {
      // Hold the black frame until navigation to avoid flashing the work list.
      timer = setTimeout(remove, 2000)
      enter()
    } else {
      remove()
      if (failed) unavailable?.()
    }
  }

  function leave() {
    if (finished) remove()
    else end(false)
  }
  function preference() { if (motion.matches) end() }
  function watchdog() {
    clearTimeout(timer)
    if (!finished && !document.hidden) timer = setTimeout(() => end(true, true), 4500)
  }
  function play() {
    const id = ++attempt
    watchdog()
    try {
      film.play().catch(error => {
        if (finished || id !== attempt || document.hidden) return
        if (error.name === 'NotAllowedError' && !film.muted) {
          film.muted = true
          play()
        } else end(true, true)
      })
    } catch { end(true, true) }
  }
  function visibility() {
    if (document.hidden) {
      ++attempt
      clearTimeout(timer)
      film.pause()
    } else play()
  }

  film.onended = () => end()
  film.onerror = () => end(true, true)
  film.ontimeupdate = watchdog
  dialog.onclose = () => end()
  window.addEventListener('pagehide', leave)
  document.addEventListener('visibilitychange', visibility)
  motion.addEventListener('change', preference)
  try { dialog.showModal() } catch { return end(true, true) }
  document.documentElement.classList.add('playing-prologue')
  film.src = matchMedia('(orientation: portrait)').matches ? './films/still-tall.mp4' : './films/still-wide.mp4'
  play()
}
