// Ignore startup stalls. A sustained slow window can drop one resolution
// tier. Recovery needs three fast windows, so upload spikes don't oscillate.
export function governor(floor=.58){
  let quality=1,frames=0,elapsed=0,headroom=0
  return dt=>{
    if(dt<=0||dt>150)return quality
    elapsed+=dt;frames++
    if(elapsed<1180)return quality
    const mean=elapsed/frames
    if(mean>35){quality=Math.max(floor,quality-.14);headroom=0}
    else if(mean<21){if(++headroom>=3){quality=Math.min(1,quality+.07);headroom=0}}
    else headroom=0
    frames=elapsed=0
    return quality
  }
}
