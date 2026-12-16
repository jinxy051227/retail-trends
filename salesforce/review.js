// Only the fixed synthetic catalogue is eligible. No file rows or customer fields are passed.
let reviewEpoch=0,reviewKey='',savedTask=null,writing=false;
const eligible=p=>p&&['納品前不足','滞留候補','要補充'].includes(p.state);
function reviewContext(){
 const p=plans[chosen];
 return simulated&&p?[$('branch').value,p.name]:null;
}
function reviewPaint(){
 const c=reviewContext(),p=plans[chosen];
 $('sfCreate').hidden=true;$('sfFinish').hidden=true;
 $('sfRefresh').disabled=writing||!c;
 if(!c){$('sfMessage').textContent='内蔵デモのみ登録可能です。CSV の情報は送信しません。';return}
 if(writing){$('sfMessage').textContent='記録中…';return}
 const key=c.join('/');
 if(key!==reviewKey){reviewKey=key;savedTask=null;reviewCall('read');return}
 if(savedTask===undefined)return;
 $('sfMessage').textContent=c.join(' ・ ')+'　'+(savedTask?
  (savedTask.done?'完了':'未完了')+'　期限 '+savedTask.due+'\n'+savedTask.note:
  eligible(p)?'未登録　推奨発注 '+p.order+' 点。登録前に数量を確認してください。':'未登録　現在の条件では確認対象外です。');
 $('sfCreate').hidden=!!savedTask||!eligible(p);
 $('sfFinish').hidden=!savedTask||savedTask.done;
}
function reviewCall(op){
 const c=reviewContext(),p=plans[chosen];
 if(!c||writing)return;
 const reason=op==='complete'?$('sfReason').value:p.state;
 if(op==='complete'&&!reason){$('sfReason').focus();return}
 if(op==='create'&&!eligible(p))return;
 const epoch=++reviewEpoch;
 savedTask=undefined;writing=op!=='read';
 $('sfRefresh').disabled=true;$('sfCreate').hidden=true;$('sfFinish').hidden=true;
 $('sfMessage').textContent='Salesforce と同期中…';
 $('sfReason').value='';
 function finish(value,event){
  if(epoch!==reviewEpoch)return;
  writing=false;
  if(reviewContext()?.join('/')!==c.join('/')){reviewKey='';reviewPaint();return}
  $('sfRefresh').disabled=false;
  if(!event.status){$('sfMessage').textContent='同期できませんでした。登録状況を再取得してください。';return}
  savedTask=JSON.parse(value);reviewPaint();
 }
 const args=op==='create'?[p.pred,p.on,p.arriving,p.order]:[0,0,0,0];
 try{RetailTrendTasks.review(...c,op,reason,...args,finish,{escape:false,timeout:30000})}
 catch(e){finish(null,{status:false})}
}
$('sfRefresh').onclick=()=>reviewCall('read');
$('sfCreate').onclick=()=>reviewCall('create');
$('sfComplete').onclick=()=>reviewCall('complete');
