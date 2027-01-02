package com.qiangzi0303.growing;

import static org.junit.Assert.*;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.RadioButton;
import androidx.test.core.app.ActivityScenario;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.Before;
import org.junit.After;
import org.junit.runner.RunWith;

/** Real native form, WebView assets and JavascriptInterface; only HTTP responses are simulated. */
@RunWith(AndroidJUnit4.class)
public class NativeRoleTest {
    private NativeRoleCloudFixture cloud;
    @Before public void isolateCloudBeforeLaunch() throws Exception {cloud=new NativeRoleCloudFixture();}
    @After public void releaseCloudFixture(){if(cloud!=null)cloud.close();}
    private AccountStore accounts(){return new AccountStore(ApplicationProvider.getApplicationContext());}
    private View find(View view,String label){
        if(label.equals(String.valueOf(view.getContentDescription())) || view instanceof android.widget.TextView && label.equals(((android.widget.TextView)view).getText().toString()))return view;
        if(view instanceof ViewGroup){ViewGroup g=(ViewGroup)view;for(int i=0;i<g.getChildCount();i++){View found=find(g.getChildAt(i),label);if(found!=null)return found;}}
        return null;
    }
    private WebView web(View view){if(view instanceof WebView)return (WebView)view;if(view instanceof ViewGroup){ViewGroup g=(ViewGroup)view;for(int i=0;i<g.getChildCount();i++){WebView w=web(g.getChildAt(i));if(w!=null)return w;}}return null;}
    private String js(ActivityScenario<MainActivity> s,String source) throws Exception {
        CountDownLatch latch=new CountDownLatch(1);AtomicReference<String> result=new AtomicReference<>();
        s.onActivity(a->web(a.getWindow().getDecorView()).evaluateJavascript(source,v->{result.set(v);latch.countDown();}));
        assertTrue(latch.await(15,TimeUnit.SECONDS));return result.get();
    }
    private void ready(ActivityScenario<MainActivity> s,String condition) throws Exception {
        StartupFixtures.webView(s);
        s.onActivity(a->cloud.assertInstalled(web(a.getWindow().getDecorView())));
        for(int i=0;i<100;i++){if("true".equals(js(s,"window.qaBeforeBootstrap===true && ("+condition+")"))){assertEquals("No unexpected network requests","true",js(s,"qaUnexpected.length===0"));return;}Thread.sleep(100);}
        fail("Native identity UI did not reach: "+condition+"; state="+js(s,"JSON.stringify({url:location.href,documentId:window.qaDocumentId,beforeBootstrap:window.qaBeforeBootstrap,calls:window.qaCalls,unexpected:window.qaUnexpected,hasSession:!!localStorage.getItem('growing-cloud-session-v1'),message:document.querySelector('.student-platform-auth [role=alert]')?.textContent,role:document.querySelector('.student-platform-auth [role=radio][aria-checked=true]')?.textContent,body:document.body.innerText.slice(0,1000)})"));
    }
    @Test public void nativeRegistrationRequiresAnExplicitRoleAndCloudConsent() throws Exception {
        AccountStore accounts=accounts();accounts.logout();
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            StartupFixtures.login(s);
            s.onActivity(a->{View v=a.getWindow().getDecorView();find(v,"还没有账号？注册").performClick();});
            s.onActivity(a->{View v=a.getWindow().getDecorView();
                assertFalse(((RadioButton)find(v,"我是学生")).isChecked());assertFalse(((RadioButton)find(v,"我是家长")).isChecked());
                ((EditText)find(v,"用户名")).setText("qa_native_"+Long.toString(System.nanoTime(),36));((EditText)find(v,"密码")).setText("Native-Test-Password");((EditText)find(v,"确认密码")).setText("Native-Test-Password");
                find(v,"注册并保存身份").performClick();assertNotNull(find(v,"请选择学生或家长身份。"));
                find(v,"显示密码").performClick();assertNotNull(find(v,"隐藏密码"));
                find(v,"隐藏密码").performClick();assertNotNull(find(v,"显示密码"));
                find(v,"我是学生").performClick();
                assertTrue(((RadioButton)find(v,"八年级")).isChecked());
                assertTrue(find(v,"物理教材版本").isShown());
                find(v,"七年级").performClick();assertFalse(find(v,"物理教材版本").isShown());
                find(v,"九年级").performClick();assertTrue(find(v,"物理教材版本").isShown());
                find(v,"我是家长").performClick();assertFalse(find(v,"数学教材版本").isShown());
                find(v,"注册并保存身份").performClick();assertNotNull(find(v,"请先确认云账号关联。"));
            });
            assertNull(accounts.currentId());
        }
    }
    private void confirmLegacy(String role) throws Exception {
        AccountStore accounts=accounts();accounts.logout();String id=accounts.authenticate("legacy_"+Long.toString(System.nanoTime(),36),"Native-Test-Password".toCharArray(),true);
        android.content.SharedPreferences records=ApplicationProvider.getApplicationContext().getSharedPreferences("learning-v1-"+id,0);
        assertTrue(records.edit().putString("qa-preserved","original-progress").commit());
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            ready(s,"typeof window.qaDocumentId==='number' && !!document.querySelector('.student-platform-auth form input[name=username]')");
            assertNull(accounts.identity(id));
            String before=js(s,"window.qaDocumentId");
            js(s,"location.href='../app-design/index.html'");ready(s,"window.qaDocumentId!=="+before+" && location.pathname.endsWith('/cloud/index.html') && !!document.querySelector('.student-platform-auth form input[name=username]')");
            js(s,"for(const [name,value] of [['username','qa'],['password','Native-Test-Password']]){const input=document.querySelector('.student-platform-auth input[name='+name+']');input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('.student-platform-auth form').requestSubmit()");
            ready(s,"document.querySelector('.student-platform-auth h1')?.textContent==='请选择你的身份' && JSON.stringify(Array.from(document.querySelectorAll('.student-platform-auth [role=radio]')).map(r=>[r.textContent.trim(),r.getAttribute('aria-checked')]))===JSON.stringify([['我是学生','false'],['我是家长','false']])");
            assertEquals("true",js(s,"!qaCalls.some(p=>p.startsWith('/student/')||p.startsWith('/parent/'))"));
            js(s,"Array.from(document.querySelectorAll('.student-platform-auth [role=radio]')).find(r=>r.textContent.trim()==='"+(role.equals("Parent")?"我是家长":"我是学生")+"').click();qaFail=true;document.querySelector('.student-platform-auth form').requestSubmit()");
            ready(s,"document.querySelector('.student-platform-auth [role=alert]')?.textContent.includes('保存失败')");assertNull(accounts.identity(id));
            assertEquals("original-progress",records.getString("qa-preserved",""));
            js(s,"qaFail=false;document.querySelector('.student-platform-auth form').requestSubmit()");
            ready(s,role.equals("Parent")?"!!document.querySelector('#children')":"!!document.querySelector('.subjects')");
            assertEquals(role,accounts.identity(id).role);
            if(role.equals("Student")){
                assertEquals("First background request must be mocked","true",js(s,"qaCalls.includes('/student/trial-questions') || qaCalls.includes('/student/state')"));
                js(s,"window.qaKnowledgeDone=false;GrowingStudentKnowledge.saveKnowledgeNote('qa-unit','fixture probe').then(()=>{qaKnowledgeDone=true;})");
                ready(s,"window.qaKnowledgeDone===true && qaCalls.includes('/student/knowledge/notes')");
            }
            before=js(s,"window.qaDocumentId");s.onActivity(MainActivity::loadHome);
            ready(s,"window.qaDocumentId!=="+before+" && "+(role.equals("Parent")?"!!document.querySelector('#children')":"!!document.querySelector('.subjects')"));
            if(role.equals("Parent")){before=js(s,"window.qaDocumentId");js(s,"location.href='../app-design/index.html'");ready(s,"window.qaDocumentId!=="+before+" && location.pathname.endsWith('/cloud/index.html') && !!document.querySelector('#children')");}
            assertEquals(id,accounts.currentId());
            assertEquals("original-progress",records.getString("qa-preserved",""));
        }
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            ready(s,role.equals("Parent")?"!!document.querySelector('#children')":"!!document.querySelector('.subjects')");
            assertEquals(role,accounts.identity(id).role);
            assertEquals(id,accounts.currentId());
            assertEquals("original-progress",records.getString("qa-preserved",""));
            assertEquals("true",js(s,"JSON.parse(localStorage.getItem('growing-cloud-session-v1')).user.role==='"+role+"' && JSON.parse(GrowingNative.get('qa-preserved')).value==='original-progress'"));
        }
    }
    @Test public void legacyStudentCannotBypassGateAndConfirmationSurvivesRestart() throws Exception {confirmLegacy("Student");}
    @Test public void legacyParentSavesBeforeEntryAndNeverEntersStudentCourses() throws Exception {confirmLegacy("Parent");}
    @Test public void unconfirmedLegacyAccountCanReturnToLoginWithoutLosingRecords() throws Exception {
        AccountStore accounts=accounts();accounts.logout();String name="return_"+Long.toString(System.nanoTime(),36);
        String id=accounts.authenticate(name,"Native-Test-Password".toCharArray(),true);
        android.content.SharedPreferences records=ApplicationProvider.getApplicationContext().getSharedPreferences("learning-v1-"+id,0);
        assertTrue(records.edit().putString("qa-preserved","original-progress").commit());
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            ready(s,"!!document.querySelector('.student-platform-auth form input[name=username]')");
            s.onActivity(MainActivity::onBackPressed);
            assertNull(accounts.currentId());assertNull(accounts.identity(id));
            assertEquals("original-progress",records.getString("qa-preserved",""));
            s.onActivity(a->{View v=a.getWindow().getDecorView();assertNotNull(find(v,"登录"));});
        }
        assertEquals(id,accounts.authenticate(name,"Native-Test-Password".toCharArray(),false));
    }
    @Test public void confirmedStudentRestoresBeforeEnteringHome() throws Exception {
        AccountStore accounts=accounts();accounts.logout();accounts.authenticate("home_"+Long.toString(System.nanoTime(),36),"Native-Test-Password".toCharArray(),true);IdentityFixtures.student(accounts);
        try(ActivityScenario<MainActivity> s=ActivityScenario.launch(MainActivity.class)){
            ready(s,"!!document.querySelector('.student-platform-auth form input[name=username]')");
            assertEquals("true",js(s,"location.pathname.endsWith('/cloud/index.html')"));
            IdentityFixtures.enterCache(s);
            ready(s,"!!document.querySelector('.subjects')");
            js(s,"location.href='../cloud/index.html'");ready(s,"!!document.querySelector('.student-platform-auth form input[name=username]')");
            s.onActivity(MainActivity::onBackPressed);
            ready(s,"!!document.querySelector('.student-platform-auth form input[name=username]')");
            assertEquals("Student",accounts.identity(accounts.currentId()).role);
        }
    }
}
