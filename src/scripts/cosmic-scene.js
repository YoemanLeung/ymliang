import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCosmicField, decodeCosmicCatalogue } from '../lib/cosmic-field.mjs';

export async function mountCosmicScene() {
  const host=document.querySelector('[data-cosmic-stage]');
  if(!host)return;
  const canvas=host.querySelector('canvas');
  const toggle=document.getElementById('motion-toggle');
  const reset=document.getElementById('scene-reset');
  const status=document.getElementById('scene-status');
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let renderer,controls,resizeObserver,intersectionObserver;
  let disposed=false,intersecting=true,playing=!preference.matches;
  let selectedMotion=false,lastTime=null,angle=0;
  const disposables=[];
  const fail=()=>{
    if(disposed)return;
    host.dataset.state='fallback';
    canvas.hidden=true;
    toggle.hidden=true;
    reset.hidden=true;
    status.textContent='Illustrative cosmic web · static view';
  };
  try {
    const request=new AbortController();
    const onLoadingPageHide=(event)=>{if(!event.persisted){disposed=true;request.abort();}};
    window.addEventListener('pagehide',onLoadingPageHide);
    const timeout=setTimeout(()=>request.abort(),15000);
    let catalogue;
    try {
      const response=await fetch(host.dataset.sourceUrl,{signal:request.signal});
      if(!response.ok)throw new Error(`Cosmic catalogue request failed (${response.status})`);
      catalogue=decodeCosmicCatalogue(await response.arrayBuffer());
    } finally {
      clearTimeout(timeout);
      window.removeEventListener('pagehide',onLoadingPageHide);
    }
    if(disposed)return;
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,window.innerWidth<700?1.25:2));
    renderer.setClearColor(0x050b18,0);
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(46,1,.1,180);
    const cameraStart=new THREE.Vector3(2,1.5,37);
    camera.position.copy(cameraStart);
    const cloud=new THREE.Group();
    scene.add(cloud);
    const density=window.innerWidth<700?.55:1;
    const field=createCosmicField(catalogue,density);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(field.positions,3));
    geometry.setAttribute('variance',new THREE.BufferAttribute(field.variances,3));
    geometry.setAttribute('covariance',new THREE.BufferAttribute(field.covariances,3));
    geometry.setAttribute('opacity',new THREE.BufferAttribute(field.opacities,1));
    geometry.setAttribute('tone',new THREE.BufferAttribute(field.tones,1));
    const material=new THREE.ShaderMaterial({
      uniforms:{pixelRatio:{value:renderer.getPixelRatio()},viewportHeight:{value:1}},
      vertexShader:`
        attribute vec3 variance, covariance;
        attribute float opacity, tone;
        uniform float pixelRatio,viewportHeight;
        varying vec2 axes,invScale;
        varying float diameter;
        varying vec3 envelopeCol, ridgeCol, haloCol, coreCol;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*view;
          float depth=max(1.,-view.z);
          mat3 K=mat3(variance.x,covariance.x,covariance.y,
            covariance.x,variance.y,covariance.z,covariance.y,covariance.z,variance.z);
          // Include the perspective derivative when projecting the local covariance.
          mat3 J=mat3(1.,0.,0.,0.,1.,0.,view.xy/depth,1.) * mat3(modelViewMatrix);
          mat3 C=J*K*transpose(J);
          float a=C[0][0],b=C[1][1],c=C[0][1];
          float delta=length(vec2(a-b,2.*c));
          float hi=.5*(a+b+delta),lo=max(.00001,.5*(a+b-delta));
          float px=viewportHeight*projectionMatrix[1][1]/(2.*depth*pixelRatio);
          float elongation=sqrt(lo/hi);
          float orientation=.5*atan(2.*c,a-b+.0000001);
          axes=vec2(cos(orientation),sin(orientation));
          float extent=px*sqrt(hi);
          float ridge=smoothstep(.05,.5,1.-elongation);
          float major=clamp(extent*(.81+.19*ridge),1.18,12.5);
          float minor=max(.92,major*mix(.98,.78,ridge)*max(elongation,.44));
          diameter=clamp(major*4.25,6.,mix(7.,49.,smoothstep(.035,.2,tone)));
          invScale=1./vec2(major,minor);
          // Project once per galaxy. Only the Gaussian profiles vary across its footprint.
          float weight=opacity*mix(1.28,.63,smoothstep(22.,50.,depth));
          float filament=smoothstep(.018,.218,tone);
          float core=smoothstep(.325,.79,tone);
          vec3 haze=weight*mix(vec3(.20,.28,.93),vec3(.23,.64,1.),filament);
          vec3 peak=weight*mix(vec3(.72,.87,1.),vec3(1.,.67,.28),sqrt(core));
          envelopeCol=(.22+.78*filament)*(haze*(2.12-1.34*core)+weight*core*vec3(1.,.51,.18)*1.42);
          ridgeCol=haze*(.29+.71*ridge)*filament*2.65;
          haloCol=peak*(.43+1.16*core);
          coreCol=peak*mix(14.,7.,core);
          gl_PointSize=diameter*pixelRatio;
        }`,
      fragmentShader:`
        varying vec2 axes,invScale;
        varying float diameter;
        varying vec3 envelopeCol, ridgeCol, haloCol, coreCol;
        void main(){
          vec2 p=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);
          float r=dot(p,p);
          if(r>.25)discard;
          p*=diameter;
          vec2 v=vec2(dot(p,axes),dot(p,vec2(axes.y,-axes.x)))*invScale;
          vec2 q=v*v;
          float d2=dot(p,p);
          vec3 rgb=envelopeCol*exp(-.48*(q.x+q.y))+ridgeCol*exp(-1.86*q.x-10.*q.y)
                  +haloCol*exp(-.165*d2)+coreCol*exp(-2.11*d2);
          rgb*=1.-smoothstep(.128,.249,r);
          gl_FragColor=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
        }`,
      transparent:true,depthWrite:false,blending:THREE.CustomBlending,
      // Screen blending keeps overlapping cores distinct from the blue envelope.
      blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,
    });
    cloud.add(new THREE.Points(geometry,material));
    disposables.push(geometry,material);
    controls=new OrbitControls(camera,canvas);
    controls.target.set(0,0,0);
    controls.enableZoom=false;
    controls.enablePan=false;
    controls.enableDamping=false;
    controls.rotateSpeed=.36;
    controls.minPolarAngle=.5;
    controls.maxPolarAngle=2.5;
    // Keep page scrolling natural on touchscreens; keyboard orbit remains available.
    if(window.matchMedia('(pointer: coarse)').matches)controls.enabled=false;
    canvas.style.touchAction='pan-y';
    const draw=()=>{if(!disposed)renderer.render(scene,camera);};
    const tick=(time)=>{
      if(lastTime!==null && time-lastTime<1000/30-1)return;
      if(lastTime!==null)angle+=Math.min((time-lastTime)/1000,.1)*.045;
      lastTime=time;
      cloud.rotation.y=.24*Math.sin(angle);
      draw();
    };
    const schedule=()=>{
      if(disposed)return;
      lastTime=null;
      const active=playing && intersecting && !document.hidden;
      renderer.setAnimationLoop(active ? tick : null);
      host.dataset.rendering=active?'running':'idle';
      toggle.textContent=playing?'Pause motion':'Play motion';
      toggle.setAttribute('aria-pressed',String(!playing));
      host.dataset.motion=playing?'playing':'paused';
      draw();
    };
    const onResize=()=>{
      const {width,height}=host.getBoundingClientRect();
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      const stacked=width<=780;
      // Frame the same slab in the open area beside the headline.
      const gap=Math.max(0,Math.min(1,(width-830)/420));
      cloud.position.set(stacked?2.38:-1.62+1.54*gap,stacked?-.43:-2.8,0);
      cloud.scale.setScalar(stacked ? .735 : 1.19);
      cloud.rotation.z=stacked?-.31:-.37;
      cloud.rotation.x=stacked ? .115 : -.115;
      material.uniforms.viewportHeight.value=height*renderer.getPixelRatio();
      camera.updateProjectionMatrix();
      draw();
    };
    const onToggle=()=>{selectedMotion=true;playing=!playing;schedule();};
    const onReset=()=>{
      camera.position.copy(cameraStart);
      controls.target.set(0,0,0);controls.update();
      angle=0;cloud.rotation.y=0;draw();
    };
    const onKey=(event)=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
      event.preventDefault();
      if(event.key==='Home')onReset();
      else {camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),event.key==='ArrowLeft'?-.1:.1);controls.update();draw();}
    };
    const onPreference=()=>{if(!selectedMotion){playing=!preference.matches;schedule();}};
    const onLost=(event)=>{event.preventDefault();fail();cleanup();};
    const cleanup=()=>{
      if(disposed)return;
      disposed=true;
      renderer.setAnimationLoop(null);
      resizeObserver?.disconnect();intersectionObserver?.disconnect();
      controls.removeEventListener('change',draw);controls.dispose();
      toggle.removeEventListener('click',onToggle);reset.removeEventListener('click',onReset);
      canvas.removeEventListener('keydown',onKey);canvas.removeEventListener('webglcontextlost',onLost);
      document.removeEventListener('visibilitychange',schedule);
      window.removeEventListener('pagehide',onPageHide);
      window.removeEventListener('pageshow',onPageShow);
      preference.removeEventListener('change',onPreference);
      disposables.forEach(item=>item.dispose());renderer.dispose();
    };
    const onPageHide=(event)=>{if(event.persisted)renderer.setAnimationLoop(null);else cleanup();};
    const onPageShow=(event)=>{if(event.persisted)schedule();};
    controls.addEventListener('change',draw);
    toggle.addEventListener('click',onToggle);reset.addEventListener('click',onReset);
    canvas.addEventListener('keydown',onKey);canvas.addEventListener('webglcontextlost',onLost);
    preference.addEventListener('change',onPreference);
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pagehide',onPageHide);
    window.addEventListener('pageshow',onPageShow);
    resizeObserver=new ResizeObserver(onResize);resizeObserver.observe(host);
    intersectionObserver=new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;schedule();});
    intersectionObserver.observe(host);
    onResize();schedule();
    host.dataset.state='ready';
    toggle.disabled=false;reset.disabled=false;
    status.textContent=controls.enabled?'Illustrative cosmic web · drag to orbit':'Illustrative cosmic web';
  } catch(error) {
    if(disposed)return;
    renderer?.setAnimationLoop(null);
    resizeObserver?.disconnect();intersectionObserver?.disconnect();
    controls?.dispose();
    disposables.forEach(item=>item.dispose());
    renderer?.dispose();
    console.warn('Cosmic scene unavailable; static content remains accessible.',error);
    fail();
  }
}
