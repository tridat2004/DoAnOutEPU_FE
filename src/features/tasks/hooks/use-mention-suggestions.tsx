import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { MentionNodeAttrs } from '@tiptap/extension-mention'
import type { SuggestionOptions, SuggestionProps } from '@tiptap/suggestion'
import { foldText } from '../comment-html'

export type MentionMember = { id: string; fullName: string; email: string }

type Popup = { props: SuggestionProps<MentionMember, MentionNodeAttrs>; index: number }

const MAX_SHOWN = 6
const LIST_WIDTH = 280
const LIST_HEIGHT = 300

/** The @ list for the comment editor: `suggestion` goes into the Mention extension, `list` is rendered next to the editor. */
export function useMentionSuggestions(members: MentionMember[]) {
  const [popup, setPopup] = useState<Popup | null>(null)
  const [, reposition] = useState(0)
  // The editor keeps the callbacks from its first render, so they read the latest values from refs.
  const membersRef = useRef(members)
  const popupRef = useRef<Popup | null>(null)
  useEffect(() => { membersRef.current = members }, [members])

  const isOpen = !!popup?.props.items.length
  useEffect(() => {
    if (!isOpen) return
    const move = () => reposition(n => n + 1)
    window.addEventListener('scroll', move, true)
    window.addEventListener('resize', move)
    return () => { window.removeEventListener('scroll', move, true); window.removeEventListener('resize', move) }
  }, [isOpen])

  const [suggestion] = useState<Omit<SuggestionOptions<MentionMember, MentionNodeAttrs>, 'editor'>>(() => {
    const show = (next: Popup | null) => { popupRef.current = next; setPopup(next) }
    return {
      allowSpaces: true, // full names have spaces
      items: ({ query }) => {
        const words = foldText(query).split(/\s+/).filter(Boolean)
        return membersRef.current.filter(m => {
          const text = foldText(`${m.fullName} ${m.email}`)
          return words.every(word => text.includes(word))
        }).slice(0, MAX_SHOWN)
      },
      render: () => ({
        onStart: props => show({ props, index: 0 }),
        onUpdate: props => show({ props, index: 0 }),
        onExit: () => show(null),
        onKeyDown: ({ event }) => {
          const current = popupRef.current
          const items = current?.props.items ?? []
          if (!current || !items.length) return false
          if (event.key === 'Escape') {
            event.stopPropagation() // close the list, not the task dialog around the editor
            show(null)
            return true
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            show({ ...current, index: (current.index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length })
            return true
          }
          if (event.key === 'Enter' || event.key === 'Tab') {
            const member = items[current.index]
            current.props.command({ id: member.id, label: member.fullName })
            return true
          }
          return false
        },
      }),
    }
  })

  const rect = isOpen ? popup.props.clientRect?.() : null
  const list = isOpen && rect ? createPortal(
    <ul role="listbox" aria-label="People to mention" className="fixed z-[120] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl"
      style={{
        width: LIST_WIDTH,
        left: Math.max(8, Math.min(rect.left, window.innerWidth - LIST_WIDTH - 8)),
        ...(rect.bottom + LIST_HEIGHT > window.innerHeight ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
      }}>
      {popup.props.items.map((member, index) => (
        <li key={member.id} role="option" aria-selected={index === popup.index}
          // mousedown, not click: the editor must not lose focus first
          onMouseDown={event => { event.preventDefault(); popup.props.command({ id: member.id, label: member.fullName }) }}
          className={`cursor-pointer px-3 py-1.5 ${index === popup.index ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
          <span className="block truncate text-sm font-medium text-slate-800">{member.fullName}</span>
          <span className="block truncate text-xs text-slate-500">{member.email}</span>
        </li>
      ))}
    </ul>, document.body) : null

  return { suggestion, list }
}
