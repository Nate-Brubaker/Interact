import { createClient } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const supabase = createClient(
  'https://ienuukrxndxxesdotfem.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImllbnV1a3J4bmR4eGVzZG90ZmVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4NzE3MDgsImV4cCI6MjA5MjQ0NzcwOH0.VD4sGKpR4scqMcHNCf0_R8l-9P78OJIQO7fT-WvRLac',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    }
  }
)