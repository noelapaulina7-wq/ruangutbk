const SUPABASE_URL = "https://mkmiccskxrmzbvtdprqb.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_GFqYtW2QJiN0rXgb33IkqA_QRjne2TY";

const { createClient } = supabase;

const supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

console.log("RuangUTBK berhasil terhubung dengan Supabase!");
