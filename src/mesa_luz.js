import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import data from './mesa-luz-data.json';
import { catalog, defaultClient } from './catalog.js';
import { responsiveCamera } from './responsive-camera.js';
import { createEdgeMaterial, createHighlightMaterial, createWoodMaterial, VIEWER_COLORS } from './viewer-palette.js';
import './styles.css';

const route = new URLSearchParams(location.search), slug = 'mesa-de-luz-emi';
const T=18.5, W=401, D=400, H=600;
const names={ 'lateral-izquierdo':'Lateral izquierdo', 'lateral-derecho':'Lateral derecho', tapa:'Tapa', base:'Base', frente:'Frente inferior', travesano:'Travesaño posterior', 'frente-cajon':'Frente de cajón', 'contra-frente-cajon':'Contra frente de cajón', 'lateral-cajon':'Laterales del cajón', 'fondo-cajon':'Fondo de cajón', 'base-cajon':'Base de cajón', 'fondo-mueble':'Fondo del mueble' };

function start(){
  document.getElementById('catalogApp').hidden=true;
  document.getElementById('viewerApp').hidden=false;
  document.getElementById('clientName').textContent='PICKY KIDS · GUÍA DE ARMADO 3D';
  document.getElementById('productName').textContent='Mesa de Luz Emi';
  document.getElementById('sceneName').textContent='Una mesa · 401 × 400 × 600 mm';
  document.getElementById('homeButton').onclick=()=>location.href=`?cliente=${encodeURIComponent(route.get('cliente')||defaultClient)}`;
  const select=document.getElementById('pieceSelect');
  select.replaceChildren(...Object.entries(names).map(([value,label])=>{let o=document.createElement('option');o.value=value;o.textContent=label;return o;}));
  const canvas=document.getElementById('viewer'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.05,180),controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.07;controls.maxPolarAngle=Math.PI*.72;
  const framing=responsiveCamera(camera,controls,canvas,1.2);scene.add(new THREE.HemisphereLight(0xffffff,0x65726b,2.35));const sun=new THREE.DirectionalLight(0xffffff,3.2);sun.position.set(9,15,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  const wood=createWoodMaterial(),selected=createHighlightMaterial(),edges=createEdgeMaterial();wood.side=THREE.DoubleSide;selected.side=THREE.DoubleSide;
  const blue=new THREE.MeshStandardMaterial({color:VIEWER_COLORS.dowel,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:VIEWER_COLORS.hardware,roughness:.4}),grooveMat=new THREE.MeshStandardMaterial({color:0x42504a,roughness:.7});
  const root=new THREE.Group();root.scale.setScalar(.01);scene.add(root);const parts=[],marks=[];
  function add(type,geo,pos,away,drawer=false){const group=new THREE.Group(),mesh=new THREE.Mesh(geo,wood);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),edges));group.position.set(...pos);group.userData={type,base:new THREE.Vector3(...pos),away:new THREE.Vector3(...away),drawer};root.add(group);parts.push({group,mesh,type});return group;}
  function mark(group,pos,dia,axis,visible=false){const rad=Math.max(dia/2,2.2),mesh=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,1.7,16),dia>=14?dark:blue);mesh.position.set(...pos);if(axis==='x')mesh.rotation.z=Math.PI/2;if(axis==='z')mesh.rotation.x=Math.PI/2;mesh.userData.visibleAssembled=visible;group.add(mesh);marks.push(mesh);}
  function slot(group,pos,sz,visible=false){const mesh=new THREE.Mesh(new THREE.BoxGeometry(...sz),grooveMat);mesh.position.set(...pos);mesh.userData.visibleAssembled=visible;group.add(mesh);marks.push(mesh);}
  const P=data.programs;
  function sideGeometry(){const s=new THREE.Shape();s.moveTo(-200,0);s.lineTo(-150.4,0);s.quadraticCurveTo(-138,0,-134.8,9);s.lineTo(-125.1,25.7);s.quadraticCurveTo(-120,34.7,-109.6,34.7);s.lineTo(109.6,34.7);s.quadraticCurveTo(120,34.7,125.1,25.7);s.lineTo(134.8,9);s.quadraticCurveTo(138,0,150.4,0);s.lineTo(200,0);s.lineTo(200,582);s.quadraticCurveTo(200,600,182,600);s.lineTo(-200,600);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:T,bevelEnabled:false,curveSegments:12});g.rotateY(-Math.PI/2);g.translate(T/2,0,0);return g;}
  const sideX=W/2-T/2,left=add('lateral-izquierdo',sideGeometry(),[-sideX,0,0],[-160,0,0]),right=add('lateral-derecho',sideGeometry(),[sideX,0,0],[160,0,0]);
  function sideOps(g,name,face,invert){for(const o of P[name].operations){if(o.type==='Vertical Hole'){let y=invert?600-o.x:o.x,z=200-o.y;mark(g,[face*(T/2+.9),y,z],o.diameter,'x',true);}else if(o.type==='Vertical Line')slot(g,[face*(T/2+.8),300,200-o.y1],[1.6,600,o.width],false);}}
  sideOps(left,'Lateral Izquierdo',1,true);sideOps(right,'Lateral Derecho',-1,false);
  function board(type,name,y,frontOffset,away,face){let p=P[name],g=add(type,new THREE.BoxGeometry(p.length,T,p.width),[0,y,200-frontOffset-p.width/2],away);for(const o of p.operations){if(o.type==='Vertical Hole'||o.type==='Back Vertical Hole'){let sign=o.type==='Vertical Hole'?face:-face;mark(g,[-p.length/2+o.x,sign*(T/2+.9),p.width/2-o.y],o.diameter,'y',sign>0);}else if(o.type==='Horizontal Hole'){let x=-p.length/2+o.x,z=p.width/2-o.y;mark(g,[x,0,z],o.diameter,(o.quadrant===1||o.quadrant===2)?'x':'z');}else if(o.type==='Vertical Line')slot(g,[0,face*(T/2+.8),p.width/2-o.y1],[p.length,1.6,o.width]);}return g;}
  board('tapa','Tapa',530.75,5,[0,110,0],-1);board('base','base',53.99,24,[0,-90,0],1);
  function rail(type,name,y,z,away,flip=false){let p=P[name],g=add(type,new THREE.BoxGeometry(p.length,p.width,T),[0,y,z],away);for(const o of p.operations){if(o.type==='Horizontal Hole'){let x=-p.length/2+o.x, yy=flip?p.width/2-o.y:-p.width/2+o.y;mark(g,[x,yy,0],o.diameter,(o.quadrant===1||o.quadrant===2)?'x':'y');}}return g;}
  rail('frente','Frente',94.74,190.75,[0,-25,150]);rail('travesano','travesaño',570,-190.75,[0,85,-100],true);
  add('fondo-mueble',new THREE.BoxGeometry(373,467,5),[0,292,-188.25],[0,0,-150]);
  const drawerY=416.5,drawerDepth=350,drawerZ=6.5;
  function drawerSide(x,sign){let p=P['Cajon Laterales'],g=add('lateral-cajon',new THREE.BoxGeometry(T,130,350),[x,drawerY,drawerZ],[sign*95,0,0],true);for(const o of p.operations){if(o.type==='Vertical Hole')mark(g,[-sign*(T/2+.9),65-o.y,175-o.x],o.diameter,'x',false);else if(o.type==='Horizontal Hole')mark(g,[0,65-o.y,175-o.x],o.diameter,'z');else if(o.type==='Vertical Line')slot(g,[-sign*(T/2+.8),65-o.y1,0],[1.6,o.width,350]);}return g;}
  drawerSide(-160.05,-1);drawerSide(160.05,1);
  function drawerCross(type,name,z,away){let p=P[name],cy=drawerY+(name==='Cajon Contra Frente'?-5:0),g=add(type,new THREE.BoxGeometry(p.length,p.width,T),[0,cy,z],away,true);for(const o of p.operations){if(o.type==='Vertical Hole'||o.type==='Back Vertical Hole'){const sign=o.type==='Vertical Hole'?1:-1;mark(g,[-p.length/2+o.x,p.width/2-o.y,sign*(T/2+.9)],o.diameter,'z',false);}else if(o.type==='Horizontal Hole')mark(g,[-p.length/2+o.x,p.width/2-o.y,0],o.diameter,'x');else if(o.type==='Vertical Line')slot(g,[0,p.width/2-o.y1,T/2+.8],[p.length,o.width,1.6]);}return g;}
  drawerCross('fondo-cajon','Cajon Fondo',-159.25,[0,0,20]);
  const contra=drawerCross('contra-frente-cajon','Cajon Contra Frente',172.25,[0,0,100]);
  // La ranura de la base mira al interior del cajón; girar la pieza completa
  // mantiene vinculadas las perforaciones y la ranura a la misma geometría.
  contra.rotation.y=Math.PI;
  add('base-cajon',new THREE.BoxGeometry(312.6,5,322),[0,drawerY-55,drawerZ],[0,-85,0],true);
  function drawerFrontGeometry(){let s=new THREE.Shape();s.moveTo(-180,-85);s.lineTo(180,-85);s.lineTo(180,85);s.lineTo(90.5,85);s.lineTo(65.5,54);s.lineTo(-65.5,54);s.lineTo(-90.5,85);s.lineTo(-180,85);s.closePath();let g=new THREE.ExtrudeGeometry(s,{depth:T,bevelEnabled:false});g.translate(0,0,-T/2);return g;}
  let front=add('frente-cajon',drawerFrontGeometry(),[0,436.5,190.75],[0,0,140],true);for(const o of P['Cajon Frente'].operations)if(o.type==='Vertical Hole')mark(front,[-180+o.x,85-o.y,-T/2-.9],o.diameter,'z');
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(16,14),new THREE.MeshStandardMaterial({color:VIEWER_COLORS.floor,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  let active=route.get('pieza')||'lateral-izquierdo',amount=0,target=0,opened=0,openTarget=0;if(!names[active])active='lateral-izquierdo';select.value=active;
  const drawerControls=document.createElement('div');drawerControls.className='drawer-toggle-panel';const drawerButton=document.createElement('button');drawerButton.type='button';drawerButton.className='drawer-toggle';drawerButton.textContent='Abrir cajón';drawerButton.onclick=()=>{openTarget=openTarget?0:1;drawerButton.textContent=openTarget?'Cerrar cajón':'Abrir cajón';};drawerControls.append(drawerButton);document.querySelector('.stage').append(drawerControls);
  const slider=document.getElementById('explode'),button=document.getElementById('explodeButton');slider.value='0';function toggle(v){target=v;drawerControls.hidden=v>.001;button.textContent=v?'Ver armado completo':'Ver despiece completo';}slider.oninput=()=>toggle(Number(slider.value)/100);button.onclick=()=>{slider.value=slider.value==='100'?'0':'100';toggle(Number(slider.value)/100);};
  select.onchange=()=>{active=select.value;const u=new URL(location.href);u.searchParams.set('cliente','picky-kids');u.searchParams.set('mueble',slug);u.searchParams.set('pieza',active);history.replaceState({},'',u);};
  const smooth=(a,b,v)=>THREE.MathUtils.smoothstep(v,a,b);
  camera.position.set(10,8,14);controls.target.set(0,3,0);controls.minDistance=4;controls.maxDistance=85;function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);framing.resize();}new ResizeObserver(resize).observe(canvas);resize();const clock=new THREE.Clock();
  function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.05);amount+=THREE.MathUtils.clamp(target-amount,-dt*.45,dt*.45);opened=THREE.MathUtils.lerp(opened,openTarget,1-Math.exp(-dt*7));let out=smooth(0,.25,amount),split=smooth(.25,.58,amount),body=smooth(.58,1,amount);for(const p of parts){let d=p.group.userData;p.mesh.material=p.type===active?selected:wood;p.group.position.copy(d.base).addScaledVector(d.away,d.drawer?split:body);if(d.drawer)p.group.position.z+=Math.max(opened*250,out*400);}for(const m of marks)m.visible=amount>.001||m.userData.visibleAssembled;controls.update();renderer.render(scene,camera);}animate();document.getElementById('loading').classList.add('ready');
}
start();
