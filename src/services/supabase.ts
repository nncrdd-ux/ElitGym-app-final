import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kltxgowahvxjxzlkxxsy.supabase.co';
console.log('SUPABASE URL ATIVO:', JSON.stringify(supabaseUrl));
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdHhnb3dhaHZ4anh6bGt4eHN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwOTQyNTQsImV4cCI6MjEwODY3MDI1NH0.O4nuXYsgCcyE1gKpR8KqONzUUPdIsnuEYvztBaXSFUE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
