-- Script para corrigir políticas RLS conflitantes identificadas
-- Execute este script no SQL Editor do Supabase

-- PARTE 1: Limpar políticas conflitantes em ENROLLMENTS
-- Dropar todas as políticas problemáticas
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON public.enrollments;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.enrollments;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.enrollments;
DROP POLICY IF EXISTS "Policy with table joins" ON public.enrollments;
DROP POLICY IF EXISTS "Admins can manage all enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Admins can view all enrollments" ON public.enrollments;

-- PARTE 2: Limpar políticas em PROFILES (manter apenas as necessárias)
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- PARTE 3: Recriar políticas essenciais para PROFILES
-- Usuários podem ver seus próprios perfis
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Usuários podem atualizar seus próprios perfis
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id);

-- Admins podem ver todos os perfis
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_admin());

-- PARTE 4: Recriar políticas essenciais para ENROLLMENTS
-- Usuários podem ver suas próprias matrículas
CREATE POLICY "Users can view own enrollments"
ON public.enrollments
FOR SELECT
USING (auth.uid() = user_id);

-- Usuários podem criar suas próprias matrículas
CREATE POLICY "Users can create own enrollments"
ON public.enrollments
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Admins podem ver todas as matrículas
CREATE POLICY "Admins can view all enrollments"
ON public.enrollments
FOR SELECT
USING (public.is_admin());

-- Admins podem gerenciar todas as matrículas
CREATE POLICY "Admins can manage all enrollments"
ON public.enrollments
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- PARTE 5: Verificar se as políticas de ADMINISTRATIVE_REQUESTS estão corretas
-- (Elas parecem estar bem, mas vamos garantir que não há conflitos)

-- PARTE 6: Conceder permissões explícitas
GRANT ALL ON public.administrative_requests TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.enrollments TO authenticated;

GRANT SELECT ON public.administrative_requests TO anon;
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT ON public.enrollments TO anon;

-- PARTE 7: Verificar resultado final
SELECT 
    tablename,
    COUNT(*) as policy_count,
    STRING_AGG(policyname, ', ') as policy_names
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('administrative_requests', 'profiles', 'enrollments')
GROUP BY tablename
ORDER BY tablename;