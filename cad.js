/* Camilo ElectricPro RIC — Editor CAD 1.0
 * Dibujo vectorial 2D, persistencia local y exportación.
 */
(function () {
  "use strict";
  const KEY = "camilo-electricpro-cad-v1";
  const state = { tool:"select", items:[], selected:null, scale:1, ox:0, oy:0,
    drawing:null, start:null, pointer:null, layer:"Instalación", layers:["Instalación","Canalizaciones","Equipos","Cotas","Texto"] };
  const $ = id => document.getElementById(id);
  let canvas, ctx, host, status;

  function init() {
    host = $("planos");
    canvas = $("lienzo");
    if (!host || !canvas || canvas.dataset.cadReady) return;
    canvas.dataset.cadReady = "1";
    ctx = canvas.getContext("2d");
    canvas.setAttribute("aria-label","Área de dibujo CAD");
    canvas.style.touchAction = "none";
    canvas.width = Math.max(900, canvas.clientWidth || 900);
    canvas.height = 560;
    const card = canvas.closest(".card");
    const tools = document.createElement("div");
    tools.className = "cad-shell";
    tools.innerHTML =
      '<div class="cad-top"><div class="cad-tools" role="toolbar" aria-label="Herramientas CAD">' +
      '<button type="button" data-tool="select">↖ Seleccionar</button><button type="button" data-tool="line">／ Línea</button>' +
      '<button type="button" data-tool="polyline">⌁ Polilínea</button><button type="button" data-tool="rect">▱ Rectángulo</button>' +
      '<button type="button" data-tool="circle">◯ Círculo</button><button type="button" data-tool="text">T Texto</button>' +
      '<button type="button" data-tool="pan">✥ Mover vista</button></div>' +
      '<div class="cad-tools"><button type="button" id="cadUndo">↶ Deshacer</button><button type="button" id="cadDelete">Eliminar</button>' +
      '<button type="button" id="cadZoomOut">−</button><button type="button" id="cadZoomIn">＋</button><button type="button" id="cadFit">Ajustar</button></div></div>' +
      '<div class="cad-layout"><div class="cad-work"><div class="cad-canvas-wrap"></div><div class="cad-status" id="cadStatus">Herramienta: Seleccionar · Escala 1:1</div></div>' +
      '<aside class="cad-side"><h3>Propiedades</h3><label for="cadLayer">Capa</label><select id="cadLayer"></select>' +
      '<label for="cadColor">Color</label><input id="cadColor" type="color" value="#e6edf3">' +
      '<label for="cadText">Texto</label><input id="cadText" placeholder="Etiqueta o referencia">' +
      '<button type="button" id="cadApplyText">Insertar texto</button><hr><h3>Proyecto</h3>' +
      '<button type="button" id="cadSave">Guardar plano</button><button type="button" id="cadLoad">Abrir guardado</button>' +
      '<button type="button" id="cadExport">Exportar PNG</button><button type="button" id="cadJson">Exportar CAD (JSON)</button>' +
      '<p class="cad-note">El archivo CAD JSON conserva geometría y capas para continuar editando.</p></aside></div>';
    card.insertBefore(tools, canvas);
    tools.querySelector(".cad-canvas-wrap").appendChild(canvas);
    const style = document.createElement("style");
    style.textContent = ".cad-shell{margin:12px 0;background:#101820;border:1px solid #344454;border-radius:12px;overflow:hidden;color:#e6edf3}.cad-top{padding:8px;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;background:#17232e}.cad-tools{display:flex;gap:6px;flex-wrap:wrap}.cad-shell button{background:#263746;color:#f3f6f8;border:1px solid #536879;border-radius:6px;padding:8px 10px;font-weight:600}.cad-shell button.active{border-color:#d5ad55;background:#514322}.cad-layout{display:grid;grid-template-columns:minmax(0,1fr) 210px}.cad-work{min-width:0}.cad-canvas-wrap{height:min(68vh,680px);min-height:390px;background:#0b1118;overflow:hidden}#lienzo{display:block;width:100%;height:100%;max-width:none;background:#0b1118;cursor:crosshair}.cad-status{padding:7px 10px;background:#17232e;color:#b8c6d2;font:12px Arial}.cad-side{padding:12px;background:#18232d;border-left:1px solid #344454}.cad-side h3{margin:4px 0 12px;color:#d9b45e}.cad-side label{display:block;margin:10px 0 4px;font-size:12px;color:#b8c6d2}.cad-side input,.cad-side select{box-sizing:border-box;width:100%;padding:8px;background:#0d151d;color:#fff;border:1px solid #536879;border-radius:6px}.cad-side button{width:100%;margin-top:7px}.cad-note{font-size:11px;color:#aab7c2;line-height:1.4}.cad-side hr{border:0;border-top:1px solid #344454;margin:16px 0}@media(max-width:700px){.cad-layout{grid-template-columns:1fr}.cad-side{border-left:0;border-top:1px solid #344454;display:grid;grid-template-columns:1fr 1fr;gap:5px}.cad-side h3,.cad-side p,.cad-side hr{grid-column:1/-1}.cad-side label{margin-bottom:0}.cad-side button{margin-top:0}.cad-canvas-wrap{height:55vh;min-height:340px}}";
    document.head.appendChild(style);
    const layer = $("cadLayer");
    state.layers.forEach(name => { const o=document.createElement("option"); o.value=name; o.textContent=name; layer.appendChild(o); });
    tools.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>setTool(b.dataset.tool)));
    $("cadUndo").onclick=undo; $("cadDelete").onclick=removeSelected;
    $("cadZoomIn").onclick=()=>zoom(1.25); $("cadZoomOut").onclick=()=>zoom(.8); $("cadFit").onclick=fit;
    $("cadSave").onclick=save; $("cadLoad").onclick=load; $("cadExport").onclick=exportPNG; $("cadJson").onclick=exportJSON;
    $("cadApplyText").onclick=insertText;
    layer.onchange=()=>{state.layer=layer.value;};
    $("cadColor").onchange=()=>{if(state.selected!==null){state.items[state.selected].color=$("cadColor").value;render();}};
    canvas.addEventListener("pointerdown",down); canvas.addEventListener("pointermove",move);
    canvas.addEventListener("pointerup",up); canvas.addEventListener("pointercancel",up); canvas.addEventListener("dblclick",finishPolyline); document.addEventListener("keydown",e=>{if(e.key==="Escape")finishPolyline();});
    canvas.addEventListener("wheel",e=>{e.preventDefault();zoom(e.deltaY<0?1.12:.89);},{passive:false});
    window.addEventListener("resize",resize);
    resize(); render(); setTool("select");
  }
  function resize(){if(!canvas)return;const r=canvas.getBoundingClientRect();if(r.width<2)return;const d=Math.min(window.devicePixelRatio||1,2);const w=Math.round(r.width*d),h=Math.round(r.height*d);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;ctx.setTransform(d,0,0,d,0,0);render();}}
  function dimensions(){const r=canvas.getBoundingClientRect();return {w:r.width,h:r.height};}
  function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  function world(p){return {x:(p.x-state.ox)/state.scale,y:(p.y-state.oy)/state.scale};}
  function setTool(t){state.tool=t;host.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.tool===t));status=$("cadStatus");status.textContent="Herramienta: "+({select:"Seleccionar",line:"Línea",polyline:"Polilínea",rect:"Rectángulo",circle:"Círculo",text:"Texto",pan:"Mover vista"}[t]||t)+" · Zoom "+Math.round(state.scale*100)+"%";}
  function grid(w,h){ctx.save();ctx.fillStyle="#0b1118";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#1b2a36";ctx.lineWidth=.6;const step=25*state.scale;const sx=((state.ox%step)+step)%step,sy=((state.oy%step)+step)%step;for(let x=sx;x<w;x+=step){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=sy;y<h;y+=step){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}ctx.strokeStyle="#34495a";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(state.ox,0);ctx.lineTo(state.ox,h);ctx.moveTo(0,state.oy);ctx.lineTo(w,state.oy);ctx.stroke();ctx.restore();}
  function drawItem(it,selected){ctx.save();ctx.translate(state.ox,state.oy);ctx.scale(state.scale,state.scale);ctx.strokeStyle=it.color||"#e6edf3";ctx.fillStyle=it.color||"#e6edf3";ctx.lineWidth=(selected?2.2:1.5)/state.scale;ctx.setLineDash(it.layer==="Cotas"?[6/state.scale,4/state.scale]:[]);ctx.beginPath();if(it.type==="line"){ctx.moveTo(it.x1,it.y1);ctx.lineTo(it.x2,it.y2);ctx.stroke();}else if(it.type==="rect"){ctx.strokeRect(it.x,it.y,it.w,it.h);}else if(it.type==="circle"){ctx.arc(it.x,it.y,it.r,0,Math.PI*2);ctx.stroke();}else if(it.type==="polyline"){it.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}else if(it.type==="text"){ctx.font=(16/state.scale)+"px Arial";ctx.fillText(it.text,it.x,it.y);}if(selected){const b=bounds(it);ctx.setLineDash([4/state.scale,3/state.scale]);ctx.strokeStyle="#e5b84f";ctx.strokeRect(b.x-5,b.y-5,b.w+10,b.h+10);}ctx.restore();}
  function render(){if(!ctx)return;const d=dimensions();grid(d.w,d.h);state.items.forEach((it,i)=>drawItem(it,i===state.selected));if(state.drawing)drawItem(state.drawing,false);}
  function bounds(it){if(it.type==="line"||it.type==="polyline"){const pts=it.type==="line"?[{x:it.x1,y:it.y1},{x:it.x2,y:it.y2}]:it.points;const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);return{x:Math.min(...xs),y:Math.min(...ys),w:Math.max(1,Math.max(...xs)-Math.min(...xs)),h:Math.max(1,Math.max(...ys)-Math.min(...ys))};}if(it.type==="circle")return{x:it.x-it.r,y:it.y-it.r,w:it.r*2,h:it.r*2};if(it.type==="text")return{x:it.x,y:it.y-16,w:Math.max(20,it.text.length*9),h:20};return{x:Math.min(it.x,it.x+it.w),y:Math.min(it.y,it.y+it.h),w:Math.abs(it.w),h:Math.abs(it.h)};}
  function hit(p){const q=world(p);for(let i=state.items.length-1;i>=0;i--){const b=bounds(state.items[i]);if(q.x>=b.x-8&&q.x<=b.x+b.w+8&&q.y>=b.y-8&&q.y<=b.y+b.h+8)return i;}return null;}
  function down(e){canvas.setPointerCapture(e.pointerId);const p=point(e),q=world(p);state.pointer=p;state.start=q;if(state.tool==="select"){state.selected=hit(p);if(state.selected!==null)state.dragOffset={x:q.x-bounds(state.items[state.selected]).x,y:q.y-bounds(state.items[state.selected]).y};}else if(state.tool==="pan"){state.panOrigin={x:state.ox,y:state.oy};}else if(state.tool==="line")state.drawing={type:"line",x1:q.x,y1:q.y,x2:q.x,y2:q.y,color:$("cadColor").value,layer:state.layer};else if(state.tool==="rect")state.drawing={type:"rect",x:q.x,y:q.y,w:0,h:0,color:$("cadColor").value,layer:state.layer};else if(state.tool==="circle")state.drawing={type:"circle",x:q.x,y:q.y,r:0,color:$("cadColor").value,layer:state.layer};else if(state.tool==="polyline"){if(!state.drawing)state.drawing={type:"polyline",points:[q],color:$("cadColor").value,layer:state.layer};else state.drawing.points.push(q);}else if(state.tool==="text")insertTextAt(q);render();}
  function move(e){if(!state.pointer)return;const p=point(e),q=world(p);if(state.tool==="pan"){state.ox=state.panOrigin.x+(p.x-state.pointer.x);state.oy=state.panOrigin.y+(p.y-state.pointer.y);}else if(state.tool==="select"&&state.selected!==null&&e.buttons){const it=state.items[state.selected];const dx=q.x-state.start.x,dy=q.y-state.start.y;translate(it,dx,dy);state.start=q;}else if(state.drawing){if(state.drawing.type==="line"){state.drawing.x2=q.x;state.drawing.y2=q.y;}if(state.drawing.type==="rect"){state.drawing.w=q.x-state.drawing.x;state.drawing.h=q.y-state.drawing.y;}if(state.drawing.type==="circle")state.drawing.r=Math.hypot(q.x-state.drawing.x,q.y-state.drawing.y);}render();}
  function finishPolyline(){if(state.drawing&&state.drawing.type==="polyline"){if(state.drawing.points.length>1)state.items.push(state.drawing);state.drawing=null;render();}}
  function up(){state.pointer=null;if(state.drawing&&state.drawing.type!=="polyline"){if(state.drawing.type!=="circle"||state.drawing.r>1)state.items.push(state.drawing);state.drawing=null;}render();}
  function translate(it,dx,dy){if(it.type==="line"){it.x1+=dx;it.x2+=dx;it.y1+=dy;it.y2+=dy;}else if(it.type==="polyline")it.points.forEach(p=>{p.x+=dx;p.y+=dy;});else{it.x+=dx;it.y+=dy;}}
  function insertText(){const v=$("cadText").value.trim();if(v)insertTextAt({x:40-state.ox/state.scale,y:60-state.oy/state.scale},v);}
  function insertTextAt(p,v){const value=v||$("cadText").value.trim();if(!value)return;state.items.push({type:"text",x:p.x,y:p.y,text:value,color:$("cadColor").value,layer:state.layer});render();}
  function removeSelected(){if(state.selected!==null){state.items.splice(state.selected,1);state.selected=null;render();}}
  function undo(){if(state.items.length)state.items.pop();state.selected=null;render();}
  function zoom(f){const d=dimensions(),cx=d.w/2,cy=d.h/2;state.ox=cx-(cx-state.ox)*f;state.oy=cy-(cy-state.oy)*f;state.scale=Math.max(.2,Math.min(5,state.scale*f));setTool(state.tool);render();}
  function fit(){state.scale=1;state.ox=40;state.oy=40;render();setTool(state.tool);}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({items:state.items,layers:state.layers,layer:state.layer,name:$("nombrePlano")?.value||"Plano eléctrico"}));status.textContent="Plano guardado en este dispositivo."; }catch(e){status.textContent="No se pudo guardar: almacenamiento no disponible.";}}
  function load(){try{const data=JSON.parse(localStorage.getItem(KEY)||"null");if(!data){status.textContent="No hay un plano guardado.";return;}state.items=Array.isArray(data.items)?data.items:[];state.layers=Array.isArray(data.layers)?data.layers:state.layers;state.layer=data.layer||state.layers[0];state.selected=null;render();status.textContent="Plano recuperado."; }catch(e){status.textContent="El archivo guardado no se pudo leer.";}}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function exportPNG(){const a=document.createElement("a");a.download="plano-electrico.png";a.href=canvas.toDataURL("image/png");a.click();}
  function exportJSON(){const data={format:"CamiloElectricProCAD",version:1,items:state.items,layers:state.layers};download(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),"plano-electrico.cad.json");}
  window.CamiloCAD={getState:()=>JSON.parse(JSON.stringify(state)),save,load,fit};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
  document.addEventListener("electricpro:modulos-listos",init);
})();