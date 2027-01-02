<script setup>
import {ref,reactive,onBeforeUnmount,computed} from 'vue';
import {Button,Form,Field,RadioGroup,Radio,Checkbox,DropdownMenu,DropdownItem,Pagination,Tag} from 'vant';
import HomeSample from './HomeSample.vue';
import LoadingState from './LoadingState.vue';
import 'vant/es/dropdown-menu/style';
import 'vant/es/dropdown-item/style';
import 'vant/es/pagination/style';
const {controller}=defineProps({controller:{type:Object,required:true}}),m=ref(controller.model),a=controller.actions;
const off=controller.subscribe(value=>m.value=value);onBeforeUnmount(off);
const registering=computed(()=>m.value.kind==='auth'&&m.value.mode==='register');
const editingProfile=computed(()=>m.value.kind==='study-profile');
const draft=reactive({username:'',password:'',displayName:'',role:registering.value?'Student':'',consent:false}),localError=ref('');
const profile=reactive({
 grade:m.value.studyProfile?.grade??8,
 editions:{math:'suke',english:'yilin',physics:'suke',...m.value.studyProfile?.editions}
});
const books=[
 {key:'math',label:'数学',edition:'suke',title:'苏科版'},
 {key:'english',label:'英语',edition:'yilin',title:'译林版'},
 {key:'physics',label:'物理',edition:'suke',title:'苏科版'}
];
const visibleBooks=computed(()=>books.filter(book=>book.key!=='physics'||profile.grade!==7));
const profileValues=()=>({grade:profile.grade,editions:{...profile.editions}});
const showPassword=ref(false);
const activeFilter=ref(''),filters={};
function rankingKeydown(event){if(event.key!=='Escape')return;event.preventDefault();event.stopPropagation();if(activeFilter.value)filters[activeFilter.value]?.toggle(false);else a.close();}
function clearPassword(){draft.password='';showPassword.value=false;}
onBeforeUnmount(clearPassword);
function switchMode(){clearPassword();localError.value='';a.switch();}
const subjects=[{text:'全部科目',value:''},{text:'数学',value:'math'},{text:'英语',value:'english'},{text:'物理',value:'physics'}],terms=[{text:'全部学期',value:''},{text:'上学期 · 八年级上册',value:'upper'},{text:'下学期 · 八年级下册',value:'lower'}],kinds=[{text:'单元排行榜',value:'unit'},{text:'学期科目排行榜',value:'course'}];
const boards=computed(()=>(m.value.choices||[]).map(b=>({text:b.title,value:b.id}))),percent=n=>Number(n).toFixed(1)+'%',points=n=>Number(n).toFixed(2);
async function submit(){
 if(m.value.busy)return;
 localError.value='';
 if(editingProfile.value)return a.submit(profileValues());
 if((registering.value||m.value.kind==='role')&&!['Student','Parent'].includes(draft.role)){localError.value='请选择学生或家长。';return;}
 if(m.value.native&&registering.value&&!draft.consent){localError.value='请先确认云账号关联。';return;}
 const values=m.value.kind==='role'?{role:draft.role}:{...draft};
 if(registering.value&&draft.role==='Student')values.studyProfile=profileValues();
 showPassword.value=false;
 if(await a.submit(values))clearPassword();
}
</script>
<template>
 <header v-if="m.kind==='navigation'" class="student-platform-nav"><HomeSample :key="m.identity" :adapter="m.adapter"/><a class="platform-brand" href="/" aria-label="逆流学习首页"><img :src="'vendor/brand/logo.webp'" alt="" width="40" height="40"/>逆流</a><nav class="platform-nav-actions" aria-label="平台操作"><Button v-if="m.canDownload" :loading="m.downloading" @click="a.download">下载 APK</Button><Button v-if="m.returnTo" tag="a" :href="m.returnTo">返回后台</Button></nav></header>
 <section v-else-if="m.kind==='auth'||m.kind==='role'||editingProfile" class="student-platform-auth">
  <h1 v-if="registering">创建云账号</h1>
  <h1 v-else-if="editingProfile">年级与教材</h1>
  <template v-else>
   <p class="eyebrow">逆流 · 学习与陪伴</p>
   <h1>{{m.kind==='role'?'请选择你的身份':'欢迎回来'}}</h1>
   <p>{{m.kind==='role'?'确认你是学生还是家长，继续使用学习服务。':'学生继续学习，家长看见进步。'}}</p>
  </template>
  <Form :aria-busy="m.busy" @submit="submit"><template v-if="m.kind==='auth'"><Field v-model="draft.username" name="username" label="账号" placeholder="输入账号" autocomplete="username" autocapitalize="none" :spellcheck="false" maxlength="24" :rules="[{required:true,message:'请输入账号'},{validator:v=>v.length>=2,message:'账号至少2个字符'}]"/>
   <Field class="password-field" v-model="draft.password" name="password" label="密码" :placeholder="m.mode==='register'?'设置至少 8 位密码':'输入密码'" :type="showPassword?'text':'password'" :autocomplete="m.mode==='register'?'new-password':'current-password'" maxlength="128" :rules="[{required:true,message:'请输入密码'},{validator:v=>v.length>=8,message:'密码至少8位'}]"><template #right-icon><button type="button" class="password-toggle" :aria-pressed="showPassword" :aria-label="showPassword?'隐藏密码':'显示密码'" @click="showPassword=!showPassword">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
     <path d="M2 12Q6 4.7 12 4.7T22 12Q18 19.3 12 19.3T2 12Z"/>
     <circle cx="12" cy="12" r="3.2"/>
     <line v-if="showPassword" x1="3" y1="3" x2="21" y2="21"/>
    </svg>
   </button></template></Field>
   <Field v-if="registering" v-model="draft.displayName" name="displayName" label="称呼" autocomplete="nickname" placeholder="希望怎样称呼你" maxlength="40" :rules="[{required:true,message:'请输入称呼'}]"/></template>
   <Field v-if="m.kind==='role'||registering" label="身份"><template #input><RadioGroup v-model="draft.role" direction="horizontal" aria-label="选择身份" :disabled="m.busy"><Radio name="Student">我是学生</Radio><Radio name="Parent">我是家长</Radio></RadioGroup></template></Field>
   <template v-if="editingProfile||(registering&&draft.role==='Student')">
    <div class="van-field__label grade-label" id="grade-label">年级<small>包含上下两册</small></div>
    <div class="van-field__control grades" role="radiogroup" aria-labelledby="grade-label">
     <label v-for="(label,index) in ['七年级','八年级','九年级']" :key="label"><input type="radio" name="grade" :value="index+7" v-model="profile.grade" :disabled="m.busy">{{label}}</label>
    </div>
    <div class="van-field__label" id="editions-label">教材版本</div>
    <div class="van-field__control editions" role="group" aria-labelledby="editions-label">
     <label v-for="book in visibleBooks" :key="book.key">{{book.label}}
      <select v-model="profile.editions[book.key]" :name="book.key" :aria-label="book.label+'教材版本'" :disabled="m.busy">
       <option :value="book.edition">{{book.title}}</option>
       <option value="pep">人教版</option>
      </select>
     </label>
    </div>
   </template>
   <Checkbox v-if="m.native&&registering" v-model="draft.consent">同意登录云账号并关联本机学习记录</Checkbox>
   <p v-if="localError||m.error" role="alert">{{localError||m.error}}</p>
   <Button native-type="submit" type="primary" block :loading="m.busy">{{editingProfile?'保存':m.kind==='role'?'保存身份并继续':registering?'注册并登录':'登录'}}</Button>
  </Form><Button v-if="m.kind==='auth'" class="auth-switch" block plain @click="switchMode">{{m.mode==='register'?'已有账号？登录':'还没有账号？注册'}}</Button>
  <Button v-if="editingProfile" class="auth-switch" block plain :disabled="m.busy" @click="a.switch">取消</Button>
  <details v-if="m.kind==='auth'&&m.mode==='login'" class="account-help"><summary>忘记密码？</summary><p>请联系管理员，提供账号或称呼，请其在会员管理中重置密码。重置后使用新密码登录，学习记录仍会保留。</p><p>请勿发送旧密码。若忘记账号，也可请管理员查询。</p></details>
 </section>
 <section v-else-if="m.kind==='rankings'" class="student-platform-rankings" @keydown="rankingKeydown"><header><div><p class="eyebrow">记录每一步进步</p><h2>我的排行榜</h2></div><Button icon="cross" class="platform-close" aria-label="关闭排行榜" @click="a.close"/></header><Button :loading="m.busy" @click="a.refresh">刷新排行榜</Button><DropdownMenu><DropdownItem :ref="el=>filters.subject=el" @open="activeFilter='subject'" @close="activeFilter==='subject'&&(activeFilter='')" :model-value="m.subject" :options="subjects" @change="a.filter('subject',$event)"/><DropdownItem :ref="el=>filters.term=el" @open="activeFilter='term'" @close="activeFilter==='term'&&(activeFilter='')" :model-value="m.term" :options="terms" @change="a.filter('term',$event)"/><DropdownItem :ref="el=>filters.boardKind=el" @open="activeFilter='boardKind'" @close="activeFilter==='boardKind'&&(activeFilter='')" :model-value="m.boardKind" :options="kinds" @change="a.filter('boardKind',$event)"/></DropdownMenu><div class="study-filter-tags" aria-label="已选排行榜条件"><Button v-if="m.subject" icon="cross" aria-label="清除科目筛选" @click="a.filter('subject','')">{{subjects.find(x=>x.value===m.subject)?.text}}</Button><Button v-if="m.term" icon="cross" aria-label="清除学期筛选" @click="a.filter('term','')">{{terms.find(x=>x.value===m.term)?.text}}</Button><Button v-if="m.boardKind!=='unit'" icon="cross" aria-label="恢复单元排行榜" @click="a.filter('boardKind','unit')">学期科目排行榜</Button></div><Field label="已开始课程"><template #input><DropdownMenu><DropdownItem :ref="el=>filters.selected=el" @open="activeFilter='selected'" @close="activeFilter==='selected'&&(activeFilter='')" :model-value="m.selected" :disabled="!boards.length" :options="boards" :title="boards.length?undefined:'暂无课程'" @change="a.filter('selected',$event)"/></DropdownMenu></template></Field><LoadingState :loading="m.busy" :error="m.error" :empty="!m.data?'暂无对应的已学习课程。':''" label="正在读取排行榜…" retry skeleton @retry="a.refresh"/><template v-if="!m.busy&&!m.error&&m.data"><h3>{{m.data.board.title}}</h3><div class="ranking-self"><div><span>我的名次</span><strong>第 {{m.data.self.rank}} 名</strong></div><div><span>综合得分</span><strong>{{points(m.data.self.score)}} <small>分</small></strong></div></div><div class="ranking-table" role="region" tabindex="0" aria-label="排行榜，可横向滚动"><table><caption class="ranking-caption">{{m.data.board.title}} · 学习成绩排名</caption><thead><tr><th scope="col">名次</th><th scope="col">同学</th><th scope="col">{{m.data.board.subject==='english'?'单词默写 50%':'费曼学习 30%'}}</th><th scope="col">{{m.data.board.subject==='english'?'句子闯关 50%':'应用练习 70%'}}</th><th scope="col">总分</th></tr></thead><tbody><tr v-for="row in m.data.rows" :key="row.rank" :aria-current="row.isSelf?'true':undefined"><td>{{row.rank}}</td><td>{{row.label}}<Tag v-if="row.isSelf" type="success">当前学生</Tag></td><td>{{percent(row.conceptPercent)}}</td><td>{{percent(row.testPercent)}}</td><td>{{points(row.score)}}</td></tr></tbody></table></div><Pagination :model-value="m.page" :total-items="m.data.total" :items-per-page="m.data.pageSize" :show-page-size="3" force-ellipses @update:model-value="a.page"/></template></section>
 <section v-else class="student-platform-auth"><p role="status">{{m.message}}</p><Button v-if="a.login" @click="a.login">账号登录</Button></section>
</template>
<style scoped>
:global(#study-profile-dialog){width:min(480px,calc(100% - 32px));max-width:none;max-height:90vh;box-sizing:border-box;padding:0;border:0;border-radius:24px;background:var(--ui-surface,#fff);overflow:auto}
:global(#study-profile-dialog::backdrop){background:rgb(24 42 35 / 50%)}
:global(#study-profile-dialog .student-platform-auth){width:100%;margin:0;border:none}
.student-platform-auth,.student-platform-rankings,.student-platform-nav{
 --van-primary-color:var(--ui-accent,#286247);--van-text-color:var(--ui-ink,#1d1d1f);--van-text-color-2:var(--ui-muted,#63666d);--van-border-color:var(--ui-line,#d9dde3);--van-background-2:var(--ui-surface,#fff);--van-dropdown-menu-title-text-color:var(--ui-ink,#1d1d1f);
 color:var(--ui-ink,#1d1d1f);font:1rem/1.6 system-ui,-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;box-sizing:border-box;font-variant-numeric:tabular-nums;
}
.student-platform-auth{width:min(480px,calc(100% - 32px));margin:clamp(24px,6vh,64px) auto;padding:32px;background:var(--ui-surface,#fff);border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-panel,24px);box-shadow:var(--ui-panel-shadow,0 4px 20px #00000005)}
.student-platform-auth h1{margin:8px 0 12px;font-size:1.875rem;font-weight:650;line-height:1.3;letter-spacing:-.025em}
.student-platform-auth h1:first-child{margin-top:0}
.student-platform-auth p{margin:12px 0;color:var(--ui-muted,#63666d);overflow-wrap:anywhere}
.eyebrow{color:var(--ui-muted,#63666d);font-size:.875rem;line-height:1.5;margin:0}
.student-platform-auth :deep(.van-form){margin-top:24px}
.student-platform-auth :deep(.van-field){display:block;margin:0 0 20px;padding:0;background:transparent;overflow:visible}
.student-platform-auth :deep(.van-field:after){display:none}
.student-platform-auth :deep(.van-field__label){width:auto;margin:0 0 8px;font-size:.875rem;font-weight:600;color:var(--ui-ink,#1d1d1f)}
.student-platform-auth :deep(.van-field__control){box-sizing:border-box;width:100%;min-width:0;min-height:48px;padding:11px 12px;border:1px solid var(--ui-control,var(--ui-muted,#63666d));border-radius:var(--ui-radius-control,12px);color:inherit;background:var(--ui-surface,#fff);font:inherit;font-size:1rem;line-height:1.5;box-shadow:none}
.student-platform-auth :deep(.van-field__control::placeholder){color:var(--ui-muted,#63666d);opacity:1}
.password-field :deep(.van-field__body){position:relative}
.student-platform-auth .password-field :deep(input.van-field__control){padding-right:48px}
.password-field :deep(input::-ms-reveal){display:none}
.password-field :deep(.van-field__right-icon){position:absolute;right:3px;top:50%;transform:translateY(-50%);padding:0;margin:0}
.student-platform-auth :deep(.van-radio-group){display:flex;gap:12px;flex-wrap:wrap}
.student-platform-auth :deep(.van-radio){min-height:44px;margin:0;padding:4px 8px 4px 0}
.student-platform-auth :deep(.van-radio__label){color:inherit;font-size:1rem}
.student-platform-auth :deep(.van-checkbox__label){color:inherit;font-size:.875rem;line-height:1.55;text-wrap:balance}
.student-platform-auth :deep(.van-checkbox){min-height:44px;margin-bottom:16px}
.student-platform-auth :deep(.van-field__error-message){margin-top:6px;font-size:.875rem;color:var(--ui-danger,#b42318)}
.student-platform-auth [role=alert],.student-platform-rankings :deep([role=alert]){color:var(--ui-danger,#b42318);font-size:.9375rem}
.student-platform-auth :deep(.van-button),.student-platform-nav :deep(.van-button),.student-platform-rankings :deep(.van-button){height:auto;min-height:44px;padding:10px 16px;border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px);background:var(--ui-surface,#fff);color:var(--ui-ink,#1d1d1f);font:inherit;line-height:1.5;box-shadow:none}
.student-platform-auth :deep(.van-button--block){display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:8px 0}
.student-platform-auth :deep(.van-button--primary){background:var(--ui-accent,#286247);border-color:var(--ui-accent,#286247);color:var(--ui-on-accent,#fff);font-weight:600}
.student-platform-auth :deep(.auth-switch){border-color:transparent;background:transparent;color:var(--ui-accent,#286247);font-size:.9375rem}
.password-toggle{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:var(--ui-radius-control,12px);background:transparent;color:var(--ui-muted,#63666d);cursor:pointer}
.password-toggle[aria-pressed=true]{color:var(--ui-accent,#286247)}
.password-toggle:focus-visible{outline:2px solid var(--ui-accent,#286247);outline-offset:-3px}
.grade-label{display:flex;justify-content:space-between;align-items:baseline}
.grade-label small{color:var(--ui-muted,#63666d);font-size:.8125rem;font-weight:400}
.student-platform-auth .grades{display:flex;flex-wrap:wrap;gap:4px;justify-content:space-between;align-items:center;margin-bottom:20px}
.grades label{display:flex;align-items:center;gap:6px;min-height:44px;cursor:pointer;white-space:nowrap}
.grades input{appearance:none;padding:0;margin:0;width:20px;height:20px;min-height:0;border:1px solid #c2c8ce;border-radius:50%;background:var(--ui-surface,#fff);cursor:pointer;flex:none;display:grid;place-content:center}
.grades input:checked{border-color:var(--ui-accent,#286247);background:var(--ui-accent,#286247)}
.grades input:checked:after{content:"";width:6px;height:10px;border:solid var(--ui-on-accent,#fff);border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.student-platform-auth .editions{padding:0 12px;margin-bottom:16px}
.editions label{display:flex;align-items:center;position:relative;gap:6px}
.editions label+label{border-top:1px solid var(--ui-line,#dedfe3)}
.editions label:after{position:absolute;right:4px;top:calc(50% - 6px);content:"";height:7px;width:7px;border:solid var(--ui-muted,#63666d);border-width:0 1.6px 1.6px 0;transform:rotate(45deg);pointer-events:none}
.editions select{appearance:none;background:none;border:0;box-shadow:none;width:auto;min-width:0;flex:1;color:inherit;font:inherit;text-align:right;text-align-last:right;min-height:50px;padding:0 24px 0 0;cursor:pointer;margin:0}
.grades input:focus-visible,.editions select:focus-visible{outline:2px solid var(--ui-accent,#286247);outline-offset:2px}
@media(max-width:359px){.student-platform-auth .grades{padding-inline:6px;font-size:.875rem}.grades label{gap:3px}.grades input{width:17px;height:17px}}
.account-help{padding-top:8px;color:var(--ui-muted,#63666d);font-size:.875rem}
.account-help summary{min-height:44px;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:var(--ui-radius-control,12px);list-style:none}
.account-help summary::-webkit-details-marker{display:none}
.account-help[open] summary{color:var(--ui-accent,#286247);font-weight:600}
.account-help p{margin:8px 0}
.student-platform-nav{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:12px max(16px,calc((100vw - 1200px)/2));background:var(--ui-surface,#fff);border-bottom:1px solid var(--ui-line,#d9dde3)}
.platform-brand{display:flex;gap:8px;align-items:center;min-height:44px;color:var(--ui-ink,#1d1d1f);font-size:1.375rem;font-weight:650;text-decoration:none;white-space:nowrap;border-radius:var(--ui-radius-control,12px)}
.platform-brand img{width:36px;height:36px;border-radius:10px}
.platform-nav-actions{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px;min-width:0}
.platform-nav-actions :deep(.van-button){font-size:.875rem}
.student-platform-rankings{width:min(920px,90vw);max-width:100%;min-height:240px;padding:28px;background:var(--ui-surface,#fff);border-radius:var(--ui-radius-panel,24px)}
.student-platform-rankings>header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px}
.student-platform-rankings h2{font-size:1.5rem;font-weight:650;line-height:1.35;margin:4px 0 0}
.student-platform-rankings h3{font-size:1.125rem;font-weight:600;line-height:1.5;margin:24px 0 12px;overflow-wrap:anywhere}
.student-platform-rankings .platform-close{min-width:44px;width:44px;height:44px;padding:0;flex-shrink:0}
.student-platform-rankings :deep(.van-dropdown-menu__bar){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;height:auto;margin-top:16px;background:transparent;box-shadow:none}
.student-platform-rankings :deep(.van-dropdown-menu__item){box-sizing:border-box;min-width:0;min-height:48px;padding:8px 20px 8px 8px;border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px);background:var(--ui-surface,#fff)}
.student-platform-rankings :deep(.van-dropdown-menu__title){max-width:100%;font-size:.9375rem;line-height:1.5}
.student-platform-rankings :deep(.van-dropdown-menu__title .van-ellipsis){white-space:normal;overflow-wrap:anywhere}
.student-platform-rankings :deep(.van-dropdown-item__option){min-height:48px;color:var(--ui-ink,#1d1d1f)}
.student-platform-rankings :deep(.van-dropdown-item__option--active){color:var(--ui-accent,#286247)}
.student-platform-rankings :deep(.van-cell){background:var(--ui-surface,#fff)}
.student-platform-rankings :deep(.van-field){display:block;padding:0;margin:16px 0}
.student-platform-rankings :deep(.van-field:after){display:none}
.student-platform-rankings :deep(.van-field__label){width:auto;margin-bottom:8px;font-size:.875rem;color:var(--ui-muted,#63666d)}
.student-platform-rankings :deep(.van-field__value){min-width:0}
.student-platform-rankings :deep(.van-field__control),.student-platform-rankings :deep(.van-field__control>.van-dropdown-menu){width:100%;min-width:0}
.student-platform-rankings :deep(.van-field .van-dropdown-menu__bar){grid-template-columns:minmax(0,1fr);margin:0}
.study-filter-tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.study-filter-tags:empty{display:none}
.study-filter-tags :deep(.van-button){font-size:.875rem;color:var(--ui-accent,#286247);background:var(--ui-bg,#f5f5f7)}
.ranking-self{display:flex;justify-content:space-between;flex-wrap:wrap;gap:20px;margin:16px 0;padding:20px 24px;background:var(--ui-bg,#f5f5f7);border-radius:var(--ui-radius-panel,24px)}
.ranking-self span{display:block;color:var(--ui-muted,#63666d);font-size:.875rem;margin-bottom:4px}
.ranking-self strong{font-size:1.875rem;font-weight:600;line-height:1.35;letter-spacing:-.025em}
.ranking-self small{font-size:1rem;font-weight:500}
.ranking-table{overflow:auto;max-width:100%;margin:20px 0;overscroll-behavior-inline:contain;border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px)}
.ranking-table table{border-collapse:collapse;width:100%;font-size:.9375rem}
.ranking-caption{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ranking-table th,.ranking-table td{padding:14px 16px;text-align:left;white-space:nowrap;border-bottom:1px solid var(--ui-line,#d9dde3)}
.ranking-table th{font-size:.875rem;font-weight:600;color:var(--ui-muted,#63666d);background:var(--ui-bg,#f5f5f7)}
.ranking-table tbody tr:last-child td{border-bottom:0}
.ranking-table [aria-current=true]{background:var(--ui-bg,#f5f5f7);font-weight:600}
.student-platform-rankings :deep(.van-tag){margin-left:8px;padding:3px 6px;border-radius:6px;background:var(--ui-surface,#fff);color:var(--ui-accent,#286247)}
.student-platform-rankings :deep(.van-pagination){padding:0;gap:4px}
.student-platform-rankings :deep(.van-pagination__item){min-height:44px;border-radius:8px;background:var(--ui-bg,#f5f5f7);color:var(--ui-accent,#286247)}
.student-platform-rankings :deep(.van-pagination__item--active){background:var(--ui-accent,#286247);color:var(--ui-on-accent,#fff)}
.student-platform-auth :deep(:focus-visible),.student-platform-nav :deep(:focus-visible),.student-platform-rankings :deep(:focus-visible){outline:2px solid var(--ui-accent,#286247);outline-offset:3px}
@media(hover:hover){.password-toggle:hover,.account-help summary:hover,.platform-nav-actions :deep(.van-button:hover){background:var(--ui-bg,#f5f5f7)}}
@media(max-width:600px){.student-platform-auth{padding:24px;margin:24px auto}.student-platform-auth h1{font-size:1.625rem}.student-platform-rankings{padding:20px 16px;width:100%}.student-platform-rankings :deep(.van-dropdown-menu__bar){grid-template-columns:minmax(0,1fr);gap:8px}.ranking-self{padding:16px}.ranking-self strong{font-size:1.625rem}.student-platform-nav{gap:8px}.platform-brand{font-size:1.25rem}.platform-brand img{width:32px;height:32px}.platform-nav-actions :deep(.van-button){padding:10px 12px}}
@media(max-width:380px){.platform-nav-actions{flex-basis:100%;justify-content:flex-end}.student-platform-auth{padding:20px}}
@media(prefers-reduced-motion:reduce){.student-platform-auth :deep(*),.student-platform-rankings :deep(*){animation:none!important;transition:none!important}}
</style>
