-- Script para testar inserção em administrative_requests
-- Execute este script no SQL Editor do Supabase

-- IMPORTANTE: Execute como um usuário autenticado (não como service_role)

-- 1. Verificar usuário atual
SELECT 
    'Current auth.uid():' as info,
    auth.uid() as user_id,
    'Is admin:' as admin_check,
    public.is_admin() as is_admin_result;

-- 2. Verificar se o usuário existe na tabela profiles
SELECT 
    'User exists in profiles:' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()) 
        THEN 'YES' 
        ELSE 'NO' 
    END as result;

-- 3. Tentar inserção simples (substitua por dados reais se necessário)
INSERT INTO public.administrative_requests (
    user_id,
    request_type,
    description,
    status
) VALUES (
    auth.uid(),
    'enrollment_change',
    'Teste de inserção de solicitação administrativa',
    'pending'
);

-- 4. Verificar se a inserção foi bem-sucedida
SELECT 
    'Insertion successful:' as result,
    id,
    user_id,
    request_type,
    description,
    status,
    created_at
FROM public.administrative_requests 
WHERE user_id = auth.uid()
AND description = 'Teste de inserção de solicitação administrativa'
ORDER BY created_at DESC
LIMIT 1;

-- 5. Limpar o teste (opcional - descomente se quiser remover o registro de teste)
-- DELETE FROM public.administrative_requests 
-- WHERE user_id = auth.uid()
-- AND description = 'Teste de inserção de solicitação administrativa';