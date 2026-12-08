// Two-colour observatory print. Draw terrain from repeatable contours so the
// artwork remains crisp and self-contained at every viewport size.
export function drawSky(canvas) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const ink = '#1f3450', paper = '#f6f1e4', rust = '#cd462a';
  let seed = 1933;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  function line(points, color, width=1) {
    c.beginPath(); points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  c.fillStyle=paper; c.fillRect(0,0,1050,400);
  c.save(); c.beginPath(); c.arc(675,90,75,0,Math.PI*2); c.clip();
  c.fillStyle=rust; c.fillRect(590,10,170,165);
  for(let i=0;i<1900;i++) { c.fillStyle='#f6f1e46a';c.fillRect(590+rand()*170,10+rand()*165,1+rand()*4,1); }
  c.restore();
  for(let i=0;i<4;i++){
    c.strokeStyle='#1f34502f';c.lineWidth=1;c.beginPath();c.ellipse(670,223,160+i*69,110+i*34,-.32,Math.PI*1.04,Math.PI*1.98);c.stroke();
  }
  for(let layer=0;layer<3;layer++){
    const ridge=x=>215+layer*61+29*Math.sin(x*.009+layer*4)+13*Math.cos(x*.023+layer)+4*Math.sin(x*.081+layer)+20*Math.sin(x*.005);
    c.save();c.beginPath();c.moveTo(0,400);
    for(let x=0;x<=1050;x+=2)c.lineTo(x,ridge(x));
    c.lineTo(1050,400);c.closePath();c.clip();c.fillStyle=layer===2?ink:paper;c.fillRect(0,0,1050,400);
    for(let i=0;i<4300;i++){
      const x=rand()*1050,y=ridge(x)+rand()*151;
      const len=2+rand()*19;
      line([[x,y],[x+len,y+(ridge(x+len)-ridge(x))*.8+len*(layer===1?-.3:.2)]],layer===2?'#f6f1e466':'#1f34508a',.6+rand()*.65);
    }
    c.restore();
  }
  // Observatory drum and ribbed hemispherical dome on the foreground ridge.
  c.save(); c.translate(582,253); c.fillStyle=paper;c.strokeStyle=ink;c.lineWidth=3;
  c.fillRect(-96,0,192,60);c.strokeRect(-96,0,192,60);
  for(let x=-90;x<95;x+=5)line([[x,6],[x,57]],'#1f345083',1);
  for(const x of [-65,-36,38,67]){c.fillStyle=ink;c.fillRect(x,16,11,24);}
  c.beginPath();c.arc(0,0,96,Math.PI,0);c.closePath();c.fillStyle=paper;c.fill();c.stroke();
  c.save();c.clip();
  for(let x=-92;x<=92;x+=4) {c.beginPath();c.moveTo(-8,-98);c.quadraticCurveTo(x*.7,-86,x,0);c.strokeStyle=x>25?ink:'#1f34509c';c.lineWidth=x>25?2:1;c.stroke();}
  for(let y=-87;y<0;y+=12)line([[-105,y],[105,y]],'#1f345057');
  c.restore();line([[-102,1],[102,1]],ink,8);line([[-102,58],[102,58]],ink,6);
  line([[-7,-94],[-7,-108]],ink,2);c.restore();
  for(let i=0;i<8500;i++){c.fillStyle=rand()>.5?'#182e4510':'#fff9e829';c.fillRect(rand()*1050,rand()*400,1.3,1.2);}
}
