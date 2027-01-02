<script setup>
import SearchablePicker from './SearchablePicker.vue';
import contactQr from './contact-wechat.png';
import {usePopupFocus} from './popup-focus.js';
const popupFocus=usePopupFocus();
import { computed, onBeforeUnmount, ref } from 'vue';
import { Button, Icon, Popup, Cell, CellGroup, Calendar, Loading, Switch } from 'vant';
import 'vant/es/switch/style';
import 'vant/es/button/style';
import 'vant/es/icon/style';
import 'vant/es/popup/style';
import 'vant/es/cell/style';
import 'vant/es/cell-group/style';
import 'vant/es/picker/style';
import 'vant/es/calendar/style';
import 'vant/es/loading/style';

const {adapter,sheetOnly}=defineProps({adapter:{type:Object,required:true},sheetOnly:Boolean});
const menu=ref(false),page=ref(''),message=ref(''),error=ref(''),busy=ref(false),picker=ref('');
const trigger=ref(),unit=ref(''),units=ref([]),records=ref({days:{},baseline:0,datedMastery:false});
let handingOff=false;
const menuFocus=popupFocus('menu',close),sheetFocus=popupFocus('sheet',close);
function menuClosed(){if(!page.value&&!handingOff)menuFocus.onClosed();}
function sheetClosed(){if(trigger.value)trigger.value.$el.focus({preventScroll:true});else sheetFocus.onClosed();}
const selected=ref(new Date()),calendar=ref();
const duckKey='growing-duck-visible-v1';
function duckOwner(){try{return window.GrowingCloudHost?.window||window;}catch{return window;}}
function readDuck(){try{return duckOwner().localStorage.getItem(duckKey)==='on';}catch{return false;}}
const duckVisible=ref(readDuck());
function refreshDuck(){duckVisible.value=readDuck();}
function setDuck(value){
 try{const owner=duckOwner();owner.localStorage.setItem(duckKey,value?'on':'off');duckVisible.value=value;owner.dispatchEvent(new owner.CustomEvent('duck:visibility-preference',{detail:{enabled:value}}));error.value='';}
 catch{error.value='小鸭形象设置保存失败，请重试。';refreshDuck();}
}
window.addEventListener('storage',refreshDuck);
window.addEventListener('duck:visibility-preference',refreshDuck);
onBeforeUnmount(()=>{window.removeEventListener('storage',refreshDuck);window.removeEventListener('duck:visibility-preference',refreshDuck);});
let version=0,controller,alive=true;
const actions=[['rankings','我的排行榜'],['studyProfile','年级与教材'],['learningSettings','学习设置'],['account','账号设置'],['device','设备设置']];
const title=computed(()=>page.value==='contact'?'联系我们':page.value==='calendar'?'学习日历':'设置');
const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const row=computed(()=>records.value.days?.[day(selected.value)]||{});
const unitLabel=computed(()=>units.value.find(v=>v.id===unit.value)?.label||'选择课程单元');
const dates=computed(()=>Object.keys(records.value.days||{}).filter(k=>records.value.days[k].newCount).sort());
const range=computed(()=>{const all=[day(new Date()),...Object.keys(records.value.days||{})].sort();return {min:new Date(Number(all[0].slice(0,4))-1,0,1),max:new Date(Number(all.at(-1).slice(0,4))+1,11,31)};});
const total=computed(()=>Number(records.value.baseline||0)+dates.value.reduce((n,k)=>n+Number(records.value.days[k].newCount||0),0));
const curve=computed(()=>{let sum=Number(records.value.baseline||0);const y=n=>126-n/Math.max(1,total.value)*100;let p=`M 16 ${y(sum)}`;dates.value.forEach((d,i)=>{sum+=Number(records.value.days[d].newCount||0);p+=` H ${16+(i+1)/(dates.value.length+1)*328} V ${y(sum)}`;});return p+' H 344';});
const duration=ms=>`${Math.floor(Number(ms||0)/60000)} 分 ${Math.floor(Number(ms||0)%60000/1000)} 秒`;
function cancel(){version++;controller?.abort();controller=null;busy.value=false;}
function close(){cancel();menu.value=false;page.value='';picker.value='';message.value='';error.value='';}
function openContact(){close();page.value='contact';}
function failure(e){error.value=e?.message||'操作失败，请重试。';}
async function perform(name){handingOff=true;menu.value=false;error.value='';trigger.value?.$el?.focus({preventScroll:true});try{await adapter.actions[name]();}catch(e){failure(e);handingOff=false;menu.value=true;}}
async function readUnit(){cancel();const request=version;busy.value=true;error.value='';records.value={days:{},baseline:0,datedMastery:false};try{const data=await adapter.calendar.read(unit.value);if(request===version&&alive)records.value=data;}catch(e){if(request===version)failure(e);}finally{if(request===version)busy.value=false;}}
async function openCalendar(){menu.value=false;page.value='calendar';cancel();const request=version;busy.value=true;error.value='';try{const list=await adapter.calendar.units();if(request!==version||!alive)return;units.value=list;unit.value=list[0]?.id||'';if(unit.value)await readUnit();}catch(e){if(request===version)failure(e);}finally{if(request===version)busy.value=false;}}
function picked({selectedValues}){unit.value=selectedValues[0];readUnit();picker.value='';}
function today(){selected.value=new Date();calendar.value?.reset(new Date());calendar.value?.scrollToDate(new Date());}
function formatDate(d){const r=records.value.days?.[day(d.date)];if(r)d.bottomInfo=r.newCount?`+${r.newCount}`:'·';return d;}
onBeforeUnmount(()=>{alive=false;cancel();});
defineExpose({close,openCalendar,openContact,isOpen:()=>!!(page.value||menu.value||picker.value)});
</script>

<template>
 <div class="growing-vant-home">
  <Button v-if="!sheetOnly" id="vant-menu-trigger" ref="trigger" class="growing-vant-trigger" aria-label="设置菜单" aria-haspopup="dialog" :aria-expanded="menu" @click="handingOff=false;menu=true;error=''"><Icon name="wap-nav" size="24" /></Button>
  <Popup v-bind="{...menuFocus,onClosed:menuClosed}" v-model:show="menu" aria-label="账户与设置" teleport="body" class="growing-vant-popup growing-vant-menu" position="left" round close-on-popstate @open="refreshDuck" @click-overlay="close">
   <div><header class="growing-vant-header"><h2>账户与设置</h2><Button icon="cross" aria-label="关闭菜单" @click="close" /></header><p class="growing-vant-identity">{{ adapter.identity || '学习空间' }}</p>
    <CellGroup inset>
     <Cell v-if="adapter.calendar" title="学习日历" icon="calendar-o" is-link data-vant-action="calendar" @click="openCalendar"/>
     <template v-for="[action,label] in actions" :key="action"><Cell v-if="adapter.actions?.[action]" :title="label" is-link :data-vant-action="action" @click="perform(action)" /></template>
     <Cell tag="button" type="button" title="联系我们" is-link data-vant-action="contact" aria-haspopup="dialog" @click="openContact"/>
     <Cell v-if="adapter.actions?.logout" title="退出账号" is-link data-vant-action="logout" @click="perform('logout')"/>
    </CellGroup><p v-if="error" role="alert" class="growing-vant-error">{{ error }}</p>
    <CellGroup inset class="growing-vant-preferences"><Cell title="小鸭形象" label="在学习页面显示陪伴形象" center><template #right-icon><Switch :model-value="duckVisible" size="24px" aria-label="小鸭形象" @update:model-value="setDuck" /></template></Cell></CellGroup>
   </div>
  </Popup>
  <Popup v-bind="{...sheetFocus,onClosed:sheetClosed}" :show="!!page" :aria-label="title" teleport="body" class="growing-vant-popup growing-vant-sheet" :class="{'growing-vant-calendar-sheet':page==='calendar','growing-vant-contact':page==='contact'}" position="center" round close-on-popstate @update:show="show => !show && close()" @click-overlay="close">
   <section :aria-label="title"><header class="growing-vant-header"><h2>{{ title }}</h2><Button icon="cross" :aria-label="'关闭'+title" @click="close" /></header>
    <img v-if="page==='contact'" class="contact-qr" :src="contactQr" width="665" height="665" alt="逆流微信好友二维码">
    <template v-else-if="page==='calendar'">
     <p class="growing-vant-note">只读展示已保存的学习记录；无日期的旧记录不补算日期。</p>
     <Cell :title="unitLabel" is-link data-vant-unit @click="picker='unit'"/>
     <template v-if="unit && !busy"><div class="growing-vant-month"><Button @click="today">回到今天</Button></div>
      <Calendar ref="calendar" switch-mode="month" :poppable="false" :show-confirm="false" :show-title="false" :default-date="selected" :min-date="range.min" :max-date="range.max" :formatter="formatDate" :style="{height:'360px'}" @select="selected=$event">
       <template #prev-month="{disabled}"><Button class="growing-vant-month-action" icon="arrow-left" aria-label="上个月" :disabled="disabled"/></template>
       <template #next-month="{disabled}"><Button class="growing-vant-month-action" icon="arrow" aria-label="下个月" :disabled="disabled"/></template>
      </Calendar>
      <section class="growing-vant-summary" aria-live="polite"><h3>{{ day(selected) }} · 学习摘要</h3><p>有效学习 {{ duration(row.ms) }}</p><p>阅读 {{ row.reads||0 }} 次 · AI 评分 {{ row.grades||0 }} 次 · 练习 {{ row.practice||0 }} 轮</p><p v-if="row.special || row.words || row.lessons">专项 {{ row.special||0 }} 题 · 默写记录 {{ row.words||0 }} 项 · 检测记录 {{ row.lessons||0 }} 项</p><p v-if="records.datedMastery">新增首次达标 {{ row.newCount||0 }} 项</p><p v-for="(item,index) in row.items||[]" :key="index">{{ item.title }} · AI 评分 {{ item.grades||0 }} 次 · 练习 {{ item.practice||0 }} 轮 · {{ duration(item.ms) }}</p><p v-if="!records.days?.[day(selected)]">当天暂无本单元的带日期学习记录。</p></section>
      <section v-if="records.datedMastery" class="growing-vant-summary"><h3>首次达标累计 · {{ total }} 项</h3><svg viewBox="0 0 360 145" role="img" aria-label="首次达标成长曲线"><path :d="curve"/><text x="16" y="142">{{ dates[0]||'暂无带日期记录' }}</text><text x="344" y="142" text-anchor="end">{{ dates.at(-1)||'' }}</text></svg><p v-if="records.baseline">{{ records.baseline }} 项历史达标记录日期未知，计入累计起点。</p></section>
     </template><p v-if="!units.length && !busy" class="growing-vant-note">暂无已核对课程单元。</p>
    </template>
    <p v-if="busy" class="growing-vant-feedback" role="status"><Loading size="20"/> 正在处理…</p><p v-if="message" role="status" class="growing-vant-feedback">{{ message }}</p><p v-if="error" role="alert" class="growing-vant-error">{{ error }}</p>
   </section>
  </Popup>
  <Popup v-bind="popupFocus('picker',()=>picker='')" :show="!!picker" aria-label="选择课程单元" teleport="body" class="growing-vant-popup growing-vant-picker" position="bottom" round close-on-popstate @update:show="show => !show && (picker='')" @click-overlay="picker=''">
   <SearchablePicker :active="!!picker" :title="'选择课程单元'" :model-value="[unit]" :columns="units.map(u=>({text:u.label,value:u.id}))" @confirm="picked" @cancel="picker=''"><template #cancel><span class="van-icon van-icon-cross" role="img" aria-label="关闭选择"></span></template></SearchablePicker>
  </Popup>
 </div>
</template>
<style scoped>
.growing-vant-home,.growing-vant-popup{
 --van-primary-color:var(--ui-accent,#286247);--van-text-color:var(--ui-ink,#1d1d1f);--van-text-color-2:var(--ui-muted,#63666d);--van-text-color-3:var(--ui-muted,#63666d);--van-background:var(--ui-bg,#f5f5f7);--van-background-2:var(--ui-surface,#fff);--van-border-color:var(--ui-line,#d9dde3);--van-cell-background:var(--ui-surface,#fff);--van-calendar-background:var(--ui-surface,#fff);--van-calendar-selected-day-background:var(--ui-accent,#286247);--van-button-primary-background:var(--ui-accent,#286247);--van-button-primary-border-color:var(--ui-accent,#286247);--van-switch-on-background:var(--ui-accent,#286247);
 font:1rem/1.6 system-ui,-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;color:var(--ui-ink,#1d1d1f);box-sizing:border-box;
}
.growing-vant-popup{background:var(--ui-surface,#fff);max-width:100vw;overflow-y:auto;overscroll-behavior:contain}
.growing-vant-popup :deep(*){box-sizing:border-box}
#vant-menu-trigger.van-button{width:44px;height:44px;padding:0;border:0;border-radius:var(--ui-radius-control,12px);background:transparent;color:var(--ui-ink,#1d1d1f);box-shadow:none}
.growing-vant-menu.van-popup{top:72px;left:max(16px,calc((100vw - 1200px)/2));width:min(320px,calc(100vw - 32px));height:auto;max-height:calc(100dvh - 88px);padding:20px;background:var(--ui-surface,#fff);border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-panel,24px);box-shadow:0 12px 40px #00000018;transform:none}
.growing-vant-header{display:flex;align-items:center;justify-content:space-between;padding:0;gap:12px}
.growing-vant-header h2{display:block;margin:0;font-size:1.375rem;font-weight:650;line-height:1.35;letter-spacing:-.02em}
.growing-vant-popup .growing-vant-header .van-button{width:44px;min-width:44px;height:44px;padding:0;flex-shrink:0;border:0;border-radius:var(--ui-radius-control,12px);background:var(--ui-bg,#f5f5f7);color:var(--ui-ink,#1d1d1f)}
.growing-vant-identity{margin:8px 0 20px;padding:0;font-size:.9375rem;line-height:1.5;color:var(--ui-muted,#63666d);overflow-wrap:anywhere}
.growing-vant-menu :deep(.van-cell-group--inset){margin:0;background:transparent}
.growing-vant-menu :deep(.van-cell){margin:0;min-height:48px;padding:12px 8px;border:0;border-radius:0;background:var(--ui-surface,#fff);font:inherit;color:var(--ui-ink,#1d1d1f)}
.growing-vant-menu :deep(.van-cell:after){left:8px;right:8px;border-color:var(--ui-line,#d9dde3)}
.growing-vant-menu :deep(.van-cell__left-icon){display:none}
.growing-vant-menu :deep(.van-cell__right-icon){color:var(--ui-muted,#63666d)}
.growing-vant-menu :deep([data-vant-action=contact]){text-align:left;box-shadow:none;cursor:pointer}
.growing-vant-menu :deep(.van-cell__label){font-size:.8125rem;line-height:1.5;color:var(--ui-muted,#63666d)}
.growing-vant-menu :deep([data-vant-action=logout]){margin-top:8px;color:var(--ui-danger,#b42318)}
.growing-vant-menu :deep(.growing-vant-preferences){margin-top:16px;padding-top:8px;border-top:1px solid var(--ui-line,#d9dde3)}
.growing-vant-menu :deep(.van-switch){flex-shrink:0;margin-left:12px;overflow:visible}
/* Extend the switch hit area without changing its familiar track shape. */
.growing-vant-menu :deep(.van-switch:before){content:'';position:absolute;inset:-10px -4px}
.growing-vant-sheet.van-popup{top:50%;left:50%;bottom:auto;transform:translate(-50%,-50%);width:min(760px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:24px;padding-bottom:max(24px,env(safe-area-inset-bottom));border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-panel,24px)}
.growing-vant-note{padding:0;margin:16px 0;color:var(--ui-muted,#63666d);font-size:.875rem;line-height:1.65;overflow-wrap:anywhere}
.growing-vant-contact.van-popup{right:auto;margin:0;width:min(380px,calc(100vw - 32px))}
.contact-qr{display:block;width:min(100%,288px);height:auto;margin:8px auto 0;background:#fff;border-radius:12px}
@media(max-height:500px) and (min-width:540px){
 .growing-vant-contact.van-popup{width:min(332px,calc(100dvh - 72px));padding:12px 20px}
}
.growing-vant-sheet :deep(.van-cell){min-height:48px;padding:12px;border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px);background:var(--ui-surface,#fff);color:var(--ui-ink,#1d1d1f);font:inherit}
.growing-vant-sheet :deep(.van-cell__title){overflow-wrap:anywhere}
.growing-vant-sheet :deep(.van-cell:after){display:none}
.growing-vant-month{display:flex;justify-content:flex-end;padding:12px 0;gap:8px}
.growing-vant-month :deep(.van-button){min-height:44px;height:auto;padding:8px 14px;border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px);background:var(--ui-surface,#fff);color:var(--ui-accent,#286247);font:inherit}
.growing-vant-sheet :deep(.van-calendar__header){box-shadow:none}
.growing-vant-sheet :deep(.van-calendar__selected-day){background:var(--ui-accent,#286247);border-radius:8px}
.growing-vant-sheet :deep(.van-calendar__header-action){width:44px}
.growing-vant-sheet :deep(.growing-vant-month-action){width:44px;height:44px;padding:0;border:0;border-radius:var(--ui-radius-control,12px);background:transparent;color:inherit}
.growing-vant-summary{margin:16px 0;padding:20px;background:var(--ui-bg,#f5f5f7);border:1px solid var(--ui-line,#d9dde3);border-radius:var(--ui-radius-control,12px);line-height:1.7;overflow-wrap:anywhere}
.growing-vant-summary h3{font-size:1rem;font-weight:600;margin:0 0 12px}
.growing-vant-summary p{font-size:.9375rem;margin:8px 0}
.growing-vant-summary svg{width:100%;height:auto;overflow:visible}
.growing-vant-summary path{stroke:var(--ui-accent,#286247);stroke-width:2.5;fill:none}
.growing-vant-summary text{font-size:11px;fill:var(--ui-muted,#63666d)}
.growing-vant-feedback,.growing-vant-error{padding:0;margin:16px 0;line-height:1.6;overflow-wrap:anywhere}
.growing-vant-feedback{display:flex;align-items:center;gap:8px;color:var(--ui-muted,#63666d)}
.growing-vant-error{color:var(--ui-danger,#b42318)}
.growing-vant-picker.van-popup{width:min(640px,100vw);left:50%;transform:translateX(-50%);border-radius:var(--ui-radius-panel,24px) var(--ui-radius-panel,24px) 0 0;background:var(--ui-surface,#fff)}
.growing-vant-home :deep(:focus-visible),.growing-vant-popup :deep(:focus-visible){outline:2px solid var(--ui-accent,#286247);outline-offset:2px}
@media(hover:hover){#vant-menu-trigger.van-button:hover,.growing-vant-menu :deep(.van-cell--clickable:hover){background:var(--ui-bg,#f5f5f7)}}
@media(max-width:600px){.growing-vant-menu.van-popup{top:68px;max-height:calc(100dvh - 84px);padding:16px}.growing-vant-sheet.van-popup{padding:20px 16px;padding-bottom:max(20px,env(safe-area-inset-bottom))}.growing-vant-header h2{font-size:1.25rem}.growing-vant-summary{padding:16px}}
@media(prefers-reduced-motion:reduce){.growing-vant-popup,.growing-vant-popup :deep(*){transition:none!important;animation:none!important}}
</style>
