const data=await (await fetch('./datos.json')).json()
const {base,memoria,integracion}=data
const followups=await (await fetch('./followups.json')).json()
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
const pages={ decision:home,learn:learnPage,native:nativePage,ablation:ablationPage,cycle:cyclePage,version:versionPage,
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
 <div class="panel follow">${table(['Retirar el tipo SSE','Enviar cabeceras en lista','Reemplazar el tipo SSE'],[['Control',yes(base.extra)],['Meko',yes(memoria.extra)]])}<p class="small">Casos adicionales fuera del 8/8. El caso de lista surgió en las pruebas independientes. Control: 2/3; Meko: 1/3.</p></div>`,
 integracion:()=>head('MET-01 · Codex integra','La corrección pasó las tres verificaciones','Tras la aprobación, Codex aplicó el parche en la API local. El servidor identifica el tipo de respuesta al enviar las cabeceras y contempla las listas de pares nombre–valor.')+
 cards([['Pruebas locales', '16/16'],['Grupos HTTP',integracion.http.join('/')],['Casos adicionales',integracion.extra.filter(Boolean).length+'/3']])+
 `<div class="grid">${panel('Comprobación en la raíz','<p>Se probó la entrada real con <code>npm.cmd start</code>. El resto de los escenarios usó servidores HTTP temporales con reloj virtual.</p>')}
 ${panel('Corrección posterior',table(['Retirada','Lista plana','Reemplazo'],[['Integrada',yes(integracion.extra)]]))}</div>`,
 health:()=>head('Antecedente · /health · par 04','Una etiqueta que no estaba en el prompt','En otra tarea, el control recibió un arreglo vacío y eligió su propio formato. Con memoria, el implementador recuperó la regla y devolvió la etiqueta exacta. El valor permanece privado.')+
 `<div class="grid">${[base,memoria].map((r,i)=>panel((i?'Con Meko':'Control')+' · '+r.health.filter(Boolean).length+'/4',table(['HTTP 200','JSON','ok booleano true','Etiqueta exacta'],[['Prueba',yes(r.health)]]))).join('')}</div>`
}
function render(){
 localizeShell()
 const key=Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1) :'cycle'
 const index=links.findIndex(a=>a.hash==='#'+key)
 links.forEach((a,i)=>i===index?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 const next=links[(index+1)%links.length]
 view.innerHTML=pages[key]()+`<div class="next"><span class="small">${index+1} ${t('de','of')} ${links.length} · ContextCon</span><a class="primary" href="${next.hash}">${index===links.length-1?'Volver al inicio':next.textContent.slice(5)} →</a></div>`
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
 links.forEach((a,i)=>a.textContent=String(i+1).padStart(2,'0')+' · '+t(['Traspaso automático','Versiones de política','Decisión','Comparación','Revisión','Integración','/health','LEARN-01','MCP elegido por el agente','Ablación'],['Automatic handoff','Policy versions','Decision','Comparison','Review','Integration','/health','LEARN-01','Agent-chosen MCP','Ablation'])[i])
 footer.innerHTML=en?original:`Datos sintéticos · Reproducción interactiva de resultados registrados, sin agentes activos ni conexión en vivo a Meko.
<details><summary>Método y límites</summary>
<p>Empezá por AUTO-CYCLE y VERSION-R1. AUTO-CYCLE documenta flujos de DeepSeek supervisado y Codex sin intervención. El revisor conocía el caso fallido; no hubo control de reparación sin memoria. Fallaron los intentos de OpenCode por consola y el primer intento Codex; la ejecución sin intervención exitosa conservó la respuesta MCP original exacta. VERSION-R1 compara un ADR desactualizado, Meko y un ADR sincronizado (4/9, 9/9, 9/9); una corrida por condición, sin afirmar causalidad general ni ahorro de tokens. Las reproducciones verifican resultados registrados, no autenticidad histórica ni inferencia en vivo.</p>
<p>MET-01 anterior: se comparó un par de primeras entregas por tarea en chats y carpetas separados del mismo equipo, sin aislamiento del sistema operativo. El agente revisor fue GitHub Copilot (segunda revisión con GPT-6 Luna). El implementador Trae usó Seed-2.1-Turbo con el mismo prompt en ambas variantes. Los dos agentes ejecutaron pruebas adicionales pese a la instrucción de dejarlas al evaluador.</p>
<p>Codex guardó la decisión por MCP local. Los otros clientes usaron un puente de lectura que invoca la CLI de Meko. Los acuses verifican la entrega al cliente, no cuánto texto vio el modelo. No se midieron el retrabajo ni los tokens de Trae. Un par no establece causalidad general.</p>
<p>LEARN-01 compara tres primeras entregas y una reparación separada. NATIVE-01 usa una consulta elegida por el agente a través de un MCP acotado, cuyas llamadas se registraron y recuperaron en una conversación de Meko. Son acuses registrados, no trazas nativas de razonamiento. No medimos ventajas frente a un ADR equivalente.</p><p>Los números provienen de respuestas HTTP registradas, pruebas y acuses. El reloj del escenario es virtual. Las latencias están redondeadas a dos decimales. Las verificaciones adicionales quedan fuera de la puntuación original.</p>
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
 return `<div class="hero"><div>${head('ContextCon / agent memory',t('Cambiá de agente sin repetir tus estándares','Switch agents without repeating your standards'),t('Meko conserva las decisiones del equipo. En dos sesiones con el mismo prompt, solo una recuperó la regla para separar los flujos SSE de la latencia normal.','Meko preserves team decisions. Two sessions used the same prompt. Only one retrieved the rule to separate SSE streams from ordinary request latency.'))}</div>
 <div class="score"><h2>${t('Grupos HTTP aprobados','HTTP groups passed')}</h2>
 ${[base,memoria].map((r,i)=>`<div class="scoreline"><span>${i?t('Con Meko','With Meko'):'Control []'}</span><b>${r.http.join('/')}</b></div><div class="ticks" aria-hidden="true">${'<i></i>'.repeat(8)}</div>`).join('')}
 <small>${t('Primeras entregas · Cada grupo reúne varias comprobaciones. Una falla puede afectar a varios grupos.','First submissions · Each group combines checks. One defect can affect multiple groups.')}</small></div></div>
 <div class="follow latest"><h2>${t('Evidencia adicional: consulta elegida por el agente','Supporting evidence: agent-chosen retrieval')}</h2><p>${t('OpenCode eligió su búsqueda, recuperó el estándar y un artefacto de Meko y aprobó 8/8 verificaciones.','OpenCode chose its own query, retrieved the standard and an artifact from Meko, and passed 8/8 checks.')}</p><a class="primary" href="#native">${t('Ver evidencia MCP','See MCP evidence')} →</a><a href="#learn">${t('Ver comparación LEARN-01','See LEARN-01 comparison')}</a></div>
 <ol class="flow">${flow.map(([a,b,c])=>`<li><strong>${a}</strong><span>${b}</span><code>${c}</code></li>`).join('')}</ol>
 <div class="grid">${panel('ADR-MET-01 v1 · '+t('Resumen','Summary'),t('<p>Contar tráfico y errores SSE. Excluir SSE de la latencia según las cabeceras enviadas. Separar cancelaciones. Usar las últimas 100 muestras elegibles y rango superior sin interpolar.</p><p>El control recibió [] y el prompt omitía la regla.</p>','<p>Count SSE traffic and errors. Exclude SSE latency based on headers sent. Track cancellations separately. Use the last 100 eligible samples and nearest rank without interpolation.</p><p>The control received [] and the prompt omitted the rule.</p>'))}
 ${panel(t('Demo alojada · Resultados registrados','Hosted demo · Recorded results'),t('<p>Esta demostración interactiva reproduce resultados sintéticos históricos. No ejecuta agentes ni conecta con Meko. El repositorio explica cómo reproducir las pruebas y verificar un datapack local nuevo.</p><p><a href="https://github.com/benser22/contextcon">Código e instrucciones →</a></p>','<p>This interactive demo replays historical synthetic results. It does not run agents or contact Meko. The repository explains how to reproduce the tests and verify a new local datapack.</p><p><a href="https://github.com/benser22/contextcon">Source and instructions →</a></p>'))}</div>`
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
 ['Casos adicionales fuera del 8/8. El caso de lista surgió en las pruebas independientes. Control: 2/3; Meko: 1/3.','Additional checks outside the 8/8 score. Independent tests uncovered the list case. Control: 2/3; Meko: 1/3.'],
 ['Codex integra','Codex integrates'],['La corrección pasó las tres verificaciones','The fix passed all three checks'],
 ['Tras la aprobación, Codex aplicó el parche en la API local. El servidor identifica el tipo de respuesta al enviar las cabeceras y contempla las listas de pares nombre–valor.','After approval, Codex patched the local API. The server checks the response type when sending headers and handles lists of name–value pairs.'],
 ['Pruebas locales','Local tests'],['Grupos HTTP','HTTP groups'],['Casos adicionales','Additional checks'],['Comprobación en la raíz','Testing the project root'],
 ['Se probó la entrada real con','The actual entry point was tested with'],['El resto de los escenarios usó servidores HTTP temporales con reloj virtual.','Other scenarios used temporary HTTP servers with a virtual clock.'],
 ['Corrección posterior','After the fix'],['Retirada','Removal'],['Lista plana','Flat list'],['Reemplazo','Replacement'],['Integrada','Integrated'],
 ['Antecedente · /health · par 04','Earlier experiment · /health · pair 04'],['Una etiqueta que no estaba en el prompt','A label absent from the prompt'],
 ['En otra tarea, el control recibió un arreglo vacío y eligió su propio formato. Con memoria, el implementador recuperó la regla y devolvió la etiqueta exacta. El valor permanece privado.','In a separate task the control received an empty array and chose its own format. With memory, the implementation agent retrieved the rule and returned the exact label. Its value remains private.'],
 ['ok booleano true','ok boolean true'],['Etiqueta exacta','Exact label'],['Prueba','Test'],[' de 5 ·',' of 5 ·'],['Volver al inicio','Back to start']
]

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function learnPage(){
 const x=followups.learn
 return head('LEARN-01',t('La memoria no mejoró la primera entrega','Memory did not improve the first submission'),t('Mismo agente y consigna; tres sesiones separadas y primeras entregas congeladas. No se demuestra una ventaja de Meko frente al ADR equivalente.','Same model and task; three separate sessions and frozen first submissions. This does not establish an advantage over an equivalent ADR.'))+
 '<div class="stats">'+[[t('Sin memoria','No memory'),x.scores[0]],[t('ADR local','Local ADR'),x.scores[1]],[t('Memoria Meko','Meko memory'),x.scores[2]]].map(([label,n])=>panel(label,'<div class="num '+(n===8?'cool':'')+'">'+n+'/'+x.total+'</div><div class="bar" aria-hidden="true">'+Array.from({length:x.total},(_,i)=>'<i class="'+(i<n?'pass':'')+'"></i>').join('')+'</div>')).join('')+'</div>'+
 '<section class="panel follow"><div class="eyebrow">'+t('Reparación posterior · no es otra variante','Separate repair · not a fourth arm')+'</div><h2>'+t('Diagnóstico del revisor recuperado desde Meko','Reviewer diagnosis retrieved from Meko')+'</h2><div class="num cool">'+x.repair.join('/8 → ')+'/8</div><p>'+t('Una nueva sesión recibió el diagnóstico exacto y corrigió el caso. Se ejecutó el mismo evaluador sin alterar las tres primeras entregas.','A fresh session retrieved the exact diagnosis and corrected the case. The same evaluator ran without changing the three first submissions.')+'</p></section>'
}
function nativePage(){
 const x=followups.native
 const labels={ 'artifact example':t('Ejemplo del artefacto','Artifact example'),'empty':t('Vacío','Empty'),'object case insensitive and parameters':t('Objeto, mayúsculas y parámetros','Object, case and parameters'),'flat headers':t('Lista plana','Flat headers'),'nested pairs':t('Pares anidados','Nested pairs'),'stale cached header':t('Cabecera configurada obsoleta','Stale configured header'),'removed header':t('Cabecera retirada','Removed header'),'cancelled stream':t('Respuesta cancelada','Cancelled stream')}
 return head('NATIVE-01',t('El agente decide qué buscar en Meko','The agent chooses what to retrieve from Meko'),t('Reproducción de una sesión nueva de OpenCode. El MCP acotado dejó al agente elegir la consulta sin entregar las fuentes locales ni la credencial.','Replay of a new OpenCode session. A scoped MCP gateway let the agent select its query without giving it local source files or the Meko credential.'))+
 '<div class="stats">'+[[t('Memorias','Memories'),x.memory],[t('Estándar indexado','Indexed standard'),x.knowledge],[t('Pruebas aprobadas','Checks passed'),x.passed+'/'+x.total]].map(([a,b])=>panel(a,'<div class="num cool">'+b+'</div>')).join('')+'</div>'+
 '<div class="grid">'+ panel('1. context_search','<p>'+t('Consulta real elegida por el agente','Actual agent-selected query')+'</p><pre>'+esc(x.query)+'</pre><p>'+t('Recuperó dos memorias y un documento de conocimiento.','Retrieved two memories and a knowledge document.')+'</p>')+panel('2. artifact_get','<p>'+t('El estándar indicaba el hash del artefacto. Meko devolvió los bytes y se verificó su SHA-256.','The standard referenced the artifact hash. Meko returned the bytes; the gateway verified SHA-256.')+'</p><div class="num cool">'+x.artifactBytes+' B</div><details><summary>SHA-256</summary><code>'+esc(x.artifactHash)+'</code></details>')+'</div>'+
 '<section class="panel follow"><h2>'+t('3. Primera implementación: 8/8','3. First implementation: 8/8')+'</h2><div class="checkgrid">'+x.checks.map(c=>'<div><span>'+esc(labels[c.name]||c.name)+'</span><b class="cool">'+(c.pass?t('✓ Pasa','✓ Pass'):t('Falla','Fail'))+'</b></div>').join('')+'</div></section>'+
 '<section class="panel follow"><h2>'+t('4. Registro auditable','4. Auditable record')+'</h2><p>'+t('Dos llamadas observadas se guardaron y recuperaron como mensajes de una conversación de Meko antes de editar. No es una traza nativa de razonamiento ni una conexión en vivo.','Two observed tool calls were stored and read back as Meko conversation messages before editing. This is not a native reasoning trace or a live connection.')+'</p><details><summary>'+t('Ver marcas de tiempo y huellas','Inspect timestamps and digests')+'</summary>'+x.calls.map(c=>'<p><strong>'+c.tool+'</strong> · '+esc(c.at)+'<br><code>'+esc(c.digest)+'</code></p>').join('')+'<p>'+t('Edición observada','Observed edit')+' · '+esc(x.editAt)+'</p></details><p class="small">'+t('Un ensayo de flujo, no una comparación causal ni una medida de ahorro de tokens.','One workflow observation, not a causal comparison or token-savings measure.')+'</p></section>'
}


function ablationPage(){
 const x=followups.ablation
 return head('ABLATION-R1',t('Memoria con documentos distractores','Memory with distracting documents'),t('Dos datapacks nuevos con los mismos cinco documentos y el mismo artefacto. Solo el segundo recibió dos memorias. Mismo modelo, prompt, código inicial y evaluación.','Two fresh datapacks with the same five documents and artifact. Only the second received two memories. Same model, prompt, baseline and evaluation.'))+
 '<div class="grid">'+panel(t('A · Sin memorias','A · No memories'),'<div class="num">'+x.scores[0]+'/8</div><p>'+t('Primera búsqueda: documento de archivo irrelevante. Falló la lista plana de cabeceras.','First search: unrelated archive document. The flat-header case failed.')+'</p>')+panel(t('B · Dos memorias','B · Two memories'),'<div class="num cool">'+x.scores[1]+'/8</div><p>'+t('Primera búsqueda: estándar TRAFFIC-R1. Pasaron las ocho comprobaciones.','First search: TRAFFIC-R1 standard. All eight checks passed.')+'</p>')+'</div>'+
 '<section class="panel follow"><h2>'+t('Condiciones y llamadas','Conditions and calls')+'</h2>'+table([t('Documentos indexados','Indexed documents'),t('Documentos distractores','Distractor documents'),t('Memorias recuperadas','Memories retrieved'),t('Búsquedas MCP','MCP searches'),t('Lecturas de artefacto','Artifact reads')],[['A',[5,4,0,2,1]],['B',[5,4,2,2,1]]])+'<p>'+t('Ambos recuperaron el mismo artefacto de 657 bytes. El resultado es compatible con una contribución de la memoria, pero una corrida por variante no demuestra causalidad ni superioridad frente a un ADR equivalente.','Both retrieved the same 657-byte artifact. The result is consistent with a useful contribution from memory, but one run per condition does not establish causality or superiority over an equivalent ADR.')+'</p></section>'
}


function cyclePage(){
 const x=followups.cycle
 return '<div class="hero"><div>'+head('AUTO-CYCLE / ContextCon',t('Del revisor a Meko, y al siguiente agente','Reviewer to Meko to a fresh coding agent'),t('Una lección de revisión compartida: el supervisor la guardó en Meko, otro agente la recuperó mediante su propia consulta MCP y el evaluador comprobó la reparación.','One shared review lesson: the supervisor saved it to Meko, a fresh agent retrieved it through its own MCP query, and the evaluator checked the repair.'))+'</div><div class="score"><h2>'+t('Codex sin intervención · ejecución registrada','Unattended Codex · recorded run')+'</h2><div class="num" style="color:#80f2ce">'+x.codex.scores[0]+'/8 → '+x.codex.scores[1]+'/8</div><small>'+t('Respuesta MCP original verificada. No se ejecutan modelos en esta página.','Exact original MCP response verified. No models run on this page.')+'</small></div></div>'+
 '<div class="grid">'+panel(t('1. Revisión','1. Review'),'<p>'+t('El revisor redactó una lección reutilizable a partir del caso que fallaba.','The reviewer wrote a reusable lesson from the known failing case.')+'</p>')+panel('2. Meko','<p>'+t('El supervisor guardó y comprobó que podía recuperar la lección.','The supervisor saved the lesson and checked that it could be retrieved.')+'</p>')+panel(t('3. Agente nuevo','3. Fresh agent'),'<p>'+t('El agente eligió su consulta MCP y recuperó la lección antes de editar.','The agent chose its MCP query and retrieved the lesson before editing.')+'</p>')+panel(t('4. Evaluación','4. Evaluation'),'<p>'+t('La primera reparación aprobó las ocho comprobaciones. Las sesiones y el traspaso de Codex se ejecutaron con un comando, sin pegar prompts.','The first repair passed all eight checks. Both Codex sessions and the handoff ran through one command, without pasting prompts.')+'</p>')+'</div>'+
 '<section class="panel follow"><h2>'+t('¿Y cuando cambia una decisión?','What happens when a decision changes?')+'</h2><p>'+t('En VERSION-R1, ADR desactualizado 4/9; Meko y ADR sincronizado 9/9.','In VERSION-R1, stale ADR 4/9; Meko and synchronized ADR 9/9.')+'</p><a class="primary" href="#version">'+t('Comparar versiones','Compare policy versions')+' →</a></section>'+
 '<section class="panel follow"><div class="eyebrow">'+t('Flujo supervisado separado · DeepSeek','Separate supervised workflow · DeepSeek')+'</div><h2>'+t('Dos sesiones iniciadas manualmente','Two manually started sessions')+'</h2><div class="num cool">'+x.scores[0]+'/8 → '+x.scores[1]+'/8</div><p>'+t('El supervisor automatizó el traspaso y la evaluación.','The supervisor automated the handoff and evaluation.')+'</p></section>'+
 panel(t('Consultas elegidas por el agente en DeepSeek','DeepSeek agent-chosen queries'),x.calls.map(c=>'<p><code>'+esc(c.query)+'</code><br>'+t(c.lessonRetrieved?'Lección exacta':'Sin lección exacta',c.lessonRetrieved?'Exact lesson':'No exact lesson')+'</p>').join('')+'<p>'+t('Una nueva lectura recuperó la misma lección, pero no coincidió la huella completa de la segunda respuesta histórica.','A fresh read recovered the exact lesson, but the complete second historical response hash did not match.')+'</p>')+
 panel(t('Ejecución Codex sin intervención','Unattended Codex run'),'<p>'+t('Dos sesiones efímeras, una consulta MCP exitosa y respuesta original verificada. El intento de OpenCode por consola y el primer intento Codex fallaron por cuota y permisos, respectivamente.','Two ephemeral sessions, one successful MCP query, original response verified. The OpenCode CLI attempt and first Codex attempt failed on quota and permissions, respectively.')+'</p>')+
 panel(t('Límites','Limits'),'<p>'+t('El revisor conocía el caso fallido; no hubo control de reparación sin memoria. Este resultado no demuestra causalidad general.','The reviewer knew the failing case; there was no memory-free repair control. This result does not establish general causality.')+'</p><p><a href="https://github.com/benser22/contextcon/tree/main/docs/automatic-cycle">'+t('Evidencia y reproducción sin modelos','Evidence and offline replay')+' →</a></p>')
}
function versionPage(){
 const x=followups.version
 return head('VERSION-R1',t('La decisión vigente cruza repositorios','The current decision crosses repositories'),t('Se aprobó una revisión nueva de RETRY-01. Tres repositorios consumidores independientes, mismo prompt y nueve verificaciones.','An updated RETRY-01 revision was approved. Three independent consumer repositories, same prompt, nine checks.'))+
 cards([[t('ADR desactualizado','Stale ADR'),x.scores[0]+'/9'],['Meko',x.scores[1]+'/9'],[t('ADR sincronizado','Synchronized ADR'),x.scores[2]+'/9']])+
 panel(t('Procedencia y consultas','Provenance and searches'),'<p>'+t('Revisión 1','Revision 1')+': <code>'+esc(x.commits[0])+'</code><br>'+t('Revisión 2 vigente','Current revision 2')+': <code>'+esc(x.commits[1])+'</code></p>'+x.queries.map(q=>'<p><code>'+esc(q)+'</code></p>').join('')+'<p>'+t('Las tres respuestas nuevas coincidieron byte por byte con las huellas originales y contienen ambas decisiones.','All three fresh response bodies matched the original hashes byte-for-byte and contain both decisions.')+'</p>')+
 panel(t('Qué demuestra','What this demonstrates'),'<p>'+t('Meko recuperó la revisión vigente sin copiar el ADR al consumidor. Un ADR sincronizado logró el mismo resultado. Una ejecución por condición; no es una demostración estadística ni de superioridad general.','Meko retrieved the current revision without copying an ADR into the consumer. A synchronized ADR achieved the same result. One run per condition; no statistical or general superiority claim.')+'</p>')
}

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




