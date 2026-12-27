import { deflateRawSync, inflateRawSync } from 'node:zlib'
const xmlEscape = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const xmlText = (s) => s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, v => {
  const x = v.slice(1,-1)
  if (x[0] !== '#') return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[x]
  const cp = x[1] === 'x' ? parseInt(x.slice(2),16) : Number(x.slice(1))
  return cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
})
const crcTable = Array.from({length:256},(_,i) => { for(let n=0;n<8;n++) i = i&1 ? 0xedb88320^(i>>>1) : i>>>1; return i>>>0 })
function crc(b) { let c=0xffffffff; for(const v of b) c=crcTable[(c^v)&255]^(c>>>8); return (c^0xffffffff)>>>0 }
function zip(files) {
  const chunks=[], dir=[]; let offset=0
  for(const [name,value] of Object.entries(files)) {
    const n=Buffer.from(name), raw=Buffer.from(value), b=deflateRawSync(raw), c=crc(raw)
    const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(c,14);h.writeUInt32LE(b.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26)
    const d=Buffer.alloc(46);d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(8,10);d.writeUInt32LE(c,16);d.writeUInt32LE(b.length,20);d.writeUInt32LE(raw.length,24);d.writeUInt16LE(n.length,28);d.writeUInt32LE(offset,42)
    chunks.push(h,n,b); dir.push(d,n);offset+=h.length+n.length+b.length
  }
  const size=dir.reduce((a,b)=>a+b.length,0), e=Buffer.alloc(22)
  e.writeUInt32LE(0x06054b50);e.writeUInt16LE(Object.keys(files).length,8);e.writeUInt16LE(Object.keys(files).length,10);e.writeUInt32LE(size,12);e.writeUInt32LE(offset,16)
  return Buffer.concat([...chunks,...dir,e])
}
function unzip(buf) {
  let end=-1
  for(let i=buf.length-22;i>=Math.max(0,buf.length-65557);i--) if(buf.readUInt32LE(i)===0x06054b50){end=i;break}
  if(end<0) throw Error('Не удалось прочитать XLSX')
  let pos=buf.readUInt32LE(end+16), count=buf.readUInt16LE(end+10), total=0; const files={}
  if(count>400) throw Error('Слишком много частей XLSX')
  for(let j=0;j<count;j++){
    if(pos+46>buf.length||buf.readUInt32LE(pos)!==0x02014b50) throw Error('Повреждён XLSX')
    const method=buf.readUInt16LE(pos+10), c=buf.readUInt32LE(pos+16), size=buf.readUInt32LE(pos+20), raw=buf.readUInt32LE(pos+24), len=buf.readUInt16LE(pos+28), extra=buf.readUInt16LE(pos+30), comment=buf.readUInt16LE(pos+32), start=buf.readUInt32LE(pos+42), name=buf.toString('utf8',pos+46,pos+46+len)
    pos+=46+len+extra+comment
    if(!/^xl\/(sharedStrings\.xml|worksheets\/sheet1\.xml)$/.test(name)) continue
    if((total+=raw)>15_000_000||start+30>buf.length||buf.readUInt32LE(start)!==0x04034b50||files[name]) throw Error('Слишком большой или повреждённый XLSX')
    const data=start+30+buf.readUInt16LE(start+26)+buf.readUInt16LE(start+28)
    if(data+size>buf.length) throw Error('Повреждён XLSX')
    const compressed=buf.subarray(data,data+size)
    const result=method===0?compressed:method===8?inflateRawSync(compressed,{maxOutputLength:Math.max(raw,1)}):null
    if(!result||result.length!==raw||crc(result)!==c) throw Error('Повреждён XLSX')
    files[name]=result.toString('utf8')
  }
  return files
}
const headers=['id','sku','name','price','size','material','color','style','collection','features','description','rooms','paths','images','sets','attributes','variants','imageLabels']
const colname = n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
const colnum = s=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1
const pre='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
export function exportSheet(items) {
  const rows=[headers,...items.map(p=>headers.map(k=>['rooms','paths','images','sets','attributes','variants','imageLabels'].includes(k)?JSON.stringify(p[k] ?? (['attributes','imageLabels'].includes(k)?{}:[])):p[k]??''))]
  return zip({
    '[Content_Types].xml':pre+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':pre+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':pre+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Каталог" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':pre+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':pre+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+colname(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>',
  })
}
const texts = s=>[...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>xmlText(m[1])).join('')
export function importSheet(buf) {
  const f=unzip(buf), xml=f['xl/worksheets/sheet1.xml']
  if(!xml||/<!DOCTYPE|<!ENTITY/i.test(xml+(f['xl/sharedStrings.xml']||''))) throw Error('Нужен безопасный XLSX с первой таблицей')
  const shared=[...(f['xl/sharedStrings.xml']||'').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(m=>texts(m[1]))
  const rows=[]
  for(const r of xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)){
    const row=[]
    for(const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const a=c[1],v=c[2]||'', match=a.match(/\br="([A-Z]+)\d+"/)
      if(!match) continue
      const n=colnum(match[1]); if(n>=headers.length) continue
      if(/<f(?:\s|>)/.test(v)) throw Error('Формулы в импортируемом каталоге не поддерживаются')
      const inner=v.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1]||''
      row[n]=/\bt="s"/.test(a)?shared[Number(inner)]||'':/\bt="inlineStr"/.test(a)?texts(v):xmlText(inner)
    }
    if(row.some(Boolean)) rows.push(row)
    if(rows.length>501) throw Error('До 500 моделей в одном файле')
  }
  const head=rows.shift()
  if(!head||!head.includes('name')||!head.includes('paths')||head.some(k=>!headers.includes(k))) throw Error('Используйте заголовки из шаблона экспорта')
  return rows.map((row,i)=>{
    const x={};for(const [j,key] of head.entries()){if(!key)continue;const val=row[j]||''; if(['rooms','paths','images','sets','attributes','variants','imageLabels'].includes(key)){try{x[key]=val?JSON.parse(val):['attributes','imageLabels'].includes(key)?{}:[]}catch{x.error='Неверный JSON в '+key}}else x[key]=val}
    return x
  })
}
