export const connect = (sample=false) => window.supabase.createClient('https://rlyjyditckruurnqhnwo.supabase.co', 'sb_publishable_bBkwk4MQCcLgatBvnOfoSA_YCXxQUY0', {
  auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: !sample, autoRefreshToken: !sample }
});
