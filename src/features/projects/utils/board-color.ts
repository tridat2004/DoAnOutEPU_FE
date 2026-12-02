export const boardColors = ['#7047eb', '#2ca580', '#2d85e9', '#ec6513', '#db2d6a', '#475569']

export function getBoardColor(projectId: string) {
  try {
    const saved = localStorage.getItem(`board-color:${projectId}`)
    if (saved && boardColors.includes(saved)) return saved
  } catch { /* Use the default when browser storage is unavailable. */ }
  const hash = Array.from(projectId).reduce((value, character) => value + character.charCodeAt(0), 0)
  return boardColors[hash % boardColors.length]
}

export function saveBoardColor(projectId: string, color: string) {
  try { localStorage.setItem(`board-color:${projectId}`, color) } catch { /* Appearance is optional. */ }
}
