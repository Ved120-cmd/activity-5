const EX=['JEE','NEET','GATE','CET','CAT','UPSC'];
const LEC={
JEE:[['Rotational motion basics','Physics',48],['Integration techniques','Maths',55]],
NEET:[['Cell cycle and division','Biology',42],['Chemical bonding','Chemistry',50]],
GATE:[['Process scheduling','Computer science',46],['Laplace transforms','Engineering maths',52]],
CET:[['Quadratic equations','Maths',38],['Newton\u2019s laws','Physics',40]],
CAT:[['Percentages shortcuts','Quant',35],['Reading comprehension','Verbal',44]],
UPSC:[['Fundamental rights','Polity',60],['Monsoon system','Geography',47]]};
const QB={
JEE:[['Unit of angular momentum?',['kg m\u00B2/s','kg m/s','N m','J'],0],['d/dx of sin(x)?',['cos x','\u2212cos x','sin x','tan x'],0]],
NEET:[['Powerhouse of the cell?',['Ribosome','Mitochondria','Golgi body','Nucleus'],1],['Atomic number of carbon?',['4','6','8','12'],1]],
GATE:[['Time complexity of binary search?',['O(n)','O(log n)','O(n log n)','O(1)'],1],['Which scheduling can cause starvation?',['Round robin','FCFS','Priority','None'],2]],
CET:[['Roots of x\u00B2 \u2212 5x + 6 = 0?',['1, 6','2, 3','\u22122, \u22123','5, 1'],1],['SI unit of force?',['Joule','Newton','Pascal','Watt'],1]],
CAT:[['20% of 250?',['40','50','60','25'],1],['Next in 2, 6, 12, 20, ?',['28','30','32','26'],1]],
UPSC:[['Article 21 deals with?',['Equality','Right to life','Religion','Property'],1],['Which river is called Dakshin Ganga?',['Krishna','Godavari','Kaveri','Narmada'],1]]};
const NAMES=['Aarav Mehta','Diya Nair','Kabir Sharma','Isha Reddy','Rohan Patil','Ananya Iyer','Vihaan Gupta','Meera Joshi','Arjun Rao'];
const CITIES=['Kota','Pune','Delhi','Chennai','Hyderabad','Jaipur','Kolkata','Bengaluru','Nagpur'];
// deterministic sample scores (percent)
const BOARD={};EX.forEach((e,i)=>BOARD[e]=NAMES.map((n,j)=>({n,c:CITIES[(j+i)%9],s:Math.max(40,100-((j*7+i*3)%9)*6-j*2)})));
const ME={}; // exam -> {n,c,s}

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const st={lec:'JEE',test:'JEE',rank:'JEE'};
function show(p){$$('section').forEach(s=>s.classList.toggle('on',s.id===p));$$('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.p===p));if(p==='ranks')drawRanks();document.body.classList.toggle('land',p==='login');window.scrollTo(0,0)}
$('#nav').onclick=e=>{if(e.target.dataset.p)show(e.target.dataset.p)};

// exam chips
$$('.chips').forEach(box=>{const k=box.dataset.for;
 const draw=()=>{box.innerHTML=EX.map(e=>`<button class="chip" aria-pressed="${st[k]===e}" data-e="${e}">${e}</button>`).join('')};
 draw();box.onclick=ev=>{const e=ev.target.dataset.e;if(!e)return;st[k]=e;draw();({lec:drawLec,test:startTest,rank:drawRanks})[k]()}});

// lectures
function drawLec(){$('#lecList').innerHTML=LEC[st.lec].map((l,i)=>`<button class="card lec" data-i="${i}"><b>${l[0]}</b><br><small>${st.lec} \u2022 ${l[1]} \u2022 ${l[2]} min</small></button>`).join('')}
$('#lecList').onclick=e=>{const b=e.target.closest('.lec');if(!b)return;const l=LEC[st.lec][b.dataset.i];
 $('#player').innerHTML=`<div><span class="play"></span><b>${l[0]}</b><span class="meta">${st.lec} \u2022 ${l[1]} \u2022 ${l[2]} min</span></div>`;$('#player').scrollIntoView({behavior:'smooth',block:'nearest'})};

// test series
let timer,left;
function startTest(){clearInterval(timer);left=60;const qs=QB[st.test];
 $('#testBox').innerHTML=`<div class="card"><span class="timer" id="tm">1:00</span><p class="meta">${st.test} mock test \u2022 ${qs.length} questions \u2022 60 seconds</p>`+
 qs.map((q,i)=>`<div class="q"><p>${i+1}. ${q[0]}</p>${q[1].map((o,j)=>`<label class="opt"><input type="radio" name="q${i}" value="${j}"> ${o}</label>`).join('')}</div>`).join('')+
 `<button class="btn" id="sub">Submit test</button></div>`;
 $('#sub').onclick=finish;
 timer=setInterval(()=>{left--;$('#tm').textContent='0:'+String(left).padStart(2,'0');if(left<=0)finish()},1000)}
function score(exam,answers){const qs=QB[exam];let c=0;qs.forEach((q,i)=>{if(answers[i]===q[2])c++});return{correct:c,total:qs.length,pct:Math.round(c/qs.length*100)}}
function rankOf(exam,pct){return BOARD[exam].filter(x=>x.s>pct).length+1}
function finish(){clearInterval(timer);const exam=st.test,qs=QB[exam];
 const ans=qs.map((q,i)=>{const r=document.querySelector(`input[name=q${i}]:checked`);return r?+r.value:-1});
 const r=score(exam,ans);ME[exam]={n:'You',c:'\u2014',s:r.pct};
 const rk=rankOf(exam,r.pct);
 $('#testBox').innerHTML=`<div class="card"><div class="score">${r.correct}/${r.total}</div><p>You scored ${r.pct}% and rank <b>#${rk}</b> of ${BOARD[exam].length+1} in the ${exam} sample board.</p>`+
 qs.map((q,i)=>`<div class="q"><p>${i+1}. ${q[0]}</p>${q[1].map((o,j)=>`<div class="opt ${j===q[2]?'right':(j===ans[i]?'wrong':'')}">${o}${j===q[2]?' \u2713':''}</div>`).join('')}</div>`).join('')+
 `<button class="btn" onclick="show('ranks')">See ranks</button> <button class="btn alt" onclick="startTest()">Retake</button></div>`}

// ranks
function drawRanks(){const e=st.rank;const rows=BOARD[e].map(x=>({...x}));if(ME[e])rows.push(ME[e]);
 rows.sort((a,b)=>b.s-a.s);
 $('#rankBody').innerHTML=rows.map((x,i)=>`<tr class="${x.n==='You'?'me':''}"><td>${i+1}</td><td>${x.n}</td><td>${x.c}</td><td>${x.s}%</td></tr>`).join('');
 $('#myRank').textContent=ME[e]?`Your latest ${e} score is highlighted.`:`No ${e} test taken yet. Try one in Test series.`}

// scholarship
(function(){$('#sx').innerHTML=EX.map(e=>`<option>${e}</option>`).join('')})();
$('#sForm').onsubmit=e=>{e.preventDefault();const m=$('#sMsg'),f=id=>$(id).value.trim();
 const errs=[];if(!f('#sn'))errs.push('name');if(!/^\S+@\S+\.\S+$/.test(f('#se')))errs.push('a valid email');
 const p=+f('#sp');if(f('#sp')===''||p<0||p>100)errs.push('percentage between 0 and 100');if(f('#si')==='')errs.push('family income');if(!f('#sw'))errs.push('your reason');
 if(errs.length){m.className='msg err';m.textContent='Please add: '+errs.join(', ')+'.';return}
 const elig=p>=85||+f('#si')<300000;
 m.className='msg';m.textContent=elig?`Thanks ${f('#sn')}. You meet the sample criteria for a ${f('#sx')} scholarship (85%+ or income under \u20B93,00,000). Nothing was sent.`:`Thanks ${f('#sn')}. Your application is saved on this page, but you do not meet the sample criteria yet. Nothing was sent.`}

$('#go').onclick=()=>show('lectures');
// login (not connected)
$('#lForm').onsubmit=e=>{e.preventDefault();const m=$('#lMsg');m.className='msg err';m.textContent='Login is not connected. This prototype has no backend.'};

// small self-test of the core scoring logic
(function(){const t=[];const ok=(n,c)=>t.push((c?'PASS':'FAIL')+' \u2013 '+n);
 ok('all correct = 100%',score('JEE',[0,0]).pct===100);
 ok('one correct = 50%',score('JEE',[0,1]).pct===50);
 ok('unanswered = 0%',score('JEE',[-1,-1]).pct===0);
 ok('rank 1 when score beats board',rankOf('JEE',101)===1);
 ok('rank last when score is 0',rankOf('JEE',0)===BOARD.JEE.length+1);
 $('#selftest').innerHTML='Scoring self-test:<br>'+t.join('<br>')})();
drawLec();startTest();drawRanks();
