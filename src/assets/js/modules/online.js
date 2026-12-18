export const connect = (sample=false) => window.supabase.createClient('https://rlyjyditckruurnqhnwo.supabase.co', 'sb_publishable_bBkwk4MQCcLgatBvnOfoSA_YCXxQUY0', {
  auth: { detectSessionInUrl: false, persistSession: !sample, autoRefreshToken: !sample }
});
