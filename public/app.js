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
const reset = form.querySelector('.reset')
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

function updateReview() {
  const scores = []
  for (const group of criteria.children) {
    const choice = group.querySelector('input:checked')
    group.querySelector('.criterion-value').textContent = choice ? choice.value + '/10' : '—'
    if (choice) scores.push(Number(choice.value))
  }

  const count = scores.length
  const title = film.value.trim()
  if (ticketFilm.textContent !== title) ticketFilm.textContent = title
  ticketFilm.hidden = !title
  reset.disabled = !count && !film.value
  progress.value = count
  progressLabel.textContent = count + ' de ' + categories.length + ' critérios avaliados'

  const score = count ? formatScore.format(scores.reduce((sum, value) => sum + value, 0) / count) : '—'
  const status = !count ? 'Escolha uma nota para começar.' :
    count < categories.length ? 'Média dos critérios preenchidos.' : 'Avaliação completa.'
  if (average.textContent !== score) average.textContent = score
  if (message.textContent !== status) message.textContent = status
}

form.addEventListener('input', updateReview)
form.addEventListener('submit', event => event.preventDefault())
reset.addEventListener('click', () => {
  form.reset()
  film.focus()
  updateReview()
})
window.addEventListener('pageshow', updateReview)
updateReview()
