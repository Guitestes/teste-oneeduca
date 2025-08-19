-- Script para testar o acesso à tabela profiles
-- Execute este script no Supabase SQL Editor para diagnosticar o problema

-- 1. Verificar se a tabela profiles existe e tem dados
SELECT 
    'VERIFICAÇÃO DA TABELA PROFILES:' as info;
    
SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN role = 'admin' THEN 1 END) as total_admins,
    COUNT(CASE WHEN email IS NOT NULL THEN 1 END) as profiles_with_email
FROM public.profiles;

-- 2. Listar todos os perfis
SELECT 
    'TODOS OS PERFIS NA TABELA:' as info;
    
SELECT 
    id,
    name,
    email,
    role,
    created_at
FROM public.profiles 
ORDER BY created_at;

-- 3. Verificar políticas RLS ativas
SELECT 
    'POLÍTICAS RLS PARA PROFILES:' as info;
    
SELECT 
    policyname,
    cmd as command,
    permissive,
    roles,
    qual as using_expression
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'profiles'
ORDER BY cmd, policyname;

-- 4. Verificar se RLS está habilitado
SELECT 
    'STATUS DO RLS:' as info;
    
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'profiles';

-- 5. Testar acesso direto como usuário atual
SELECT 
    'TESTE DE ACESSO DIRETO:' as info;
    
SELECT 
    current_user as usuario_atual,
    session_user as sessao_usuario;

-- 6. Verificar se existe função is_admin
SELECT 
    'FUNÇÕES RELACIONADAS A ADMIN:' as info;
    
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%admin%'
ORDER BY routine_name;

SELECT 'Diagnóstico de acesso à tabela profiles concluído!' as resultado;