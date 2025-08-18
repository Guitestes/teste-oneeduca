-- Script para corrigir políticas RLS da tabela 'classes' que causam exibição intermitente
-- Execute este script no SQL Editor do Supabase

-- 1. Remover políticas existentes que podem estar causando problemas
DROP POLICY IF EXISTS "Authenticated users can view classes" ON public.classes;
DROP POLICY IF EXISTS "allow_class_read" ON public.classes;
DROP POLICY IF EXISTS "Public can view classes" ON public.classes;
DROP POLICY IF EXISTS "Users can view classes" ON public.classes;

-- 2. Criar política mais estável para visualização de turmas
-- Esta política permite que usuários autenticados vejam todas as turmas
CREATE POLICY "allow_authenticated_users_view_classes" 
ON public.classes 
FOR SELECT 
TO authenticated 
USING (true);

-- 3. Política para permitir acesso anônimo (caso necessário para catálogo público)
CREATE POLICY "allow_public_view_classes" 
ON public.classes 
FOR SELECT 
TO anon 
USING (true);

-- 4. Garantir que RLS está habilitado
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

-- 5. Conceder permissões explícitas
GRANT SELECT ON public.classes TO authenticated;
GRANT SELECT ON public.classes TO anon;

-- 6. Verificar se as políticas foram criadas corretamente
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'classes'
ORDER BY policyname;

-- 7. Testar a consulta que busca turmas
SELECT 
    id,
    course_id,
    name,
    instructor_id,
    start_date,
    end_date,
    created_at,
    updated_at
FROM public.classes 
WHERE course_id IS NOT NULL
LIMIT 5;

COMMIT;