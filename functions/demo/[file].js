// Serves files in /demo with HTTP range support so the video player can seek.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  const asset = await env.ASSETS.fetch(new Request(url.toString()))
  if (!asset.ok) return asset

  const type = asset.headers.get('content-type') || 'application/octet-stream'
  const base = {
    'content-type': type,
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=86400',
    'x-content-type-options': 'nosniff',
  }
  const range = request.headers.get('range')
  const body = await asset.arrayBuffer()
  const size = body.byteLength

  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim())
  if (!m) return new Response(body, { headers: { ...base, 'content-length': String(size) } })

  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1])
  let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : size - 1
  if (Number.isNaN(start) || start < 0) start = 0
  end = Math.min(end, size - 1)
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { ...base, 'content-range': `bytes */${size}` } })
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: { ...base, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) },
  })
}
