-- Script completo para corrigir erro 409 nas políticas RLS
-- Execute este script no SQL Editor do Supabase

-- PARTE 1: Limpar todas as políticas conflitantes

-- Dropar todas as políticas da tabela administrative_requests
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'administrative_requests' LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.administrative_requests';
    END LOOP;
END $$;

-- Dropar todas as políticas da tabela profiles
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.profiles';
    END LOOP;
END $$;

-- Dropar todas as políticas da tabela enrollments
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'enrollments' LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.enrollments';
    END LOOP;
END $$;

-- PARTE 2: Habilitar RLS nas tabelas
ALTER TABLE public.administrative_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

-- PARTE 3: Recriar a função is_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin';
END;
$$;

-- PARTE 4: Criar políticas para PROFILES (necessárias para is_admin funcionar)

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

-- Admins podem atualizar todos os perfis
CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.is_admin());

-- PARTE 5: Criar políticas para ENROLLMENTS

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

-- PARTE 6: Criar políticas para ADMINISTRATIVE_REQUESTS

-- Usuários podem criar suas próprias solicitações
CREATE POLICY "Users can create own requests"
ON public.administrative_requests
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Usuários podem ver suas próprias solicitações
CREATE POLICY "Users can view own requests"
ON public.administrative_requests
FOR SELECT
USING (auth.uid() = user_id);

-- Admins podem ver todas as solicitações
CREATE POLICY "Admins can view all requests"
ON public.administrative_requests
FOR SELECT
USING (public.is_admin());

-- Admins podem atualizar todas as solicitações
CREATE POLICY "Admins can update all requests"
ON public.administrative_requests
FOR UPDATE
USING (public.is_admin());

-- Admins podem deletar todas as solicitações
CREATE POLICY "Admins can delete all requests"
ON public.administrative_requests
FOR DELETE
USING (public.is_admin());

-- PARTE 7: Conceder permissões explícitas
GRANT ALL ON public.administrative_requests TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.enrollments TO authenticated;

GRANT SELECT ON public.administrative_requests TO anon;
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT ON public.enrollments TO anon;

-- PARTE 8: Verificar se as políticas foram criadas corretamente
SELECT 
    tablename,
    policyname,
    cmd,
    permissive
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('administrative_requests', 'profiles', 'enrollments')
ORDER BY tablename, policyname;