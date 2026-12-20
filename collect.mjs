export function collect(pages){
 const hits=[], blocks=[]
 let block=''
 const bytes=new TextEncoder()
 for(const page of pages){
  let remaining=page.text.trim()
  while(remaining){
   let size=0,end=0
   for(const char of remaining){
    const code=char.codePointAt(0)
    size+=code<128?1:code<2048?2:code<65536?3:4
    if(size>2000)break
    end+=char.length
   }
   if(end<remaining.length){
    const space=remaining.lastIndexOf(' ',end)
    if(space>end*.7)end=space
   }
   const text=remaining.slice(0,end)
   remaining=remaining.slice(end).trimStart()
   hits.push({page,text})
   const line='['+hits.length+'] '+text+'\n'
   if(bytes.encode(block+line).length>2200){
    blocks.push(block)
    block=''
   }
   block+=line
  }
 }
 if(block)blocks.push(block)
 return {hits,blocks}
}

