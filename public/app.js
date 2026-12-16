const categories = [
  ['roteiro', 'Roteiro'],
  ['direcao', 'Direção'],
  ['atuacao', 'Atuação'],
  ['fotografia', 'Fotografia'],
  ['trilha-sonora', 'Trilha sonora'],
  ['impacto', 'Impacto geral'],
]

const form = document.querySelector('#review')
const criteria = document.querySelector('#criteria')
const film = document.querySelector('#film')
const reviewer = document.querySelector('#reviewer')
const reset = form.querySelector('.reset')
const saveStatus = document.querySelector('#save-status')
const calculatorView = document.querySelector('#calculator-view')
const ratingsView = document.querySelector('#ratings-view')
const ratingsList = document.querySelector('#saved-ratings')
const navigation = document.querySelector('.sidebar')
const storagePrefix = 'rotten-australiano:rating:'
const sortNames = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })
const average = document.querySelector('#average')
const ticketFilm = document.querySelector('#ticket-film')
const message = document.querySelector('#ticket-message')
const progress = document.querySelector('#progress')
const progressLabel = document.querySelector('#progress-label')
const formatScore = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

for (const [id, name] of categories) {
  const group = document.createElement('div')
  group.className = 'criterion'
  group.setAttribute('role', 'radiogroup')
  group.setAttribute('aria-labelledby', id + '-title')

  const choices = Array.from({ length: 11 }, (_, score) =>
    `<label class="choice"><input type="radio" name="${id}" value="${score}" aria-label="${score} de 10"><span aria-hidden="true">${score}</span></label>`
  ).join('')

  group.innerHTML = `
    <div class="criterion-title">
      <label id="${id}-title">${name}</label>
      <span class="criterion-value" aria-hidden="true">—</span>
    </div>
    <div class="choices">${choices}</div>
  `
  criteria.append(group)
}

function collectScores() {
  const scores = []
  for (const group of criteria.children) {
    const choice = group.querySelector('input:checked')
    scores.push(choice ? Number(choice.value) : null)
  }

  return scores
}

function mean(scores) {
  return scores.reduce((sum, value) => sum + value, 0) / scores.length
}

function updateReview() {
  const scores = collectScores()
  for (const [index, group] of Array.from(criteria.children).entries()) {
    const score = scores[index]
    group.querySelector('.criterion-value').textContent = score === null ? '—' : score + '/10'
  }
  const enteredScores = scores.filter(score => score !== null)
  const count = enteredScores.length
  const title = film.value.trim()
  if (ticketFilm.textContent !== title) ticketFilm.textContent = title
  ticketFilm.hidden = !title
  reset.disabled = !count && !film.value && !reviewer.value
  progress.value = count
  progressLabel.textContent = count + ' de ' + categories.length + ' critérios avaliados'

  const score = count ? formatScore.format(mean(enteredScores)) : '—'
  const status = !count ? 'Escolha uma nota para começar.' :
    count < categories.length ? 'Média dos critérios preenchidos.' : 'Avaliação completa.'
  if (average.textContent !== score) average.textContent = score
  if (message.textContent !== status) message.textContent = status
}

function normalizeLabel(label) {
  return label.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('pt-BR')
}

function submitReview(event) {
  event.preventDefault()
  const title = film.value.trim()
  const name = reviewer.value.trim()
  const scores = collectScores().filter(score => score !== null)

  if (!title || !name) {
    saveStatus.textContent = 'Preencha o título do filme e o nome da pessoa.'
    const missingField = !title ? film : reviewer
    missingField.focus()
    return
  }
  if (!scores.length) {
    saveStatus.textContent = 'Dê pelo menos uma nota para salvar a avaliação.'
    criteria.querySelector('input').focus()
    return
  }

  const key = storagePrefix + JSON.stringify([normalizeLabel(title), normalizeLabel(name)])
  try {
    const existing = localStorage.getItem(key) !== null
    localStorage.setItem(key, JSON.stringify({ title, name, scores }))
    saveStatus.textContent = existing ? 'Avaliação atualizada neste navegador.' : 'Avaliação salva neste navegador.'
  } catch {
    saveStatus.textContent = 'Não foi possível salvar a avaliação neste navegador.'
  }
}

function readRatings() {
  const ratings = []
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index)
    if (!key?.startsWith(storagePrefix)) continue
    try {
      const rating = JSON.parse(localStorage.getItem(key))
      if (typeof rating?.title === 'string' && typeof rating.name === 'string' &&
          Array.isArray(rating.scores) && rating.scores.length &&
          rating.scores.every(score => Number.isInteger(score) && score >= 0 && score <= 10)) {
        ratings.push(rating)
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
  }
  return ratings
}

function renderRatings() {
  ratingsList.replaceChildren()
  let ratings
  try {
    ratings = readRatings()
  } catch {
    showRatingsMessage('Não foi possível acessar as avaliações salvas neste navegador.')
    return
  }

  if (!ratings.length) {
    showRatingsMessage('As avaliações aparecem aqui assim que forem salvas.', true)
    return
  }

  const films = new Map()
  for (const rating of ratings.sort((a, b) => sortNames.compare(a.title, b.title))) {
    const title = normalizeLabel(rating.title)
    if (!films.has(title)) films.set(title, [])
    films.get(title).push(rating)
  }

  for (const reviews of films.values()) {
    const card = document.createElement('article')
    card.className = 'film-card'
    const heading = document.createElement('h2')
    heading.textContent = reviews[0].title
    const list = document.createElement('ul')
    for (const review of reviews.sort((a, b) => sortNames.compare(a.name, b.name))) {
      const row = document.createElement('li')
      const name = document.createElement('span')
      const score = document.createElement('strong')
      name.textContent = review.name
      score.textContent = formatScore.format(mean(review.scores)) + ' / 10'
      row.append(name, score)
      list.append(row)
    }
    card.append(heading, list)
    ratingsList.append(card)
  }
}

function showRatingsMessage(text, showLink = false) {
  const message = document.createElement('p')
  message.textContent = text
  const card = document.createElement('div')
  card.className = 'film-card ratings-empty'
  card.append(message)
  if (showLink) {
    const link = document.createElement('a')
    link.href = '#avaliar'
    link.textContent = 'Avaliar um filme'
    card.append(link)
  }
  ratingsList.append(card)
}

function showView() {
  const showRatings = location.hash === '#notas-por-filme'
  ratingsView.hidden = !showRatings
  calculatorView.hidden = showRatings
  const current = showRatings ? '#notas-por-filme' : '#avaliar'
  for (const link of navigation.querySelectorAll('a')) {
    if (link.hash === current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  if (showRatings) renderRatings()
}

form.addEventListener('input', () => {
  saveStatus.textContent = ''
  updateReview()
})
form.addEventListener('submit', submitReview)
reset.addEventListener('click', () => {
  form.reset()
  film.focus()
  saveStatus.textContent = ''
  updateReview()
})
window.addEventListener('hashchange', () => {
  showView()
  window.scrollTo(0, 0)
})
window.addEventListener('storage', event => {
  if (!ratingsView.hidden && (event.key === null || event.key.startsWith(storagePrefix))) renderRatings()
})
window.addEventListener('pageshow', () => {
  updateReview()
  showView()
})
updateReview()
showView()
