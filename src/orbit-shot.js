// Camera marks are attached to real sections. The ring plane is Y=0,
// distances are in equatorial radii. Negative inclinations see the underside.
const marks=[
  // radius, latitude, longitude, roll, lens, landscape framing, portrait framing
  [4.16,  .184, .00, .405, 1.37, .717,.475, .53,.307],
  [2.69,  .138,-.245, .331, 1.35, .737,.437, .615,.308],
  [1.981, .032,-.438, .195, 1.23, .849,.394, .803,.343],
  [1.865,-.111,-.728,-.15,  1.07, .021,.482, .036,.258],
  [2.305,-.349,-1.27,-.405, 1.23,-.091,.766,-.071,.665],
  [3.06, -.535,-1.82,-.17,  1.15, .358,.753, .663,.833],
  [3.42, -.351,-2.96, .313, 1.39, .675,.485, .655,.249],
  [2.88, -.116,-3.46, .449, 1.36, .716,.615, .964,.274],
  [2.18,  .038,-4.37, .096, 1.07, .536,.665, .435,.673],
  [3.38,  .30,-4.86,-.39,  1.05, .172,.53,  .014,.231],
  [5.33,  .142,-5.62,-.271, 1.12, .561,.335, .521,.332]
]
export const stops=['start','work','profile','write']
export const times=[0,3,9,10]
export function sectionTime(offsets,y){
  const i=offsets.findIndex(v=>v>y)
  if(i<0)return marks.length-1
  if(i===0)return 0
  const u=(y-offsets[i-1])/Math.max(1,offsets[i]-offsets[i-1])
  return blend(times[i-1],times[i],u)
}
const blend=(a,b,x)=>a+(b-a)*x
const clamp=x=>Math.min(1,Math.max(0,x))
// Shape-preserving Hermite interpolation. An interrupted or reversed scroll
// follows the very same curve. No overshoot into the planet at a tight turn.
const tangent=(a,b)=>a*b<=0?0:(2*a*b)/(a+b)
function track(at,k){
  const i=Math.min(marks.length-2,Math.floor(at)),u=at-i
  const a=marks[i][k],b=marks[i+1][k]
  const da=tangent(a-(marks[i-1]?.[k]??2*a-b),b-a)
  const db=tangent(b-a,(marks[i+2]?.[k]??b)-b)
  return blend(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*da-u*db)
}
export function viewAt(time,aspect,x=0,y=0){
  const at=Math.min(marks.length-1,Math.max(0,time)),get=k=>track(at,k)
  const tall=clamp((1.29-aspect)/.44)
  const portraitLens=Math.min(.79,aspect*1.215)
  const lens=get(4)*blend(Math.min(1.13,aspect/1.49),portraitLens,tall)
  return {
    orbit:[get(0),get(1)+y*.034,get(2)+x*.089,get(3)+x*.026],
    lens:[lens,blend(get(5),get(7),tall)+x*.016,blend(get(6),get(8),tall)+y*.011],
    time:at
  }
}
