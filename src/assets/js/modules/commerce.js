// Use the same integer paise and immutable fee as booking_read. No payout writes.
export function totals(rows){
  const result={gross:0,refunded:0,outstanding:0,commission:0,earned:0,upcoming:0};
  for(const {booking:b,completed} of rows){
    if(!['paid','refund_due','refunding','refunded'].includes(b.state))continue;
    result.gross+=b.amount;
    if(b.state==='refunded')result.refunded+=b.amount;
    else if(b.state!=='paid')result.outstanding+=b.amount;
    else if(completed){
      result.commission+=b.fee;
      result.earned+=b.earned;
    }else result.upcoming+=b.amount-b.fee;
  }
  return result;
}

export const visitMonth=value=>new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit'
}).format(new Date(value));

// Fictional entries live in this page only. Never pass their IDs to Supabase.
export function examples(){
  const date=days=>new Date(Date.now()+days*86400000).toISOString();
  return [
    ['refund_due',180000,10,3],['refunding',240000,15,5],['refunded',120000,10,6],
    ['paid',125000,12.5,-5],['paid',320000,15,-32],['paid',160000,10,7],
    ['quoted',210000,10,8],['checkout',90000,15,10]
  ].map(([state,amount,rate,day],i)=>{
    const id='SAMPLE-'+(i+1),fee=Math.round(amount*rate/100),completed=day<0;
    const b={id,state,amount,fee,rate_bps:rate*100,visit_at:date(day),earned:completed?amount-fee:0};
    if(!['quoted','checkout'].includes(state))Object.assign(b,{payment_id:'DEMO-PAY-'+id,paid_at:date(Math.min(day-1,-2))});
    if(state.startsWith('refund'))b.cancelled_at=date(-1);
    if(['refunded','refunding'].includes(state))b.refund_id='DEMO-RF-'+id;
    if(state==='refunded')b.refunded_at=date(0);
    const [district,partner]=i%2?['Madurai','Jasmine Studio']:['Thanjavur','Kaveri Crafts'];
    return {id,district,partner,partnerId:partner,booking:b,completed};
  });
}
