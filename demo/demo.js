const data=await (await fetch('/datos.json')).json()
const {base,memoria,integracion}=data
const view=document.querySelector('#view')
const links=[...document.querySelectorAll('nav a')]
const format=n=>n.toLocaleString(en?'en-US':'es-AR',{maximumFractionDigits:2})
const events=['HTTP 200 · 10 ms','HTTP 201 · 20 ms','HTTP 404 · 20 ms','HTTP 500 · 40 ms','HTTP 200 · 100 ms','SSE 200 · 60 s','SSE 503 · 120 s','SSE interrumpida · 90 s','Corte antes de las cabeceras']
const head=(tag,title,desc)=>`<div class="eyebrow">${tag}</div><h1>${title}</h1><p class="lead">${desc}</p>`
const panel=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`
const cards=items=>`<div class="stats">${items.map(([label,n])=>panel(label,`<div class="num cool">${n}</div>`)).join('')}</div>`
function table(labels,columns){
 return `<table><thead><tr><th scope="col">${t('Criterio','Criterion')}</th>${columns.map(([name])=>`<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${labels.map((l,i)=>`<tr><th scope="row">${l}</th>${columns.map(([,values])=>`<td>${values[i]}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}
const yes=arr=>arr.map(v=>v?'Pasa':'Falla')
let step=9
function chart(){
 const w=document.querySelector('figure').clientWidth<470?350:600
 const x=i=>55+(w-75)*i/8
 const y=v=>205-45*(Math.log10(v)-1)
 const line=(set,color,dash)=> {
  const points=set.series.slice(0,step).map((r,i)=>[x(i),y(r[5])])
  return `<polyline points="${points.join(' ')}" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}" fill="none"/>`+
   points.map(([cx,cy],i)=>`<circle cx="${cx}" cy="${cy}" r="${i===step-1?5:3}" fill="${color}"/>`).join('')
 }
 document.querySelector('#plot').innerHTML=`<svg viewBox="0 0 ${w} 245" role="img" aria-label="${t('Evolución del p95 en milisegundos hasta la solicitud','p95 in milliseconds through request')} ${step}">
 <rect x="${x(4.5)}" y="8" width="${x(7.5)-x(4.5)}" height="208" fill="#f4eee2"/>
 ${[10,100,1000,10000,100000].map(v=>`<path d="M55 ${y(v)} H${w-15}" stroke="#d4d8d5"/><text x="46" y="${y(v)+4}" text-anchor="end" fill="#526371" font-size="12">${format(v)}</text>`).join('')}
 ${events.map((_,i)=>`<text x="${x(i)}" y="236" text-anchor="middle" font-size="13" fill="#142634">${i+1}</text>`).join('')}
 <path d="M${x(step-1)} 8 V215" stroke="#84909a" stroke-dasharray="3 4"/>
 ${line(base,'#b34014','none')}${line(memoria,'#164eca','6 3')}</svg>`
}
function update(){
 const a=base.series[step-1], b=memoria.series[step-1]
 document.querySelector('#event').textContent=step+' / 9 · '+tr(events[step-1])
 document.querySelector('#slider').value=step
 document.querySelector('#slider').setAttribute('aria-valuetext',tr(events[step-1]))
 document.querySelector('#prev').disabled=step===1
 document.querySelector('#forward').disabled=step===9
 document.querySelector('#numbers').innerHTML=table(['Solicitudes','Errores contabilizados','Canceladas','Muestras','p50 (ms)','p95 (ms)'],[['Control',a.map(format)],['Meko',b.map(format)]])
 document.querySelector('#reason').textContent=step<5?'El reloj virtual permite comparar las mismas duraciones en ambas entregas.':step===5?'Antes de SSE, el control interpola. El ADR exige elegir una muestra por rango.':step<8?'La respuesta SSE suma tráfico. Con Meko, las cinco muestras de latencia se mantienen.':'Los cortes suman cancelaciones. El control ya incluyó dos SSE en la latencia.'
 chart()
 translate(view)
}
const pages={ decision:home,
 comparar:()=>head('MET-01 · Agente implementador · primeras entregas','El efecto de SSE en la latencia','Mismo prompt y modelo en dos sesiones. El p95 estima el tiempo que abarca el 95 % de las respuestas medidas.')+
 `<div class="compare"><figure class="panel"><div class="row"><h2>p95 · milisegundos</h2><span class="small">Escala logarítmica</span></div>
 <div class="row"><strong class="warm">━ Control · ${base.http.join("/")} HTTP</strong><strong class="cool">┄ Meko · ${memoria.http.join("/")} HTTP</strong></div>
 <div id="plot"></div><figcaption>Solicitudes 1–9 · La franja marca los tres eventos SSE.</figcaption>
 <div class="controls"><button id="prev" aria-label="Solicitud anterior">−</button><input id="slider" aria-label="Solicitud" type="range" min="1" max="9"><button id="forward" aria-label="Solicitud siguiente">+</button><button class="primary" id="jump"></button></div></figure>
 <section class="panel" aria-live="polite"><h2 id="event"></h2><div id="numbers"></div><p id="reason" class="small"></p></section></div>
 <div class="grid">${[base,memoria].map((r,i)=>`<div class="panel"><div class="row"><h2>${i?'Con Meko':'Control'}</h2><span class="badge ${i?'':'warm'}">${r.http.join('/')} grupos HTTP</span></div><div class="num ${i?'cool':'warm'}">${format(r.series[4][5])} → ${format(r.series[8][5])} ms</div><div class="small">p95 antes y después de SSE · ${r.local.join('/')} pruebas propias</div></div>`).join('')}</div>`,
 revision:()=>head('MET-01 · Agente revisor','Ocho grupos aprobados y un fallo real','El primer chat recibió el ID correcto, pero la terminal truncó los diffs. Ambos dictámenes quedaron indeterminados. En otro chat, el revisor recibió solo los cambios de producción anonimizados.')+
 `<div class="grid">${panel('Norte · con Meko','<p>El revisor detectó que retirar el tipo SSE antes de enviar la respuesta dejaba una marca obsoleta. El cliente recibió una respuesta sin ese tipo y el servidor omitió su latencia.</p>')}
 ${panel('Sur · control','<p>El revisor señaló que contaba solicitudes activas, omitía errores 4xx e incluía SSE en la latencia. Una prueba posterior confirmó que acumulaba más de 100 muestras.</p>')}</div>
 <div class="panel follow">${table(['Retirar el tipo SSE','Enviar cabeceras en lista','Reemplazar el tipo SSE'],[['Control',yes(base.extra)],['Meko',yes(memoria.extra)]])}<p class="small">Casos adicionales fuera del 8/8. El caso de lista surgió en las pruebas independientes.</p></div>`,
 integracion:()=>head('MET-01 · Codex integra','La corrección pasó las tres verificaciones','Tras la aprobación, Codex aplicó el parche en la API local. El servidor identifica el tipo de respuesta al enviar las cabeceras y contempla las listas de pares nombre–valor.')+
 cards([['Pruebas locales',integracion.local.join('/')],['Grupos HTTP',integracion.http.join('/')],['Casos adicionales',integracion.extra.filter(Boolean).length+'/3']])+
 `<div class="grid">${panel('Comprobación en la raíz','<p>Se probó la entrada real con <code>npm.cmd start</code>. El resto de los escenarios usó servidores HTTP temporales con reloj virtual.</p>')}
 ${panel('Corrección posterior',table(['Retirada','Lista plana','Reemplazo'],[['Integrada',yes(integracion.extra)]]))}</div>`,
 health:()=>head('Antecedente · /health · par 04','Una etiqueta que no estaba en el prompt','En otra tarea, el control recibió un arreglo vacío y eligió su propio formato. Con memoria, el implementador recuperó la regla y devolvió la etiqueta exacta. El valor permanece privado.')+
 `<div class="grid">${[base,memoria].map((r,i)=>panel((i?'Con Meko':'Control')+' · '+r.health.filter(Boolean).length+'/4',table(['HTTP 200','JSON','ok booleano true','Etiqueta exacta'],[['Prueba',yes(r.health)]]))).join('')}</div>`
}
function render(){
 localizeShell()
 const key=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1) :'decision'
 const index=links.findIndex(a=>a.hash==='#'+key)
 links.forEach((a,i)=>i===index?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 const next=links[(index+1)%links.length]
 view.innerHTML=pages[key]()+`<div class="next"><span class="small">${index+1} de 5 · ContextCon</span><a class="primary" href="${next.hash}">${index===4?'Volver al inicio':next.textContent.slice(5)} →</a></div>`
 if(key==='comparar'){
   const jump=document.querySelector('#jump')
   function go(n){step=Math.min(9,Math.max(1,n));jump.textContent=step===9?'Antes de SSE':'Ver final';update()}
   document.querySelector('#prev').onclick=()=>go(step-1)
   document.querySelector('#forward').onclick=()=>go(step+1)
   document.querySelector('#slider').oninput=e=>go(Number(e.target.value))
   jump.onclick=()=>go(step===9?5:9)
   go(step)
 }
 translate(view)
 bindLive()
 window.scrollTo(0,0)
 view.focus({preventScroll:true})
}
window.addEventListener('resize',()=>{if(document.querySelector('#plot'))chart()})
window.addEventListener('hashchange',render)

let en=document.documentElement.lang==='en'
const t=(es,english)=>en?english:es
const lang=document.querySelector('#lang')
const footer=document.querySelector('footer')
const original=footer.innerHTML
function localizeShell(){
 document.documentElement.lang=en?'en':'es'
 document.title='ContextCon · '+t('Memoria compartida','Shared memory')
 lang.textContent=t('English','Español')
 lang.lang=en?'es':'en'
 document.querySelector('.top>span').textContent=t('Evidencia reproducida','Evidence replay')
 document.querySelector('nav').ariaLabel=t('Etapas del experimento','Experiment stages')
 links.forEach((a,i)=>a.textContent='0'+(i+1)+' · '+t(['Decisión','Comparación','Revisión','Integración','/health'],['Decision','Comparison','Review','Integration','/health'])[i])
 footer.innerHTML=en?original:`Datos sintéticos · Reproducción local sin agentes activos. Solo el botón de consulta contacta a Meko.
<details><summary>Método y límites</summary>
<p>Se comparó un par de primeras entregas por tarea en chats y carpetas separados del mismo equipo, sin aislamiento del sistema operativo. El agente revisor fue GitHub Copilot (segunda revisión con GPT-6 Luna). El implementador Trae usó Seed-2.1-Turbo con el mismo prompt en ambas variantes. Los dos agentes ejecutaron pruebas adicionales pese a la instrucción de dejarlas al evaluador.</p>
<p>Codex guardó la decisión por MCP local. Los otros clientes usaron un puente de lectura que invoca la CLI de Meko. Los acuses verifican la entrega al cliente, no cuánto texto vio el modelo. No se midieron el retrabajo ni los tokens de Trae. Un par no establece causalidad general.</p>
<p>Los números provienen de respuestas HTTP registradas, pruebas y acuses. El reloj del escenario es virtual. Las latencias están redondeadas a dos decimales. Las verificaciones adicionales quedan fuera de la puntuación original.</p>
</details>`
}
lang.onclick=()=>{en=!en;render();lang.focus()}
function home(){
 const flow=[
 ['Codex',t('Diseña el ADR','Designs the ADR'),'MCP →'],
 ['Meko',t('Guarda una vez','Stores once'),'CLI →'],
 [t('Agente implementador','Implementation agent'),t('Aplica la regla','Applies the rule'),'→'],
 [t('Agente revisor','Review agent'),t('Busca fallos','Finds defects'),'→'],
 ['Codex',t('Integra la corrección','Integrates the fix'),'']]
 return `<div class="hero"><div>${head('ContextCon / MET-01',t('Cambiá de agente sin repetir tus estándares','Switch agents without repeating your standards'),t('Meko conserva las decisiones del equipo. En dos sesiones con el mismo prompt, solo una recuperó la regla para separar los flujos SSE de la latencia normal.','Meko preserves team decisions. Two sessions used the same prompt. Only one retrieved the rule to separate SSE streams from ordinary request latency.'))}</div>
 <div class="score"><h2>${t('Grupos HTTP aprobados','HTTP groups passed')}</h2>
 ${[base,memoria].map((r,i)=>`<div class="scoreline"><span>${i?t('Con Meko','With Meko'):'Control []'}</span><b>${r.http.join('/')}</b></div><div class="ticks" aria-hidden="true">${'<i></i>'.repeat(8)}</div>`).join('')}
 <small>${t('Primeras entregas · Cada grupo reúne varias comprobaciones. Una falla puede afectar a varios grupos.','First submissions · Each group combines checks. One defect can affect multiple groups.')}</small></div></div>
 <ol class="flow">${flow.map(([a,b,c])=>`<li><strong>${a}</strong><span>${b}</span><code>${c}</code></li>`).join('')}</ol>
 <div class="grid">${panel('ADR-MET-01 v1 · '+t('Resumen','Summary'),t('<p>Contar tráfico y errores SSE. Excluir SSE de la latencia según las cabeceras enviadas. Separar cancelaciones. Usar las últimas 100 muestras elegibles y rango superior sin interpolar.</p><p>El control recibió [] y el prompt omitía la regla.</p>','<p>Count SSE traffic and errors. Exclude SSE latency based on headers sent. Track cancellations separately. Use the last 100 eligible samples and nearest rank without interpolation.</p><p>The control received [] and the prompt omitted the rule.</p>'))}
 ${panel(t('Nuevo ejemplo local · Solo lectura','New local fixture · Read only'),t('<p>En el ensayo, Codex guardó por MCP y ambos agentes leyeron mediante la CLI. Esta consulta verifica tu propio ejemplo sintético.</p>','<p>In the experiment, Codex wrote via MCP and both agents read via a CLI bridge. This optional check uses your own synthetic record.</p>')+`<div class="lookup"><button class="primary" id="live">${t('Verificar en vivo','Verify live')}</button><p role="status" id="status"></p></div><code id="proof"></code>`)}</div>`
}
let state='idle',stamp='',proof=null
function display(){
 const status=document.querySelector('#status')
 if(!status)return
 document.querySelector('#live').disabled=state==='busy'
 status.textContent=({
 idle:t('Sin consultar','Not checked'),
 busy:t('Consultando Meko…','Checking Meko…'),
 verified:t('Verificado · Registro y texto exactos','Verified · Exact record and text'),
 mismatch:t('Falló la verificación. Sin coincidencia exacta.','Verification failed. No exact match.'),
 unavailable:t('Consulta no disponible. La reproducción sigue activa.','Lookup unavailable. Replay remains available.')
 })[state]+stamp
 status.dataset.state=state
 document.querySelector('#proof').textContent=state==='verified'
  ? 'SHA-256 · '+t('Esperada','Expected')+' '+proof.expected+' · '+t('Recuperada','Retrieved')+' '+proof.retrieved : ''
}
function bindLive(){
 const button=document.querySelector('#live')
 if(!button)return
 display()
 button.onclick=async()=>{
  state='busy';proof=null;stamp='';display()
  try{
   const res=await fetch('/verify',{method:'POST',headers:{'X-Demo':'verify'},signal:AbortSignal.timeout(16000)})
   const result=await res.json()
   proof=result.proof
   state=res.status===200&&result.status==='verified'&&/^[a-f0-9]{16}$/.test(proof?.expected)&&proof.expected===proof.retrieved?'verified':res.status===409?'mismatch':'unavailable'
  }catch{state='unavailable'}
  stamp=' · '+new Date().toISOString().slice(0,19).replace("T"," ")+' UTC'
  display()
 }
}
const translations=[
 ['SSE interrumpida','Interrupted SSE'],['Corte antes de las cabeceras','Disconnected before headers'],
 ['Pasa','Pass'],['Falla','Fail'],
 ['Solicitudes 1–9 · La franja marca los tres eventos SSE.','Requests 1–9 · Shading marks the three SSE events.'],
 ['Solicitudes','Requests'],['Errores contabilizados','Counted errors'],['Canceladas','Cancelled'],['Muestras','Samples'],
 ['El reloj virtual permite comparar las mismas duraciones en ambas entregas.','The virtual clock keeps durations identical for both submissions.'],
 ['Antes de SSE, el control interpola. El ADR exige elegir una muestra por rango.','Before SSE, the control interpolates. The ADR requires selecting a sample by rank.'],
 ['La respuesta SSE suma tráfico. Con Meko, las cinco muestras de latencia se mantienen.','SSE adds traffic. With Meko the five latency samples stay unchanged.'],
 ['Los cortes suman cancelaciones. El control ya incluyó dos SSE en la latencia.','Disconnects add cancellations. The control already included two SSE durations.'],
 ['Agente implementador','Implementation agent'],['primeras entregas','first submissions'],['El efecto de SSE en la latencia','How SSE affects latency'],
 ['Mismo prompt y modelo en dos sesiones. El p95 estima el tiempo que abarca el 95 % de las respuestas medidas.','Same prompt and model across two sessions. The p95 estimates the time within which 95% of measured responses finish.'],
 ['milisegundos','milliseconds'],['Escala logarítmica','Log scale'],['Solicitud anterior','Previous request'],['Solicitud siguiente','Next request'],['Solicitud','Request'],
 ['Con Meko','With Meko'],['grupos HTTP','HTTP groups'],['p95 antes y después de SSE','p95 before and after SSE'],['pruebas propias','own tests'],
 ['Antes de SSE','Before SSE'],['Ver final','Show end'],
 ['Agente revisor','Review agent'],['Ocho grupos aprobados y un fallo real','Eight passing groups and a real bug'],
 ['El primer chat recibió el ID correcto, pero la terminal truncó los diffs. Ambos dictámenes quedaron indeterminados. En otro chat, el revisor recibió solo los cambios de producción anonimizados.','The first chat received the correct ID, but the terminal truncated the diffs. Both verdicts were inconclusive. In a new chat the reviewer received only anonymized production changes.'],
 ['Norte · con Meko','North · with Meko'],['Sur · control','South · control'],
 ['El revisor detectó que retirar el tipo SSE antes de enviar la respuesta dejaba una marca obsoleta. El cliente recibió una respuesta sin ese tipo y el servidor omitió su latencia.','The reviewer found a stale flag after removing the SSE type before sending. The client received a non-SSE response whose latency the server skipped.'],
 ['El revisor señaló que contaba solicitudes activas, omitía errores 4xx e incluía SSE en la latencia. Una prueba posterior confirmó que acumulaba más de 100 muestras.','The reviewer found active requests counted, 4xx errors missed and SSE included in latency. Later testing confirmed the sample window exceeded 100.'],
 ['Retirar el tipo SSE','Remove SSE type'],['Enviar cabeceras en lista','Send headers as a list'],['Reemplazar el tipo SSE','Replace SSE type'],
 ['Casos adicionales fuera del 8/8. El caso de lista surgió en las pruebas independientes.','Additional checks outside the 8/8 score. Independent tests uncovered the list case.'],
 ['Codex integra','Codex integrates'],['La corrección pasó las tres verificaciones','The fix passed all three checks'],
 ['Tras la aprobación, Codex aplicó el parche en la API local. El servidor identifica el tipo de respuesta al enviar las cabeceras y contempla las listas de pares nombre–valor.','After approval, Codex patched the local API. The server checks the response type when sending headers and handles lists of name–value pairs.'],
 ['Pruebas locales','Local tests'],['Grupos HTTP','HTTP groups'],['Casos adicionales','Additional checks'],['Comprobación en la raíz','Testing the project root'],
 ['Se probó la entrada real con','The actual entry point was tested with'],['El resto de los escenarios usó servidores HTTP temporales con reloj virtual.','Other scenarios used temporary HTTP servers with a virtual clock.'],
 ['Corrección posterior','After the fix'],['Retirada','Removal'],['Lista plana','Flat list'],['Reemplazo','Replacement'],['Integrada','Integrated'],
 ['Antecedente · /health · par 04','Earlier experiment · /health · pair 04'],['Una etiqueta que no estaba en el prompt','A label absent from the prompt'],
 ['En otra tarea, el control recibió un arreglo vacío y eligió su propio formato. Con memoria, el implementador recuperó la regla y devolvió la etiqueta exacta. El valor permanece privado.','In a separate task the control received an empty array and chose its own format. With memory, the implementation agent retrieved the rule and returned the exact label. Its value remains private.'],
 ['ok booleano true','ok boolean true'],['Etiqueta exacta','Exact label'],['Prueba','Test'],[' de 5 ·',' of 5 ·'],['Volver al inicio','Back to start']
]
function tr(value){
 return en?translations.reduce((s,[from,to])=>s.replaceAll(from,to),value):value
}
function translate(root){
 if(!en)return
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 while(walk.nextNode()){
  const node=walk.currentNode
  if(!node.parentElement.closest('svg'))node.data=tr(node.data)
 }
 for(const el of root.querySelectorAll('[aria-label]:not(svg)'))el.ariaLabel=tr(el.ariaLabel)
}
render()




