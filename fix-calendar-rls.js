import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ynbbpcurdsbijxaazive.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluYmJwY3VyZHNiaWp4YWF6aXZlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NDQ5MTc5OCwiZXhwIjoyMDcwMDY3Nzk4fQ.olW15brQSZ82h9HwCx3VFpGZVMk9LobOGItUiLgRpaI';
const supabase = createClient(supabaseUrl, supabaseKey);

async function fixRLSPolicy() {
  try {
    // Drop the existing incomplete policy
    const { error: dropError } = await supabase.rpc('execute_sql', {
      sql: `DROP POLICY IF EXISTS "Users can view events of enrolled classes" ON public.calendar_events;`
    });
    if (dropError) throw dropError;

    // Create the corrected policy
    const { error: createError } = await supabase.rpc('execute_sql', {
      sql: `
        CREATE POLICY "Users can view events of enrolled classes"
        ON public.calendar_events
        FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM public.enrollments e
            WHERE e.user_id = auth.uid() AND e.class_id = calendar_events.class_id
          )
        );
      `
    });
    if (createError) throw createError;

    console.log('RLS policy fixed successfully.');
  } catch (error) {
    console.error('Error fixing RLS policy:', error);
  }
}

fixRLSPolicy();