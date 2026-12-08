/* Samar Clean PRO cloud bridge. Existing original screens remain the presentation layer. */
(() => {
  const API = window.SAMAR_API_BASE || localStorage.getItem('scpro_api_base') || `${location.origin}/api`;
  const token = () => localStorage.getItem('scpro_admin_token') || '';
  const headers = () => ({'Content-Type':'application/json','Authorization':`Bearer ${token()}`});
  const post = async (path, body, auth=false) => {
    const r = await fetch(`${API}${path}`, {method:'POST',headers:auth?headers():{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data = await r.json().catch(()=>({})); if(!r.ok) throw new Error(data.error||'تعذر الاتصال بالخادم'); return data;
  };
  const isAdmin = /admin\.html$/i.test(location.pathname);
  const note = (msg, bad=false) => {let n=document.getElementById('scpro-cloud-note');if(!n){n=document.createElement('div');n.id='scpro-cloud-note';n.style.cssText='position:fixed;z-index:99999;bottom:12px;left:12px;max-width:90vw;padding:9px 13px;border-radius:12px;background:#0A2540;color:white;font:700 12px Cairo,Tahoma;box-shadow:0 5px 25px #0003';document.body.appendChild(n);}n.textContent=msg;n.style.border=bad?'1px solid #ef4444':'1px solid #38bdf8';setTimeout(()=>n.remove(),5000);};
  if (!isAdmin) {
    if (!/track\.html$/i.test(location.pathname)) {
      const track=document.createElement('a'); track.href='./track.html'; track.textContent='متابعة طلبك';
      track.style.cssText='position:fixed;z-index:9990;left:12px;bottom:14px;background:#0A2540;color:#fff;border:1px solid #38bdf8;border-radius:14px;padding:10px 14px;text-decoration:none;font:900 12px Cairo,Tahoma;box-shadow:0 6px 22px #0003';
      document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(track));
    }
    if (typeof window.handleBookingSubmit === 'function') {
      const original=window.handleBookingSubmit;
      window.handleBookingSubmit=function(ev){ original(ev); setTimeout(async()=>{try{const arr=JSON.parse(localStorage.getItem('samar_clean_bookings_v2')||'[]');if(arr[0]){await post('/orders',arr[0]);note('تم إرسال طلبك وحفظه في النظام المركزي ✓');}}catch(e){note('تم حفظ الطلب على هذا الجهاز، لكن تعذرت المزامنة السحابية: '+e.message,true);}},150); };
    }
    if (typeof window.handleSupportTicketSubmit === 'function') {
      const original=window.handleSupportTicketSubmit;
      window.handleSupportTicketSubmit=function(ev){original(ev);setTimeout(async()=>{try{const a=JSON.parse(localStorage.getItem('samar_clean_support_tickets_v1')||'[]');if(a[0]){await post('/support',a[0]);note('تم إرسال رسالتك إلى خدمة العملاء ✓');}}catch(e){note('تعذر رفع رسالة الدعم للسحابة: '+e.message,true);}},150);};
    }
    return;
  }
  // Admin access gate: credentials are verified by the server; no password is stored in the browser.
  const style=document.createElement('style');style.textContent='#scpro-login{position:fixed;inset:0;z-index:100000;background:linear-gradient(135deg,#061729,#103a63);display:grid;place-items:center;padding:20px;font-family:Cairo,Tahoma}#scpro-login .panel{width:min(420px,100%);background:white;border-radius:24px;padding:26px;text-align:center;box-shadow:0 20px 70px #0005}#scpro-login input{width:100%;padding:13px;border:1px solid #cbd5e1;border-radius:12px;margin:12px 0;font:700 16px Cairo}#scpro-login button{width:100%;padding:13px;border:0;border-radius:12px;background:#0284c7;color:white;font:900 15px Cairo;cursor:pointer}';document.head.appendChild(style);
  const gate=document.createElement('div');gate.id='scpro-login';gate.innerHTML='<div class="panel"><img src="./logo.jpg" style="width:105px;height:105px;object-fit:contain;border-radius:20px" alt="سمر كلين"><h2 style="color:#0A2540;font-size:23px;font-weight:900;margin:8px 0">SAMAR CLEAN PRO</h2><p style="color:#64748b;font-size:13px">تسجيل دخول الإدارة الآمن</p><form id="scpro-login-form"><input id="scpro-password" type="password" autocomplete="current-password" placeholder="كلمة مرور الإدارة" required><button>تسجيل الدخول</button></form><p id="scpro-login-error" style="color:#dc2626;font-size:12px;margin-top:10px"></p></div>';
  const existing=localStorage.getItem('scpro_admin_token');
  const showGate=()=>{if(!document.getElementById('scpro-login'))document.body.appendChild(gate);};
  const loadRemote=async(t)=>{const r=await fetch(`${API}/admin/state`,{headers:{Authorization:`Bearer ${t}`}});const d=await r.json();if(!r.ok)throw new Error(d.error||'تعذر تحميل بيانات الإدارة');localStorage.setItem('samar_clean_bookings_v2',JSON.stringify(d.bookings||[]));localStorage.setItem('samar_clean_support_tickets_v1',JSON.stringify(d.supportTickets||[]));};
  if(existing && sessionStorage.getItem('scpro_admin_cloud_loaded')==='1'){gate.remove();}
  else if(existing){showGate();gate.querySelector('.panel').innerHTML='<img src="./logo.jpg" style="width:90px;height:90px;object-fit:contain"><h2 style="color:#0A2540;font-weight:900">جاري تحميل بيانات سمر كلين...</h2><p style="color:#64748b;font-size:12px">يتم التحقق من صلاحية الجلسة</p>';loadRemote(existing).then(()=>{sessionStorage.setItem('scpro_admin_cloud_loaded','1');location.reload();}).catch(()=>{localStorage.removeItem('scpro_admin_token');sessionStorage.removeItem('scpro_admin_cloud_loaded');gate.remove();showGate();});}
  else showGate();
  gate.addEventListener('submit',async ev=>{if(ev.target.id!=='scpro-login-form')return;ev.preventDefault();const err=document.getElementById('scpro-login-error');try{const d=await post('/admin/login',{password:document.getElementById('scpro-password').value});localStorage.setItem('scpro_admin_token',d.token);await loadRemote(d.token);sessionStorage.setItem('scpro_admin_cloud_loaded','1');location.reload();}catch(e){err.textContent=e.message;}});
  // Persist admin changes to the server whenever the legacy screen writes its shared keys.
  const originalSet=Storage.prototype.setItem;let timer;
  Storage.prototype.setItem=function(k,v){const out=originalSet.call(this,k,v);if(this===localStorage&&token()&&['samar_clean_bookings_v2','samar_clean_support_tickets_v1'].includes(k)){clearTimeout(timer);timer=setTimeout(async()=>{try{const state={bookings:JSON.parse(localStorage.getItem('samar_clean_bookings_v2')||'[]'),supportTickets:JSON.parse(localStorage.getItem('samar_clean_support_tickets_v1')||'[]')};const r=await fetch(`${API}/admin/state`,{method:'PUT',headers:headers(),body:JSON.stringify(state)});if(r.status===401){localStorage.removeItem('scpro_admin_token');note('انتهت الجلسة. أعد تسجيل الدخول.',true);}else if(!r.ok)note('تعذر حفظ التغييرات في السحابة',true);else note('تم حفظ التغييرات في قاعدة البيانات ✓');}catch(e){note('خطأ في المزامنة: '+e.message,true);}},250);}return out;};
  const oldSync=window.syncAdminData;
  window.syncAdminData=async()=>{try{await loadRemote(token());if(typeof oldSync==='function')oldSync();note('تم تحديث البيانات من السحابة ✓');}catch(e){note(e.message,true);}};
  setInterval(async()=>{if(!token()||document.hidden)return;try{const r=await fetch(`${API}/admin/state`,{headers:headers()});if(!r.ok)return;const d=await r.json();originalSet.call(localStorage,'samar_clean_bookings_v2',JSON.stringify(d.bookings||[]));originalSet.call(localStorage,'samar_clean_support_tickets_v1',JSON.stringify(d.supportTickets||[]));if(typeof window.syncAdminData==='function'&&typeof window.renderAdminDashboard==='function')window.syncAdminData();}catch{}},45000);
  window.scproAdminLogout=()=>{localStorage.removeItem('scpro_admin_token');sessionStorage.removeItem('scpro_admin_cloud_loaded');location.reload();};
  if(existing && sessionStorage.getItem('scpro_admin_cloud_loaded')==='1'){const out=document.createElement('button');out.type='button';out.textContent='تسجيل خروج الإدارة';out.style.cssText='position:fixed;z-index:99990;left:12px;top:12px;background:#0A2540;color:#fff;border:1px solid #38bdf8;border-radius:12px;padding:8px 12px;font:700 12px Cairo;cursor:pointer';out.onclick=window.scproAdminLogout;document.body.appendChild(out);}
  window.addEventListener('online',()=>note('عاد الاتصال بالإنترنت'));
})();
