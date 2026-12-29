'use strict';
const $=s=>document.querySelector(s), main=$('main'), rail=$('#rail'), finder=$('#finder');
const tracks=[
 ['Foundations','Linux, services and system design','terminal'],
 ['Azure','Identity, networks and infrastructure','cloud'],
 ['AZ-104 review','Exam topics and recovery drills','layers'],
 ['Terraform','Configuration, state and modules','cube'],
 ['DevOps','Git, Azure DevOps and pipelines','branch'],
 ['Fieldwork','Interviews and the NextOps project','case']
];
const paths={
 terminal:'M4 5h16v14H4z M7 9l3 3-3 3m6 0h4',
 cloud:'M7 18a5 5 0 1 1 1-10 6 6 0 0 1 11 3 3.5 3.5 0 0 1-1 7H7Z',
 layers:'M2 7l10-5 10 5-10 5z M3 12l9 5 9-5M3 17l9 5 9-5',
 cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5m-9 5v10',
 branch:'M6 8v8m0-8a3 3 0 1 0 0-6 3 3 0 1 0 0 6m0 14a3 3 0 1 0 0-6 3 3 0 1 0 0 6m12-12a3 3 0 1 0 0-6 3 3 0 1 0 0 6m0 0q0 6-9 7',
 case:'M3 7h18v13H3z M9 7V4h6v3M3 11q9 5 18 0m-9 1v3',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 bookmark:'M6 3h12v18l-6-4-6 4z',repeat:'M4 11a8 8 0 1 1 1 6M4 4v7h7',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 search:'M17 17l5 5M11 19a8 8 0 1 1 0-16 8 8 0 1 1 0 16',
 print:'M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z',
 arrow:'M4 12h16m-6-6 6 6-6 6',next:'M9 5l7 7-7 7',check:'M4 12l5 5L20 6',note:'M4 3h16v14l-4 4H4zM8 8h8M8 12h6M8 16h4',
};
const icon=(k,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=x=>esc(x).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>');
const link=([label,url])=>`<a class="ref" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`;
const byId=id=>lessons.find(d=>d.id===id);
const list=i=>lessons.filter(d=>d.track===tracks[i][0]);
const index=d=>tracks.findIndex(t=>t[0]===d.track);
const num=n=>String(n).padStart(2,'0');
const key='cloud-notes.study.v1';
let state={items:{},last:''}, persistent=true, page, current, review=[],card=0, flipped=false;
try {state=JSON.parse(localStorage.getItem(key))||state} catch {persistent=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}catch{persistent=false}
 if(!persistent && !$('#storageWarning')) document.body.insertAdjacentHTML('beforeend','<div id="storageWarning" role="alert">Storage unavailable. Progress lasts for this tab only. Export it from My notebook.</div>');
}
save();
const item=d=>state.items[d.id]??={};
const done=a=>a.filter(d=>item(d).done).length;
const marked=()=>lessons.filter(d=>item(d).star);
const revisit=()=>lessons.filter(d=>item(d).retry || item(d).weak?.length);
function progress(a){return `<progress max="${a.length}" value="${done(a)}" aria-label="Lessons completed"></progress>`}
function nav(){
 const entry=(dest,label,ico,count='',extra='')=>`<a href="#${dest}" class="nav ${page===dest?'active':''} ${extra}">${icon(ico)}${label}<small>${count}</small></a>`;
 rail.innerHTML=`${entry('home','Overview','home')}
 ${entry('plan','Two-week review','layers')}
 ${entry('review','Review cards','repeat',revisit().length||'')}
 ${entry('bookmarks','Bookmarks','bookmark',marked().length||'')}
 ${entry('notes','My notebook','note')}
 <h4>Study tracks</h4>
 ${tracks.map(([name,desc,ico],i)=>entry('track-'+i,name,ico,list(i).length,'t'+i+(current?.track===name?' active':''))).join('')}
 <h4>Reference</h4>${entry('sources','Sources & labs','book')}${entry('fixes','Corrections','check')}
 <div class="overall"><strong>Overall progress</strong><b>${Math.round(100*done(lessons)/lessons.length)}%</b>${progress(lessons)}<span>${done(lessons)} of ${lessons.length} lessons complete</span></div>`;
 $('#crumb').textContent=current?.track||({'home':'Overview','review':'Review cards','bookmarks':'Bookmarks','notes':'My notebook','sources':'Sources & labs','fixes':'Corrections'}[page]||tracks[Number(page.slice(6))]?.[0]||'');
}
const badge=i=>`<span class="badge t${i}">${icon(tracks[i][2],23)}</span>`;
function lessonLink(d,sub=d.intro){
 return `<a class="result" href="#${d.id}">${item(d).done?icon('check'):badge(index(d))}<span><strong>${fmt(d.title)}</strong><small>${fmt(sub)}</small></span>${item(d).star?icon('bookmark'):''}${icon('next',16)}</a>`;
}
const days=[
 [4,'Read a Linux host and draw a three-tier system','Trace a failed web request from the user to the listening process.'],
 [4,'Establish identity and resource scope','Explain why an administrator can manage a storage account but fail to read data.'],
 [4,'Place compute and connect networks','Draw a hub with two spokes. Label the route and failure boundary for each tier.'],
 [4,'Protect and distribute traffic','Trace a request through a gateway and explain what the backend probe proves.'],
 [4,'Resolve names and isolate an incident','Explain why a private endpoint can be approved while a client still resolves a public IP.'],
 [4,'Practise governance, storage and Bicep','Choose the smallest access grant and describe how you would recover an overwritten blob.'],
 [4,'Keep a workload available','Distinguish scaling, alerts, backups and regional failover in one outage scenario.'],
 [4,'Start a Terraform project','Describe what changes after init, plan and apply. Predict how drift appears.'],
 [4,'Follow dependencies and data','Trace a root input to a resource argument and identify the backend that records its state.'],
 [5,'Refactor Terraform safely','Preserve addresses through a module move and explain which files could contain secrets.'],
 [4,'Deliver a change through Git','Resolve a conflict aloud and explain which policies should protect the target branch.'],
 [4,'Build a controlled pipeline','Point out where a deployment obtains its identity and where an approval is enforced.'],
 [3,'Review a Terraform pipeline','Draw the job graph. Mark the exact artifact that must cross the agent boundary.'],
 [5,'Rehearse the final project','Trace one reading through NextOps, test a possible failure and explain your own contribution.']
];
function studyPlan(){
 let offset=0;
 const first=lessons.find(d=>!item(d).done);
 return heading('Two-week review','Use one session per day or pause between topics. Begin with yesterday’s difficult cards, then hide the answers in each new lesson. Write a short summary from memory before checking your work.')+
 '<div class="actions"><a class="soft" href="#review/retry">Review difficult cards</a></div>'+
 days.map(([count,title,task],i)=>{
  const batch=lessons.slice(offset,offset+count);
  offset+=count;
  return `<details ${batch.includes(first)?'open':''}><summary>Day ${i+1} · ${title} (${done(batch)}/${batch.length})</summary><p>${task}</p>${batch.map(d=>lessonLink(d,d.track)).join('')}</details>`;
 }).join('');
}

function overview(){
 let start=byId(state.last)||lessons[0];
 if(item(start).done)start=lessons.slice(lessons.indexOf(start)+1).find(d=>!item(d).done)||lessons.find(d=>!item(d).done)||start;
 return `<section class="hero">${$('#scenery').innerHTML}<div><h4>Personal study guide</h4><h1>Cloud Notes</h1><p>Azure administration, Terraform and Azure DevOps. <br>Revisit the concepts, then test your recall.</p>
 <a class="primary" href="#${start.id}">${state.last?'Continue studying':'Start studying'} ${icon('arrow')}</a></div></section>
 <div class="desk"><section><div class="sectiontitle"><h2>Study tracks</h2><small>${lessons.length} lessons</small></div>
 <div class="panel">${tracks.map(([title,desc],i)=>`<a class="result track" href="#track-${i}">${badge(i)}<span><strong>${title}</strong><small>${desc}</small></span><div class="count">${done(list(i))} / ${list(i).length}${progress(list(i))}</div>${icon('next',16)}</a>`).join('')}</div></section>
 <section><div class="sectiontitle"><h2>Quick recall</h2></div><div class="panel quick" id="quick"></div>
 <a href="#plan" class="panel resource">${icon('layers',24)}<span><strong>Two-week review</strong><small>Follow a daily study plan</small></span>${icon('next',16)}</a>
 <a href="#sources" class="panel resource">${icon('book',24)}<span><strong>Explore the sources</strong><small>98 class notes and GitHub labs</small></span>${icon('next',16)}</a></section></div>`
}
const pool=lessons.flatMap(d=>d.rows.map((row,i)=>({d,row,i})));
let quickAt=pool.findIndex(c=>c.d.id==='azure-hierarchy-rbac'&&c.i===1);
function quick(show=false){
 const {d,row}=pool[quickAt];
 $('#quick').innerHTML=`<div class="eyebrow">${icon('repeat',16)} ${d.track}</div><h3>${fmt(row[0])}</h3>${show?`<p>${fmt(row[1])}</p><a class="under" href="#${d.id}">Open lesson</a>`:''}<div class="actions"><button class="soft" data-action="flipquick">${show?'Hide answer':'Show answer'}</button><button data-action="nextquick">Next ${icon('arrow',16)}</button></div>`
}
const heading=(title,desc,over='Study guide')=>`<h4>${esc(over)}</h4><h1>${esc(title)}</h1><p class="lead">${esc(desc)}</p>`;
function trackPage(i){
 const a=list(i);
 return heading(tracks[i][0],tracks[i][1]+' · '+done(a)+' of '+a.length+' complete',`Track ${num(i+1)} / ${num(tracks.length)}`)+
 `<div class="actions"><a class="primary" href="#${(a.find(d=>!item(d).done)||a[0]).id}">Study track ${icon('arrow')}</a><a class="soft" href="#review/${i}">Review cards</a></div>
 <section class="panel">${a.map((d,j)=>lessonLink(d,`${num(j+1)} · ${d.ids.length?'Class '+d.ids.join(', '):'Exam supplement'} · ${d.rows.length} cues`)).join('')}</section>`
}
const code=r=>r[2]?`<pre tabindex="0"><code>${esc(r[2])}</code></pre>`:'';
function lesson(d){
 const i=index(d), s=item(d), n=lessons.indexOf(d), next=lessons[n+1],prev=lessons[n-1];
 state.last=d.id;save();
 return `<article><div class="line"><a href="#track-${i}" class="eyebrow">← ${esc(d.track)} &nbsp; / &nbsp; ${num(list(i).indexOf(d)+1)}</a>
 <button data-action="star" aria-pressed="${!!s.star}">${icon('bookmark')}${s.star?'Saved':'Bookmark'}</button></div>
 <h1>${fmt(d.title)}</h1><p class="lead">${fmt(d.intro)}</p>
 <div class="line"><h2>Cornell notes</h2><button class="soft" data-action="recall">Hide answers</button></div>
 <section class="panel cornell"><div class="cue labels"><span>Recall cues</span><span>Notes</span></div>
 ${d.rows.map((r,j)=>`<div class="cue"><button aria-expanded="true" aria-controls="row${j}" data-row="${j}">${fmt(r[0])}</button><div id="row${j}"><p>${fmt(r[1])}</p>${code(r)}</div></div>`).join('')}
 <div class="summary"><h4>Summary</h4>${fmt(d.summary)}</div></section>
 ${d.fix?`<details><summary>Correction from class</summary>${correction(d)}</details>`:''}
 <h2>Put it into practice</h2><section class="panel pad"><p>${fmt(d.practice[0])}</p><details><summary>Compare your solution</summary><p>${fmt(d.practice[1])}</p></details></section>
 <h2>Knowledge check</h2><section class="panel pad"><strong>${fmt(d.quiz[0])}</strong><div id="options">${d.quiz[1].map((v,j)=>`<button data-answer="${j}">${'ABC'[j]}<span>${fmt(v)}</span></button>`).join('')}</div><div id="feedback" aria-live="polite"></div></section>
 <h2>In your own words</h2><label for="memo">Write a short summary or a question for your next review.</label><textarea id="memo" rows="4" placeholder="What would you check first, and why?">${esc(s.memo||'')}</textarea><small id="saved">${persistent?'Saved in this browser':'Session only'} · Keep passwords and tokens out of your notes.</small>
 <details><summary>Class notes and references</summary>${d.ids.map(id=>`<a class="filename" href="#sources/${id}">${esc(sources[id])}</a>`).join('')||'<p>Supplement from the AZ-104 exam outline.</p>'}<div>${d.refs.map(link).join('')}</div></details>
 <div class="actions foot">${prev?`<a href="#${prev.id}">← Previous</a>`:''}<button class="soft" data-action="done" aria-pressed="${!!s.done}">${s.done?'✓ Completed':'Mark complete'}</button><a class="primary" href="#${next?.id||'home'}">${next?'Next lesson':'Overview'} ${icon('arrow')}</a></div></article>`
}
function correction(d){return `<p class="muted">${fmt(d.fix[0])}</p><p>${fmt(d.fix[1])}</p>`}
function quiz(j){
 const d=current, s=item(d), good=j===d.quiz[2];
 s.retry=!good;save();nav();
 document.querySelectorAll('[data-answer]').forEach((b,k)=>{b.className=k===j?(good?'correct':'wrong'):''});
 $('#feedback').innerHTML=`<p><b>${good?'Correct.':'Try again.'}</b> ${fmt(d.quiz[3])}</p>${!good?'<small>Added to your review queue. Retry this quiz to clear it.</small>':''}`;
}
function selectCards(filter){
 review=pool.filter(({d,i})=>filter==='retry'?(item(d).retry||item(d).weak?.includes(i)):filter==='stars'?item(d).star:filter==='all'||!filter||index(d)===Number(filter));
 for(let n=review.length-1;n>0;n--){let j=Math.floor(Math.random()*(n+1));[review[n],review[j]]=[review[j],review[n]]}
 card=0;flipped=false;
 return heading('Review cards','Answer aloud before revealing the explanation. Choose Again to keep a cue in your review queue.')+
 `<select id="filter" aria-label="Review deck">${[['all','All tracks'],['retry','Review queue'],['stars','Bookmarks'],...tracks.map((t,i)=>[String(i),t[0]])].map(([val,label])=>`<option value="${val}" ${val===(filter||'all')?'selected':''}>${label}</option>`).join('')}</select><div id="card"></div>`
}
function cardView(){
 const c=review[card];
 $('#card').innerHTML=!c?`<section class="panel pad"><h2>${review.length?'Deck complete':'No cards in this deck'}</h2><p>${review.length?'Review any cues you marked Again or choose another track.':'Choose another deck or add lessons from the study guide.'}</p><a class="soft" href="#review/all">All tracks</a> <a class="under" href="#home">Overview</a></section>`:
 `<section class="panel pad flash"><div class="line"><a class="under" href="#${c.d.id}">${esc(c.d.title)}</a><small>${card+1} / ${review.length}</small></div><h2>${fmt(c.row[0])}</h2>
 ${flipped?`<p>${fmt(c.row[1])}</p>${code(c.row)}<div class="actions"><button class="soft" data-action="again">Again</button><button class="primary" data-action="got">Got it ${icon('check')}</button></div>`:'<button class="primary" data-action="flip">Show answer</button>'}
 ${item(c.d).retry?`<p><a class="under" href="#${c.d.id}">Retry this lesson’s quiz to clear it from the queue</a></p>`:''}</section>`
}
function grade(again){
 const {d,i}=review[card],s=item(d);
 const weak=new Set(s.weak||[]);
 if(again)weak.add(i);else weak.delete(i);
 s.weak=[...weak]; save();nav();card++;flipped=false;cardView();
}
const repos=[
 ['AZ-104 administrator labs','https://github.com/MicrosoftLearning/AZ-104-MicrosoftAzureAdministrator','Work through labs 04–06 on network traffic, 07 on storage, 09a–c on hosting and 10–11 on recovery and monitoring.','https://microsoftlearning.github.io/AZ-104-MicrosoftAzureAdministrator/'],
 ['Terraform fundamentals','https://github.com/Azure-Samples/terraform-fundamentals-labs','Use the lab index to practise providers, resource declarations and state. Compare the examples with the AzureRM version in your lock file.'],
 ['DevOps and platform engineering','https://github.com/MicrosoftLearning/mslearn-devops','Start with Git branching, then compare agent pools, continuous integration and YAML pipelines. Use a test organisation.','https://microsoftlearning.github.io/mslearn-devops/'],
 ['Resolve merge conflicts','https://github.com/skills/resolve-merge-conflicts','Follow the GitHub Skills exercise in a practice repository. Explain which change you retained and how you tested it.']
];
function sourcesPage(id){
 return heading('Sources & labs','Read the guide offline. External references and lab repositories need a connection.')+
 `<p>These are original summaries of the 98 available sessions. Class 011 and the referenced diagram PDFs were absent. Personal details and credential examples are omitted. The exam supplement follows the April 2026 outline and covers selected gaps.</p>
 ${link(['AZ-104 skills outline','https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104'])}${link(['Cornell method','https://lsc.cornell.edu/how-to-study/taking-notes/cornell-note-taking-system/'])}
 <h2>GitHub practice</h2><p>Read each lab first. For cloud exercises, use an authorised sandbox, check costs and permissions, and remove only your own lab resources afterward.</p>
 ${repos.map(([name,url,desc,lab])=>`<section class="panel pad"><strong>${name}</strong><p>${desc}</p>${link(['GitHub repository',url])}${lab?link(['Lab index',lab]):''}</section>`).join('')}
 <h2>Class index</h2><p>Choose a filename to see its lessons. Open a lesson’s references for technical documentation.</p>
 ${Object.entries(sources).map(([n,title])=>`<details id="src${n}" ${id===n?'open':''}><summary>${esc(title)}</summary>${lessons.filter(d=>d.ids.includes(+n)).map(d=>lessonLink(d)).join('')}</details>`).join('')}`;
}
function personal(notes){
 const a=notes?lessons.filter(d=>item(d).memo?.trim()):marked();
 return heading(notes?'My notebook':'Bookmarks',notes?'Your personal summaries are saved in this browser. Export a backup before moving the guide or clearing browser data.':'Save a lesson with its Bookmark button to find it here.')+
 (notes?' <div class="actions"><button class="soft" data-action="export">Export notes & progress</button><button data-action="import">Restore backup</button><input hidden type="file" id="restore" accept=".json"></div>':'')+
 `<section class="panel">${a.map(d=>lessonLink(d,notes?item(d).memo:d.intro)).join('')||'<div class="pad">Nothing here yet. <a class="under" href="#home">Browse study tracks</a></div>'}</section>`
}
function navigate(){
 const [dest,sub]=location.hash.slice(1).split('/');
 page=dest||'home'; current=byId(page);
 if(!current && !['plan','review','bookmarks','notes','sources','fixes','home'].includes(page)&&!/^track-[0-5]$/.test(page))page='home';
 nav();toggleMenu(false);finder.close();
 main.innerHTML=current?lesson(current):page==='home'?overview():page==='plan'?studyPlan():page==='review'?selectCards(sub):
 page==='sources'?sourcesPage(sub):page==='fixes'?heading('Corrections','Check the original assumption against the explanation. Open the linked lesson for references.')+lessons.filter(d=>d.fix).map(d=>`<section class="panel pad"><a class="under" href="#${d.id}">${esc(d.title)}</a>${correction(d)}</section>`).join(''):
 page.startsWith('track-')?trackPage(+page.slice(6)):personal(page==='notes');
 if(page==='home')quick();
 if(page==='review')cardView();
 document.title=(current?.title||$('#crumb').textContent)+' · Cloud Notes';
 main.focus({preventScroll:true});window.scrollTo(0,0);
 if(page==='sources'&&sources[sub])document.getElementById('src'+sub)?.scrollIntoView();
}
function toggleMenu(open){
 document.body.classList.toggle('open',open);$('.shade').hidden=!open;$('#menu').setAttribute('aria-expanded',String(open));
}
function toggleRow(j,show){
 const b=$('[data-row="'+j+'"]');b.setAttribute('aria-expanded',String(show));$('#row'+j).hidden=!show;
}
function setRecall(){
 const hidden=!!$('.cue [hidden]');
 $('.summary').hidden=hidden;
 $('[data-action="recall"]').textContent=hidden?'Show all answers':'Hide answers';
}
const actions={
 star(b){const s=item(current);s.star=!s.star;b.innerHTML=icon('bookmark')+(s.star?'Saved':'Bookmark');b.setAttribute('aria-pressed',String(s.star));save();nav()},
 done(b){const s=item(current);s.done=!s.done;b.textContent=s.done?'✓ Completed':'Mark complete';b.setAttribute('aria-pressed',String(s.done));save();nav()},
 recall(){const show=!!$('.cue [hidden]');current.rows.forEach((r,j)=>toggleRow(j,show));setRecall()},
 flipquick(){quick(!$('#quick p'))},
 nextquick(){quickAt=(quickAt+37)%pool.length;quick()},
 flip(){flipped=true;cardView()},again(){grade(true)},got(){grade(false)},
 export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='cloud-notes-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},
 import(){$('#restore').click()}
};
document.addEventListener('click',e=>{
 const a=e.target.closest('a'),b=e.target.closest('button');
 if(a){if(a.id==='skip'){e.preventDefault();main.focus()}toggleMenu(false);finder.close();return}
 if(e.target===$('.shade'))toggleMenu(false);
 if(!b)return;
 const data=b.dataset;
 if(data.action)actions[data.action](b);
 if(data.row!==undefined){toggleRow(data.row,b.getAttribute('aria-expanded')!=='true');setRecall()}
 if(data.answer!==undefined)quiz(+data.answer);
});
document.addEventListener('input',e=>{
 if(e.target.id==='memo'){item(current).memo=e.target.value;save();$('#saved').textContent=persistent?'Saved in this browser':'Session only'}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='filter')location.hash='review/'+e.target.value;
 if(e.target.id!=='restore'||!e.target.files[0])return;
 try{
  const raw=JSON.parse(await e.target.files[0].text());
  if(!raw.items||typeof raw.items!=='object'||Array.isArray(raw.items)||typeof raw.last!=='string')throw Error();
  const clean={last:byId(raw.last)?.id||'',items:{}};
  for(const [id,v] of Object.entries(raw.items)){
   if(!byId(id)||!v||typeof v!=='object')throw Error();
   clean.items[id]={memo:typeof v.memo==='string'?v.memo:'',star:!!v.star,done:!!v.done,retry:!!v.retry,weak:Array.isArray(v.weak)?v.weak.filter(n=>Number.isInteger(n)&&byId(id).rows[n]):[]};
  }
  if(confirm('Replace this browser’s notes and progress with the backup?')){state=clean;save();navigate()}
 }catch{alert('Choose a valid Cloud Notes backup file.')}
 e.target.value='';
});
const searchBox=$('#finder input');
function search(){
 const q=searchBox.value.trim().toLowerCase();
 const found=lessons.filter(d=>[d.title,d.track,d.intro,d.rows,d.summary,d.fix,d.practice,d.quiz,d.ids.map(n=>sources[n]),item(d).memo].join(' ').toLowerCase().includes(q));
 found.sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q)));
 $('#results').innerHTML=found.map(d=>lessonLink(d,d.track+' · '+(d.ids.join(', ')||'Exam supplement'))).join('')||'<p class="pad">No lessons found. Try a shorter phrase.</p>';
}
function showFinder(){searchBox.value='';search();finder.showModal();searchBox.focus()}
$('#searchopen').insertAdjacentHTML('afterbegin',icon('search'));$('#searchopen').onclick=showFinder;searchBox.oninput=search;
$('#menu').onclick=()=>toggleMenu(!document.body.classList.contains('open'));
$('#print').innerHTML=icon('print');$('#print').onclick=()=>window.print();
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')toggleMenu(false);
 if(e.target===searchBox&&e.key==='Enter'){e.preventDefault();$('#results a')?.click();return}
 if(e.key==='/'&&!finder.open&&!e.target.matches('input,textarea,select')){e.preventDefault();showFinder()}
});
window.onhashchange=navigate;
navigate();
