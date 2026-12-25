'use strict';
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const form = $('#report-form'), workspace = $('#workspace'), doc = $('#document'), viewport = $('#paper-viewport');
  const title = $('#title'), topicList = $('#topics'), sectionsRoot = $('#report-sections');
  const coverFrame = $('.cover-frame');
  const originalTitle = document.title, digits = new Intl.NumberFormat('ar');
  const coverKeys = ['university','department','title','student','studentId','supervisor','date'];
  const placeholders = {university:'اسم الجامعة',department:'الكلية / القسم',title:'عنوان البحث أو التقرير',student:'اسم الطالب',studentId:'الرقم الجامعي',supervisor:'اسم الدكتور',date:'تاريخ التسليم'};
  const bodyFields = ['intro','conclusion','references'];
  const get = key => form.elements[key].value.trim();
  const create = (tag, cls, str) => {const n = document.createElement(tag);if(cls)n.className=cls;if(str!==undefined)n.textContent=str;return n;};
  let frame = 0;
  function renumber() {
    $$('.topic',topicList).forEach((node,i)=>$('.topic-label',node).textContent='المحور '+digits.format(i+1));
  }
  function addTopic(heading='',body='',focus=false) {
    const row=$('#topic-template').content.firstElementChild.cloneNode(true);
    $('[data-field="heading"]',row).value=heading;
    $('[data-field="body"]',row).value=body;
    topicList.append(row);renumber();
    if(focus)$('[data-field="heading"]',row).focus();
    return row;
  }
  function readTopics() {
    return $$('.topic',topicList).map((row,index)=>({title:$('[data-field="heading"]',row).value.trim(),body:$('[data-field="body"]',row).value.trim(),index:index+1}));
  }
  function buildSections() {
    const data=[];
    if(get('intro'))data.push({title:'المقدمة',body:get('intro'),kind:'intro'});
    for(const topic of readTopics()) if(topic.title||topic.body)data.push({title:topic.title||'المحور '+digits.format(topic.index),body:topic.body,kind:'topic',typedTitle:topic.title});
    if(get('conclusion'))data.push({title:'الخاتمة',body:get('conclusion'),kind:'conclusion'});
    if(get('references'))data.push({title:'المراجع',body:get('references'),kind:'references'});
    return data;
  }
  function userText() {
    const pieces=[get('intro'),...readTopics().flatMap(t=>[t.title,t.body]),get('conclusion'),get('references')];
    return pieces.filter(Boolean).join('\n');
  }
  function stats() {
    const text=userText();
    const words=(text.match(/[\p{L}\p{N}]+(?:[\p{M}\p{L}\p{N}]|['’](?=[\p{L}\p{N}]))*/gu)||[]).length;
    const chars=Array.from(text).length;
    const pages=1+(text?Math.max(1,Math.ceil(words/300)):0);
    const values={words,chars,pages};
    for(const [key,val] of Object.entries(values)){
      $('#'+({words:'word',chars:'char',pages:'page'}[key])+'-count').textContent=digits.format(val);
      $('[data-stat="'+key+'"]').textContent=digits.format(val);
    }
  }
  function measure() {
    if(!viewport.clientWidth)return;
    for(const density of ['0','1','2','3']){
      coverFrame.dataset.density=density;
      if(coverFrame.offsetHeight <= Math.ceil(264*96/25.4)+1)break;
    }
    const scale=Math.min(1,viewport.clientWidth/doc.offsetWidth);
    doc.style.transform='scale('+scale+')';
    const height=Math.ceil(doc.offsetHeight*scale)+'px';
    if(viewport.style.height!==height)viewport.style.height=height;
  }
  function render() {
    const hasCover=coverKeys.some(k=>get(k));
    for(const k of coverKeys) $('#cv-'+k).textContent=get(k).replace(/\s+/g,' ')||(hasCover?'—':placeholders[k]);
    $('#content-title').textContent=get('title').replace(/\s+/g,' ')||placeholders.title;
    const data=buildSections();
    doc.classList.toggle('has-content',data.length>0);
    sectionsRoot.replaceChildren();
    for(const item of data) {
      const section=create('section','report-section');
      section.append(create('h3','',item.title));
      // Keep paragraphs separate so the browser can paginate long reports naturally.
      if(item.body) {
        const paragraphs=item.kind==='references'?item.body.split(/\r?\n+/):item.body.split(/\r?\n\s*\r?\n/);
        for(const text of paragraphs)if(text.trim())section.append(create('p','',text.trim()));
      }
      sectionsRoot.append(section);
    }
    $('#empty-content').hidden=data.length>0;
    stats();measure();
  }
  function schedule() {
    if(frame)cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{frame=0;render();});
  }
  function setView(view,scroll=false) {
    workspace.dataset.view=view;
    for(const tab of $$('.tab')){const selected=tab.dataset.view===view;tab.classList.toggle('active',selected);tab.setAttribute('aria-pressed',String(selected));}
    render();if(scroll&&window.matchMedia('(max-width:899px)').matches)$('.mobile-tabs').scrollIntoView({block:'start',behavior:'auto'});
  }
  function clearForm() {
    form.reset();topicList.replaceChildren();addTopic();title.setCustomValidity('');title.removeAttribute('aria-invalid');
  }
  function hasData(){return coverKeys.some(k=>get(k))||bodyFields.some(k=>get(k))||readTopics().some(t=>t.title||t.body);}
  function fillDemo() {
    if(hasData()&&!window.confirm('سيستبدل المثال التوضيحي بياناتك الحالية. هل تتابع؟'))return;
    clearForm();
    const sample={university:'جامعة المثال',department:'كلية الهندسة — قسم الهندسة الميكانيكية',title:'كفاءة استخدام الطاقة في الأنظمة الحرارية',student:'طالب تجريبي',studentId:'20260001',supervisor:'د. المشرف التجريبي',date:'ديسمبر ٢٠٢٦',intro:'يهدف هذا التقرير التوضيحي إلى عرض طريقة تنظيم بحث جامعي حول كفاءة الطاقة. يتناول المفاهيم العامة وأهمية قياس الأداء وتحديد مصادر الفقد.',conclusion:'يوضح المثال أهمية الترتيب المنهجي للمحتوى والتوثيق. استبدل النص التوضيحي بنتائجك وملاحظاتك الفعلية قبل التسليم.',references:'أضف هنا بيانات المصادر التي استخدمتها فعلاً.\nهذا المثال للتوضيح فقط ولا يتضمن مراجع مختلقة.'};
    for(const key of [...coverKeys,...bodyFields])form.elements[key].value=sample[key]||'';
    topicList.replaceChildren();
    addTopic('المحور الأول: مفهوم الكفاءة','تقارن كفاءة النظام بين الطاقة المفيدة والطاقة الداخلة. يساعد تحليل الفقد على تحديد فرص التحسين.');
    addTopic('المحور الثاني: متابعة الأداء','تبدأ المتابعة بتحديد حدود النظام ووحدات القياس، ثم تسجيل البيانات ومقارنتها ضمن ظروف تشغيل مناسبة.');
    setView('edit');$('#format-status').textContent='تم تحميل مثال توضيحي؛ عدّل البيانات والمحتوى بما يناسب بحثك.';
  }
  function normalize(text,paragraphs,reference=false){
    let s=text.replace(/\r\n?/g,'\n').split('\n').map(l=>l.replace(/[\t \u00a0]+/g,' ').trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
    if(paragraphs&&!reference)s=s.split(/\n+/).filter(Boolean).join('\n\n');
    return s;
  }
  function formatText(paragraphs){
    for(const area of $$('textarea',form)) {
      if(area.name==='title')continue;
      area.value=normalize(area.value,paragraphs,area.name==='references');
    }
    $('#format-status').textContent=paragraphs?'تم ترتيب الفقرات دون تغيير الكلمات.':'تم تنظيف المسافات والأسطر الزائدة.';
    render();
  }
  function printReport(){
    if(!get('title')){
      setView('edit');title.setAttribute('aria-invalid','true');title.setCustomValidity('أدخل عنوان التقرير أولاً.');title.focus();title.reportValidity();return;
    }
    title.setCustomValidity('');setView('preview');document.title=get('title')+' - تقرير برو';window.print();
  }
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',e=>{if(e.target===title){title.setCustomValidity('');title.removeAttribute('aria-invalid');}schedule();});
  form.addEventListener('click',e=>{const button=e.target.closest('.remove');if(button){button.closest('.topic').remove();renumber();render();}});
  $('#add-topic').addEventListener('click',()=>{addTopic('','',true);render();});
  $$('.tab').forEach(tab=>tab.addEventListener('click',()=>setView(tab.dataset.view,true)));
  $('#demo').addEventListener('click',fillDemo);
  $('#reset').addEventListener('click',()=>{if(!hasData()||window.confirm('هل تريد حذف جميع بيانات التقرير الحالي؟')){clearForm();setView('edit');$('#format-status').textContent='تم مسح البيانات.';}});
  $('#clean').addEventListener('click',()=>formatText(false));$('#format').addEventListener('click',()=>formatText(true));
  $('#print').addEventListener('click',printReport);$('#print-secondary').addEventListener('click',printReport);
  window.addEventListener('beforeprint',()=>{setView('preview');render();});
  window.addEventListener('afterprint',()=>document.title=originalTitle);
  if(window.ResizeObserver){let width=0;new ResizeObserver(()=>{if(viewport.clientWidth!==width){width=viewport.clientWidth;measure();}}).observe(viewport);}else window.addEventListener('resize',measure);
  clearForm();render();
})();
