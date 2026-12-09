'use strict';const data=[["Web","HTML, CSS and JavaScript","HTML describes structure, CSS styles it, and JavaScript adds behavior.","A quiz uses HTML for the form, CSS for its layout, and JavaScript to check a choice.","Which language gives a heading its meaning?","HTML, through an element such as h1."],["Web","DOM and events","The Document Object Model is the browser’s object representation of the page. A script can listen for an event and modify elements.","A click listener updates a paragraph through textContent.","How do you render plain text without parsing markup?","Set textContent."],["Computer science","Binary search","Binary search repeatedly discards half of a sorted search space. It takes O(log n) comparisons.","Find 11 in [2, 4, 7, 11, 20]: start at 7, discard the left half and search the right.","Does binary search work on arbitrary unsorted input?","No. The ordering justifies discarding half the values."],["Computer science","Stack and queue","A stack removes the newest item first (LIFO). A queue removes the oldest first (FIFO).","Undo is stack-like; a printer's waiting line is queue-like.","Which structure handles requests in arrival order?","A queue."],["Computer science","Database normalization","Normalization organizes relational data to reduce duplication and inconsistent updates.","Put each department name in a departments table; reference its ID from student records.","Why reference an ID rather than repeat the department name?","To have one authoritative record for department details."],["Computer science","Process and thread","A process usually has its own address space. Threads in one process share memory but have separate execution state.","One thread can handle the interface while another does computation.","Why coordinate if two threads write shared data?","They can see inconsistent values or overwrite each other's changes."],["AI and data","Overfitting","A model overfits when it learns patterns peculiar to training data and performs worse on unseen examples.","A model can memorize training labels but perform poorly on held-out examples.","What pattern suggests overfitting?","Training performance improves while validation performance drops."],["AI and data","Precision and recall","Precision is the fraction of positive predictions that are correct. Recall is the fraction of actual positives discovered.","8 of 10 flagged samples are truly positive and 20 are positive overall: precision is 80% and recall is 40%.","Which measure asks what fraction of real positives were found?","Recall."],["AI and data","Mean and median","The mean is the sum divided by the count. The median is the middle value after sorting, or the average of the middle two.","In [1, 2, 3, 4, 100], the median is 3 and the mean is 22.","Which statistic changes less if 100 becomes 1,000?","The median."],["AI and data","Training, validation and test sets","Training data fits the model. Validation data guides choices. Test data estimates the final model's behavior on previously unseen cases.","Choose a model on the validation set, then measure its accuracy on the test set once.","Why avoid tuning repeatedly on the test set?","It can bias the evaluation by letting test data influence design."]];const el=id=>document.getElementById(id);const stop=new Set('hi what when how why where does do are the is and a an for on in work example can you tell about give explain difference between'.split(' '));
function search(q,c){const raw=q.toLowerCase().match(/[a-z0-9]+/g)||[];const words=[...new Set(raw.filter(w=>!stop.has(w)))];return data.filter(x=>c==='All subjects'||c===x[0]).map(x=>[x,words.reduce((n,w)=>n+(x[1].toLowerCase().includes(w)?4:0)+(x[2].toLowerCase().includes(w)?1:0),0)]).filter(x=>!raw.length||x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function show(x){['subject','name','description','example','question','answer'].forEach((id,i)=>el(id).textContent=x[i]);el('practice').open=false;el('lesson').hidden=false;el('name').focus()}
function draw(){const items=search(el('query').value,el('category').value);el('topics').replaceChildren();el('lesson').hidden=true;el('count').textContent=items.length?items.length+' topics. Choose one to read the lesson.':'No matches. Try a shorter keyword or change the subject.';for(const x of items){const b=document.createElement('button');b.type='button';b.className='topic';b.textContent=x[1];b.onclick=()=>show(x);el('topics').append(b)}}el('query').oninput=el('category').onchange=draw;draw();
(() => {
 const bookKey='ss.bookmarks.v2';
 let saved=new Set(), memoryOnly=false;
 function parseSaved(value){try{const raw=JSON.parse(value||'[]');return new Set(Array.isArray(raw)?raw.filter(i=>Number.isInteger(i)&&i>=0&&i<data.length):[])}catch{return new Set()}}
 try{saved=parseSaved(localStorage.getItem(bookKey))}catch{memoryOnly=true}
 window.addEventListener('storage',event=>{if(memoryOnly||(event.key!==bookKey&&event.key!==null))return;try{if(event.storageArea!==localStorage)return}catch{return}saved=parseSaved(event.newValue);renderSaved();if(selected>=0)updateSave()});
 const opened=new Set(), answered=new Set(), correct=new Set();let flash=0, at=0, locked=false, selected=-1;
 const wrap=(n,m)=>(n%m+m)%m;
 const questions=[
 [1,'Which part of a website gives the page its meaning?',['CSS','HTML','JavaScript']],
 [2,'What does a stack remove first?',['The oldest item','An item chosen at random','The newest item']],
 [0,'If 8 of 10 flags are correct, what is the precision?',['80%','40%','20%']],
 [2,'Which dataset should estimate final performance?',['Training','Validation','Test']],
 [1,'Which statistic is less sensitive to one extreme outlier?',['Mean','Median','Sum']]];
 const glossary=[
 ['Algorithm','படிமுறை','A finite sequence of steps for solving a problem.'],
 ['Array','அணி','An ordered collection of values.'],
 ['Database','தரவுத்தளம்','An organized collection of data.'],
 ['Median','இடைநிலை மதிப்பு','The middle value in sorted data.'],
 ['Overfitting','மிகைப் பொருத்தம்','Learning training details that do not generalize.'],
 ['Validation set','சரிபார்ப்புத் தரவுத்தொகுப்பு','Examples used to guide model selection.']];
 function findTerms(g,q){const key=q.trim().toLowerCase().normalize('NFC');return g.filter(x=>x.some(v=>v.toLowerCase().normalize('NFC').includes(key)))}
 function make(tag,txt,cls){const node=document.createElement(tag);node.textContent=txt;if(cls)node.className=cls;return node}
 function pulse(target){const n=el(target);n.classList.remove('engage');void n.offsetWidth;n.classList.add('engage')}
 function renderProgress(){el('study-progress').max=data.length;el('study-progress').value=opened.size;el('progress-detail').textContent=opened.size+' of '+data.length+' lessons opened · '+correct.size+' correct of '+answered.size+' answered. Results count each quiz question once.'}
 function renderSaved(){const list=el('saved-list');list.replaceChildren();el('saved-status').textContent=saved.size?saved.size+' saved. Select one to reopen it.':'No saved lessons yet.';for(const i of saved){const button=make('button',data[i][1],'topic');button.type='button';button.addEventListener('click',()=>show(data[i]));const item=make('li','');item.append(button);list.append(item)}}
 const oldShow=show;show=function(x){oldShow(x);selected=data.indexOf(x);opened.add(selected);el('lesson-controls').hidden=false;el('study-message').textContent='';updateSave();renderProgress();pulse('lesson')};
 const oldDraw=draw;el('query').oninput=el('category').onchange=()=>{oldDraw();el('lesson-controls').hidden=true;selected=-1};
 function updateSave(){const b=el('save-lesson');b.setAttribute('aria-pressed',String(saved.has(selected)));b.textContent=saved.has(selected)?'Remove bookmark':'Save lesson'}
 el('save-lesson').onclick=()=>{if(selected<0)return;if(!memoryOnly)try{saved=parseSaved(localStorage.getItem(bookKey))}catch{memoryOnly=true}if(saved.has(selected))saved.delete(selected);else saved.add(selected);let status=saved.has(selected)?'Lesson bookmarked.':'Bookmark removed.';try{localStorage.setItem(bookKey,JSON.stringify([...saved]));memoryOnly=false}catch{memoryOnly=true;status+=' Browser storage is unavailable; the change only lasts in this tab.'}el('study-message').textContent=status;updateSave();renderSaved()};
 function flashShow(){const item=data[flash];el('flash-counter').textContent='Card '+(flash+1)+' of '+data.length;el('flash-question').textContent=item[4];el('flash-answer').textContent=item[5];el('flash-answer').hidden=true;el('flash-reveal').textContent='Reveal answer';el('flash-reveal').setAttribute('aria-expanded','false');pulse('flash-card')}
 function go(delta){flash=wrap(flash+delta,data.length);flashShow()}
 el('flash-back').onclick=()=>go(-1);el('flash-next').onclick=()=>go(1);el('flash-reveal').onclick=()=>{const a=el('flash-answer');a.hidden=!a.hidden;el('flash-reveal').textContent=a.hidden?'Reveal answer':'Hide answer';el('flash-reveal').setAttribute('aria-expanded',String(!a.hidden))};
 function showQuiz(){const group=el('quiz-answers');group.replaceChildren();el('quiz-result').textContent='';el('quiz-next').hidden=true;locked=false;if(at===questions.length){el('quiz-counter').textContent='Quiz complete';el('quiz-prompt').textContent='You reached the end. Session progress keeps your first answer for each question.';el('quiz-next').textContent='Restart quiz';el('quiz-next').hidden=false;return}const [right,prompt,choices]=questions[at];el('quiz-counter').textContent='Question '+(at+1)+' of '+questions.length;el('quiz-prompt').textContent=prompt;choices.forEach((choice,i)=>{const b=make('button',choice,'topic');b.type='button';b.onclick=()=>{if(locked)return;locked=true;if(!answered.has(at)){answered.add(at);if(i===right)correct.add(at)}for(const item of group.children){item.setAttribute('aria-disabled','true');const isAnswer=item.textContent===choices[right];item.classList.toggle('is-answer',isAnswer);if(isAnswer)item.setAttribute('aria-label',choices[right]+' (correct answer)')}el('quiz-result').textContent=i===right?'Correct.':'Correct answer: '+choices[right]+'.';el('quiz-next').textContent='Next question';el('quiz-next').hidden=false;renderProgress()};group.append(b)});pulse('quiz-prompt')}
 el('quiz-next').onclick=()=>{at=at===questions.length?0:at+1;showQuiz();const next=el('quiz-answers').firstElementChild;if(next)next.focus();else el('quiz-next').focus()};
 el('progress-reset').onclick=()=>{opened.clear();answered.clear();correct.clear();at=0;renderProgress();showQuiz()};
 function renderGlossary(){const list=el('glossary-list');list.replaceChildren();const terms=findTerms(glossary,el('glossary-find').value);for(const [en,ta,meaning] of terms){const term=make('dt',en+' · ');const translated=make('span',ta);translated.lang='ta';term.append(translated);list.append(term,make('dd',meaning))}el('glossary-status').textContent=terms.length?terms.length+' glossary entries.':'No glossary entries match.'}
 el('glossary-find').oninput=renderGlossary;renderSaved();renderProgress();flashShow();showQuiz();renderGlossary();
})();
(() => {
 const tamil=[["HTML, CSS மற்றும் JavaScript","HTML பக்கத்தின் அமைப்பை வரையறுக்கிறது. CSS தோற்றத்தைச் சீரமைக்கிறது. JavaScript பொத்தான் அழுத்தம் போன்ற செயல்களுக்கு பதிலளிக்கிறது.","ஒரு வினாடி வினாவில் HTML வினாவைக் காட்டும்; CSS தேர்வுகளை வடிவமைக்கும்; JavaScript பதிலைச் சரிபார்க்கும்.","எந்த மொழி தலைப்பின் பொருளைக் குறிக்கிறது?","HTML. முதன்மைத் தலைப்புக்கு h1 பயன்படுத்தலாம்."],["DOM மற்றும் நிகழ்வுகள்","DOM என்பது உலாவி உருவாக்கும் பக்கத்தின் பொருள் வடிவம். நிகழ்வு ஏற்பட்டால் JavaScript ஒரு உறுப்பை மாற்றலாம்.","பொத்தானைக் கிளிக் செய்ததும் textContent மூலம் ஒரு பத்தியின் உரையை மாற்றலாம்.","HTML ஆகப் படிக்காமல் உரையை எப்படி காட்டலாம்?","textContent மூலம் உரையை அமைக்கலாம்."],["இருமத் தேடல்","வரிசைப்படுத்தப்பட்ட பட்டியலில் தேடும் பகுதியை இருமத் தேடல் ஒவ்வொரு படியிலும் பாதியாகக் குறைக்கிறது. ஒப்பீடுகளின் எண்ணிக்கை O(log n).","[2, 4, 7, 11, 20] இல் 11 தேடும்போது முதலில் 7 உடன் ஒப்பிடு. 11 பெரியது என்பதால் வலப்பகுதியில் தேடு.","வரிசைப்படுத்தப்படாத பட்டியலில் நேரடியாக இருமத் தேடல் செய்யலாமா?","முடியாது. பாதியைத் தவிர்ப்பதற்கான காரணமே வரிசைதான்."],["அடுக்கு மற்றும் வரிசை","அடுக்கில் கடைசியாகச் சேர்த்ததை முதலில் எடுப்போம் (LIFO). வரிசையில் முதலில் சேர்த்ததை முதலில் எடுப்போம் (FIFO).","Undo அடுக்கைப் போல இயங்கும். அச்சிடக் காத்திருக்கும் பணிகள் வரிசையைப் போல இயங்கும்.","வந்த வரிசைப்படி கோரிக்கைகளைச் செயலாக்க எது பொருந்தும்?","வரிசை (queue)."],["தரவுத்தள இயல்பாக்கம்","தரவுத்தள இயல்பாக்கம் ஒரே தகவலை மீண்டும் சேமிப்பதைக் குறைக்க அட்டவணைகளை ஒழுங்கமைக்கிறது.","மாணவர் அட்டவணையில் துறைப் பெயரை மீண்டும் எழுதாமல், துறை அட்டவணையின் அடையாள எண்ணைப் பயன்படுத்தலாம்.","துறையின் அடையாள எண்ணைப் பயன்படுத்துவதால் என்ன பயன்?","துறைத் தகவலை ஒரே இடத்தில் பராமரிக்கலாம்."],["செயல்முறை மற்றும் இழை","பொதுவாகச் செயல்முறைக்கு தனி நினைவக முகவரி வெளி உண்டு. ஒரே செயல்முறையின் இழைகள் நினைவகத்தைப் பகிர்ந்தாலும் ஒவ்வொன்றுக்கும் தனிச் செயலாக்க நிலை உண்டு.","ஒரு இழை பயனர் இடைமுகத்தைக் கையாளலாம். மற்றொரு இழை நீண்ட கணக்கீட்டைச் செய்யலாம்.","பகிர்ந்த தரவை எழுதும்போது இழைகள் ஏன் ஒருங்கிணைய வேண்டும்?","ஒரு இழையின் மாற்றத்தை மற்றொன்று மேலெழுதுவதையோ முரணான தரவைப் படிப்பதையோ தவிர்க்க."],["மிகைப் பொருத்தம்","பயிற்சித் தரவுக்கே உரிய விவரங்களை மாதிரி கற்றுக்கொண்டு, புதிய தரவில் மோசமாகச் செயல்பட்டால் அது மிகைப் பொருத்தம்.","மாதிரி பயிற்சி விடைகளை நினைவில் வைத்திருக்கலாம்; இதுவரை பார்க்காத எடுத்துக்காட்டுகளில் துல்லியம் குறையலாம்.","எந்த அறிகுறி மிகைப் பொருத்தத்தைக் காட்டும்?","பயிற்சி செயல்திறன் உயரும்; சரிபார்ப்புத் தரவில் செயல்திறன் குறையும்."],["Precision மற்றும் Recall","நேர்மறையாகக் கணித்தவற்றில் சரியானவற்றின் விகிதம் Precision. உண்மையான நேர்மறை எடுத்துக்காட்டுகளில் கண்டுபிடித்தவற்றின் விகிதம் Recall.","குறியிட்ட 10 இல் 8 சரி, மொத்த உண்மையான நேர்மறை 20 என்றால் Precision 80%, Recall 40%.","உண்மையான நேர்மறைகளில் எத்தனை கண்டுபிடிக்கப்பட்டன என்பதைக் காட்டுவது எது?","Recall."],["சராசரி மற்றும் இடைநிலை மதிப்பு","சராசரி என்பது கூட்டுத்தொகையை எண்ணிக்கையால் வகுத்த மதிப்பு. இடைநிலை என்பது வரிசைப்படுத்திய தரவின் நடு மதிப்பு; இரண்டு நடு மதிப்புகள் இருந்தால் அவற்றின் சராசரி.","[1, 2, 3, 4, 100] இல் இடைநிலை 3; சராசரி 22.","100 ஐ 1,000 ஆக மாற்றினால் எதில் குறைவான மாற்றம் வரும்?","இடைநிலை மதிப்பில்."],["பயிற்சி, சரிபார்ப்பு மற்றும் சோதனைத் தொகுப்புகள்","பயிற்சித் தரவு மாதிரியை உருவாக்குகிறது. சரிபார்ப்புத் தரவு மாதிரித் தேர்வுக்கு உதவுகிறது. சோதனைத் தரவு புதிய எடுத்துக்காட்டுகளில் இறுதி செயல்திறனை மதிப்பிடுகிறது.","சரிபார்ப்புத் தொகுப்பில் மாதிரியைத் தேர்வுசெய்து, சோதனைத் தொகுப்பை இறுதி மதிப்பீட்டுக்குப் பயன்படுத்து.","சோதனைத் தரவைப் பார்த்து ஏன் மீண்டும் மீண்டும் மாதிரியை மாற்றக் கூடாது?","சோதனைத் தகவல் மாதிரி தேர்வில் கலந்து, இறுதி மதிப்பீடு சார்புடையதாகிவிடும்."]], aliases=[["html","css","javascript","js","website structure","frontend","ஜாவாஸ்கிரிப்ட்"],["dom","document object model","event listener","textcontent","நிகழ்வு","நிகழ்வுகள்"],["binary search","binary searching","இருமத் தேடல்","இரும தேடல்","இருமத் தேடலை","இரும தேடலை"],["stack","queue","fifo","lifo","அடுக்கு","வரிசை","அடுக்கும் வரிசையும்"],["database","normalization","normalisation","relational","தரவுத்தளம்","தரவுத்தள","இயல்பாக்கம்"],["process","thread","threads","concurrency","செயல்முறை","இழை","இழைகள்"],["overfitting","overfit","மிகைப் பொருத்தம்","மிகை பொருத்தம்"],["precision","recall","confusion matrix","துல்லியம்","மீட்டெடுப்பு"],["mean","median","outlier","சராசரி","இடைநிலை","நடுநிலை"],["training set","validation set","test set","data split","test data","training data","validation data","பயிற்சி","சரிபார்ப்பு","சோதனைத் தரவு"]];
 const q=id=>document.getElementById(id), hasTamil=s=>/[\u0B80-\u0BFF]/u.test(s);
 let active=null, quizPending=false, previousLanguage='en';
 const modelOptions={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
 const model=window.LanguageModel;
 let readyModel=false, request=null, lastEnglish='';
 function renderModel(){const b=q('coach-model');b.hidden=!readyModel;b.disabled=!lastEnglish||previousLanguage!=='en'||request!==null;q('coach-model-stop').hidden=request===null}
 if(model?.availability&&model?.create){Promise.resolve().then(()=>model.availability(modelOptions)).then(result=>{readyModel=result==='available';renderModel();if(readyModel)q('coach-model-note').textContent='Optional English explanations can use a browser model already installed on this device. It answers your latest English question, including topics outside the lesson library. It does not browse the web and can make mistakes. Avoid entering personal data.'}).catch(()=>{});}
 const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]+/gu,' ').trim();
 function findCoach(raw){const text=normalized(raw);if(!text)return [];const pad=' '+text+' ';return aliases.map((list,i)=>[i,list.reduce((n,phrase)=>{const word=normalized(phrase);return n+(pad.includes(' '+word+' ')?(word.includes(' ')?3:2):0)},0)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])}
 function questionIntent(raw){const p=' '+normalized(raw)+' ';if(/ (?:show(?: me)? (?:the )?answer|what s the answer|what is the answer|reveal(?: the)? answer|answer please) /.test(p)||/பதில்|விடை/u.test(p))return 'answer';if(/ (?:quiz me|quiz|practice|test me) /.test(p)||/வினா|பயிற்சி கேள்வி/u.test(p))return 'quiz';if(/ (?:example|examples|demonstrate) /.test(p)||/எடுத்துக்காட்டு|உதாரணம்/u.test(p))return 'example';return 'explain'}
 function title(i,lang){return lang==='ta'?tamil[i][0]:data[i][1]}
 function display(i,lang){return lang==='ta'?tamil[i]:data[i].slice(1)}
 function chooseLanguage(prompt,selection){return selection!=='auto'?selection:hasTamil(prompt)?'ta':/[a-z]/i.test(prompt)?'en':previousLanguage}
 function reply(prompt,lang){const t=lang==='ta';const ranked=findCoach(prompt),intent=questionIntent(prompt);const compare=/\b(?:compare|difference|versus|vs)\b/.test(normalized(prompt))||/வேறுபாடு|வித்தியாசம்|ஒப்பிடு/u.test(prompt);
 if(ranked.length>1&&(compare||ranked[0][1]===ranked[1][1])){const i=ranked[0][0],j=ranked[1][0];if(compare){active=i;quizPending=false;return {text:title(i,lang)+': '+display(i,lang)[1]+'\n\n'+title(j,lang)+': '+display(j,lang)[1],choices:[i,j]}}return {text:t?'ஒன்றுக்கு மேற்பட்ட பாடம் பொருந்துகிறது. ஒன்றைத் தேர்வுசெய்யுங்கள்.':'More than one lesson matches. Choose the one you meant.',choices:[i,j]}}
 let i=ranked[0]?.[0];const follow=normalized(prompt).split(/\s+/u).length<=7&&intent!=='explain';
 if(i===undefined&&follow)i=active??undefined;
 if(i===undefined){active=null;quizPending=false;return {text:t?'இந்தக் கேள்விக்கு என் சிறிய பாடத் தொகுப்பில் பதில் இல்லை. கீழே உள்ள பாடங்களில் ஒன்றைத் தேர்ந்தெடுக்கலாம்.':'I don’t have a lesson for that question. Choose a supported topic below or search the lesson library.',choices:[0,2,6,8]};}
 const before=active;active=i;const [name,explanation,example,question,answer]=display(i,lang);
 if(intent==='example')return {text:name+'\n'+(t?'எடுத்துக்காட்டு: ':'Example: ')+example,choices:[]};
 if(intent==='quiz'){quizPending=true;return {text:name+'\n'+question+'\n\n'+(t?'விடையைக் காண “விடை” என்று கேளுங்கள்.':'Ask “show the answer” when ready.'),choices:[]}}
 if(intent==='answer'&&before===i&&quizPending){quizPending=false;return {text:name+'\n'+answer,choices:[]}}
 quizPending=false;return {text:name+'\n'+explanation+'\n\n'+(t?'எடுத்துக்காட்டு: ':'Example: ')+example,choices:[]}}
 function chatTurn(role,value,lang){const node=document.createElement('div'),tag=document.createElement('strong'),body=document.createElement('p');node.className='coach-turn';node.dataset.role=role;node.lang=lang;tag.textContent=role==='you'?(lang==='ta'?'நீங்கள்':'You'):'Study Solver';body.textContent=value;node.append(tag,body);const log=q('coach-log');log.appendChild(node);while(log.childElementCount>18)log.firstElementChild.remove();log.scrollTop=log.scrollHeight}
 function suggestions(choices,lang){const area=q('coach-suggestions');area.replaceChildren();for(const i of choices){const b=document.createElement('button');b.type='button';b.className='topic';b.lang=lang;b.textContent=title(i,lang);b.addEventListener('click',()=>{ask(lang==='ta'?tamil[i][0]:data[i][1],i);q('coach-prompt').focus()});area.appendChild(b)}}
 function ask(prompt,index){const lang=chooseLanguage(prompt,q('coach-language').value);stopModel();previousLanguage=lang;lastEnglish=lang==='en'&&!hasTamil(prompt)&&/[a-z]/i.test(prompt)?prompt.trim().slice(0,400):'';chatTurn('you',prompt,hasTamil(prompt)?'ta':'en');let result;if(Number.isInteger(index)){active=index;quizPending=false;const [name,explanation,example]=display(index,lang);result={text:name+'\n'+explanation+'\n\n'+(lang==='ta'?'எடுத்துக்காட்டு: ':'Example: ')+example,choices:[]}}else result=reply(prompt,lang);chatTurn('assistant',result.text,lang);suggestions(result.choices,lang);renderModel()}
 q('coach-model').addEventListener('click',async()=>{
 if(!readyModel||!lastEnglish||previousLanguage!=='en'||request)return;
 const question=lastEnglish, item=active===null?null:data[active], controller=new AbortController();request=controller;renderModel();q('coach-model-note').textContent='Generating an English explanation on this device…';
 let session;
 try{
  if(await model.availability(modelOptions)!=='available')throw Error('Model not ready');
  if(controller.signal.aborted)return;
  session=await model.create({...modelOptions,signal:controller.signal});
  const context=item?'\nRelated lessons may help only if they are relevant: '+item[1]+'. '+item[2]:'';
   const text=await session.prompt('You are a college study tutor. Answer the learner’s question in English in at most 150 words. Use plain language and include a short example when useful. Say when you do not know; do not invent facts or sources. For requests involving unsafe actions, offer safe educational context instead. Your answer is not medical, legal, or financial advice.\nLearner question: '+question+context,{signal:controller.signal});
  if(!controller.signal.aborted&&request===controller){const generated=String(text??'').trim();if(!generated)throw Error('Empty explanation');chatTurn('assistant','On-device AI answer (may contain mistakes):\n'+generated.slice(0,2500),'en');q('coach-model-note').textContent='Generated on this device. Check important details against your course material or a reliable source.'}
 }catch{if(!controller.signal.aborted&&request===controller)q('coach-model-note').textContent='The browser model is unavailable. The curated English and Tamil lessons still work.'}
 finally{try{session?.destroy()}catch{}if(request===controller){request=null;renderModel()}}
 });
 function stopModel(){if(!request)return;request.abort();request=null;q('coach-model-note').textContent='On-device generation stopped.';renderModel()}
 q('coach-model-stop').addEventListener('click',stopModel);
 q('coach-form').addEventListener('submit',e=>{e.preventDefault();const field=q('coach-prompt'),value=field.value.trim();if(!value)return;field.value='';ask(value);field.focus()});
 q('coach-clear').addEventListener('click',()=>{stopModel();active=null;quizPending=false;previousLanguage='en';lastEnglish='';renderModel();q('coach-log').replaceChildren();q('coach-prompt').value='';q('coach-language').dispatchEvent(new Event('change'));q('coach-prompt').focus()});
 q('coach-language').addEventListener('change',()=>{const lang=q('coach-language').value==='ta'?'ta':'en',n=q('coach-greeting');if(q('coach-language').value!=='auto'){previousLanguage=lang;renderModel()}n.lang=lang;n.textContent=lang==='ta'?'வணக்கம்! கேள்வியைக் கேளுங்கள் அல்லது ஒரு பாடத்தைத் தேர்வுசெய்யுங்கள்.':'Start with a question or choose a topic.';suggestions([0,2,6,7],lang)});
 q('coach-language').dispatchEvent(new Event('change'));
})();
(() => {
 const el=id=>document.getElementById(id);
 const field=el('cloud-question'), accessField=el('cloud-access'), consent=el('cloud-consent'), lang=el('cloud-language');
 const status=el('cloud-status'), answer=el('cloud-answer'), area=el('cloud-answer-area');
 const submit=el('cloud-send'), stop=el('cloud-stop');
 const localPreview=location.protocol==='file:'||/\.github\.io$/i.test(location.hostname)||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 if(localPreview){
   el('local-preview-note').hidden=false;
   el('chat-empty').hidden=true;
   el('cloud-form').hidden=true;
   el('chat-privacy').hidden=true;
   el('new-study-chat').hidden=true;
   el('study-library').open=true;
   el('cloud-study').setAttribute('aria-label','Local study preview');
   el('cloud-study').removeAttribute('aria-labelledby');
 }

 let running=null;
 const size=()=>[...field.value.trim().normalize('NFC')].length;
 function count(){const available=600-[...(studyStyles[style.value]||'')].length;el('cloud-count').textContent=size()+' / '+available+' characters';}
 function clearAnswer(){area.hidden=true;answer.textContent='';el('cloud-references').replaceChildren();el('cloud-reference-panel').hidden=true}
 const transcript=el('chat-transcript'), empty=el('chat-empty');
 let liveBubble=null,lastPrompt='';
 const retry=el('chat-retry');
 retry.addEventListener('click',()=>{if(field.value.trim()){status.textContent='Your draft is still here. Clear it before bringing back your last question.';field.focus();return;}field.value=lastPrompt;count();field.focus();retry.hidden=true;});
 const chatNode=(tag,text,cls)=>{const n=document.createElement(tag);n.className=cls||'';n.textContent=text;return n;};
 function addTurn(role,text,lang){
   const turn=chatNode('article','',role==='You'?'chat-turn user-turn':'chat-turn assistant-turn');
   turn.append(chatNode('h3',role),chatNode('p',text));
   if(lang)turn.lastChild.lang=lang;
   transcript.append(turn);
   while(transcript.childElementCount>37)transcript.firstElementChild.remove();
   transcript.hidden=false;empty.hidden=true;
   return turn;
 }
 function commitAnswer(){
   if(liveBubble && answer.textContent.trim()){
    const reply=addTurn('Study Solver',answer.textContent,answer.lang);
    const refs=el('cloud-references');
    if(refs.children.length){const copy=refs.cloneNode(true);copy.removeAttribute('id');reply.append(copy);}
    if(liveBubble.dataset.complete!=='yes')reply.append(chatNode('small','Incomplete response'));
   }
   liveBubble=null;
 }
 el('show-study-library').addEventListener('click',()=>{const box=el('study-library');box.open=true;box.querySelector('summary').focus();});
 el('new-study-chat').addEventListener('click',()=>{
   if((transcript.childElementCount||field.value.trim()||running)&&!window.confirm('Start a new chat and clear this tab’s conversation?'))return;
   discard();clearAnswer(); transcript.replaceChildren();transcript.hidden=true;empty.hidden=false;liveBubble=null;lastPrompt='';retry.hidden=true;el('cloud-form').reset();count();status.textContent='';field.focus();
 });

 function inFlight(on){submit.disabled=on;stop.hidden=!on;el('cloud-form').setAttribute('aria-busy',String(on))}
 function discard(){if(running){running.abort();running=null}inFlight(false)}
 function showAnswer(text, locale) {
   answer.textContent=text;
   answer.lang=locale==='auto'?( /[\u0B80-\u0BFF]/u.test(text)?'ta':'und' ):locale;
   area.hidden=false;
 }
 function showReferences(references) {
   const sources=el('cloud-references');sources.replaceChildren();
   if(Array.isArray(references))for(const item of references.slice(0,3)){
     try {const u=new URL(item.url);if(u.protocol!=='https:'||u.username||u.password||typeof item.title!=='string'||!item.title.trim())continue;
       const a=document.createElement('a'),li=document.createElement('li');a.href=u.href;a.textContent=item.title.slice(0,200);a.rel='noopener noreferrer';li.append(a);sources.append(li);
     } catch {}
   }
   el('cloud-reference-panel').hidden=!sources.childElementCount;
 }
 async function consumeStream(response, controller, locale) {
   const reader=response.body?.getReader();
   if(!reader)throw Error('Missing stream body');
   const decoder=new TextDecoder('utf-8',{fatal:true});
   let buffer='', event='', data='', text='', bodyBytes=0, count=0, points=0, completed=false;
   try {
     while(!completed){
       const {value,done}=await reader.read();
       if(running!==controller)return;
       if(done)break;
       bodyBytes+=value.byteLength;
       if(bodyBytes>65536)throw Error('Stream too large');
       buffer+=decoder.decode(value,{stream:true});
       let end;
       while((end=buffer.indexOf('\n'))>=0){
         const line=buffer.slice(0,end).replace(/\r$/,'');buffer=buffer.slice(end+1);
         if(line.length>8192)throw Error('Frame too large');
         if(line.startsWith('event: '))event=line.slice(7);
         else if(line.startsWith('data: ')){if(data)throw Error('Malformed frame');data=line.slice(6)}
         else if(!line&&event){
           if(++count>768||!data)throw Error('Malformed event');
           const payload=JSON.parse(data);
           if(event==='delta'){
             if(typeof payload?.text!=='string'||!payload.text||[...payload.text].length>512)throw Error('Invalid chunk');
             points+=[...payload.text].length;if(points>3200)throw Error('Answer too long');
             text+=payload.text;showAnswer(text,locale);
             if(count===1)status.textContent='Receiving a cloud answer…';
           } else if(event==='done'&&text.trim()){
             showReferences(payload?.references);completed=true;break;
           } else {throw Error('Incomplete stream')}
           event='';data='';
         }
       }
       if(buffer.length>8192)throw Error('Frame too large');
     }
     if(!completed)throw Error('Incomplete stream');
   } finally {
     try {await reader.cancel();} catch {}
     reader.releaseLock();
   }
 }
 field.addEventListener('input',count);
 stop.addEventListener('click',()=>{discard();status.textContent=answer.textContent?'Stopped waiting. The answer shown is incomplete.':'Stopped waiting. The question may already have reached the provider.';field.focus()});
 el('cloud-clear').addEventListener('click',()=>{field.value='';consent.checked=false;count();field.focus()});
 field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();if(!running)el('cloud-form').requestSubmit();}});
 const studyStyles=Object.freeze({explain:'Give a clear answer in no more than three short sentences: ',hint:'Give one short hint, without solving fully: ',practice:'Ask one short practice question, then wait: '});
 const style=el('cloud-style');
 style.addEventListener('change',count);
 el('start-cloud')?.addEventListener('click',()=>{el('cloud-study').open=true;field.focus();});
 el('start-offline')?.addEventListener('click',()=>{const name=document.querySelector('main input[placeholder*="Algorithm"]');if(name)name.focus();else document.querySelector('main section')?.scrollIntoView({block:'start'});});
 for(const button of document.querySelectorAll('[data-study-example]'))button.addEventListener('click',()=>{
   if(field.value.trim()){status.textContent='Your question is still here. Clear it before loading a sample.';field.focus();return;}
   const key=button.dataset.studyExample, tamil=key==='mean';
   field.value={mean:'4, 7, 7 இன் சராசரியை எப்படி கண்டுபிடிப்பது?',binary:'How does binary search work on a sorted list?',chemistry:'Why does table salt dissolve in water?',history:'How did printing help ideas spread in early modern Europe?'}[key]||'';
   lang.value=tamil?'ta':'en';count();field.focus();
 });
 el('cloud-form').addEventListener('submit',async e=>{
  e.preventDefault();if(running||localPreview)return;
  const direct=field.value.trim().normalize('NFC'), locale=lang.value;
  const instruction=style&&Object.hasOwn(studyStyles,style.value)?studyStyles[style.value]:'';
  const question=instruction+direct;
  if(!consent.checked){status.textContent='Confirm the privacy notice before sending.';return}
  if(!direct||[...question].length>600){status.textContent='Enter a question from 1 to 600 characters.';return}
  let code=accessField?.value.trim()||'';if(accessField) accessField.value='';
  if(accessField&&!/^[A-Za-z0-9_-]{32,128}$/.test(code)){status.textContent='Enter the valid pilot access code.';accessField?.focus();return}
  commitAnswer();clearAnswer();
  lastPrompt=direct;retry.hidden=true;
  liveBubble=addTurn('You',direct,locale==='auto'?undefined:locale);
  status.scrollIntoView({block:'nearest'});
  field.value='';count(); consent.checked=false;
  const controller=new AbortController();running=controller;inFlight(true);status.textContent='Waiting for the cloud model…';
  const timer=setTimeout(()=>controller.abort(),23000);
  try{
   const pending=fetch('/api/study-chat',{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal,
    headers:{'Content-Type':'application/json','Accept':'text/event-stream, application/json',...(accessField?{'Authorization':'Bearer '+code}:{})},body:JSON.stringify({question,language:locale,...(accessField?{}:{consent:true})})});
   code='';
   const response=await pending;if(running!==controller)return;
   if(response.status===403){status.textContent='Cloud study request denied. Open the verified app link and try again.';return}
   if(response.status===429){status.textContent='Cloud study limit reached. The local tools remain available.';return}
   const contentType=response.headers.get('content-type')||'';
   if(!response.ok){status.textContent='Cloud answer unavailable. Try the local study tools.';return}
   if(/^text\/event-stream(?:\s*;|$)/i.test(contentType)){
     await consumeStream(response,controller,locale);
   } else if(/^application\/json(?:\s*;|$)/i.test(contentType)){
     const payload=await response.json();if(running!==controller)return;
     if(!payload||typeof payload.answer!=='string'||!payload.answer||[...payload.answer].length>3200)throw Error('Invalid answer');
     showAnswer(payload.answer,locale);showReferences(payload.references);
   } else {throw Error('Unexpected cloud response')}
   if(running===controller){if(liveBubble)liveBubble.dataset.complete='yes';status.textContent='Answer ready. Ask another question whenever you like.';}
  }catch{
   if(running===controller)status.textContent=answer.textContent?'The cloud answer ended early. Treat the text shown as incomplete.':controller.signal.aborted?'The cloud response timed out. Try the local study tools.':'Cloud answer unavailable. Try the local study tools.';
  }finally{code='';clearTimeout(timer);if(running===controller){running=null;inFlight(false);retry.hidden=liveBubble?.dataset.complete==='yes';}}
 });
 count();
})();

// Local revision workspace; deliberately separate from cloud consent and SSE.
(() => {
 const el=id=>document.getElementById(id);
 const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const allIds=data.map((_,i)=>i), oneDay=86400000;
 const lessonValid=i=>Number.isInteger(i)&&i>=0&&i<data.length;
 const planKey='study.revision.plan.v1', reviewKey='study.revision.due.v1';
 function storage(key,fallback){
  try{const raw=localStorage.getItem(key);return raw&&raw.length<=5000?JSON.parse(raw):fallback}catch{return fallback}
 }
 function save(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
 function planData(value){
  const seen=new Set();
  return (Array.isArray(value)?value:[]).filter(x=>x&&lessonValid(x.id)&&typeof x.done==='boolean'&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({id:x.id,done:x.done}));
 }
 function dueData(value,now){
  const out=new Map();
  if(Array.isArray(value))for(const x of value){
   if(Array.isArray(x)&&lessonValid(x[0])&&Number.isSafeInteger(x[1])&&x[1]>=0&&x[1]<=now+8*oneDay)out.set(x[0],x[1]);
  }return out;
 }
 const dueIds=(dates,now)=>allIds.filter(i=>(dates.get(i)||0)<=now).sort((a,b)=>(dates.get(a)||0)-(dates.get(b)||0)||a-b);
 const minutes=()=>Number(el('focus-length').value);
 let remain=15*60000, deadline=0, tick=null;
 function paintTimer(){
  const sec=Math.max(0,Math.ceil(remain/1000));el('focus-clock').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 }
 function stopTimer(){
  if(tick!==null)clearInterval(tick);tick=null;deadline=0;
  el('focus-length').disabled=false;el('focus-toggle').textContent=remain===0||remain===minutes()*60000?'Start timer':'Resume timer';
 }
 function readTimer(){
  remain=Math.max(0,deadline-Date.now());paintTimer();
  if(!remain){stopTimer();el('focus-feedback').textContent='Focus session complete. Take a break or start another.'}
 }
 function resetTimer(notify=true){
  remain=minutes()*60000;stopTimer();paintTimer();
  el('focus-feedback').textContent=notify?'Timer reset.':'';
 }
 el('focus-toggle').addEventListener('click',()=>{
  if(tick!==null){readTimer();if(tick!==null){stopTimer();el('focus-feedback').textContent='Timer paused.'}return}
  if(!remain)remain=minutes()*60000;
  deadline=Date.now()+remain;tick=setInterval(readTimer,250);
  el('focus-length').disabled=true;el('focus-toggle').textContent='Pause timer';
  el('focus-feedback').textContent='Focus timer running.';paintTimer();
 });
 el('focus-length').addEventListener('change',()=>resetTimer(false));
 el('focus-reset').addEventListener('click',()=>resetTimer());
 document.addEventListener('visibilitychange',()=>{if(tick!==null)readTimer()});resetTimer(false);
 let list=planData(storage(planKey,[]));
 for(const id of allIds){const option=make('option',data[id][1]);option.value=id;el('lab-plan-lesson').append(option)}
 function planSummary(saved=true){
  el('lab-plan-summary').textContent=(list.length?list.filter(x=>x.done).length+' of '+list.length+' lessons complete.':'No lessons added yet.')+(saved?'':' Changes last only in this tab.');
 }
 function planSave(){return save(planKey,list)}
 function renderPlan(saved=true){
  const target=el('lab-plan-list');target.replaceChildren();
  for(const item of list){
   const li=make('li',''),label=make('label',''),check=document.createElement('input'),remove=make('button','Remove');
   check.type='checkbox';check.checked=item.done;label.append(check,make('span',data[item.id][1]));
   check.addEventListener('change',()=>{item.done=check.checked;planSummary(planSave())});
   remove.type='button';remove.className='secondary';remove.setAttribute('aria-label','Remove '+data[item.id][1]+' from checklist');
   remove.addEventListener('click',()=>{list=list.filter(x=>x.id!==item.id);renderPlan(planSave());el('lab-plan-lesson').focus()});
   li.append(label,remove);target.append(li);
  }planSummary(saved);
 }
 el('lab-plan-form').addEventListener('submit',e=>{
  e.preventDefault();const id=Number(el('lab-plan-lesson').value);if(!lessonValid(id))return;
  if(list.some(x=>x.id===id)){el('lab-plan-summary').textContent='That lesson is already on your checklist.';return}
  list.push({id,done:false});renderPlan(planSave());
 });renderPlan();

 let review=dueData(storage(reviewKey,[]),Date.now()), active=null;
 function drawReview(skip=false){
  const now=Date.now(), ids=dueIds(review,now), passed=ids.indexOf(active);
  active=ids.length?ids[skip?(passed+1)%ids.length:0]:null;
  el('lab-review-count').textContent=ids.length+' of '+data.length+' cards due.';
  const reveal=el('lab-review-show'),answer=el('lab-review-answer');
  answer.hidden=true;reveal.setAttribute('aria-expanded','false');reveal.textContent='Reveal answer';
  el('lab-review-actions').hidden=true;reveal.disabled=active===null;el('lab-review-skip').disabled=ids.length<2;
  if(active===null){const next=Math.min(...review.values());el('lab-review-topic').textContent='All caught up.';
   el('lab-review-question').textContent=Number.isFinite(next)?'Next card: '+new Date(next).toLocaleString():'';answer.textContent='';return}
  el('lab-review-topic').textContent=data[active][1];
  el('lab-review-question').textContent=data[active][4];answer.textContent=data[active][5];
 }
 el('lab-review-show').addEventListener('click',()=>{
  if(active===null)return;const answer=el('lab-review-answer');answer.hidden=!answer.hidden;
  el('lab-review-show').setAttribute('aria-expanded',String(!answer.hidden));
  el('lab-review-show').textContent=answer.hidden?'Reveal answer':'Hide answer';
  el('lab-review-actions').hidden=answer.hidden;
 });
 el('lab-review-skip').addEventListener('click',()=>{el('lab-review-feedback').textContent='';drawReview(true)});
 for(const b of el('lab-review-actions').querySelectorAll('button[data-review-days]')){
  b.addEventListener('click',()=>{
   const days=Number(b.dataset.reviewDays);if(active===null||el('lab-review-answer').hidden||![1,3,7].includes(days))return;
   const name=data[active][1];review.set(active,Date.now()+days*oneDay);
   const saved=save(reviewKey,[...review]);drawReview();
   el('lab-review-feedback').textContent=name+' will return in '+days+(days===1?' day.':' days.')+(saved?'':' Reminder lasts only in this tab.');
   if(!el('lab-review-show').disabled)el('lab-review-show').focus();else el('lab-review-count').setAttribute('tabindex','-1'),el('lab-review-count').focus();
  });
 }drawReview();

 const notes=el('lab-notes');
 function noteCount(){el('lab-notes-count').textContent=notes.value.length+' / 1200 characters'}
 // Do not read or write sessionStorage/localStorage for free-text input.
 notes.value='';notes.addEventListener('input',()=>{noteCount();el('lab-notes-feedback').textContent='';});
 el('lab-notes-clear').addEventListener('click',()=>{notes.value='';noteCount();el('lab-notes-feedback').textContent='Notes cleared.';notes.focus()});
 el('lab-notes-copy').addEventListener('click',async()=>{
  if(!notes.value){el('lab-notes-feedback').textContent='There are no notes to copy.';return}
  try{await navigator.clipboard.writeText(notes.value);el('lab-notes-feedback').textContent='Copied to your device clipboard.'}
  catch{notes.focus();notes.select();el('lab-notes-feedback').textContent='Clipboard unavailable. The notes are selected for manual copying.'}
 });noteCount();

 function sampleStats(raw){
  if(typeof raw!=='string'||!raw.trim()||raw.length>300)return null;
  const tokens=raw.normalize('NFKC').replace(/[\u0be6-\u0bef]/gu,s=>String(s.charCodeAt(0)-0x0be6)).trim().split(/[,\s]+/u);
  if(tokens.length>30||tokens.some(s=>s.length>20||!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)))return null;
  const numbers=tokens.map(Number);
  if(numbers.some(v=>!Number.isFinite(v)||Math.abs(v)>1000000))return null;
  const sorted=numbers.slice().sort((a,b)=>a-b),n=sorted.length,mid=Math.floor(n/2),sum=sorted.reduce((x,y)=>x+y,0);
  return {n,sorted,sum,mean:sum/n,median:n%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2,range:sorted[n-1]-sorted[0]};
 }
 const format=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:8,useGrouping:false}).format(Object.is(n,-0)?0:n);
 function calculate(){
  const stat=sampleStats(el('lab-stats-input').value),target=el('lab-stats-result'),message=el('lab-stats-feedback');
  target.replaceChildren();target.hidden=!stat;
  if(!stat){message.textContent='Enter 1 to 30 numbers, separated by commas or spaces. Each must be between −1,000,000 and 1,000,000.';return}
  message.textContent='Calculated from '+stat.n+(stat.n===1?' value.':' values.')+' Displayed values may be rounded.';
  const items=[['Sorted input',stat.sorted.map(format).join(', ')],['Mean',format(stat.mean)+' ('+format(stat.sum)+' ÷ '+stat.n+')'],['Median',format(stat.median)],['Range',format(stat.range)]];
  for(const [k,v] of items)target.append(make('dt',k),make('dd',v));
 }
 el('lab-stats-form').addEventListener('submit',e=>{e.preventDefault();calculate()});
 el('lab-stats-input').addEventListener('input',()=>{el('lab-stats-result').replaceChildren();el('lab-stats-result').hidden=true;el('lab-stats-feedback').textContent=''});
 el('lab-stats-example').addEventListener('click',()=>{el('lab-stats-input').value='1, 2, 3, 4, 100';calculate();el('lab-stats-input').focus()});
})();
