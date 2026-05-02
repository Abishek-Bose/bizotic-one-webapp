// Upload an array of File objects (from <input type="file" multiple>) as
// attachments on a task. Runs uploads in parallel and returns the count
// of successes + any error messages. Caller decides what to do — usually
// a toast describing how many landed and how many failed.
//
// Used by every role's tasks page after the task is created so the
// upload-after-create flow stays identical across admin/bdm/leader/member.

export async function uploadTaskFiles(taskId, files) {
  if (!taskId || !files || files.length === 0) return { ok: 0, failed: [] }

  const results = await Promise.all(
    files.map(async (file) => {
      try {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('taskId', taskId)
        const res = await fetch('/api/files/upload', { method: 'POST', body: fd })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          return { ok: false, name: file.name, error: data.error || 'Upload failed' }
        }
        return { ok: true }
      } catch {
        return { ok: false, name: file.name, error: 'Network error' }
      }
    }),
  )

  const failed = results.filter(r => !r.ok)
  return { ok: results.length - failed.length, failed }
}

// Bytes → "12.3 MB" / "847 KB" / "212 B".
export function prettyFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
