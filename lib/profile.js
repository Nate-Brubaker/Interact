import { supabase } from './supabase';

export async function getProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { firstName = '', lastName = '', dob = '' } = user.user_metadata ?? {};
  return { firstName, lastName, dob };
}

export function calculateAge(dobString) {
  if (!dobString) return null;
  const [month, day, year] = dobString.split('/').map(Number);
  if (!month || !day || !year) return null;
  const dob = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  if (
    today.getMonth() < dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate())
  ) age--;
  return age > 0 && age < 120 ? age : null;
}
