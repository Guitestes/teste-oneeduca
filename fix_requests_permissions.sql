-- Script para corrigir as políticas RLS da tabela administrative_requests
-- Este script resolve o problema de permissões para alunos criarem solicitações

-- Limpar todas as políticas existentes
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'administrative_requests' LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol.policyname || '" ON public.administrative_requests';
    END LOOP;
END $$;

-- Garantir que RLS está habilitado
ALTER TABLE public.administrative_requests ENABLE ROW LEVEL SECURITY;

-- Função auxiliar para verificar se é admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN FALSE;
    END IF;
    
    RETURN EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$;

-- Política 1: Usuários autenticados podem criar suas próprias solicitações
CREATE POLICY "Users can create their own requests"
ON public.administrative_requests
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = user_id
);

-- Política 2: Usuários podem ver suas próprias solicitações
CREATE POLICY "Users can view their own requests"
ON public.administrative_requests
FOR SELECT
TO authenticated
USING (
    auth.uid() = user_id
);

-- Política 3: Administradores podem ver todas as solicitações
CREATE POLICY "Admins can view all requests"
ON public.administrative_requests
FOR SELECT
TO authenticated
USING (
    public.is_admin()
);

-- Política 4: Administradores podem atualizar todas as solicitações
CREATE POLICY "Admins can update all requests"
ON public.administrative_requests
FOR UPDATE
TO authenticated
USING (
    public.is_admin()
);

-- Política 5: Administradores podem deletar todas as solicitações
CREATE POLICY "Admins can delete all requests"
ON public.administrative_requests
FOR DELETE
TO authenticated
USING (
    public.is_admin()
);

-- Verificar se as políticas foram criadas corretamente
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'administrative_requests'
ORDER BY policyname;