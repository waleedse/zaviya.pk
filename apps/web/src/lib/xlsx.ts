import { inflateRawSync } from 'node:zlib'

/** Minimal XLSX reader for the tables of the Pakistan Bureau of Statistics (server only): sheet name -> rows of { column letter: text } */
export type SheetRow = Record<string, string>

function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>()
  let end = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      end = i
      break
    }
  }
  if (end < 0) throw new Error('not a zip file')
  let p = buf.readUInt32LE(end + 16)
  for (let n = buf.readUInt16LE(end + 10); n > 0 && buf.readUInt32LE(p) === 0x02014b50; n--) {
    const [method, size, nameLen, local] = [buf.readUInt16LE(p + 10), buf.readUInt32LE(p + 20), buf.readUInt16LE(p + 28), buf.readUInt32LE(p + 42)]
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(start, start + size)
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
    // a table of a few hundred KB; the cap keeps a broken file from filling the memory
    if (method === 0) out.set(name, data)
    else if (method === 8) out.set(name, inflateRawSync(data, { maxOutputLength: 20_000_000 }))
    p += 46 + nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32)
  }
  return out
}

const plain = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

export function readXlsx(buf: Buffer): SheetRow[][] {
  const files = unzip(buf)
  const shared = [...(files.get('xl/sharedStrings.xml')?.toString('utf8') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => plain(m[1]!))
  const names = [...files.keys()].filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => Number(/\d+/.exec(a)![0]) - Number(/\d+/.exec(b)![0]))
  return names.map((name) =>
    [...files.get(name)!.toString('utf8').matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
      const row: SheetRow = {}
      for (const c of r[1]!.matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const v = /<v>([^<]*)<\/v>/.exec(c[3] ?? '')?.[1]
        const inline = /<is>([\s\S]*?)<\/is>/.exec(c[3] ?? '')?.[1]
        const value = inline != null ? plain(inline) : v == null ? '' : /t="s"/.test(c[2]!) ? (shared[Number(v)] ?? '') : plain(v)
        if (value) row[c[1]!] = value
      }
      return row
    }),
  )
}
