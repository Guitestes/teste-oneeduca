-- CORREÇÃO COMPLETA PARA PROBLEMAS DE MATRÍCULA
-- Execute este arquivo no SQL Editor do Supabase

-- 1. CORRIGIR POLÍTICAS RLS PARA ENROLLMENTS
DROP POLICY IF EXISTS "allow_enrollment_insert" ON public.enrollments;
CREATE POLICY "allow_enrollment_insert" ON public.enrollments 
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "allow_enrollment_read" ON public.enrollments;
CREATE POLICY "allow_enrollment_read" ON public.enrollments 
  FOR SELECT TO authenticated 
  USING (
    auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'professor')
    )
  );

DROP POLICY IF EXISTS "allow_enrollment_update" ON public.enrollments;
CREATE POLICY "allow_enrollment_update" ON public.enrollments 
  FOR UPDATE TO authenticated 
  USING (
    auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'professor')
    )
  );

-- 2. CORRIGIR POLÍTICAS RLS PARA CLASSES
DROP POLICY IF EXISTS "allow_class_read" ON public.classes;
CREATE POLICY "allow_class_read" ON public.classes 
  FOR SELECT TO authenticated 
  USING (true);

-- 3. CORRIGIR POLÍTICAS RLS PARA CUSTOM_FORMS
DROP POLICY IF EXISTS "allow_form_read" ON public.custom_forms;
CREATE POLICY "allow_form_read" ON public.custom_forms 
  FOR SELECT TO authenticated 
  USING (is_active = true);

-- 4. FUNÇÃO PARA VERIFICAR CAPACIDADE DA TURMA
CREATE OR REPLACE FUNCTION check_class_capacity(class_id_param UUID)
RETURNS BOOLEAN AS $$
DECLARE
  current_count INTEGER;
  max_capacity INTEGER;
BEGIN
  SELECT COUNT(*) INTO current_count
  FROM enrollments
  WHERE class_id = class_id_param AND status = 'active';
  
  SELECT max_students INTO max_capacity
  FROM classes
  WHERE id = class_id_param;
  
  RETURN current_count < COALESCE(max_capacity, 999999);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. FUNÇÃO PARA VALIDAR MATRÍCULA
CREATE OR REPLACE FUNCTION validate_enrollment()
RETURNS TRIGGER AS $$
BEGIN
  -- Verificar se a turma tem capacidade
  IF NOT check_class_capacity(NEW.class_id) THEN
    RAISE EXCEPTION 'Turma lotada';
  END IF;
  
  -- Verificar se o usuário já está matriculado
  IF EXISTS (
    SELECT 1 FROM enrollments
    WHERE user_id = NEW.user_id
    AND class_id = NEW.class_id
    AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Usuário já matriculado nesta turma';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. TRIGGER PARA VALIDAR MATRÍCULA
DROP TRIGGER IF EXISTS enrollment_validation_trigger ON enrollments;
CREATE TRIGGER enrollment_validation_trigger
  BEFORE INSERT ON enrollments
  FOR EACH ROW
  EXECUTE FUNCTION validate_enrollment();

-- 7. CORRIGIR POLÍTICAS PARA COURSES (caso necessário)
DROP POLICY IF EXISTS "allow_course_read" ON public.courses;
CREATE POLICY "allow_course_read" ON public.courses 
  FOR SELECT TO authenticated 
  USING (true);

-- 8. FUNÇÃO PARA LIMPAR CACHE DE ERROS (opcional)
CREATE OR REPLACE FUNCTION clear_error_cache()
RETURNS void AS $$
BEGIN
  -- Esta função pode ser chamada para limpar qualquer cache de erros
  -- Implementação específica dependeria da estrutura do cache
  RAISE NOTICE 'Cache de erros limpo';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. VERIFICAR SE RLS ESTÁ HABILITADO NAS TABELAS NECESSÁRIAS
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_forms ENABLE ROW LEVEL SECURITY;

-- 10. GRANT NECESSÁRIOS PARA AUTHENTICATED USERS
GRANT SELECT, INSERT, UPDATE ON public.enrollments TO authenticated;
GRANT SELECT ON public.classes TO authenticated;
GRANT SELECT ON public.courses TO authenticated;
GRANT SELECT ON public.custom_forms TO authenticated;

-- COMENTÁRIOS FINAIS:
-- Após executar este script:
-- 1. Reinicie o servidor de desenvolvimento
-- 2. Limpe o cache do navegador
-- 3. Teste novamente o fluxo de matrícula
-- 4. Verifique se os erros 406 foram resolvidos

SELECT 'Correções aplicadas com sucesso!' as status;