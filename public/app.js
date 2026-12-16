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
const filmPicker = document.querySelector('#film-picker')
const filmOptionsStatus = document.querySelector('#film-options-status')
let filmTitles = new Map()
let loadingFilms = false
const reviewer = document.querySelector('#reviewer')
const reset = form.querySelector('.reset')
const saveStatus = document.querySelector('#save-status')
const saveButton = form.querySelector('button[type="submit"]')
const account = document.querySelector('#account')
const accountDetails = document.querySelector('#account-details')
const accountForm = document.querySelector('#account-form')
const accountSession = document.querySelector('#account-session')
const accountStatus = document.querySelector('#account-status')
const accountEmail = document.querySelector('#account-email')
const accountPassword = document.querySelector('#account-password')
const signOut = document.querySelector('#sign-out')
const calculatorView = document.querySelector('#calculator-view')
const ratingsView = document.querySelector('#ratings-view')
const ratingsList = document.querySelector('#saved-ratings')
const navigation = document.querySelector('.sidebar')
const storagePrefix = 'rotten-australiano:rating:'
const storeReady = import('./ratings-store.js').catch(() => null)
let currentUser = null
let ratingsRequest
let saving = false
let ownRatings = new Set()
const ratingsStatus = document.querySelector('#ratings-status')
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

async function submitReview(event) {
  event.preventDefault()
  if (saving) return

  const title = filmTitles.get(normalizeLabel(film.value)) ?? film.value.trim()
  const name = reviewer.value.trim()
  const scores = collectScores()
  if (!title || !name) {
    saveStatus.textContent = 'Preencha o título do filme e o nome de exibição.'
    const missingField = !title ? film : reviewer
    missingField.focus()
    return
  }
  if (!scores.some(score => score !== null)) {
    saveStatus.textContent = 'Dê pelo menos uma nota para publicar a avaliação.'
    criteria.querySelector('input').focus()
    return
  }
  saving = true
  saveButton.disabled = true
  try {
    const store = await storeReady
    if (!store) {
      saveStatus.textContent = 'Não foi possível conectar ao histórico. Tente recarregar a página.'
      return
    }
    if (!currentUser) {
      saveStatus.textContent = 'Entre com uma conta para publicar sua avaliação.'
      accountDetails.open = true
      accountEmail.focus()
      return
    }
    await store.saveRating(title, name, scores)
    refreshFilms()
    saveStatus.textContent = 'Avaliação publicada em Notas por filme.'
    if (!ratingsView.hidden) renderRatings()
  } catch {
    saveStatus.textContent = 'Não foi possível publicar. Tente novamente.'
  } finally {
    saving = false
    saveButton.disabled = false
  }
}

function showAccount(user) {
  const changed = currentUser?.id !== user?.id
  currentUser = user
  if (changed && !ratingsView.hidden) setTimeout(renderRatings, 0)
  accountDetails.hidden = Boolean(user)
  accountSession.hidden = !user
  if (user) accountForm.reset()
}

async function setupAccount() {
  const store = await storeReady
  account.hidden = false
  if (!store) {
    accountDetails.hidden = true
    accountStatus.textContent = 'O serviço de contas está indisponível. Recarregue a página para tentar novamente.'
    return
  }
  store.auth.onAuthStateChange((_event, session) => showAccount(session?.user ?? null))
  accountForm.addEventListener('submit', async event => {
    event.preventDefault()
    const creating = event.submitter?.value === 'signup'
    if (creating && accountPassword.value.length < 6) {
      accountStatus.textContent = 'Use uma senha com pelo menos 6 caracteres.'
      accountPassword.focus()
      return
    }
    const credentials = { email: accountEmail.value.trim(), password: accountPassword.value }
    const buttons = accountForm.querySelectorAll('button')
    for (const button of buttons) button.disabled = true
    accountStatus.textContent = creating ? 'Criando conta…' : 'Entrando…'
    try {
      const { data, error } = creating
        ? await store.auth.signUp({
          ...credentials,
          options: { emailRedirectTo: location.origin + location.pathname },
        })
        : await store.auth.signInWithPassword(credentials)

      if (error) {
        accountStatus.textContent = authError(error)
      } else if (creating && data.user?.identities?.length === 0) {
        accountStatus.textContent = 'Este e-mail pode já ter uma conta. Entre com a senha usada no Amigo Secreto. Cadastrar novamente não altera a senha.'
      } else if (creating && !data.session) {
        accountStatus.textContent = 'Confira seu e-mail, confirme o cadastro e volte a esta página para entrar.'
      } else {
        accountStatus.textContent = ''
      }
    } catch {
      accountStatus.textContent = 'Não foi possível conectar. Tente novamente.'
    } finally {
      for (const button of buttons) button.disabled = false
    }
  })
  signOut.addEventListener('click', async () => {
    signOut.disabled = true
    try {
      const { error } = await store.auth.signOut({ scope: 'local' })
      if (error) throw error
      accountStatus.textContent = 'Você saiu da conta.'
    } catch {
      accountStatus.textContent = 'Não foi possível sair. Tente novamente.'
    } finally {
      signOut.disabled = false
    }
  })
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

async function renderRatings() {
  ratingsRequest?.abort()
  const request = new AbortController()
  ratingsRequest = request
  ratingsList.replaceChildren()
  ratingsList.setAttribute('aria-busy', 'true')
  showRatingsMessage('Carregando avaliações…')
  try {
    const store = await storeReady
    if (!store) throw new Error('Serviço de notas indisponível')
    const [ratings, owned] = await Promise.all([
      store.loadRatings(request.signal),
      currentUser ? store.ownRatingIds(request.signal) : Promise.resolve(new Set()),
    ])
    if (request.signal.aborted) return
    ownRatings = owned
    ratingsList.replaceChildren()
    if (ratings.length) appendFilms(ratings, ratingsList)
    else showRatingsMessage('Ainda não há avaliações publicadas.', true)
  } catch {
    if (request.signal.aborted) return
    ratingsList.replaceChildren()
    showRatingsMessage('Não foi possível carregar o histórico público.')
  } finally {
    if (!request.signal.aborted) {
      ratingsList.removeAttribute('aria-busy')
      appendLocalRatings()
    }
  }
}

function appendLocalRatings() {
  let localRatings
  try {
    localRatings = readRatings()
  } catch {
    return
  }
  if (!localRatings.length) return

  const localHistory = document.createElement('details')
  localHistory.className = 'local-ratings'
  const label = document.createElement('summary')
  label.textContent = 'Avaliações antigas deste navegador'
  const note = document.createElement('p')
  note.textContent = 'Para compartilhar uma avaliação antiga, publique suas notas na aba Avaliar filme.'
  localHistory.append(label, note)
  appendFilms(localRatings.map(rating => ({
    title: rating.title,
    name: rating.name,
    average: mean(rating.scores),
  })), localHistory)
  ratingsList.append(localHistory)
}

function appendFilms(ratings, target) {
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
      score.textContent = formatScore.format(review.average) + ' / 10'
      row.append(name, score)
      if (review.id && ownRatings.has(review.id) && currentUser) {
        const remove = document.createElement('button')
        remove.type = 'button'
        remove.className = 'secondary delete-rating'
        remove.textContent = 'Excluir'
        remove.setAttribute('aria-label', 'Excluir minha avaliação de ' + review.title)
        remove.addEventListener('click', async () => {
          if (!window.confirm('Excluir sua avaliação de “' + review.title + '”?')) return
          remove.disabled = true
          try {
            const store = await storeReady
            await store.deleteRating(review.id)
            ratingsStatus.textContent = 'Avaliação excluída.'
            await renderRatings()
            await refreshFilms()
          } catch {
            ratingsStatus.textContent = 'Não foi possível excluir. Tente novamente.'
            remove.disabled = false
          }
        })
        row.append(remove)
      }
      list.append(row)
    }
    card.append(heading, list)
    target.append(card)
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
  else ratingsRequest?.abort()
}

form.addEventListener('input', () => {
  saveStatus.textContent = ''
  updateReview()
})
form.addEventListener('submit', submitReview)
reset.addEventListener('click', () => {
  form.reset()
  film.hidden = false
  film.readOnly = false
  film.focus()
  saveStatus.textContent = ''
  updateReview()
})
window.addEventListener('hashchange', () => {
  showView()
  window.scrollTo(0, 0)
})
window.addEventListener('pageshow', event => {
  updateReview()
  if (event.persisted) showView()
})
updateReview()
showView()
setupAccount()

async function refreshFilms() {
  if (loadingFilms) return
  loadingFilms = true
  try {
    const store = await storeReady
    if (!store) throw new Error('Serviço indisponível')
    const ratings = await store.loadRatings(new AbortController().signal)
    const titles = new Map()
    for (const rating of ratings) {
      const key = normalizeLabel(rating.title)
      if (!titles.has(key)) titles.set(key, rating.title)
    }
    const selected = filmPicker.value
    filmPicker.replaceChildren(new Option('Cadastrar um novo filme', ''))
    for (const title of [...titles.values()].sort(sortNames.compare)) {
      filmPicker.add(new Option(title, title))
    }
    filmTitles = titles
    filmPicker.value = selected
    filmOptionsStatus.textContent = titles.size
      ? 'Escolha um filme da lista ou cadastre um novo.'
      : 'O primeiro filme aparecerá aqui após uma avaliação ser publicada.'
  } catch {
    filmOptionsStatus.textContent = 'Não foi possível carregar os filmes. Abra a lista para tentar novamente.'
  } finally {
    loadingFilms = false
  }
}

filmPicker.addEventListener('change', () => {
  film.value = filmPicker.value
  film.hidden = Boolean(filmPicker.value)
  film.readOnly = Boolean(filmPicker.value)
  saveStatus.textContent = ''
  updateReview()
  if (!filmPicker.value) film.focus()
})
filmPicker.addEventListener('focus', refreshFilms)
window.addEventListener('focus', refreshFilms)
refreshFilms()

function authError(error) {
  const messages = {
    invalid_credentials: 'E-mail ou senha incorretos. Se você já tem conta no Amigo Secreto, use a senha dessa conta.',
    email_not_confirmed: 'Confirme o e-mail de cadastro antes de entrar.',
    weak_password: 'Escolha uma senha mais forte, com pelo menos 6 caracteres.',
    over_email_send_rate_limit: 'O limite de envio de e-mails foi atingido. Tente novamente mais tarde.',
    email_address_not_authorized: 'O envio de e-mails ainda precisa ser configurado pelo responsável pelo site.',
    email_address_invalid: 'Confira o endereço de e-mail.',
    signup_disabled: 'A criação de contas está desativada neste projeto.',
    user_already_exists: 'Esta conta já existe. Entre com sua senha.',
    same_password: 'Use uma senha diferente da anterior.',
  }
  return messages[error.code] ?? 'Não foi possível continuar. Tente novamente. (' + (error.code ?? 'erro de conexão') + ')'
}
