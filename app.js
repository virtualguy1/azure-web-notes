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

function progress(a){return `<progress max="${a.length}" value="${done(a)}" aria-label="Lessons completed"></progress>`}
function nav(){
 const entry=(dest,label,ico,count='',extra='')=>`<a href="#${dest}" class="nav ${page===dest?'active':''} ${extra}">${icon(ico)}${label}<small>${count}</small></a>`;
 rail.innerHTML=`${entry('home','Overview','home')}
 ${entry('weeks','Study plan','layers')}
 ${entry('labs','Practical labs','terminal')}
 ${entry('exam','Practice exams','check',state.attempt&&!state.attempt.ended?'Live':'')}
 ${entry('review','Review cards','repeat',countDue()||'')}
 ${entry('bookmarks','Bookmarks','bookmark',marked().length||'')}
 ${entry('notes','My notebook','note')}
 <h4>Study tracks</h4>
 ${tracks.map(([name,desc,ico],i)=>entry('track-'+i,name,ico,list(i).length,'t'+i+(current?.track===name?' active':''))).join('')}
 <h4>Reference</h4>${entry('sources','Sources & labs','book')}${entry('fixes','Corrections','check')}
 <div class="overall"><strong>Overall progress</strong><b>${Math.round(100*done(lessons)/lessons.length)}%</b>${progress(lessons)}<span>${done(lessons)} of ${lessons.length} lessons complete</span></div>`;
 $('#crumb').textContent=current?.track||({'home':'Overview',interview:'Mock interview',weeks:'Study plan',exam:'Practice exams',labs:'Practical labs',plan:'Two-week refresher','review':'Review cards','bookmarks':'Bookmarks','notes':'My notebook','sources':'Sources & labs','fixes':'Corrections'}[page]||tracks[Number(page.slice(6))]?.[0]||'');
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
 const classic=lessons.filter(d=>!d.week);
 const first=classic.find(d=>!item(d).done);
 return heading('Two-week refresher','Revisit the 57 core lessons in 14 sessions. The six-week plan also includes the new material. Begin with yesterday’s difficult cards, then hide the answers in each new lesson. Write a short summary from memory before checking your work.')+
 '<div class="actions"><a class="soft" href="#review/retry">Review difficult cards</a><a class="under" href="#weeks">Full study plan</a></div>'+
 days.map(([count,title,task],i)=>{
  const batch=classic.slice(offset,offset+count);
  offset+=count;
  return `<details ${batch.includes(first)?'open':''}><summary>Day ${i+1} · ${title} (${done(batch)}/${batch.length})</summary><p>${task}</p>${batch.map(d=>lessonLink(d,d.track)).join('')}</details>`;
 }).join('');
}

function overview(){
 let start=byId(state.last)||lessons[0];
 if(item(start).done)start=lessons.slice(lessons.indexOf(start)+1).find(d=>!item(d).done)||lessons.find(d=>!item(d).done)||start;
 return `<section class="hero">${$('#scenery').innerHTML}<div><h4>Personal study guide</h4><h1>Cloud Notes</h1><p>Azure administration, Terraform and Azure DevOps. <br>Practise in the labs, then test your recall.</p>
 <a class="primary" href="#${start.id}">${state.last?'Continue studying':'Start studying'} ${icon('arrow')}</a></div></section>
 <div class="shortcuts"><a href="#review/due">${icon("repeat")} ${countDue()} cards due</a><a href="#labs">${icon("terminal")} Practical labs</a><a href="#exam">${icon("check")} Timed practice</a></div>
 <div class="desk"><section><div class="sectiontitle"><h2>Study tracks</h2><small>${lessons.length} lessons</small></div>
 <div class="panel">${tracks.map(([title,desc],i)=>`<a class="result track" href="#track-${i}">${badge(i)}<span><strong>${title}</strong><small>${desc}</small></span><div class="count">${done(list(i))} / ${list(i).length}${progress(list(i))}</div>${icon('next',16)}</a>`).join('')}</div></section>
 <section><div class="sectiontitle"><h2>Quick recall</h2></div><div class="panel quick" id="quick"></div>
 <a href="#weeks" class="panel resource">${icon('layers',24)}<span><strong>Six-week study plan</strong><small>Daily review, labs and interviews</small></span>${icon('next',16)}</a>
 <a href="#exam" class="panel resource">${icon('check',24)}<span><strong>${state.attempt&&!state.attempt.ended?"Resume assessment":"Practice exams"}</strong><small>Two mocks and an incident drill</small></span>${icon('next',16)}</a></section></div>`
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
 <section class="panel">${a.map((d,j)=>lessonLink(d,`${num(j+1)} · ${d.week?'Week '+d.week+' practice':d.ids.length?'Class '+d.ids.join(', '):'Exam supplement'} · ${d.rows.length} cues`)).join('')}</section>`
}
const code=r=>r[2]?`<pre tabindex="0"><code>${esc(r[2])}</code></pre>`:'';
function lesson(d){
 const i=index(d), s=item(d), n=lessons.indexOf(d), next=lessons[n+1],prev=lessons[n-1];
 state.last=d.id;save();
 return `<article><div class="line"><a href="#track-${i}" class="eyebrow">← ${esc(d.track)} &nbsp; / &nbsp; ${num(list(i).indexOf(d)+1)}</a>
 <button data-action="star" aria-pressed="${!!s.star}">${icon('bookmark')}${s.star?'Saved':'Bookmark'}</button></div>
 <h1>${fmt(d.title)}</h1><p class="lead">${fmt(d.intro)}</p>
 ${d.week?`<div class="panel pad safety"><a href="#labs/${d.week}" class="under">Week ${d.week} practical →</a> · Use an isolated exercise environment. Check costs, permissions, targets and cleanup before running commands. Keep real credentials out of notes.</div>`:''}
 <div class="line"><h2>Cornell notes</h2><button class="soft" data-action="recall">Hide answers</button></div>
 <section class="panel cornell"><div class="cue labels"><span>Recall cues</span><span>Notes</span></div>
 ${d.rows.map((r,j)=>`<div class="cue"><button aria-expanded="true" aria-controls="row${j}" data-row="${j}">${fmt(r[0])}</button><div id="row${j}"><p>${fmt(r[1])}</p>${code(r)}</div></div>`).join('')}
 <div class="summary"><h4>Summary</h4>${fmt(d.summary)}</div></section>
 ${d.fix?`<details><summary>Correction from class</summary>${correction(d)}</details>`:''}
 <h2>Put it into practice</h2><section class="panel pad"><p>${fmt(d.practice[0])}</p><details><summary>Compare your solution</summary><p>${fmt(d.practice[1])}</p></details></section>
 <h2>Knowledge check</h2>${quizList(d)}
 <h2>In your own words</h2><label for="memo">Write a short summary or a question for your next review.</label><textarea id="memo" rows="4" placeholder="What would you check first, and why?">${esc(s.memo||'')}</textarea><small id="saved">${persistent?'Saved in this browser':'Session only'} · Keep passwords and tokens out of your notes.</small>
 <details><summary>Class notes and references</summary>${d.ids.map(id=>`<a class="filename" href="#sources/${id}">${esc(sources[id])}</a>`).join('')||'<p>Supplementary practice based on the references below.</p>'}<div>${d.refs.map(link).join('')}</div></details>
 <div class="actions foot">${prev?`<a href="#${prev.id}">← Previous</a>`:''}<button class="soft" data-action="done" aria-pressed="${!!s.done}">${s.done?'✓ Completed':'Mark complete'}</button><a class="primary" href="#${next?.id||'home'}">${next?'Next lesson':'Overview'} ${icon('arrow')}</a></div></article>`
}
function correction(d){return `<p class="muted">${fmt(d.fix[0])}</p><p>${fmt(d.fix[1])}</p>`}
const shuffle=input=>{
 const a=input.slice();
 for(let i=a.length-1;i>0;i--){const r=Math.floor(Math.random()*(i+1));[a[r],a[i]]=[a[i],a[r]]}
 return a
};
const lessonQuestions=d=>[d.quiz,...d.extra];
const allQuestions=lessons.flatMap(d=>lessonQuestions(d).map((q,i)=>({d,q,id:d.id+'/'+i})));
const cases=incidents.map(([id,title,...q],i)=>({d:byId(id),title,q,id:'incident/'+i}));
const bank=new Map([...allQuestions,...cases].map(c=>[c.id,c]));
const draw=c=>({id:c.id,order:shuffle([0,1,2])});
const choices=(ticket,kind)=>{
 const {q}=bank.get(ticket.id);
 return ticket.order.map((j,i)=>`<button data-${kind}="${j}">${'ABC'[i]}<span>${fmt(q[1][j])}</span></button>`).join('');
};
let checks=[];
function quizList(d){
 checks=shuffle(lessonQuestions(d).map((q,i)=>draw(bank.get(d.id+'/'+i))));
 return checks.map((t,i)=>`<section class="panel pad check" data-q="${i}"><h4>Question ${i+1} of ${checks.length}</h4><strong>${fmt(bank.get(t.id).q[0])}</strong><div class="options">${choices(t,'answer')}</div><div class="feedback" aria-live="polite"></div></section>`).join('')
}
function recordAnswer(ticket,good){
 const {d}=bank.get(ticket.id),s=item(d);
 const wrong=new Set(s.wrong||[]);
 if(good)wrong.delete(ticket.id);else wrong.add(ticket.id);
 // A case can be remediated by completing the linked lesson's questions.
 s.wrong=[...wrong];s.retry=wrong.size>0;
}
function quiz(b){
 const section=b.closest('.check'),ticket=checks[+section.dataset.q],{q}=bank.get(ticket.id);
 const good=+b.dataset.answer===q[2];
 section.querySelectorAll('button').forEach(btn=>btn.className=btn===b?(good?'correct':'wrong'):'');
 section.querySelector('.feedback').innerHTML=`<p><b>${good?'Correct.':'Review this one.'}</b> ${fmt(q[3])}</p>${good?'':'<small>Added to the review queue. Retry the question here to clear it.</small>'}`;
 recordAnswer(ticket,good);
 ticket.good=good;
 if(checks.every(t=>t.good)){item(current).wrong=[];item(current).retry=false}
 save();nav();
}
const intervalDays=[1,3,7,14,30,60];
const dueNow=c=>item(c.d).schedule?.[c.i]?.due<=Date.now();
const countDue=()=>pool.filter(dueNow).length;
function schedule(c,again){
 const s=item(c.d);
 s.schedule??={};
 let level=again?-1:Math.min((s.schedule[c.i]?.level??-1)+1,intervalDays.length-1);
 s.schedule[c.i]={level,due:Date.now()+(again?600000:intervalDays[level]*86400000)};
}
function nextDue(){
 const times=pool.map(c=>item(c.d).schedule?.[c.i]?.due).filter(t=>t>Date.now());
 return times.length?'Next scheduled review on '+new Date(Math.min(...times)).toLocaleString()+'.':'Grade a card to schedule its next review.'
}
const weekPlan=[
 ['Linux, identity and security','Trace a failed service request. Onboard a lab identity and prove what it can access.'],
 ['Azure infrastructure','Design a private workload, choose storage protection and trace a blocked connection.','azure-network-watcher-egress-lab'],
 ['Terraform in practice','Run the offline suite. Import a binding, rename it safely and verify an empty plan.','terraform-module-testing'],
 ['Azure DevOps delivery','Follow a work item through validation, a protected release and rollback.','terraform-azure-workload-identity'],
 ['Monitoring and recovery','Create an alert, test a missing signal and measure recovery against both objectives.','azure-backup-asr-recovery-drills'],
 ['Project and interview','Demonstrate the turbine API, diagnose a failure, then take a timed mock exam.','release']
];
function weekOf(d){
 if(d.week)return d.week;
 if(['observe','recover','azure-incident-response'].includes(d.id))return 5;
 if(['entra-identities','azure-hierarchy-rbac','azure-cli-iac','guardrails','azure-key-vault','landing-zone-design'].includes(d.id))return 1;
 return [1,2,2,3,4,6][index(d)]
}
function sixWeeks(){
 const priority=Math.min(...lessons.filter(d=>!item(d).done).map(weekOf));
 return heading('Six-week study plan','Start each session with due cards. Then complete a few lessons, work through the lab and verify the result before marking it complete.')+
 `<div class="actions"><a class="primary" href="#review/due">Due cards · ${countDue()}</a><a class="soft" href="#plan">Two-week refresher</a></div>`+
 weekPlan.map(([name,goal],i)=>{
 const group=lessons.filter(d=>weekOf(d)===i+1);
 return `<details ${priority===i+1?'open':''}><summary>Week ${i+1} · ${name} (${done(group)}/${group.length})</summary><p>${goal}</p>${progress(group)}${group.map(d=>lessonLink(d,d.track+' · '+d.rows.length+' cues')).join('')}
 <div class="actions"><a class="soft" href="#labs/${i+1}">Week ${i+1} practical</a>${i>=4?'<a class="under" href="#exam">Timed assessments</a>':''}</div></details>`
 }).join('')
}
const labWork=[
 ['Prove least privilege','azure-custom-role-lab','Identity sandbox',[
 'Use two pilot accounts. Record effective role assignments on two disposable VMs. Keep an emergency administrator outside the test cohort.',
 'Verify the limited operator can inspect or restart only the intended VM. Check for inherited grants if the second VM is accessible.',
 'Compare Conditional Access report-only results for two sign-ins and document any PIM activation requirements.',
 'Remove temporary grants, identities and definitions after verification. Confirm access has expired.']],
 ['Trace a private workload','azure-network-watcher-egress-lab','Azure sandbox',[
 'Preview a Bicep network deployment with what-if. Identify its subscription, scope and planned changes.',
 'For a test VM, compare effective routes, IP flow verify and an actual outbound connection. Account for NAT and DNS independently.',
 'Test one short-lived read SAS and a denied write. Restore a previous version of the test blob. Keep the SAS out of notes.',
 'Record the evidence and remove the temporary resources. Confirm costs and remaining recovery items.']],
 ['Repair a state binding','terraform-recover-and-refactor','Offline · Terraform 1.6+',[
 'Extract the practice files and follow labs/terraform-practice/README.md in a new scratch folder.',
 'Run all four tests. Explain the difference between plan and apply runs. Confirm the saved plan produces two managed instances.',
 'Import a test ID, refactor its address and inspect the plan for unintended deletes. Use the recovery drill on disposable state only.',
 'Verify the final plan exits with 0 and inspect the output. Confirm the separate workspace is empty.']],
 ['Approve one exact artifact','terraform-azure-workload-identity','Local review · optional Azure DevOps',[
 'Follow labs/pipeline/README.md. Trace the validation job, service connection choices and each protected environment.',
 'Predict what happens on a pull request, a manual dev plan and an approved apply. Prove an untrusted PR cannot use the deployment connection.',
 'Compare the artifact digest, commit, target and state key. Explain why a stale plan needs a new approval.',
 'Rehearse a failed health check and describe which artifact and migration strategy allow a safe rollback.']],
 ['Measure a recovery','azure-kql-alerts-sentinel-lab','Azure sandbox',[
 'Generate a test event. Find it in the right workspace and record its ingestion delay. Test a notification destination.',
 'Measure interruption time and select a recovery point. Restore to an isolated destination with a known fixture.',
 'Validate both the timestamp and the application response. Compare measured loss and downtime to the business targets.',
 'Clean up test failover resources and restore copies. Preserve required backup retention. Then take the incident drill.']],
 ['Ship and diagnose NextOps','release','Offline tests · optional paid Azure lab',[
 'Run the four Python tests from the extracted pack. Explain why a green process probe can coexist with failed readings.',
 'Trace Gateway → NGINX → internal load balancer → API → PostgreSQL in the module files. Identify every allowed source and port.',
 'Review the dev plan and separate state scope. For a paid lab, follow the full setup and cleanup in labs/nextops/README.md.',
 'Rehearse losing one API and a failed database grant. Verify the reading, node and timestamp before closing the incident.',
 'Give a two-minute project explanation. Distinguish what you ran locally, what you deployed and what you would change for production.']]
];
function fileViewer(){
 const files=Object.keys(labFiles);
 return `<section class="panel pad viewer"><h2>Explore the project files</h2>
 <label for="projectFile">Choose a file to read offline.</label>
 <select id="projectFile">${files.map((name,i)=>`<option value="${i}">${esc(name)}</option>`).join('')}</select>
 <div id="fileContent"></div></section>`
}
function openFile(name){
 const names=Object.keys(labFiles),i=Math.max(names.indexOf(name),0);
 $('#projectFile').value=String(i);
 const file=names[i],raw=labFiles[file];
 let body=`<pre tabindex="0"><code>${esc(raw)}</code></pre>`;
 if(file.endsWith('.md')){
  body=raw.split('\x60\x60\x60').map((part,k)=>{
   if(k%2)return `<pre tabindex="0"><code>${esc(part.slice(part.indexOf('\n')+1).trimEnd())}</code></pre>`;
   return part.trim().split('\n').map(line=>{
    if(line.startsWith('#'))return `<h3>${esc(line.replace(/^#+ /,''))}</h3>`;
    const prose=fmt(line).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,'<a class="under" href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    return line?`<p>${prose}</p>`:''
   }).join('')
  }).join('')
 }
 $('#fileContent').innerHTML=`<div class="scrollFile" tabindex="0">${body}</div><a download="${esc(file.split('/').pop())}" class="under" href="data:text/plain;charset=utf-8,${encodeURIComponent(raw)}">Download this file ↓</a>`
}
const interviewPrompts=[
 ['Design a safe migration','Two services write to the same database. Move them to Azure without losing accepted orders.','Identify the business owner, the dependency group and recovery targets. Explain how to rehearse a cutover, keep one write authority, reconcile writes and trigger rollback.'],
 ['Explain your Terraform decision','The plan proposes replacing production subnets after you moved their declarations into a module. Talk through your next actions.','Pause changes. Check backend, workspace and addresses. Separate a binding change from a changed immutable field. Propose a moved block, review the new plan, test dependencies and repeat approval.'],
 ['Defend your deployment pipeline','A reviewer approves a Terraform plan. What stops a later job deploying something else?','Describe immutable source identity, protected connections, an approval controlled outside YAML, artifact access, digest and environment checks, compatible tools, locking and reapproval after drift.'],
 ['Lead an incident','The web page is healthy, but operators see stale turbine readings. Explain your first ten minutes.','Communicate impact and protect decisions based on stale data. Compare the same event ID, timestamps and response at each tier. Separate ingestion from the read path and define evidence of recovery.'],
 ['Describe an actual contribution','Present this project to a hiring manager and then explain one low-level design choice.','Keep simulated work labelled. Name the user, the business need, your specific action, one trade-off and a repeatable test. Quote measured results only.']
];
let interviewUntil=0;
function interviewPage(){
 return heading('Mock interview','Choose a prompt and speak for two minutes. Compare your answer with the checklist, then practise one missing detail. No audio is recorded.')+
 interviewPrompts.map(([title,question,rubric],i)=>`<section class="panel pad"><h4>Prompt ${i+1}</h4><h3>${title}</h3><p>${question}</p>
 <button class="soft" data-speak="${i}">Start two minutes</button> <strong role="timer" id="speak${i}"></strong>
 <details><summary>Check your answer</summary><p>${rubric}</p></details></section>`).join('')+
 '<a class="under" href="#exam">Back to practice exams</a>'
}
function speak(i){
 clearInterval(timer);
 document.querySelectorAll('[data-speak]').forEach(b=>{b.textContent='Start two minutes';b.nextElementSibling.textContent=''});
 const clock=$('#speak'+i);
 interviewUntil=Date.now()+120000;
 const update=()=>{
  const seconds=Math.max(0,Math.ceil((interviewUntil-Date.now())/1000));
  clock.textContent=seconds?num(Math.floor(seconds/60))+':'+num(seconds%60):'Time to review your answer';
  if(!seconds)clearInterval(timer);
 };
 clock.previousElementSibling.textContent='Restart timer';update();timer=setInterval(update,500)
}

function labPage(sub){
 const n=Number(sub)-1, valid=!!labWork[n];
 return heading('Practical labs','Use the checklist to record evidence as you work. The downloadable pack contains the source files, tests, deployment templates and setup guides.')+
 `<div class="actions"><a class="primary" href="data:application/zip;base64,${pack}" download="cloud-notes-labs.zip">Download lab files ↓</a><a href="#weeks" class="under">Six-week plan</a></div>
 <section class="panel pad"><h4>Before you start</h4><p>Local exercises need no cloud account. Azure deployments and recovery tests can incur charges. Check permissions, pricing and cleanup in an approved sandbox. No commands run from this page.</p></section>`+
 labWork.map(([title,slug,scope,tasks],i)=>{
 const count=tasks.filter((_,j)=>state.labs?.[i+'-'+j]).length;
 return `<details class="lab" ${(valid?n===i:i===2)?'open':''}><summary>Week ${i+1} · ${title} <span id="count${i}">(${count}/${tasks.length})</span></summary><h4>${scope}</h4>
 ${i===5?`<div class="flow">${['Application Gateway','NGINX web VM','Internal load balancer','API × 2','Private PostgreSQL'].map(x=>`<span>${x}</span>`).join('')}</div>`:''}
 ${tasks.map((task,j)=>`<label class="task"><input type="checkbox" data-lab="${i}-${j}" ${state.labs?.[i+'-'+j]?'checked':''}><span>${esc(task)}</span></label>`).join('')}
 <a href="#${slug}" class="under">Open related lesson</a>
 ${i===2?'<pre><code>cd labs/terraform-practice\\nterraform init\\nterraform validate\\nterraform test</code></pre>':''}
 ${i===5?'<pre><code>python3 -m unittest discover -s labs/nextops/app</code></pre>':''}</details>`
 }).join('')+
 fileViewer()+'<h2>Hands-on lessons</h2>'+lessons.filter(d=>d.week).map(d=>lessonLink(d,'Week '+d.week+' · '+d.track)).join('')
}

const assessments={
 azure:['AZ-104 mock',40,60,'Five weighted administrator domains with a topic breakdown.'],
 mixed:['Cloud engineering mock',48,72,'A mixed paper covering Linux, Azure, Terraform, Git, pipelines and the project.'],
 incident:['Incident drill',12,15,'Investigate a failed release, missing traffic, state drift and other incidents.']
};
const domainNames=['Identity & governance','Storage','Compute','Networking','Monitoring & recovery'];
function domain(d){
 if(weekOf(d)===5)return 4;
 if(/storage|sas-blob|files-blob/.test(d.id))return 1;
 if(/bicep|vm-ops|vm-placement|hosting|containers|appservice|azure-cli-iac/.test(d.id))return 2;
 if(weekOf(d)===1)return 0;
 return 3
}
function examSet(kind){
 if(kind==='incident')return shuffle(cases);
 const azure=allQuestions.filter(c=>[1,2].includes(index(c.d)));
 const select=(a,n)=>shuffle(a).slice(0,n);
 if(kind==='azure')return shuffle([9,8,10,8,5].flatMap((n,i)=>select(azure.filter(c=>domain(c.d)===i),n)));
 return shuffle([4,10,6,12,11,5].flatMap((n,i)=>select(allQuestions.filter(c=>index(c.d)===i),n)))
}
let timer;
const titleFor=a=>assessments[a.kind][0];
function examPage(){
 const a=state.attempt;
 if(a&&!a.ended&&Date.now()>=a.end)finishExam(false);
 if(a&&!a.ended)return livePage(a);
 return heading('Practice exams','Original practice questions drawn from the guide. Choices and question order change each time. These scores measure practice performance only.')+
 (a?results(a):'')+
 `<div class="papers">${Object.entries(assessments).map(([k,[title,count,mins,desc]])=>`<section class="panel pad"><h4>${count} questions · ${mins} min</h4><h3>${title}</h3><p>${desc}</p><button class="primary" data-start="${k}">Start ${k==='incident'?'drill':'exam'} ${icon('arrow')}</button></section>`).join('')}</div>
 <a class="panel resource" href="#interview">${icon("case",24)}<span><strong>Mock interview</strong><small>Five two-minute prompts with answer checklists</small></span>${icon("next",16)}</a>
 <p class="muted">One timed attempt at a time. The clock keeps running when you leave this page. Finish to see explanations and queue missed topics. Starting another paper replaces the detailed results.</p>
 <h2>Recent scores</h2>${(state.history||[]).map(h=>`<p>${titleFor(h)} · ${new Date(h.at).toLocaleDateString()} · <b>${h.score}/${h.total}</b></p>`).join('')||'Complete a paper to see your first score.'}`
}
function startExam(kind){
 state.attempt={kind,end:Date.now()+assessments[kind][2]*60000,tickets:examSet(kind).map(draw),pos:0};
 save();navigate();
}
function livePage(a){
 const t=a.tickets[a.pos],c=bank.get(t.id);
 const answered=a.tickets.filter(t=>Number.isInteger(t.answer)).length;
 return `<div class="line"><h4>${titleFor(a)}</h4><strong id="timer" role="timer"></strong></div>
 <div class="line"><strong>Question ${a.pos+1} of ${a.tickets.length}</strong><small>${answered} answered</small></div>
 <progress max="${a.tickets.length}" value="${answered}"></progress>
 <section class="panel pad">${c.title?`<h4>${esc(c.title)}</h4>`:''}<h3>${fmt(c.q[0])}</h3>
 <div class="options">${choices(t,'pick')}</div>
 <div class="actions"><button class="soft" data-step="-1" ${a.pos?'':'disabled'}>Previous</button><button data-flag aria-pressed="${!!t.flag}">${t.flag?'Unflag':'Flag for review'}</button>
 ${a.pos<a.tickets.length-1?'<button class="primary" data-step="1">Next →</button>':''}</div></section>
 <div class="map">${a.tickets.map((q,j)=>`<button aria-label="Question ${j+1}${q.flag?', flagged':''}${q.answer!=null?', answered':''}" class="${q.answer!=null?'soft':''} ${q.flag?'flagged':''}" aria-current="${j===a.pos}" data-jump="${j}">${j+1}</button>`).join('')}</div>
 <div class="actions"><button class="primary" data-finish>Finish and score</button><small>${a.tickets.length-answered} unanswered · ${a.tickets.filter(t=>t.flag).length} flagged</small></div>`
}
function tick(){
 const a=state.attempt;
 if(!a||a.ended||!$('#timer'))return;
 const seconds=Math.ceil((a.end-Date.now())/1000);
 if(seconds<=0){finishExam();return}
 $('#timer').textContent=num(Math.floor(seconds/60))+':'+num(seconds%60);
}
const right=t=>bank.get(t.id).q[2]===t.answer;
function finishExam(refresh=true){
 const a=state.attempt;
 if(!a||a.ended)return;
 a.ended=Date.now();
 for(const t of a.tickets)if(!right(t))recordAnswer(t,false);
 state.history=[{kind:a.kind,score:a.tickets.filter(right).length,total:a.tickets.length,at:a.ended},...(state.history||[])].slice(0,12);
 save();nav();if(refresh)navigate()
}
function results(a){
 const score=a.tickets.filter(right).length,groups={};
 for(const t of a.tickets){
  const d=bank.get(t.id).d;
  const key=a.kind==='azure'?domainNames[domain(d)]:d.track;
  (groups[key]??=[]).push(t)
 }
 return `<section class="panel pad"><h4>${titleFor(a)} · ${a.ended>=a.end?'Time expired':'Submitted'}</h4>
 <h2>${score} / ${a.tickets.length} correct · ${Math.round(score/a.tickets.length*100)}%</h2>
 ${Object.entries(groups).map(([name,g])=>`<div class="line"><span>${name}</span><b>${g.filter(right).length} / ${g.length}</b></div>`).join('')}
 <a class="soft" href="#review/retry">Review difficult cards</a></section>
 <details><summary>Review answers and explanations</summary>
 ${a.tickets.map((t,i)=>{
 const {d,q}=bank.get(t.id);
 return `<section class="pad panel"><h4>${i+1} · ${right(t)?'Correct':t.answer==null?'Unanswered':'Missed'}</h4><strong>${fmt(q[0])}</strong>
 ${!right(t)&&t.answer!=null?`<p>Your choice was ${fmt(q[1][t.answer])}.</p>`:''}
 <p><b>${fmt(q[1][q[2]])}</b></p><p>${fmt(q[3])}</p><a class="under" href="#${d.id}">${esc(d.title)}</a></section>`
 }).join('')}</details>`
}
function examClick(b){
 const a=state.attempt,x=b.dataset;
 if(x.start){startExam(x.start);return}
 if(!a||a.ended)return;
 if(Date.now()>=a.end){finishExam();return}
 const t=a.tickets[a.pos];
 if(x.pick!==undefined)t.answer=+x.pick;
 else if(x.flag!==undefined)t.flag=!t.flag;
 else if(x.step)a.pos+=+x.step;
 else if(x.jump!==undefined)a.pos=+x.jump;
 else if(x.finish!==undefined){if(confirm('Submit your answers now? Unanswered questions count as missed.'))finishExam();return}
 else return;
 save();
 const y=window.scrollY;
 navigate();
 if(x.pick!==undefined||x.flag!==undefined){
  window.scrollTo(0,y);
  $(x.pick!==undefined?'[data-pick="'+x.pick+'"]':'[data-flag]')?.focus({preventScroll:true});
 }
}
function restore(raw){
 if(!raw?.items||typeof raw.items!=='object'||Array.isArray(raw.items)||typeof raw.last!=='string')throw Error();
 const clean={last:byId(raw.last)?.id||'',items:{},labs:{}};
 for(const [id,v] of Object.entries(raw.items)){
  const d=byId(id);
  if(!d||!v||typeof v!=='object')throw Error();
  const schedule={};
  d.rows.forEach((_,i)=>{
   const r=v.schedule?.[i];
   if(r&&Number.isFinite(r.due)&&Number.isInteger(r.level)&&r.level>=-1&&r.level<intervalDays.length)schedule[i]={due:r.due,level:r.level}
  });
  clean.items[id]={memo:typeof v.memo==='string'?v.memo:'',star:!!v.star,done:!!v.done,retry:!!v.retry,
   weak:Array.isArray(v.weak)?v.weak.filter(n=>Number.isInteger(n)&&n>=0&&d.rows[n]):[],
   wrong:Array.isArray(v.wrong)?v.wrong.filter(k=>bank.get(k)?.d===d):[],schedule};
 }
 labWork.forEach((l,i)=>l[3].forEach((_,j)=>{if(raw.labs?.[i+'-'+j])clean.labs[i+'-'+j]=true}));
 clean.history=Array.isArray(raw.history)?raw.history.filter(h=>h&&Object.hasOwn(assessments,h.kind)&&[h.at,h.score,h.total].every(Number.isFinite)).slice(0,12):[];
 const a=raw.attempt;
 if(a&&Object.hasOwn(assessments,a.kind)&&Number.isFinite(a.end)&&(!a.ended||Number.isFinite(a.ended))&&Number.isInteger(a.pos)&&a.pos>=0&&Array.isArray(a.tickets)&&a.pos<a.tickets.length&&a.tickets.length===assessments[a.kind][1]&&a.tickets.every(t=>bank.has(t.id)&&Array.isArray(t.order)&&t.order.every(Number.isInteger)&&t.order.slice().sort().join()==='0,1,2'&&(t.answer==null||t.order.includes(t.answer))))clean.attempt=a;
 return clean
}


function selectCards(filter){
 review=pool.filter(({d,i})=>filter==='due'?dueNow({d,i}):filter==='retry'?(item(d).retry||item(d).weak?.includes(i)):filter==='stars'?item(d).star:filter==='all'||!filter||index(d)===Number(filter));
 for(let n=review.length-1;n>0;n--){let j=Math.floor(Math.random()*(n+1));[review[n],review[j]]=[review[j],review[n]]}
 card=0;flipped=false;
 return heading('Review cards','Answer aloud before revealing a card. Again schedules it in 10 minutes. Got it schedules reviews after 1, 3, 7, 14, 30 and 60 days. Start with any track to schedule new cards.')+
 `<p class="muted" id="reviewStatus">${countDue()} due now · ${nextDue()}</p><select id="filter" aria-label="Review deck">${[['all','All tracks'],['due','Due now ('+countDue()+')'],['retry','Review queue'],['stars','Bookmarks'],...tracks.map((t,i)=>[String(i),t[0]])].map(([val,label])=>`<option value="${val}" ${val===(filter||'all')?'selected':''}>${label}</option>`).join('')}</select><div id="card"></div>`
}
function cardView(){
 const c=review[card];
 $('#card').innerHTML=!c?`<section class="panel pad"><h2>${review.length?'Deck complete':'No cards in this deck'}</h2><p>${review.length?'Review any cues you marked Again or choose another track.':'Choose another deck or add lessons from the study guide.'}</p><a class="soft" href="#review/all">All tracks</a> <a class="under" href="#home">Overview</a></section>`:
 `<section class="panel pad flash"><div class="line"><a class="under" href="#${c.d.id}">${esc(c.d.title)}</a><small>${card+1} / ${review.length}</small></div><h2>${fmt(c.row[0])}</h2>
 ${flipped?`<p>${fmt(c.row[1])}</p>${code(c.row)}<div class="actions"><button class="soft" data-action="again">Again · 10 min</button><button class="primary" data-action="got">Got it · ${intervalDays[Math.min((item(c.d).schedule?.[c.i]?.level??-1)+1,intervalDays.length-1)]}d ${icon('check')}</button></div>`:'<button class="primary" data-action="flip">Show answer</button>'}
 ${item(c.d).retry?`<p><a class="under" href="#${c.d.id}">Retry this lesson’s quiz to clear it from the queue</a></p>`:''}</section>`
}
function grade(again){
 const {d,i}=review[card],s=item(d);
 const weak=new Set(s.weak||[]);
 if(again)weak.add(i);else weak.delete(i);
 schedule(review[card],again);
 s.weak=[...weak]; save();nav();card++;flipped=false;cardView();
 $('#reviewStatus').textContent=countDue()+' due now · '+nextDue();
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
 clearInterval(timer);
 const [dest,sub]=location.hash.slice(1).split('/');
 page=dest||'home'; current=byId(page);
 if(!current && !['interview','weeks','labs','exam','plan','review','bookmarks','notes','sources','fixes','home'].includes(page)&&!/^track-[0-5]$/.test(page))page='home';
 nav();toggleMenu(false);finder.close();
 main.innerHTML=current?lesson(current):page==='home'?overview():page==='interview'?interviewPage():page==='weeks'?sixWeeks():page==='labs'?labPage(sub):page==='exam'?examPage():page==='plan'?studyPlan():page==='review'?selectCards(sub):
 page==='sources'?sourcesPage(sub):page==='fixes'?heading('Corrections','Check the original assumption against the explanation. Open the linked lesson for references.')+lessons.filter(d=>d.fix).map(d=>`<section class="panel pad"><a class="under" href="#${d.id}">${esc(d.title)}</a>${correction(d)}</section>`).join(''):
 page.startsWith('track-')?trackPage(+page.slice(6)):personal(page==='notes');
 if(page==='home')quick();
 if(page==='exam'&&$('#timer')){
  const a=state.attempt,t=a.tickets[a.pos];
  document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pick===t.answer)));
  timer=setInterval(tick,500);tick();
 }
 if(page==='review')cardView();
 if(page==='labs')openFile(sub==='4'?'labs/pipeline/README.md':sub==='3'?'labs/terraform-practice/README.md':'labs/nextops/README.md');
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
 if(data.answer!==undefined)quiz(b);
 if(data.speak!==undefined)speak(data.speak);
 if(page==='exam')examClick(b);
});
document.addEventListener('input',e=>{
 if(e.target.id==='memo'){item(current).memo=e.target.value;save();$('#saved').textContent=persistent?'Saved in this browser':'Session only'}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='projectFile')openFile(Object.keys(labFiles)[+e.target.value]);
 if(e.target.dataset.lab){
  const key=e.target.dataset.lab,i=Number(key.split('-')[0]),tasks=labWork[i][3];
  state.labs??={};state.labs[key]=e.target.checked;
  $('#count'+i).textContent='('+tasks.filter((_,j)=>state.labs[i+'-'+j]).length+'/'+tasks.length+')';save();
 }
 if(e.target.id==='filter')location.hash='review/'+e.target.value;
 if(e.target.id!=='restore'||!e.target.files[0])return;
 try{
  const raw=JSON.parse(await e.target.files[0].text());
  const clean=restore(raw);
  if(confirm('Replace this browser’s notes and progress with the backup?')){state=clean;save();navigate()}
 }catch{alert('Choose a valid Cloud Notes backup file.')}
 e.target.value='';
});
const searchBox=$('#finder input');
function search(){
 const q=searchBox.value.trim().toLowerCase();
 const found=lessons.filter(d=>[d.title,d.track,d.intro,d.rows,d.summary,d.fix,d.practice,d.quiz,d.extra,d.ids.map(n=>sources[n]),item(d).memo].join(' ').toLowerCase().includes(q));
 found.sort((a,b)=>Number(b.title.toLowerCase().includes(q))-Number(a.title.toLowerCase().includes(q)));
 $('#results').innerHTML=found.map(d=>lessonLink(d,d.track+' · '+(d.ids.join(', ')||'Supplement'))).join('')||'<p class="pad">No lessons found. Try a shorter phrase.</p>';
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
window.addEventListener('focus',()=>{if(location.hash==='#review/due'&&card>=review.length&&countDue())navigate()});
window.onhashchange=navigate;
navigate();
