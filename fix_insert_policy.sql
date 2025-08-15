-- Script para corrigir especificamente o problema de INSERT em administrative_requests
-- Execute este script no SQL Editor do Supabase

-- PASSO 1: Verificar e corrigir a função is_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Verificar se o usuário está autenticado
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Verificar se o usuário tem role admin na tabela profiles
  RETURN EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$;

-- PASSO 2: Remover todas as políticas de INSERT conflitantes
DROP POLICY IF EXISTS "Users can create their own administrative requests" ON public.administrative_requests;
DROP POLICY IF EXISTS "Users can create own requests" ON public.administrative_requests;
DROP POLICY IF EXISTS "Users can create requests for themselves" ON public.administrative_requests;
DROP POLICY IF EXISTS "Allow all authenticated users to create requests" ON public.administrative_requests;
DROP POLICY IF EXISTS "Bypass all restrictions for requests" ON public.administrative_requests;

-- PASSO 3: Garantir que RLS está habilitado
ALTER TABLE public.administrative_requests ENABLE ROW LEVEL SECURITY;

-- PASSO 4: Criar política de INSERT simples e funcional
CREATE POLICY "Students can create administrative requests"
ON public.administrative_requests
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() IS NOT NULL 
    AND auth.uid() = user_id
);

-- PASSO 5: Garantir que há políticas de SELECT funcionais
DROP POLICY IF EXISTS "Users can view their own administrative requests" ON public.administrative_requests;
DROP POLICY IF EXISTS "Users can view own requests" ON public.administrative_requests;

CREATE POLICY "Users can view their own requests"
ON public.administrative_requests
FOR SELECT
TO authenticated
USING (
    auth.uid() = user_id
    OR public.is_admin()
);

-- PASSO 6: Conceder permissões explícitas
GRANT INSERT ON public.administrative_requests TO authenticated;
GRANT SELECT ON public.administrative_requests TO authenticated;
GRANT UPDATE ON public.administrative_requests TO authenticated;

-- PASSO 7: Verificar se as políticas foram criadas corretamente
SELECT 
    'POLÍTICAS ATUAIS:' as info;
    
SELECT 
    policyname,
    cmd,
    roles,
    with_check,
    qual
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'administrative_requests'
ORDER BY cmd, policyname;

-- PASSO 8: Teste de inserção
SELECT 
    'TESTE DE INSERÇÃO:' as info;

-- Verificar se o usuário atual pode inserir
SELECT 
    'User ID:' as check_type,
    auth.uid() as value
UNION ALL
SELECT 
    'Is Admin:' as check_type,
    public.is_admin()::text as value
UNION ALL
SELECT 
    'User exists in profiles:' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()) 
        THEN 'YES' 
        ELSE 'NO' 
    END as value;

-- PASSO 9: Inserção de teste (descomente para testar)
/*
INSERT INTO public.administrative_requests (
    user_id,
    request_type,
    description,
    status
) VALUES (
    auth.uid(),
    'enrollment_change',
    'Teste de correção de política',
    'pending'
);

SELECT 'Inserção bem-sucedida!' as result;
*/

-- PASSO 10: Limpeza do teste (descomente se fez o teste acima)
/*
DELETE FROM public.administrative_requests 
WHERE description = 'Teste de correção de política'
AND user_id = auth.uid();
*/