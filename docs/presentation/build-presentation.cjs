const pptxgen = require('../.presentation-tools/node_modules/pptxgenjs');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const out = __dirname;
const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'Shariq Ali Jia Abbasi and Abdul Mouize';
pptx.subject = 'Final project defense — completed implementation';
pptx.title = 'PEEK-A-BOO | Final Project Defense';
pptx.company = 'COMSATS University Islamabad';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Aptos Display', bodyFontFace: 'Aptos', lang: 'en-GB' };
const C = { bg:'101216', panel:'1B1E25', red:'EE384F', white:'F4F4F5', gray:'ABB1BF', line:'333944', green:'63D9A2' };
let notes = [];
function text(s,t,x,y,w,h,size=20,color=C.white,bold=false){s.addText(t,{x,y,w,h,fontFace:'Aptos',fontSize:size,color,bold,margin:0,breakLine:false,fit:'shrink',valign:'mid'});}
function base(title,tag='WEB APPLICATION',owner='Shariq',subtitle='') {
 const s=pptx.addSlide(); s.background={color:C.bg};
 s.addShape(pptx.ShapeType.rect,{x:0,y:0,w:0.12,h:7.5,fill:{color:C.red},line:{color:C.red}});
 text(s,'PEEK-A-BOO  /  FINAL DEFENSE',0.5,0.25,6,0.25,10,C.gray,true);
 text(s,tag,9.0,0.25,3.8,0.25,10,C.red,true);
 text(s,title,0.55,0.88,12.2,0.7,31,C.white,true);
 if(subtitle)text(s,subtitle,0.57,1.65,12,0.5,16,C.gray);
 s.addShape(pptx.ShapeType.line,{x:0.55,y:6.96,w:12.2,h:0,line:{color:C.line,width:1}});
 text(s,owner,0.58,7.08,8,0.2,10,C.gray);
 text(s,String(pptx._slides.length).padStart(2,'0'),12.12,7.05,0.6,0.25,11,C.gray);
 return s;
}
function note(s,t,src){s.addNotes(`${t}\n\nEvidence: ${src}`); notes.push({n:pptx._slides.length,title:s._slideNum,t,src});}
function cards(title,items,opt={}){
 const s=base(title,opt.tag,opt.owner,opt.sub);
 const n=items.length, gap=0.22, w=(12.15-gap*(n-1))/n;
 items.forEach((it,i)=>{const x=0.58+i*(w+gap);s.addShape(pptx.ShapeType.rect,{x,y:2.45,w,h:3.65,fill:{color:C.panel},line:{color:C.line,width:1}});text(s,String(i+1).padStart(2,'0'),x+0.23,2.68,w-0.45,0.4,16,C.red,true);text(s,it[0],x+0.23,3.24,w-0.45,0.7,22,C.white,true);text(s,it[1],x+0.23,4.12,w-0.45,1.55,19,C.gray);});
 note(s,opt.note||items.map(i=>i.join(': ')).join('\n'),opt.src||'SDS Report 100%, Chapters 3–4; current repository');return s;
}
function flow(title,steps,opt={}){
 const s=base(title,opt.tag,opt.owner,opt.sub); const w=2.1,gap=0.37,start=0.65;
 steps.forEach((a,i)=>{const x=start+i*(w+gap);s.addShape(pptx.ShapeType.rect,{x,y:2.65,w,h:1.65,fill:{color:C.panel},line:{color:C.red,width:1}});text(s,a,x+0.14,2.85,w-0.28,1.2,21,C.white,true);if(i<steps.length-1)text(s,'→',x+w+0.03,3.18,gap-0.03,0.45,25,C.red);});
 if(opt.bottom)text(s,opt.bottom,0.7,5.05,11.9,0.9,20,C.gray);
 note(s,opt.note||steps.join(' → '),opt.src||'SDS Report 100%, Chapters 3–4; current implementation');return s;
}
function screenshot(title,img,bullets,opt={}){const s=base(title,opt.tag,opt.owner,'Interface capture from the submitted project report');const p=path.join(out,'assets',img);const b=fs.readFileSync(p);const ratio=b.readUInt32BE(16)/b.readUInt32BE(20);const w=Math.min(8.1,4.3*ratio),h=w/ratio;s.addImage({path:p,x:0.6+(8.1-w)/2,y:2.22+(4.3-h)/2,w,h});text(s,bullets,9.0,2.5,3.7,3.7,21,C.gray);note(s,opt.note||bullets,'SDS Report 100%, Chapter 4.4. Screenshot shows the report version; current UI has additional lift features.');return s;}
// Main slides 1–14: Shariq. Main slides 15–28: Abdul Mouize.
let s=base('PEEK-A-BOO','FINAL PROJECT DEFENSE','Shariq Ali Jia Abbasi','An Automated LLVM-Based Framework for De-Obfuscation of Obfuscated PE Binaries');
text(s,'From PE upload to static findings, LLVM IR and rebuild artifacts.',0.6,2.65,11.8,1,29,C.white,true);
text(s,'Shariq Ali Jia Abbasi  •  CIIT/SP23-BCT-047/ISB\nAbdul Mouize  •  CIIT/SP23-BCT-002/ISB',0.6,4.25,8.4,0.95,20,C.gray);
text(s,'Supervisor: Dr. Farhana Jabeen\nCOMSATS University Islamabad  |  BS Cybersecurity',0.6,5.55,11,0.65,17,C.gray);
note(s,'Introduce the project and team. This defense covers the completed scoped system, not a claim that every obfuscation technique is solved. Slides 1–14 are Shariq’s section; 15–28 are Abdul Mouize’s section. Aim for similar speaking time across both sections.','Report title pages; repository README');
cards('The problem: too many disconnected steps',[
 ['Hidden program intent','Obfuscation and packing make executable code harder to inspect.'],
 ['Manual tool switching','Analysts move between upload tools, triage utilities and reverse engineering scripts.'],
 ['Fragmented evidence','Outputs need a consistent job, status and artifact trail.']
],{sub:'One workflow should connect submission, analysis and usable outputs.',src:'Report Chapter 1.1–1.5'});
cards('Our solution and presentation split',[
 ['Shariq • slides 1–14','Secure web portal, sessions, uploads, storage, progress, results and deployment.'],
 ['Abdul Mouize • slides 15–28','PE parsing, static triage, control flow, LLVM lifting, optimization and validation.']
],{sub:'A balanced defense of the platform and the analysis engine.',src:'User-confirmed presentation split; report modules M1–M9'});
// Architecture: real current service boundaries.
s=base('One platform, separate responsibilities','SYSTEM ARCHITECTURE','Shariq','The web is the only service with a published host port.');
function box(label,x,y,w,h){s.addShape(pptx.ShapeType.rect,{x,y,w,h,fill:{color:C.panel},line:{color:C.red,width:1}});text(s,label,x+0.15,y+0.1,w-0.3,h-0.2,20,C.white,true);}
box('Browser',0.65,2.6,2,1);box('Web\nNext.js + Node.js',3.55,2.6,3,1);box('Analysis engine\nFlask + Gunicorn',8.05,2.6,4.4,1);
box('MongoDB + GridFS',3.55,4.8,3,1);box('Lift worker\npkb-lift • no network',8.05,4.8,4.4,1);
text(s,'HTTP :3000 →',2.7,2.92,0.85,0.4,12,C.gray);text(s,'token →',6.7,2.92,1.2,0.4,16,C.gray);text(s,'↕  database',3.8,3.92,2.5,0.4,16,C.gray);text(s,'↕  shared work volume',8.65,3.92,3.8,0.4,16,C.gray);
note(s,'Trace browser to web, web to MongoDB, and web to the engine. The engine and networkless lift worker share lift-work. init-secrets is a one-shot startup helper, not a second database. Local port 3000 is HTTP; production TLS is separate.','docker-compose.yml; my-app/package.json; FYP_initial_analyzer/orchestrator');
flow('Starting the completed stack',['Compose','Initialize\nsecrets','MongoDB\nhealthy','Load web\nconfiguration','Start\nNext.js'],{bottom:'docker compose up -d --build',note:'Explain build versus runtime briefly. init-secrets generates missing secrets, reuses saved values and exits successfully. MongoDB waits for that initializer; web also waits for MongoDB health. Other services follow their own dependencies. Never display real credentials in the defense.',src:'docker-compose.yml; scripts/init-secrets.sh; my-app/Dockerfile'});
flow('From opening the site to using a page',['Browser\nrequest','Proxy checks\nand headers','Next.js\nroute + layout','HTML, CSS\nand JavaScript','Interactive\nReact UI'],{bottom:'Pages display the interface. API routes handle operations such as registration and uploads.',note:'Next.js runs on Node.js. The root layout shares fonts, theme setup and notifications. React hydration attaches interactions. The proxy adds page CSP and a nonce; it does not authenticate passwords. Registration page opening is separate from registration submission.',src:'my-app/proxy.js; my-app/app/layout.js; my-app/app/register/page.js'});
cards('Authentication protects the full workflow',[
 ['Register and verify','Validate input; store a salted PBKDF2-SHA256 password hash.'],
 ['Create a session','Short-lived access tokens and rotating refresh sessions use HttpOnly cookies.'],
 ['Enforce access','Server checks identity, roles and job ownership before returning protected data.']
],{note:'Passwords are hashed, not encrypted. Current auth code uses 210,000 PBKDF2 iterations; the report’s 100,000 is older. Include rate limiting and timing-safe verification. A valid login does not grant access to another user’s job.',src:'my-app/lib/auth/index.js; my-app/lib/session; docs/evaluation/02-registration.md; docs/evaluation/03-login-and-sessions.md'});
screenshot('An analyst workspace, not a command-line queue','report-55.png','Dashboard summaries\n\nRecent analysis jobs\n\nUpload and job navigation\n\nAccount settings');
flow('Upload validation and duplicate handling',['Authenticate\nrequest','Validate size\nand PE header','Calculate\nSHA-256','Check reusable\nresults','Store file +\ncreate job'],{bottom:'Up to 20 MiB • executable format is checked from file contents.',note:'A filename extension alone is insufficient. The server validates input. SHA-256 identifies repeated sample content, allowing valid reusable results to avoid repeated work. Owner authorization still applies to job access; a cache hit is not cross-user access permission.',src:'docs/evaluation/04-dashboard-and-uploads.md; my-app/app/api/jobs/upload/route.js; report Chapter 4.1'});
cards('Persistent storage separates data from containers',[
 ['MongoDB documents','Users, credentials, sessions, jobs and audit records.'],
 ['GridFS files','Uploaded binaries, reports and artifacts linked through stored IDs.'],
 ['Docker volumes','Database data, generated secrets and engine working files survive normal restarts.']
],{note:'Profiles and password hashes are separate linked records. GridFS is chunked file storage in MongoDB, not a folder in web. docker compose down preserves named volumes. Fresh MongoDB initialization and application index assurance happen at different times.',src:'database/init/01-init.js; my-app/lib/database/mongodb.js; docker-compose.yml'});
cards('Progress stays visible during long work',[
 ['Persist job state','Queued, running and terminal outcomes are recorded instead of blocking the upload request.'],
 ['Stream updates','Server-Sent Events carry job and lift progress to the browser.'],
 ['Recover the view','Conditional polling and reconnect logic keep the workspace current.']
],{note:'The server polls stored job state and emits SSE events. SSE is a one-way HTTP stream, not a WebSocket or MongoDB change stream. Distinguish triage state from lift state and preserve failed, cancelled and rejected outcomes.',src:'docs/evaluation/05-results-settings-and-logout.md; my-app/app/api/jobs/stream/route.js'});
screenshot('Results connect findings with downloadable evidence','report-58.png','Structured triage findings\n\nSample metadata and hashes\n\nJob outcome and timestamps\n\nAuthorized report download',{note:'This report screenshot illustrates the triage results page. The current implementation additionally exposes Lift, Artifacts and Logs views, including an indexed IR workspace. Do not present this older screenshot as proof of the newer IR viewer.'});
cards('Security and deployment are layered',[
 ['Web protections','Input validation, owner checks, rate limits, origin checks and nonce-based CSP.'],
 ['Service boundaries','Internal MongoDB and engine; token-authenticated engine calls; networkless lift worker.'],
 ['Runtime restrictions','Non-root application processes, read-only roots, writable temporary mounts and resource limits.']
],{note:'These controls reduce exposure; they do not prove complete isolation or replace API authorization. The startup initializer has a different permission role. Secret files have service-specific permissions. Local HTTP is not encrypted; production HTTPS requires the deployment proxy. Health 200 confirms the application DB check, while this Docker web health check also accepts 503.',src:'docker-compose.yml; my-app/proxy.js; my-app/Dockerfile; scripts/init-secrets.sh; deploy/'});
flow('Platform walkthrough and handover',['Sign in','Upload PE','Watch\nprogress','Inspect\nresults','Download\nartifacts'],{bottom:'Next: how the analysis engine turns the submitted bytes into findings and LLVM IR.',note:'Use a prepared benign fixture for the demonstration. Show the account flow, upload, job ownership, progress and report. Hand over: I have covered how the platform submits, protects and presents the work; Abdul Mouize will explain the analysis and lifting behind these results.',src:'Report Chapter 4.4; current web implementation'});
const eng={tag:'ANALYSIS ENGINE',owner:'Abdul Mouize'};
flow('Inside the analysis engine',['Read PE\nstructure','Run static\ntriage','Select lift\nentry points','Recover +\noptimize IR','Package\noutputs'],{...eng,bottom:'Static analysis of submitted binaries; the pipeline does not execute the sample.',src:'Report Chapters 3–4; FYP_initial_analyzer/orchestrator; LIFTER_INTEGRATION_SPEC.md'});
cards('PE parsing builds the input model',[
 ['Validate the image','Read PE headers, architecture and entry point; reject malformed inputs.'],
 ['Map the structure','Identify sections, addresses, imports and exports.'],
 ['Prepare lifting','Use the executable image and selected entry addresses as the lifter input.']
],{...eng,note:'PE means Portable Executable, the Windows binary format. Distinguish virtual addresses from raw file offsets. The current lift path supports x64 PE32+; x86 can still receive triage but its lift is rejected.',src:'Report Module 2; PRODUCT.md; engine PE analysis code'});
cards('Static triage provides immediate context',[
 ['Detect It Easy','Identify compiler, linker and packer signatures.'],
 ['Mandiant capa','Map recognized code patterns to potential capabilities.'],
 ['PE and strings','Present headers, sections, imports, exports, entropy and interesting strings.']
],{...eng,note:'Triage helps an analyst prioritize investigation. Packer detection is not automatic unpacking, and capability patterns do not prove malicious intent. Avoid calling these outputs a malware verdict.',src:'Report Chapter 4; README.md; FYP_initial_analyzer'});
cards('Control-flow recovery finds connected code',[
 ['Build basic blocks','Group straight-line instructions and connect branch targets.'],
 ['Resolve targets','Recover direct edges and supported indirect dispatch patterns.'],
 ['Iterate and repair','Lift newly discovered targets and repair PHI predecessor relationships.']
],{...eng,note:'A CFG is a graph of blocks and possible control transfers. The report describes iterative target recovery, clean-semantics lifting of new targets, linking and PHI repair. Recovery can remain incomplete for unresolved indirect behavior; do not claim all control flow is recovered.',src:'Report Chapter 4.1, Iterative CFG and Target Recovery; lifter fixture reports'});
flow('Lifting: machine instructions to LLVM IR',['x64\ninstructions','Remill\nsemantics','Lifted\nLLVM module','IR repair +\nverification','Structured\nIR output'],{...eng,bottom:'LLVM IR is a compiler representation that enables analysis and transformation.',note:'Remill supplies instruction semantics. Initial lifted IR may include CPU-state and memory helper machinery. Verification checks LLVM structural validity; it is not proof of complete behavioral equivalence. The bundled pkb-lift executable is integrated through a stable CLI and output contract.',src:'Report Module 4; lifter bundle; LIFTER_INTEGRATION_SPEC.md'});
cards('Cleanup removes lifting machinery',[
 ['Lower helper operations','Represent supported Remill memory operations as native IR loads and stores.'],
 ['Reduce state overhead','Promote supported CPU-state fields and remove dead state or flag operations.'],
 ['Recover interfaces','Create native ABI wrappers and refine supported function signatures.']
],{...eng,note:'ABI means application binary interface: calling conventions, arguments and returns. Explain why native wrappers improve usability. Recovery is heuristic and fallback state is recorded; not every function gains a fully precise high-level signature.',src:'Report Chapter 4.1, Remill Intrinsic and State Scrubbing; lifter/fixtures/*/report.json'});
cards('Optimization simplifies the recovered IR',[
 ['Use known information','Fold supported read-only image loads and propagate constants.'],
 ['Simplify instructions','Apply LLVM transformations such as InstCombine, GVN and dead-code elimination.'],
 ['Clean control flow','Simplify blocks, remove unreachable code and verify the resulting module.']
],{...eng,note:'The report describes a segmented optimization pipeline. Present these as mechanisms, not a measured de-obfuscation success rate. Report text conflicts on general MBA and flattening support; avoid claiming universal handling without independent sample evidence. Compiler verification establishes well-formed IR, not semantic equivalence.',src:'Report Chapter 4.1, Segmented LLVM Optimization Pipeline; documented lifter contract'});
cards('Run profiles make the trade-off explicit',[
 ['Fast','Skips target resolution and interprocedural constant propagation.'],
 ['Standard','Enables the core switches with the default iteration budget.'],
 ['Thorough','Uses the standard switches with a larger iteration budget.']
],{...eng,note:'Current profile tables use 10 maximum iterations for standard/fast and 20 for thorough. Inputs are schema-validated and argv comes from fixed tables, without shell interpolation. Entry choices include automatic, main, address and DLL exports. Extra diagnostics are admin-only.',src:'my-app/lib/lift/flags.js; my-app/lib/lift/options.js; FYP_initial_analyzer/orchestrator/lift_args.py'});
cards('Outputs are usable beyond the dashboard',[
 ['Inspect','clean.ll and structured reports; function-indexed IR and event logs.'],
 ['Download','Available IR, object files, DLL export definitions and supporting metadata.'],
 ['Rebuild and compare','Harness kits provide build scripts and C harnesses for isolated Windows validation.']
],{...eng,note:'Artifact availability depends on options and successful stages. The harness is a separate validation workflow and may execute reconstructed/original code, so use an isolated VM. This does not mean the static upload pipeline executes malware. Comparison on chosen cases is evidence, not universal equivalence.',src:'README.md; PRODUCT.md; engine harness generation; report Functional Test 3'});
// Fixture evidence is computed from committed outputs, never invented benchmark numbers.
s=base('Recorded lift outputs from repository fixtures','RECORDED EVIDENCE','Abdul Mouize','Counts from saved report.json files; these are not new runs or accuracy measurements.');
const samples=['stack_args','coremark','synapse','zasm'];
const rows=[['Recorded fixture','Functions in report','Saved completion event']];
for(const name of samples){const dir=path.join(out,'../../lifter/fixtures',name);const r=JSON.parse(fs.readFileSync(path.join(dir,'report.json'),'utf8'));const ev=fs.readFileSync(path.join(dir,'events.jsonl'),'utf8');rows.push([name,String(r.function_count),ev.includes('"run_done"')?'Present':'See event log']);}
s.addTable(rows,{x:0.65,y:2.5,w:12.0,h:2.6,border:{type:'solid',pt:1,color:C.line},fill:C.panel,color:C.white,fontFace:'Aptos',fontSize:21,margin:0.18,rowH:0.53,colW:[4.4,3.7,3.9],bold:false,autoPage:false});
text(s,'Use these outputs to demonstrate scale and inspectability—not a claim that every function is behaviorally correct.',0.7,5.65,11.8,0.7,18,C.gray);
note(s,'These values are calculated from committed lifter fixture reports while generating the deck. Saved run_done events establish recorded completion events only. Functions can retain fallback or unresolved behavior. No timing, accuracy or percentage improvement is claimed.', 'lifter/fixtures/{stack_args,coremark,synapse,zasm}/{report.json,events.jsonl}');
cards('Evaluation covers components and integration',[
 ['Platform tests','Authentication, input rejection, deduplication, job tracking and report access.'],
 ['Lifter tests','IR generation, ABI wrappers, section scanning and missing-argument rejection.'],
 ['Integration tests','Web → database → engine; orchestrator → pkb-lift and JSONL event handling.']
],{...eng,sub:'The report records successful cases; the presentation does not imply a fresh full test run.',note:'Chapter 5 records passed functional and integration cases. Some lifter unit-test actual-result cells are blank, so do not label every listed case passed. No new test run was performed to generate this deck. For the defense, show a saved artifact or current benign-sample run alongside report results.',src:'Report Chapter 5; repository test suites and saved fixtures'});
cards('What the final system adds beyond the 60% deck',[
 ['Integrated lifting','The current workflow submits lift jobs and exposes progress and generated artifacts.'],
 ['IR inspection','Function-indexed viewing, lift reports, logs and configurable profiles.'],
 ['Practical validation','Rebuild/harness outputs, recorded fixtures and stronger service restrictions.']
],{...eng,note:'The earlier deck placed full cleanup and a code viewer in future work. The current source and product documentation include integrated lifting and an IR workspace. Do not claim a side-by-side original/decompiled comparison, arbitrary unpacking, Ghidra/IDA integration or universal de-obfuscation.',src:'60% presentation slides 22 and 26; PRODUCT.md; README.md; current source'});
cards('Scope limits and the next research steps',[
 ['Current boundaries','x64 lifting; static analysis; incomplete recovery is surfaced in reports.'],
 ['Hard cases','Packed, self-modifying or highly indirect code may need additional analysis.'],
 ['Future extensions','Broader validation corpus, dynamic/symbolic assistance and reverse-engineering tool integrations.']
],{...eng,note:'100% refers to the completed scoped project, not complete coverage of every binary or obfuscator. State limitations directly. Advanced symbolic execution, third-party tool plugins and broader decompilation should remain future work unless separately demonstrated.',src:'Report Scope/Constraints and Chapter 6; PRODUCT.md; recorded fallback indicators'});
s=base('One submission. A traceable analysis workflow.','CONCLUSION & QUESTIONS','Abdul Mouize','A completed platform joining secure submission, static triage and LLVM lifting.');
text(s,'Secure web workflow\n+ reproducible analysis jobs\n+ inspectable LLVM artifacts',0.65,2.55,11.8,2,34,C.white,true);
text(s,'Thank you — questions?',0.65,5.45,11.7,0.65,28,C.red,true);
note(s,'Conclude by connecting both halves: the platform makes the pipeline accessible and controlled; the engine makes the binary analysis repeatable and inspectable. Invite questions. Shared demo and Q&A can be split between both presenters.', 'Report Chapters 1 and 6; current repository');
// Backup slides are outside the 14/14 main-slide allocation.
cards('Backup • terminology for questions',[
 ['CFG and LLVM IR','CFG maps possible control flow; IR represents operations in a compiler-friendly form.'],
 ['ABI and PHI','ABI defines call interfaces; PHI selects incoming SSA values at merged control flow.'],
 ['SSE and GridFS','SSE streams updates over HTTP; GridFS stores chunked files in MongoDB.']
],{tag:'BACKUP / SHARED',owner:'Both presenters',src:'Report Chapters 3–4; current source'});
cards('Backup • deployment and health checks',[
 ['Startup','Initializer finishes; MongoDB responds; web reads secrets and starts Node.'],
 ['Readiness','API health 200 checks web-to-database access. Docker web health also accepts 503.'],
 ['Persistence','Normal compose down preserves named volumes; removing volumes deletes saved state.']
],{tag:'BACKUP / SHARED',owner:'Both presenters',src:'docker-compose.yml; my-app/Dockerfile; my-app/app/api/health/route.js'});
cards('Backup • evidence and source map',[
 ['Submitted documents','SDS Report 100%: design, algorithms and reported tests. Original 60% deck: presentation baseline.'],
 ['Current implementation','docker-compose.yml; my-app; engine orchestrator; lifter CLI contract.'],
 ['Recorded outputs','Committed fixture reports, IR and event logs. Detailed source pointers are in slide notes.']
],{tag:'BACKUP / SHARED',owner:'Both presenters',note:'Source priority: current source for deployed behavior, report for algorithm descriptions and reported test outcomes, saved fixture files for recorded lift outputs. The deck intentionally avoids copying inconsistent report version numbers and unsupported guarantees.',src:'SDS Report 100%.docx; FInal_Presentation.pptx; repository source and fixtures'});
fs.writeFileSync(path.join(out,'speaker-notes.txt'),notes.map(n=>`SLIDE ${n.n}\n${n.t}\nEvidence: ${n.src}\n`).join('\n------------------------------\n\n'));
fs.writeFileSync(path.join(out,'slide-outline.txt'),pptx._slides.map((sl,i)=>`${i+1}. ${sl._slideObjects.filter(o=>o.text).map(o=>typeof o.text==='string'?o.text:'').filter(Boolean).join(' | ')}`).join('\n'));
pptx.writeFile({fileName:path.join(out,'PEEK-A-BOO-Final-Defense.pptx')});

