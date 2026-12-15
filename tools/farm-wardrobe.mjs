import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { content, platform } from '../paths.mjs'

const [input, output, ...flags] = process.argv.slice(2)
if (!input || !output || flags.some(flag => !['--complete', '--resume'].includes(flag))) {
  throw new Error('Use pnpm farm:wardrobe <selection.json> <new directory under content> [--complete] [--resume].')
}
const file = await realpath(input)
if (/(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i.test(file)) {
  throw new Error('Use the ordinary Farm selection.')
}
const source = JSON.parse(await readFile(file, 'utf8'))
const module = pathToFileURL(resolve(platform, 'scripts/farm-wardrobe.mjs'))
const { stageFarmWardrobe } = await import(module.href)
const result = await stageFarmWardrobe({ selection: source, content, output, complete: flags.includes('--complete'), resume: flags.includes('--resume') })
const document = await readFile(resolve(output, 'wardrobe.json'), 'utf8')
const data = document.replaceAll('<','\\u003c')
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Farm wardrobe review</title><style>
body{margin:1.5rem auto;max-width:70rem;padding:0 1rem;background:#1c232a;color:#f0eee9;font:1rem system-ui}
select{font:inherit;max-width:100%;padding:.5rem}section{margin:1rem 0;padding:1rem;background:#28333c;border-radius:.6rem}
.media{display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:1rem}figure{margin:0}
img{width:100%;max-height:24rem;object-fit:contain}figcaption{padding:.5rem 0}a{color:#b3e2f2}
</style><h1>Farm wardrobe</h1><label>Uma <select id="person"></select></label><main id="looks"></main>
<script type="application/json" id="catalog">${data}</script><script>
const catalog=JSON.parse(document.getElementById('catalog').textContent)
const selector=document.getElementById('person'), looks=document.getElementById('looks')
const element=(tag,text)=>{const node=document.createElement(tag);if(text) node.textContent=text;return node}
for(const actor of catalog.actors) selector.add(new Option(actor.name+' · '+actor.actorId, actor.actorId))
function show(){
  const actor=catalog.actors.find(item=>item.actorId===selector.value)
  looks.replaceChildren()
  for(const look of actor.outfits){
    const section=element('section'),media=element('div');media.className='media'
    section.append(element('h2',look.slot+' · '+look.outfit),media)
    for(const [label,item] of [['Base',look.base],['Splash',look.splash]]){
      if(!item){media.append(element('p',catalog.illustratedOutfits.includes(look.outfit)?'Splash pending verification':'Portrait scene'));continue}
      const figure=element('figure'),anchor=element('a'),img=element('img')
      anchor.href=item.path;img.src=item.path;img.loading='lazy';img.alt=label+' · '+look.outfit
      anchor.append(img);figure.append(anchor,element('figcaption',label));media.append(figure)
    }
    looks.append(section)
  }
}
selector.addEventListener('change',show)
show()
</script></html>\n`
await writeFile(resolve(output, 'review.html'), html, { flag: 'wx' })
console.log(JSON.stringify({ ...result, gaps: result.gaps.length }))
