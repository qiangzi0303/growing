from pathlib import Path
import json,traceback,hashlib
from playwright.sync_api import sync_playwright
from AISys.browser_runtime import launch_browser
root=Path(__file__).resolve().parents[2];out=root/'.nmai/tmp/math-video-integration';out.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:8797/app-design/'
url=base+'math-course.html?chapter=math-8a-04&node=coordinates'
report={'checks':[],'errors':[],'passed':False}
def ok(name):report['checks'].append(name)
def read_records(page):
    return page.evaluate("JSON.parse(localStorage.getItem('growing-math-lessons-v1')||'{}')")
def load_video(page):
    page.get_by_role('button',name='打开视频讲解',exact=True).click()
    page.wait_for_selector('.math-lesson-video iframe')
    frame=page.locator('.math-lesson-video iframe').element_handle().content_frame()
    frame.wait_for_function('window.lessonVideo && SV.state().laid && document.getElementById("audio").readyState>=2')
    return frame
try:
    catalog=json.loads((root/'growing/learning-ui/src/math-lesson-video-catalog.json').read_text(encoding='utf-8'))
    for item in catalog:
        for folder in ['growing/app/src/main/assets/web/app-design','growing/cloudflare/public/learn/app-design','app-design']:
            assert hashlib.sha256((root/folder/item['file']).read_bytes()).hexdigest()==item['sha256']
    ok('四课资产与三个本地输出目录哈希一致')
    with sync_playwright() as p:
        browser=launch_browser(p)
        context=browser.new_context(viewport={'width':1440,'height':1080})
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:8797/','data:','blob:','about:')) else r.abort())
        page=context.new_page()
        page.on('pageerror',lambda e:report['errors'].append(str(e)))
        requests=[];page.on('request',lambda r:requests.append(r.url) if '/math-lesson-videos/' in r.url else None)
        page.goto(url,wait_until='load');page.wait_for_selector('.math-lesson-video')
        assert not requests
        assert page.locator('[data-step=learn]').inner_text()=='视频讲解'
        assert page.locator('.math-inline-experiment').count()==0
        assert page.locator('.video-knowledge-notes summary').count()==0
        assert page.get_by_text('概念与定义',exact=True).is_visible()
        assert page.locator('.video-knowledge-notes').evaluate('(el)=>el.getBoundingClientRect().bottom<=document.querySelector(".math-lesson-video").getBoundingClientRect().top')
        assert page.get_by_role('button',name='小鸭讲课',exact=True).count()==0
        ok('视频成为主讲；默认无媒体请求、无重复交互和讲课按钮')
        page.locator('[data-step=recall]').click();page.locator('#recall-content').fill('测试草稿：先横后纵，距离取绝对值。')
        page.locator('[data-step=learn]').click()
        before=read_records(page)['topics']['coordinates']
        for item in catalog:
            page.locator('[data-node='+item['id']+']').click()
            assert page.locator('.math-lesson-video iframe').count()==0
            frame=load_video(page)
            assert frame.evaluate('window.lessonVideo.id')==item['id']
            assert frame.locator('.unit-nav').count()==0
            assert frame.evaluate('SV.report().length')==0
            frame.locator('#bigplay').click()
            frame.wait_for_function('!document.getElementById("audio").paused && document.getElementById("audio").currentTime>.4')
            frame.locator('#play').click()
            assert frame.evaluate('document.getElementById("audio").paused')
            frame.locator('#rate').select_option('1.25')
            assert frame.evaluate('document.getElementById("audio").playbackRate')==1.25
            assert frame.locator('#back5,#forward5,.chapters').count()==0
            assert frame.locator('.video-tools button').all_text_contents()==['全屏观看']
            frame.locator('#bar').click(position={'x':40,'y':10})
            assert frame.evaluate('document.getElementById("audio").currentTime')>1
            frame.locator('#play').click()
            page.evaluate("dispatchEvent(new Event('duck:stop-course-audio'))")
            frame.wait_for_function('document.getElementById("audio").paused')
            assert len(requests)==catalog.index(item)+1
            ok(item['id']+'：映射、配音播放、暂停、倍速、精简操作、进度跳转、音频互斥')
            if item['id']=='coordinates':
                frame.evaluate('window.lessonVideo.seekTo(45)')
                page.locator('.lesson-panel').screenshot(path=str(out/'desktop.png'))
            frame.locator('#play').click()
            frame.wait_for_function('!document.getElementById("audio").paused')
            page.locator('[data-step=practice]').click()
            assert page.locator('.math-lesson-video iframe').count()==0
            assert frame.is_detached()
            page.locator('[data-step=learn]').click()
        after=read_records(page)['topics']['coordinates']
        for field in ['draft','attempts','seen','bestQuiz','practice10','practiceChoices']:
            assert after.get(field)==before.get(field),(field,before,after)
        ok('看视频不更改复述草稿、成绩、已读和掌握；进入练习销毁播放器')
        page.locator('[data-node=coordinates]').click()
        assert page.get_by_text('概念与定义',exact=True).is_visible()
        page.get_by_role('button',name='开始复述',exact=True).click()
        assert page.locator('#recall-content').input_value()=='测试草稿：先横后纵，距离取绝对值。'
        page.reload();page.wait_for_selector('.lesson-tabs')
        page.locator('[data-step=recall]').click()
        assert page.locator('#recall-content').input_value()=='测试草稿：先横后纵，距离取绝对值。'
        ok('不强制观看、知识要点常显且位于视频上方、开始复述及刷新保留草稿')
        page.locator('.course-tools-nav').get_by_role('button',name='视频讲解',exact=True).click()
        assert page.locator('[data-step=learn]').get_attribute('aria-current')=='page'
        ok('工具栏视频入口回到当前知识点')
        held=[]
        page.route('**/math-lesson-videos/**',lambda r:held.append(r))
        page.get_by_role('button',name='打开视频讲解',exact=True).click()
        page.wait_for_timeout(150)
        assert held
        page.locator('[data-node=quadrants]').click()
        assert page.get_by_role('button',name='打开视频讲解',exact=True).is_visible()
        held[0].fulfill(status=200,body='<html>old lesson response</html>')
        page.unroute('**/math-lesson-videos/**')
        assert page.locator('.math-lesson-video iframe').count()==0
        page.locator('[data-node=coordinates]').click()
        ok('加载中切换知识点取消旧请求，不串入上一课内容')
        page.route('**/math-lesson-videos/**',lambda r:r.fulfill(status=503,body='Unavailable'))
        page.get_by_role('button',name='打开视频讲解',exact=True).click()
        page.get_by_role('alert').filter(has_text='视频暂时无法加载').wait_for()
        assert page.locator('[data-step=practice]').is_enabled()
        page.unroute('**/math-lesson-videos/**')
        page.get_by_role('button',name='重新加载视频',exact=True).click()
        page.wait_for_selector('.math-lesson-video iframe')
        frame=page.locator('.math-lesson-video iframe').element_handle().content_frame()
        frame.wait_for_function('window.lessonVideo && SV.state().laid')
        ok('加载失败明确提示、可重试、不锁练习')
        frame.locator('#fullscreen').click()
        frame.wait_for_function('document.fullscreenElement!==null')
        frame.locator('#exit-fullscreen').click()
        frame.wait_for_function('document.fullscreenElement===null')
        page.wait_for_function('!document.querySelector(".video-fullscreen") && document.body.style.overflow!=="hidden"')
        ok('嵌入播放器全屏和退出全屏')
        frame.evaluate('() => { document.getElementById("vp").requestFullscreen=()=>Promise.reject(new Error("Unsupported WebView")); }')
        frame.locator('#rate').select_option('1.25')
        frame.evaluate('window.lessonVideo.seekTo(45)')
        frame.locator('#fullscreen').click()
        page.wait_for_function('document.querySelector(".video-fullscreen")?.getBoundingClientRect().height===innerHeight')
        assert frame.evaluate('document.fullscreenElement===null && document.body.classList.contains("lesson-fullscreen")')
        frame.locator('#exit-fullscreen').click()
        page.wait_for_function('!document.querySelector(".video-fullscreen") && document.body.style.overflow!=="hidden"')
        assert frame.evaluate('Math.abs(document.getElementById("audio").currentTime-45)<1 && document.getElementById("audio").playbackRate===1.25')
        frame.locator('#fullscreen').click()
        frame.locator('#exit-fullscreen').press('Escape')
        page.wait_for_function('!document.querySelector(".video-fullscreen") && document.body.style.overflow!=="hidden"')
        ok('原生全屏被拒时铺满页面，退出按钮和Escape恢复，保留进度与语速')
        page.goto(base+'math-course.html?chapter=math-8a-01',wait_until='load')
        page.wait_for_selector('.lesson-tabs')
        assert page.locator('[data-step=learn]').inner_text()=='图文讲解'
        assert page.locator('.math-lesson-video').count()==0
        ok('其他数学单元保持原课堂')
        page.goto(base+'physics-course.html?chapter=physics-8a-01',wait_until='load')
        page.wait_for_selector('.lesson-tabs')
        assert page.locator('.math-lesson-video').count()==0
        ok('物理课堂未套用数学视频')
        mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
        mobile.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:8797/','data:','blob:','about:')) else r.abort())
        phone=mobile.new_page();phone.on('pageerror',lambda e:report['errors'].append(str(e)))
        phone.goto(url,wait_until='load');phone.wait_for_selector('.math-lesson-video')
        assert phone.get_by_text('概念与定义',exact=True).is_visible()
        assert phone.locator('.video-knowledge-notes').evaluate('(el)=>el.getBoundingClientRect().bottom<=document.querySelector(".math-lesson-video").getBoundingClientRect().top')
        phone.locator('.lesson-panel').screenshot(path=str(out/'mobile-notes-above.png'))
        frame=load_video(phone)
        assert phone.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert frame.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert frame.evaluate('document.querySelector(".shell").getBoundingClientRect().bottom<=innerHeight+2')
        phone.locator('.math-lesson-video').scroll_into_view_if_needed()
        phone.screenshot(path=str(out/'mobile.png'))
        frame.evaluate('Object.defineProperty(document,"fullscreenEnabled",{configurable:true,value:false})')
        frame.locator('#fullscreen').tap()
        phone.wait_for_function('document.querySelector(".video-fullscreen")?.getBoundingClientRect().height===innerHeight')
        assert frame.locator('#exit-fullscreen').is_visible()
        phone.screenshot(path=str(out/'mobile-fallback-portrait.png'))
        phone.set_viewport_size({'width':844,'height':390})
        frame.wait_for_function('innerWidth===844 && innerHeight===390')
        phone.screenshot(path=str(out/'mobile-fallback-landscape.png'))
        frame.locator('#exit-fullscreen').tap()
        phone.wait_for_function('!document.querySelector(".video-fullscreen") && document.body.style.overflow!=="hidden"')
        frame.evaluate('delete document.fullscreenEnabled')
        ok('无Fullscreen API时手机铺满页面、横竖屏自适应、可退出')
        phone.set_viewport_size({'width':844,'height':390})
        frame.locator('#fullscreen').tap()
        frame.wait_for_function('document.fullscreenElement!==null')
        frame.locator('#bigplay').tap()
        frame.wait_for_function('document.getElementById("audio").currentTime>.4')
        frame.evaluate('window.lessonVideo.seekTo(45)')
        phone.wait_for_timeout(200)
        phone.screenshot(path=str(out/'mobile-fullscreen.png'))
        frame.locator('#exit-fullscreen').tap()
        ok('390px手机无横溢出，触屏横屏全屏播放')
        assert not report['errors']
        report['passed']=True
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'passed':True,'checks':len(report['checks']),'pageErrors':len(report['errors'])}))
        mobile.close();context.close();browser.close()
except Exception:
    (out/'error.txt').write_text(traceback.format_exc(),encoding='utf-8')
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    raise SystemExit('Verification failed; see .nmai/tmp/math-video-integration/error.txt')
