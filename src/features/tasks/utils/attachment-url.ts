export function getBackendOrigin() {
    const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL ||
        import.meta.env.VITE_API_URL ||
        ''

    if (!apiBaseUrl) {
        return window.location.origin
    }

    try {
        return new URL(apiBaseUrl).origin
    } catch {
        return window.location.origin
    }
}

export function resolveAttachmentUrl(fileUrl: string) {
    if (!fileUrl) return ''

    if (/^https?:\/\//i.test(fileUrl)) {
        return fileUrl
    }

    const origin = getBackendOrigin()
    return `${origin}${fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`}`
}

export function getFileExtension(fileName: string) {
    const parts = fileName.split('.')
    return parts.length > 1 ? parts.pop()!.toLowerCase() : ''
}

export function canPreviewInBrowser(fileName: string, mimeType?: string | null) {
    const extension = getFileExtension(fileName)

    if (mimeType?.startsWith('image/')) return true
    if (mimeType === 'application/pdf') return true

    return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'pdf', 'txt'].includes(
        extension,
    )
}