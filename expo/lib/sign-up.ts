// Creating an account with the driver's name attached, so their profile starts with it.
import { supabase } from "../integrations/supabase/client";

export async function signUpWithName(email: string, password: string, fullName: string): Promise<void> {
  const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  if (error) throw error;
}
