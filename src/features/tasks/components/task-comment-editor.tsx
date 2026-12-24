import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import Mention from '@tiptap/extension-mention'
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Link as LinkIcon,
  Paperclip,
  Code,
  Quote,
} from 'lucide-react'
import { useMentionSuggestions, type MentionMember } from '../hooks/use-mention-suggestions'

type Props = {
  value?: string
  onChange: (html: string) => void
  onAttachClick?: () => void
  /** People who can be mentioned with @. */
  members: MentionMember[]
}

export function TaskCommentEditor({
  value = '',
  onChange,
  onAttachClick,
  members,
}: Props) {
  const { suggestion, list } = useMentionSuggestions(members)
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: 'Write a comment... Type @ to mention someone',
      }),
      Mention.configure({ HTMLAttributes: { class: 'mention' }, suggestion }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class:
          'min-h-[120px] px-4 py-3 text-sm outline-none prose prose-sm max-w-none',
      },
    },
  })

  if (!editor) return null

  function handleSetLink() {
    const previousUrl = editor!.getAttributes('link').href
    const url = window.prompt('Enter a link', previousUrl)

    if (url === null) return

    if (url === '') {
      editor!.chain().focus().unsetLink().run()
      return
    }

    editor!.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-2 py-2">
        <ToolbarButton
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          icon={<Bold size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          icon={<Italic size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          icon={<List size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          icon={<ListOrdered size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          icon={<Quote size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          icon={<Code size={16} />}
        />
        <ToolbarButton
          active={editor.isActive('link')}
          onClick={handleSetLink}
          icon={<LinkIcon size={16} />}
        />
        {onAttachClick && <ToolbarButton
          onClick={onAttachClick}
          icon={<Paperclip size={16} />}
        />}
      </div>

      <EditorContent editor={editor} />
      {list}
    </div>
  )
}

function ToolbarButton({
  icon,
  onClick,
  active = false,
}: {
  icon: React.ReactNode
  onClick?: () => void
  active?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md p-2 transition ${
        active
          ? 'bg-slate-200 text-slate-900'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {icon}
    </button>
  )
}