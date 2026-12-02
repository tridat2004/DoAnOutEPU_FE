import { Download, ExternalLink, X } from 'lucide-react'
import { canPreviewInBrowser, getFileExtension, resolveAttachmentUrl } from '../utils/attachment-url'

type AttachmentItem = {
  id: string
  fileName: string
  fileUrl: string
  mimeType?: string | null
  sizeBytes?: number | null
}

type Props = {
  open: boolean
  attachment: AttachmentItem | null
  onClose: () => void
}

export function AttachmentViewerModal({ open, attachment, onClose }: Props) {
  if (!open || !attachment) return null

  const resolvedUrl = resolveAttachmentUrl(attachment.fileUrl)
  const extension = getFileExtension(attachment.fileName)
  const previewable = canPreviewInBrowser(
    attachment.fileName,
    attachment.mimeType ?? null,
  )

  function handleOpenNewTab() {
    window.open(resolvedUrl, '_blank', 'noopener,noreferrer')
  }

  function handleDownload() {
    const link = document.createElement('a')
    link.href = resolvedUrl
    link.download = attachment!.fileName
    link.target = '_blank'
    link.rel = 'noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4">
      <div className="relative flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-black text-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 rounded-full p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>

        <div className="flex min-h-0 flex-1 items-center justify-center p-6">
          {previewable ? (
            extension === 'pdf' || attachment.mimeType === 'application/pdf' ? (
              <iframe
                src={resolvedUrl}
                title={attachment.fileName}
                className="h-full w-full rounded-xl bg-white"
              />
            ) : (
              <img
                src={resolvedUrl}
                alt={attachment.fileName}
                className="max-h-full max-w-full rounded-xl object-contain"
              />
            )
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <p className="text-3xl font-semibold">No preview is available for this attachment.</p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-6 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Download
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-white/10 px-6 py-4">
          <div className="text-3xl font-semibold">{attachment.fileName}</div>
          <div className="mt-2 text-sm text-white/80">
            {attachment.sizeBytes ? `${formatSize(attachment.sizeBytes)} • ` : ''}
            {attachment.mimeType || extension.toUpperCase() || 'File'}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={handleOpenNewTab}
              className="inline-flex items-center gap-2 text-white hover:underline"
            >
              <ExternalLink size={16} />
              Open in a new tab
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 text-white hover:underline"
            >
              <Download size={16} />
              Download
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 text-white hover:underline"
            >
              <X size={16} />
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}