// Original outline drawing for Harsh Khatri. Coordinates use a 100 unit
// cap height. Only absolute move, line and quadratic segments are needed.
const stem='M0 28 L17 28 L17 100 L0 100 Z'
const glyphs={
 H:[82,'M0 0 L18 0 L18 41 L64 41 L64 0 L82 0 L82 100 L64 100 L64 57 L18 57 L18 100 L0 100 Z'],
 a:[75,'M58 28 L75 28 L75 100 L58 100 L58 90 Q50 102 33 102 Q18 102 8 91 Q-1 80 -1 64 Q-1 47 9 36 Q19 26 34 26 Q49 26 58 37 Z','M17 64 Q17 74 23 80 Q29 86 38 86 Q47 86 53 80 Q59 74 59 64 Q59 54 53 48 Q47 42 38 42 Q29 42 23 48 Q17 54 17 64 Z'],
 r:[45,'M0 28 L17 28 L17 41 Q24 26 42 26 L45 26 L45 44 L39 44 Q17 44 17 67 L17 100 L0 100 Z'],
 s:[61,'M59 39 L49 49 Q42 40 28 40 Q17 40 17 47 Q17 53 34 56 Q60 60 60 78 Q60 90 51 96 Q42 102 29 102 Q10 102 -1 90 L9 79 Q17 88 31 88 Q43 88 43 81 Q43 74 25 71 Q0 67 0 49 Q0 38 9 32 Q17 26 30 26 Q49 26 59 39 Z'],
 h:[68,'M0 0 L17 0 L17 37 Q25 26 41 26 Q68 26 68 57 L68 100 L51 100 L51 60 Q51 42 36 42 Q17 42 17 63 L17 100 L0 100 Z'],
 K:[84,'M0 0 L18 0 L18 44 L61 0 L83 0 L40 45 L85 100 L62 100 L27 57 L18 66 L18 100 L0 100 Z'],
 t:[48,'M12 10 L29 5 L29 28 L48 28 L48 43 L29 43 L29 74 Q29 86 39 86 L48 86 L48 100 Q44 101 36 101 Q12 101 12 77 L12 43 L0 43 L0 28 L12 28 Z'],
 i:[17,stem],
 dot:[19,'M0 10 Q0 0 10 0 Q20 0 20 10 Q20 20 10 20 Q0 20 0 10 Z']
}
function word(text){
  const result=[]
  let x=0
  for(const ch of text){
    const [w,path,hole]=glyphs[ch]
    result.push({x,y:0,path,hole})
    if(ch==='i')result.push({x:x-1.5,y:-2,path:glyphs.dot[1]})
    x+=w+(ch==='K'?5:ch==='r'?4:10)
  }
  return result
}
const first=word('Harsh'),last=word('Khatri')
last.push({x:last.at(-2).x+31,y:80,path:glyphs.dot[1],accent:true})
export const lines=[first,last]
export function layout(compact){
 const gap=compact?34:0
 const offset=compact?first.at(-1).x+68+gap:0
 return {width:offset+last.at(-1).x+20,height:compact?102:224,items:[
    ...first,...last.map(g=>({...g,x:g.x+offset,y:g.y+(compact?0:122)}))
 ]}
}
