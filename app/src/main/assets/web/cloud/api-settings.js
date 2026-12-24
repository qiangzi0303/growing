/* Compatibility entry for old deep links; credentials are managed by administrators. */
(()=>{
 'use strict';
 const menu=document.getElementById('account-menu'),identity=document.getElementById('account-identity');
 for(const id of ['open-api-settings','open-voice-settings'])document.getElementById(id)?.remove();
 // Parent accounts and native lesson pages use the compact account menu.
 const logout=menu?.querySelector('#logout');
 if(logout&&!menu.querySelector('#open-contact')){
  const base=new URL('vendor/learning-ui/',document.currentScript?.src||document.baseURI);
  const button=document.createElement('button');
  button.id='open-contact';button.type='button';button.textContent='联系我们';
  button.setAttribute('aria-haspopup','dialog');logout.before(button);
  let contact,styles;
  function load(style){
   const el=document.createElement(style?'link':'script');
   if(style){el.rel='stylesheet';el.href=new URL('learning-ui.css',base);}
   else el.src=new URL('learning-ui.js',base);
   return new Promise((resolve,reject)=>{
    el.onload=resolve;el.onerror=()=>{el.remove();reject(new Error('联系我们加载失败'));};
    document.head.append(el);
   });
  }
  button.onclick=async()=>{
   button.disabled=true;button.textContent='联系我们';
   try{
    if(!contact){
     if(!styles&&!document.querySelector('link[rel="stylesheet"][href*="vendor/learning-ui/learning-ui.css"]')?.sheet)
      styles=load(true).catch(error=>{styles=null;throw error;});
     await Promise.all([styles,window.GrowingVantHome||load(false)]);
     if(!menu.open||!button.getClientRects().length)return;
     contact=window.GrowingVantHome.mount(document.createElement('div'),{},{sheetOnly:true});
    }
    menu.open=false;menu.querySelector('summary').focus();contact.openContact();
   }catch{button.textContent='加载失败，点击重试';}
   finally{button.disabled=false;}
  };
  window.addEventListener('pagehide',()=>{contact?.destroy();contact=null;});
 }
 if(window.GrowingNative?.configureDevice&&menu&&identity){
  const button=document.getElementById('open-device-settings')||document.createElement('button');
  button.id='open-device-settings';button.type='button';button.textContent='设备设置';
  if(!button.isConnected)identity.after(button);
  button.onclick=()=>{menu.open=false;window.GrowingNative.configureDevice();};
 }
 window.GrowingApiSettings={open(){
  if(!menu||menu.hidden)return;
  const message=document.getElementById('message');
  if(message)message.textContent='AI 模型由管理后台统一配置，登录后自动获取，无需填写个人密钥。';
  menu.open=false;
 }};
})();
