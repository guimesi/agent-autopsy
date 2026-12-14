/* Layered, integer-aligned vector sprites. Each operator gets a different silhouette. */
(function(){
const palettes=[
 ['#332061','#6536be','#9a6af5','#c7a7ff','#ead9ff','#bd90ff'],
 ['#07484f','#078888','#14c3b1','#69ecd3','#c8fff1','#57fbd7'],
 ['#102b6c','#1b4aca','#3975ff','#87aeff','#cbdcff','#75dcff'],
 ['#5f350d','#ca6e12','#ffad24','#ffdc6a','#fff2b8','#ffda61'],
 ['#661e50','#c22e71','#f160a1','#ffaccf','#ffe1ef','#ff9cca']
];
function bot(id){
 const [ink,shade,mid,lit,shine,glow]=palettes[id],dark='#121a35',glass='#243152',white='#fff';
 let s='<svg viewBox="0 0 36 32" class="bot" aria-hidden="true" shape-rendering="crispEdges">';
 const r=(x,y,w,h,c)=>s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const box=(x,y,w,h,c,k=1)=>{r(x+k,y,w-k*2,h,c);r(x,y+k,w,h-2*k,c)};
 const shell=(x,y,w,h,k=2)=>{
  box(x,y,w,h,ink,k);box(x+1,y+1,w-2,h-2,shade,k-1);box(x+1,y+1,w-3,h-4,mid,k-1);
  r(x+k,y+1,w-2*k,1,lit);r(x+1,y+k,1,h-k-4,lit);r(x+k+1,y+1,4,1,shine);
 };
 const eye=(x,y)=>{r(x,y,2,4,glow);r(x,y,2,2,white)};
 const aerial=(x,y)=>{r(x,y+3,2,6,ink);r(x,y+3,1,4,mid);box(x-2,y,6,5,ink);r(x-1,y+1,4,3,mid);r(x-1,y+1,2,1,shine)};
 // Body and articulated shoulders
 r(14,20,8,4,ink);shell(10,22,16,8);r(13,25,10,4,ink);r(15,26,6,1,glow);r(12,29,4,2,ink);r(20,29,4,2,ink);
 shell(6,23,5,6,1);shell(25,23,5,6,1);
 if(id===0){
  aerial(17,0);shell(3,12,30,7);shell(6,6,24,16,3);
  box(9,10,18,10,dark,2);r(11,11,13,1,glass);eye(13,13);eye(21,13);r(17,17,2,1,glow);
  r(13,23,10,6,ink);r(14,24,8,4,lit);r(15,25,4,1,shade);r(15,27,6,1,shade);
 }else if(id===1){
  r(11,3,2,6,ink);r(23,3,2,6,ink);box(10,2,4,4,ink);box(22,2,4,4,ink);r(11,3,2,2,lit);r(23,3,2,2,lit);
  shell(4,11,28,7);shell(6,6,24,16,4);r(10,8,10,1,shine);box(7,11,22,8,dark,2);
  for(const x of [9,19]){box(x,11,8,8,lit,2);box(x+1,12,6,6,glass,1);r(x+2,13,2,2,white);r(x+4,15,1,2,glow)}
  r(17,14,2,1,mid);for(let i=0;i<3;i++)r(14+i*3,28-1-i,2,1+i,glow);
 }else if(id===2){
  // Broad headset, command prompt and tiny terminal
  box(5,3,26,15,ink,4);box(6,4,24,13,mid,3);r(10,4,16,1,lit);r(9,6,18,6,ink);
  shell(6,7,24,16,3);box(8,10,20,11,dark,2);r(10,11,15,1,glass);
  for(const x of [2,29]){shell(x,11,5,9,2);r(x+1,13,1,4,lit)}
  for(let i=0;i<5;i++)r(12+Math.min(i,4-i),13+i,2,1,white);
  r(19,17,5,1,glow);r(19,18,5,1,glow);
  box(10,22,16,8,ink);r(11,23,14,6,shade);r(11,23,14,1,lit);r(17,25,3,2,shine);r(9,29,18,2,dark);
 }else if(id===3){
  shell(4,11,28,8);shell(6,6,24,16,3);
  box(9,10,18,10,dark,2);eye(12,13);eye(21,13);
  shell(9,3,18,6,2);r(16,3,4,5,lit);r(5,8,26,2,ink);r(6,8,24,1,mid);
  box(18,11,11,11,ink,3);box(19,12,9,9,lit,2);box(20,13,7,7,glass,2);r(22,14,3,4,glow);r(21,14,2,2,white);
  for(let i=0;i<6;i++){r(26+i,20+i,3,3,ink);r(27+i,20+i,1,2,mid)}
 }else{
  aerial(12,1);shell(4,13,28,6);shell(6,7,23,15,3);box(9,10,18,10,dark,2);
  r(12,14,5,2,glow);r(13,13,3,1,glow);r(20,14,5,2,glow);r(21,13,3,1,glow);
  r(16,17,4,1,lit);r(12,23,12,8,ink);r(13,24,10,6,white);r(14,25,6,1,mid);r(14,27,4,1,lit);
  for(let i=0;i<10;i++){r(21+i,26-i,4,4,ink);r(22+i,27-i,2,2,i>7?shine:'#ffcb51')}
 }
 return s+'</svg>';
}
const paths={
 graph:'M4 4h6v6H4zM14 14h6v6h-6zM4 15h5v5H4zM14 4h6v5h-6zM10 7h4M7 10v5M17 9v5',
 reset:'M3 11a9 9 0 1 1 2.2 7M3 4v7h7',code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 file:'M5 3h9l5 5v13H5zM13 3v6h6M9 13h6M9 17h5',alert:'M10.4 4.6a1.85 1.85 0 0 1 3.2 0L22 19a1.45 1.45 0 0 1-1.3 2H3.2A1.45 1.45 0 0 1 2 19zM12 10v4m0 3v.2',
 db:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
 play:'M6 4l13 8-13 8z',check:'m5 12 4 4L19 6',close:'m6 6 12 12M6 18 18 6',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zm-2 6 6 6',chev:'m6 9 6 6 6-6',chart:'M4 19V9m8 10V4m8 15v-6',
 grid:'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
 folder:'M3 5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
 bolt:'m14 2-11 12h8l-1 8L21 9h-8z', history:'M4 5v6h6M4 11a8 8 0 1 1 1.5 6M12 8v5l3 2',
 info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v5m0-9v.1',
 tune:'M4 7h4m4 0h8M4 17h8m4 0h4M8 4v6m8 4v6',
 flask:'M9 3h6M10 3v7L4 19a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M7 15h10',
 target:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0m-5 0a5 5 0 1 0-10 0 5 5 0 1 0 10 0m-5 0h.1',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3'
};
const icon=(name)=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
window.Art={bot,icon};
})();