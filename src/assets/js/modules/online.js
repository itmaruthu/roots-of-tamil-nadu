const [endpoint, publicKey] = ['https://rlyjyditckruurnqhnwo.supabase.co', 'sb_publishable_bBkwk4MQCcLgatBvnOfoSA_YCXxQUY0'];

// Public inventory only. Never forward the guide's conversation, location or auth session.
export async function publicSessions(signal) {
  const response = await fetch(endpoint+'/rest/v1/rpc/market_list', {
    method:'POST', headers:{apikey:publicKey,'Content-Type':'application/json'},
    body:'{}', credentials:'omit', cache:'no-store', signal
  });
  if (!response.ok) throw new Error('Inventory unavailable');
  return response.json();
}

const client = auth => window.supabase.createClient(endpoint, publicKey, {
  auth
});

export const connect = (sample=false) => client({
  flowType:'pkce', detectSessionInUrl:false, persistSession:!sample, autoRefreshToken:!sample
});

// A reset email can open on another device. Keep its session in memory only,
// separate from the account used for requests and the realtime channel.
export const recoveryClient = (callback=false) => client({
  storageKey:'roots-password-recovery', flowType:'implicit', detectSessionInUrl:callback,
  persistSession:false, autoRefreshToken:false
});

// The operator login lives only in its own browser tab, separate from the traveller.
export const teamClient=()=>client({
  storageKey:'roots-team-session',storage:sessionStorage,flowType:'pkce',
  detectSessionInUrl:false,persistSession:true,autoRefreshToken:true
});
