import 'dotenv/config';
import { createSupabaseClient } from './shared/supabase';

async function seed(email: string, password: string) {
  const supabase = createSupabaseClient(process.env);
  const { data: users, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;

  const existing = users.users.find((user) => user.email === email);
  const { data, error } = existing
    ? await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true })
    : await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;

  const { data: claimed, error: claimError } = await supabase
    .from('reading_list')
    .update({ user_id: data.user.id })
    .is('user_id', null)
    .select('id');
  if (claimError) throw claimError;

  console.log(`${existing ? 'Updated' : 'Created'} ${email}, gave it ${claimed.length} saved books without an owner`);
}

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 6) {
  console.error('Usage: npm run seed -- <email> <password of at least 6 characters>');
  process.exit(1);
}
seed(email, password).catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
