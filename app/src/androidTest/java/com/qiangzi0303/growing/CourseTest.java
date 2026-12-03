package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Exercise direct course navigation with the actual document-start native bridge. */
@RunWith(AndroidJUnit4.class)
public class CourseTest {
    private WebView web(View v){if(v instanceof WebView)return (WebView)v;if(v instanceof ViewGroup){ViewGroup g=(ViewGroup)v;for(int i=0;i<g.getChildCount();i++){WebView found=web(g.getChildAt(i));if(found!=null)return found;}}return null;}
    private String js(ActivityScenario<MainActivity> s,String source) throws Exception {
        CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> result=new AtomicReference<>();
        s.onActivity(a->{WebView w=web(a.getWindow().getDecorView());assertNotNull(w);w.evaluateJavascript(source,v->{result.set(v);latch.countDown();});});
        assertTrue(latch.await(15,TimeUnit.SECONDS));return result.get();
    }
    private void ready(ActivityScenario<MainActivity> s,String expression) throws Exception {for(int i=0;i<100;i++){if("true".equals(js(s,expression)))return;Thread.sleep(200);}fail("Course check timed out: "+expression+"; page="+js(s,"location.href")+"; diagnostics="+js(s,"JSON.stringify({fallback:document.querySelector('[data-student-fallback]')?.textContent,vue:document.querySelector('[data-student-vue]')?.outerHTML.slice(0,500),text:document.body.innerText.slice(-1500)})"));}
    // Use the shipped bank, including zero-question teaching points and original-paper groups.
    private static final String ENGLISH_DATA = """
        (()=>{
          window.qaEnglishUnit=new URLSearchParams(location.search).get('unit');
          window.qaEnglishLessons=GrowingEnglishLessons[GrowingCurriculum.english.terms.upper.units.find(u=>u.id===qaEnglishUnit).number];
          window.qaEnglishCourse=GrowingEnglishPointCourses.get(qaEnglishUnit);
          window.qaEnglishPoints=qaEnglishLessons.flatMap(l=>qaEnglishCourse.practice.groups[l.id].map(p=>({lesson:l.id,...p})));
          const bank=GrowingJiangnanhuiSource.bank(qaEnglishUnit);
          window.qaEnglishGroups=qaEnglishLessons.flatMap(l=>[
            ...qaEnglishCourse.practice.groups[l.id].filter(p=>p.questions.length).map(p=>({kind:'point',lesson:l.id,point:p.id,title:p.title,questions:p.questions})),
            ...(l.questions.length?[{kind:'lesson',lesson:l.id,title:l.id==='reading'?'阅读理解':l.title+' · 综合检测',questions:l.questions}]:[])
          ]).concat(bank.nodes.map(node=>({kind:'source',title:'原卷 · '+GrowingHandwriting.knowledgeNodes[node],questions:bank.questions.filter(q=>q.topic===node&&q.application)})).filter(g=>g.questions.length));
          return qaEnglishLessons.length>0 && qaEnglishPoints.length>0 && qaEnglishGroups.length>0
            && JSON.stringify(Object.keys(qaEnglishCourse.practice.groups).sort())===JSON.stringify(qaEnglishLessons.map(l=>l.id).sort())
            && qaEnglishLessons.every(l=>qaEnglishCourse.practice.groups[l.id].length>0);
        })()
        """;
    private static final String ENGLISH_POINT = """
        (()=>{
          const f=document.querySelector('iframe[data-grammar-scene-frame]'),d=f?.contentDocument,w=f?.contentWindow,p=window.qaEnglishPoint;
          if(!d||!w?.GrowingEnglishPointStudy||!p)return false;
          const params=new URL(f.src).searchParams,practice=params.get('practice')==='1';
          if(params.get('unit')!==qaEnglishUnit||params.get('lesson')!==p.lesson||practice!==window.qaEnglishPractice)return false;
          const expected=qaEnglishCourse.practice.groups[p.lesson],step=qaEnglishCourse.lessons[p.lesson].steps[expected.findIndex(x=>x.id===p.id)];
          const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
          if(!same([...d.querySelectorAll('#point-tabs button')].map(b=>[b.id,b.textContent]),expected.map(x=>['point-tab-'+x.id,x.title]))
            ||d.querySelector('#point-tabs [aria-selected=true]')?.id!=='point-tab-'+p.id
            ||d.querySelector('#rule')?.textContent!==p.rule||d.querySelector('#sentence')?.textContent!==step.sentence
            ||d.querySelector('#translation')?.textContent!==step.translation||d.querySelector('#explain')?.textContent!==step.explain
            ||d.querySelector('#pitfall')?.textContent!==p.pitfall)return false;
          const forms=[...d.querySelectorAll('#question-list form[data-questions]')];
          if(!same(forms.flatMap(form=>JSON.parse(form.dataset.questions)),p.questions.map(q=>q.id)))return false;
          if(!p.questions.length&&!d.querySelector('#question-list')?.textContent.includes('本知识点暂未收录合适题目'))return false;
          if(!p.questions.every(q=>{
            const inputs=[...d.querySelectorAll('#question-list input')].filter(el=>el.dataset.question===q.id);
            return inputs.length===(q.type==='fill'?q.answers.length:q.options.length)
              &&inputs.every(el=>!el.disabled&&el.type===(q.type==='fill'?'text':'radio'));
          }))return false;
          if(practice)return params.get('point')===p.id&&d.body.classList.contains('practice-only');
          const demo=w.GrowingEnglishPointDemos.get(qaEnglishUnit,p.lesson,p.id),stage=d.querySelector('#stage');
          if(demo.type==='evidence')return stage.querySelector('[data-demo=evidence] .pd-prompt')?.textContent===demo.prompt
            &&same([...stage.querySelectorAll('[data-evidence] .pd-english')].map(el=>el.textContent),demo.lines.map(l=>l.text));
          if(demo.type==='sentence')return stage.querySelector('[data-demo=sentence] .pd-before .pd-english')?.textContent===demo.before.replace(/[\\[\\]]/g,'')
            &&stage.querySelector('.pd-after .pd-english')?.textContent===demo.after.replace(/[\\[\\]]/g,'')
            &&stage.querySelector('.pd-note')?.textContent===demo.note;
          return demo.type==='motion'&&stage.querySelector('stick-scene')?.getAttribute('scene')===step.scene;
        })()
        """;
    private static final String ENGLISH_GROUP = """
        (()=>{
          const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),g=qaEnglishGroups[qaEnglishGroupIndex];
          if(!same([...document.querySelectorAll('.practice-groups button')].map(b=>b.textContent.trim()),qaEnglishGroups.map(g=>g.title+' · '+g.questions.length+'题'))
            ||document.querySelector('.practice-groups [aria-pressed=true]')?.textContent.trim()!==g.title+' · '+g.questions.length+'题')return false;
          if(g.kind==='point')return true;
          if(g.kind==='source')return same([...document.querySelectorAll('.source-practice [data-question-id]')].map(el=>el.dataset.questionId).sort(),g.questions.map(q=>q.id).sort());
          const headings=[...document.querySelectorAll('.student-english-panel form .quiz-question-heading h3')],options=[...document.querySelectorAll('.student-english-panel form [role=radiogroup]')];
          return same(headings.map(el=>el.textContent),g.questions.map((q,i)=>(i+1)+'. '+q.prompt))
            &&options.length===g.questions.length&&options.every((el,i)=>same([...el.querySelectorAll('[role=radio]')].map(r=>r.textContent.trim().slice(3)).sort(),[...g.questions[i].options].sort()));
        })()
        """;
    private void englishContent(ActivityScenario<MainActivity> s) throws Exception {
        assertEquals("true",js(s,ENGLISH_DATA));
        int points=Integer.parseInt(js(s,"qaEnglishPoints.length"));
        for(int i=0;i<points;i++){
            js(s,"window.qaEnglishPoint=qaEnglishPoints["+i+"];window.qaEnglishPractice=false;Array.from(document.querySelectorAll('.student-english-links button')).find(b=>b.textContent.trim()==='阅读与语法').click()");
            ready(s,"JSON.stringify(Array.from(document.querySelectorAll('.student-english-course [data-lesson]')).map(el=>el.dataset.lesson))===JSON.stringify(qaEnglishLessons.map(l=>l.id))");
            js(s,"Array.from(document.querySelectorAll('.student-english-course [data-lesson]')).find(el=>el.dataset.lesson===qaEnglishPoint.lesson).click()");
            ready(s,"!!document.querySelector('iframe[data-grammar-scene-frame]')?.contentWindow?.GrowingEnglishPointStudy && new URL(document.querySelector('iframe[data-grammar-scene-frame]').src).searchParams.get('lesson')===qaEnglishPoint.lesson");
            js(s,"document.querySelector('iframe[data-grammar-scene-frame]').contentDocument.getElementById('point-tab-'+qaEnglishPoint.id).click()");
            ready(s,ENGLISH_POINT);
        }
        js(s,"Array.from(document.querySelectorAll('.student-english-links button')).find(b=>b.textContent.trim()==='应用练习').click()");
        ready(s,"document.querySelectorAll('.practice-groups button').length===qaEnglishGroups.length");
        int groups=Integer.parseInt(js(s,"qaEnglishGroups.length"));
        for(int i=0;i<groups;i++){
            js(s,"window.qaEnglishGroupIndex="+i+";document.querySelectorAll('.practice-groups button')[qaEnglishGroupIndex].click()");
            ready(s,ENGLISH_GROUP);
            if("\"point\"".equals(js(s,"qaEnglishGroups[qaEnglishGroupIndex].kind"))){
                js(s,"var g=qaEnglishGroups[qaEnglishGroupIndex];window.qaEnglishPoint=qaEnglishPoints.find(p=>p.lesson===g.lesson&&p.id===g.point);window.qaEnglishPractice=true");
                ready(s,ENGLISH_POINT);
            }
        }
    }
    @Test public void offlineCourseAndRewards() throws Exception {
        AccountStore accounts=new AccountStore(ApplicationProvider.getApplicationContext());accounts.logout();accounts.authenticate("course_check","Course-Test-Password-2026".toCharArray(),true);
        IdentityFixtures.student(accounts);
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            IdentityFixtures.enterCache(s);
            ready(s,"!!document.querySelector('.subjects')");
            js(s,"location.href='https://appassets.androidplatform.net/assets/web/app-design/study.html?subject=math&term=upper&unit=math-8a-03'");
            ready(s,"location.pathname.endsWith('/math-course.html') && !!document.querySelector('.student-math-course .lesson-tabs') && !!window.GrowingCourseAccount");
            js(s,"GrowingCourseAccount.open('settings')");
            ready(s,"Array.from(document.querySelectorAll('.course-panel button')).some(b=>b.textContent.trim()==='重置本章进度')");
            // Keep the legacy reward-dialog contract covered alongside the current Vue route.
            js(s,"location.href='https://appassets.androidplatform.net/assets/web/app-design/math-course.html?chapter=math-8a-03&ui=legacy'");
            ready(s,"!!document.querySelector('#mark-read') && !!window.GrowingCourseAccount");
            js(s,"GrowingCourseAccount.open('settings')");
            ready(s,"!!window.UnitRewards && !!document.querySelector('#course-reset')");
            assertEquals("0",js(s,"document.querySelectorAll('iframe').length"));
            assertEquals("0",js(s,"document.querySelectorAll('.unit-reward-summary').length"));
            js(s,"UnitRewards.openCalendar('math-8a-03')");
            ready(s,"!!document.querySelector('dialog[open] [data-reward-tab=progress]')");
            js(s,"document.querySelector('dialog[open] [data-reward-tab=progress]').click()");
            ready(s,"!!document.querySelector('dialog[open] .unit-reward-summary')");
            assertEquals("200",js(s,"JSON.parse(localStorage.getItem('growing-unit-rewards-v1:math-8a-03')).config.cashYuan"));
            assertEquals("false",js(s,"Object.getOwnPropertyDescriptor(window,'localStorage').configurable"));
            js(s,"localStorage.setItem('course.route','native-bridge-ok')");
            assertEquals("\"native-bridge-ok\"",js(s,"localStorage.getItem('course.route')"));
            js(s,"location.href='https://appassets.androidplatform.net/assets/web/app-design/knowledge.html?chapter=math-8b-09&mode=panorama&range=year'");
            ready(s,"!!document.querySelector('.student-knowledge.is-panorama svg')");
            js(s,"location.href='https://appassets.androidplatform.net/assets/web/app-design/study.html?subject=physics&term=upper&unit=physics-8a-01'");
            ready(s,"location.pathname.endsWith('/physics-course.html') && !!(window.GrowingCourseAI && document.querySelector('.course-tools-nav'))");
            assertEquals("true",js(s,"GrowingCourseAI.info().native"));
            js(s,"Array.from(document.querySelectorAll('.lesson-tabs button')).find(b=>b.textContent.trim()==='应用练习').click()");
            ready(s,"!!document.querySelector('.source-practice [data-question-id]')");
            assertEquals("true",js(s,"JSON.stringify(Array.from(document.querySelectorAll('.source-practice [data-question-id]')).map(e=>e.dataset.questionId))===JSON.stringify(GrowingTrialSourceBank.questions('phy-source').map(q=>q.id))"));
            assertEquals("true",js(s,"!!document.querySelector('.source-practice input[type=file]')"));
            assertEquals("true",js(s,"document.querySelector('.source-submit button').disabled"));
            js(s,"document.querySelector('.source-practice [role=radio]').click()");
            ready(s,"!document.querySelector('.source-submit button').disabled");
            js(s,"document.querySelector('.source-submit button').click()");
            ready(s,"document.querySelector('.source-submit').textContent.includes('本轮得分') && Array.from(document.querySelectorAll('.source-verdict')).some(e=>e.textContent.includes('未作答'))");
            assertEquals("\"native-bridge-ok\"",js(s,"localStorage.getItem('course.route')"));
            js(s,"location.href='https://appassets.androidplatform.net/assets/web/app-design/study.html?subject=english&term=upper&unit=english-8a-01'");
            ready(s,"location.pathname.endsWith('/english-course.html') && !!(window.GrowingCourseAI && document.querySelector('.study-word-row,.word-card'))");
            assertEquals("true",js(s,"GrowingCourseAI.info().native"));
            assertEquals("0",js(s,"document.querySelectorAll('#word-detail,.tabs [data-view=settings]').length"));
            assertEquals("\"native-bridge-ok\"",js(s,"localStorage.getItem('course.route')"));
            js(s,"document.querySelector('.study-word-row,.word-card-link').click()");
            ready(s,"!!document.querySelector('.study-headword,.student-english-panel h2[lang=en]')");
            englishContent(s);
            assertEquals("\"native-bridge-ok\"",js(s,"localStorage.getItem('course.route')"));
        }
    }
}
