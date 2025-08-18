-- Script to clean up and standardize RLS policies for the enrollments table

-- Drop all existing policies on the table to avoid conflicts
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'enrollments' LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.enrollments';
    END LOOP;
END $$;

-- Ensure RLS is enabled
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- Standard policies for enrollments

-- 1. Policy for users to view their own enrollments
CREATE POLICY "Users can view their own enrollments"
ON public.enrollments
FOR SELECT
USING (auth.uid() = user_id);

-- 2. Policy for users to create their own enrollments
CREATE POLICY "Users can create their own enrollments"
ON public.enrollments
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 3. Policy for admins to view all enrollments
CREATE POLICY "Admins can view all enrollments"
ON public.enrollments
FOR SELECT
USING (public.is_admin());

-- 4. Policy for admins to manage (update/delete) all enrollments
CREATE POLICY "Admins can manage all enrollments"
ON public.enrollments
FOR ALL
USING (public.is_admin());