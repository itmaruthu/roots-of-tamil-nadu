const client = auth => window.supabase.createClient('https://rlyjyditckruurnqhnwo.supabase.co', 'sb_publishable_bBkwk4MQCcLgatBvnOfoSA_YCXxQUY0', {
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
