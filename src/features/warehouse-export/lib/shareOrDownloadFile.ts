import { downloadFile } from './downloadFile'

function isMobileShareDevice(): boolean {
  if (typeof navigator === 'undefined') return false

  const ua = navigator.userAgent
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry/i.test(ua)
}

function canShareFiles(file: File): boolean {
  if (typeof navigator.share !== 'function') return false
  if (typeof navigator.canShare !== 'function') return true
  return navigator.canShare({ files: [file] })
}

export async function shareOrDownloadFile(
  blob: Blob,
  fileName: string,
  options?: { title?: string; text?: string },
): Promise<void> {
  const file = new File([blob], fileName, { type: blob.type })

  if (isMobileShareDevice() && canShareFiles(file)) {
    try {
      await navigator.share({
        files: [file],
        title: options?.title ?? fileName,
        text: options?.text,
      })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
    }
  }

  downloadFile(blob, fileName, blob.type)
}
