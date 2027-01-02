// Only replace local preview links. Leave code samples, images and other file links to Paseo.
export function previewLinks(text:string){
  const links:{start:number,end:number,label:string,target:string}[]=[]
  const tokens=/```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`|!?\[([^\]\n]+)\]\(([^)\n]+)\)/g
  for(const match of text.matchAll(tokens)){
    if(!match[0].startsWith('['))continue
    let path:string
    try{path=decodeURIComponent(match[2])}catch{continue}
    const target=/^(?:\.\/|\/home\/syani\/wandering-wizard\/)?previews\/(.+\.html?)$/i.exec(path)?.[1]
    if(!target||target.split('/').some(p=>!p||p.startsWith('.')||p.includes('\\')))continue
    links.push({start:match.index!,end:match.index!+match[0].length,label:match[1],target})
  }
  return links
}
