-- Script para corrigir todas as políticas RLS que usam auth.role() = 'authenticated'
-- que podem causar inconsistências na exibição de dados
-- Execute este script no SQL Editor do Supabase

-- 1. CORRIGIR POLÍTICAS DA TABELA CLASSES
DROP POLICY IF EXISTS "Authenticated users can view classes" ON public.classes;
DROP POLICY IF EXISTS "allow_authenticated_users_view_classes" ON public.classes;
CREATE POLICY "allow_authenticated_users_view_classes" 
ON public.classes 
FOR SELECT 
TO authenticated 
USING (true);

-- 2. CORRIGIR POLÍTICAS DA TABELA GENERAL_DOCUMENTS
DROP POLICY IF EXISTS "Usuários autenticados podem ver documentos gerais" ON public.general_documents;
DROP POLICY IF EXISTS "allow_authenticated_users_view_general_documents" ON public.general_documents;
CREATE POLICY "allow_authenticated_users_view_general_documents" 
ON public.general_documents 
FOR SELECT 
TO authenticated 
USING (true);

-- 3. VERIFICAR E CORRIGIR OUTRAS TABELAS QUE PODEM TER O MESMO PROBLEMA

-- Courses - garantir acesso consistente
DROP POLICY IF EXISTS "Courses are viewable by everyone" ON public.courses;
DROP POLICY IF EXISTS "allow_public_view_courses" ON public.courses;
CREATE POLICY "allow_public_view_courses" 
ON public.courses 
FOR SELECT 
USING (true);

-- Modules - garantir acesso consistente
DROP POLICY IF EXISTS "Modules are viewable by everyone" ON public.modules;
DROP POLICY IF EXISTS "Public can view modules" ON public.modules;
DROP POLICY IF EXISTS "allow_public_view_modules" ON public.modules;
CREATE POLICY "allow_public_view_modules" 
ON public.modules 
FOR SELECT 
USING (true);

-- Lessons - garantir acesso consistente
DROP POLICY IF EXISTS "Lessons are viewable by everyone" ON public.lessons;
DROP POLICY IF EXISTS "Public can view lessons" ON public.lessons;
DROP POLICY IF EXISTS "allow_public_view_lessons" ON public.lessons;
CREATE POLICY "allow_public_view_lessons" 
ON public.lessons 
FOR SELECT 
USING (true);

-- 4. GARANTIR PERMISSÕES EXPLÍCITAS
GRANT SELECT ON public.classes TO authenticated, anon;
GRANT SELECT ON public.courses TO authenticated, anon;
GRANT SELECT ON public.modules TO authenticated, anon;
GRANT SELECT ON public.lessons TO authenticated, anon;
GRANT SELECT ON public.general_documents TO authenticated, anon;

-- 5. VERIFICAR POLÍTICAS CRIADAS
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('classes', 'courses', 'modules', 'lessons', 'general_documents')
ORDER BY tablename, policyname;

-- 6. TESTAR CONSULTAS BÁSICAS
SELECT 'Testing classes' as test_type, COUNT(*) as count FROM public.classes;
SELECT 'Testing courses' as test_type, COUNT(*) as count FROM public.courses;
SELECT 'Testing modules' as test_type, COUNT(*) as count FROM public.modules;
SELECT 'Testing lessons' as test_type, COUNT(*) as count FROM public.lessons;

COMMIT;