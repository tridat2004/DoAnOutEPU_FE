import DOMPurify from 'dompurify'

export function stripHtml(html: string) {
  const div = document.createElement('div')
  div.innerHTML = DOMPurify.sanitize(html)
  return div.textContent ?? ''
}

/** Lower case without Vietnamese accents, so "tran" finds "Trần". */
export function foldText(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').toLowerCase()
}
