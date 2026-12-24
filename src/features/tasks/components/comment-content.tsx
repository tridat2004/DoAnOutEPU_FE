import DOMPurify from 'dompurify'

export function CommentContent({ html, className = '' }: { html: string; className?: string }) {
  return <div className={`prose prose-sm max-w-none break-words ${className}`} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
}
