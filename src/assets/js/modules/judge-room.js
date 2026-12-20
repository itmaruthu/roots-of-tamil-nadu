// Public ephemeral broadcast of a fixed fictional scenario. No auth, requests or payments.
import {$,el,t} from './dom.js';
import {connect} from './online.js';

const output=$('#request-data'), sync=$('#sync-state');
$('#request-heading').textContent=t('Live rehearsal · Two devices','நேரடி ஒத்திகை · இரு சாதனங்கள்');
const link=$('#room-link');
link.hidden=false;
link.href='nanbar.html#live-requests';
link.textContent=t('Exit to host inbox','நண்பர் பக்கத்திற்குத் திரும்பு');
const prompt=t('Open this same demo on the second device and enter the room code. Use the other device for each highlighted action.',
  'இரண்டாவது சாதனத்தில் இதே பக்கத்தைத் திறந்து குறியீட்டை உள்ளிடுங்கள்.');
sync.textContent=t('Fictional visit · No bookings or spending recorded','மாதிரி மட்டும் · முன்பதிவும் செலவும் பதிவாகாது');
const input=el('input',{required:true,maxlength:8,pattern:'[A-Za-z0-9]{8}',autocomplete:'off'});
const form=el('form',{class:'memory-actions'},el('label',{class:'field'},t('Room code','குறியீடு'),input),
  el('button',{class:'btn btn--ghost'},t('Join as host','நண்பராக இணைக')));
output.append(el('p',{},prompt),el('button',{type:'button',class:'btn',id:'room-create',on:{click:()=>{
  const code=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
  join(code,0);
}}},t('Start as traveller','பயணியாகத் தொடங்கு')),form);
form.onsubmit=e=>{e.preventDefault();join(input.value.toUpperCase(),1);};

function join(code,role) {
  const roles=[t('Traveller','பயணி'),t('Host','நண்பர்')];
  const steps=[
    [0,t('Request a village walk','ஊர் நடை கோரிக்கை')],
    [1,t('Accept visit','ஏற்கவும்')],
    [1,t('Propose Saturday · 10 am IST','சனி காலை 10 மணியைப் பரிந்துரை')],
    [0,t('Confirm Saturday · 10 am IST','சனி காலை 10 மணியை உறுதிசெய்')],
    [1,t('After the walk · Mark visited','நடை முடிந்தது')],
    [0,t('Confirm completion · ₹1,200 sample spend','நிறைவு · ₹1,200 மாதிரிச் செலவு')]
  ];
  const state=el('div',{class:'room-stage'}), signal=el('p',{role:'status'});
  output.replaceChildren(el('div',{class:'room-banner'},el('b',{},roles[role]+' · '+t('Room','அறை')),
    el('strong',{id:'room-code'},code)),el('p',{},prompt),signal,state,
    el('a',{href:'nanbar.html?judge=1#live-requests'},t('Start another room','புதிய அறை')));
  let stage=0,connected=false,lastSeen=0,paired=false,busy=false;
  const channel=connect(true).channel('roots-stage-'+code,{config:{broadcast:{ack:true}}});
  const draw=()=>{
    signal.textContent=!connected?t('Connecting…','இணைக்கிறது…'):paired?t('Both devices connected','இருவரும் இணைந்தனர்'):t('Waiting for the other device…','மற்ற சாதனத்திற்குக் காத்திருக்கிறது…');
    const step=steps[stage];
    state.dataset.stage=stage;
    state.replaceChildren(el('h3',{},'Meenal · Kanadukathan'),
      el('progress',{value:stage,max:steps.length,'aria-label':t('Visit progress','முன்னேற்றம்')}),
      ...steps.slice(0,stage).map(([actor,text])=>el('p',{},'✓ '+roles[actor]+' · '+text)));
    if (!step) {
      state.append(el('strong',{},t('One completed visit · ₹1,200 illustrative local spend','ஒரு பயணம் நிறைவு · ₹1,200 மாதிரி உள்ளூர் செலவு')));
      return;
    }
    if (step[0]!==role) state.append(el('strong',{},roles[step[0]]+' → '+step[1]));
    else state.append(el('button',{type:'button',class:'btn',disabled:!paired||busy,id:'room-next',on:{click:advance}},step[1]));
  };
  const send = value=>channel.send({type:'broadcast',event:'step',payload:{role,stage:value}});
  async function advance(){
    if(!paired||busy||steps[stage]?.[0]!==role) return;
    const next=stage+1;
    busy=true;draw();
    try {
      if(await send(next)==='ok') stage=Math.max(stage,next);
      else lastSeen=0;
    } catch {lastSeen=0;}
    busy=false;paired=Date.now()-lastSeen<9000;draw();
  }
  draw();
  channel.on('broadcast',{event:'step'},({payload:p})=>{
    if(p?.role!==1-role||!Number.isInteger(p.stage)||p.stage<0||p.stage>steps.length)return;
    lastSeen=Date.now();
    const changed=!paired||p.stage>stage;
    if(!paired) send(stage).catch(()=>{});
    paired=true;
    stage=Math.max(stage,p.stage);
    if(changed) draw();
  }).subscribe(status=>{
    connected=status==='SUBSCRIBED';
    paired=false;lastSeen=0;draw();
    if(connected) send(stage).catch(()=>{});
  });
  const timer=setInterval(()=>{
    if(paired && Date.now()-lastSeen>9000){paired=false;draw();}
    if(connected) send(stage).catch(()=>{});
  },3000);
  window.addEventListener('pagehide',()=>{clearInterval(timer);channel.unsubscribe();},{once:true});
}
