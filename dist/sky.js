// Seeded star atlas. Clip crater outlines and fine stippling to the lunar disc.
export function drawSky(canvas) {
  const c=canvas.getContext('2d');
  if(!c) return;
  let seed=224;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const x=438,y=156,r=108;
  function ellipse(a,b,rx,ry,angle=0){c.beginPath();c.ellipse(a,b,rx,ry,angle,0,Math.PI*2);}
  c.strokeStyle='#c3bb8050'; c.lineWidth=1;
  for(const size of [158,180,244,298]){ellipse(x,y,size,size*.46,-.34);c.stroke();}
  for(let i=0;i<150;i++){const a=random()*720,b=random()*330,s=random()*1.5+.4;c.fillStyle='#efe6b7';c.globalAlpha=.3+random()*.6;c.fillRect(a,b,s,s);}
  c.globalAlpha=1;c.save();ellipse(x,y,r,r);c.clip();
  const g=c.createRadialGradient(x-52,y-50,10,x+12,y+4,130);g.addColorStop(0,'#f9e9b7');g.addColorStop(.58,'#dfcf9a');g.addColorStop(1,'#60705a');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  for(let i=0;i<500;i++){
    const a=random()*2-1,b=random()*2-1,z=Math.sqrt(1-a*a-b*b);
    if(!Number.isFinite(z))continue;
    const size=1+Math.pow(random(),3)*13;
    ellipse(x+a*r,y+b*r,size,size*Math.max(.2,z),Math.atan2(b,a)+Math.PI/2);
    c.fillStyle='rgba(68,79,54,'+(random()*.17+.05)+')';c.fill();c.strokeStyle='#ede2b67f';c.stroke();
  }
  for(let i=0;i<14000;i++){const a=x-r+random()*2*r,b=y-r+random()*2*r;c.fillStyle=random()>.4?'#29392038':'#fff7dd55';c.fillRect(a,b,1.3,1);}
  c.restore(); c.strokeStyle='#eadba6';c.lineWidth=1.5;
  c.beginPath();c.ellipse(x,y,177,70,-.34,0,Math.PI);c.stroke();
  for(const [a,b,size] of [[151,94,10],[614,51,7],[575,260,8],[290,234,5]]){
    c.fillStyle='#e2bd72';c.beginPath();c.moveTo(a,b-size);c.quadraticCurveTo(a+1,b-1,a+size,b);c.quadraticCurveTo(a+1,b+1,a,b+size);c.quadraticCurveTo(a-1,b+1,a-size,b);c.quadraticCurveTo(a-1,b-1,a,b-size);c.fill();
  }
}
