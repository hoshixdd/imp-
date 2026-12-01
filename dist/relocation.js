// Timeline-derived motion: no accumulated deltas, including when seeking backward.
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export function relocationPose(t=0){
 t=clamp(t);
 const distance=.9*smooth((t-.30)/.46);
 return {distance,offset:-distance,grip:smooth((t-.10)/.16)*(1-smooth((t-.85)/.13)),
   walk:smooth((t-.29)/.05)*(1-smooth((t-.71)/.06)),
   locked:t<.12||t>=.90,moving:t>.30&&t<.76};
}
