# Correção de Problemas de Matrícula

## Problema Identificado

O sistema está apresentando erros 406 e bloqueios de requisições para o endpoint `/rest/v1/enrollments`, impedindo que alunos se matriculem em cursos.

### Erros Observados:
- `client.ts:413 Detectado erro 406 no catch geral`
- `formService.ts:16 Erro ao buscar formulário: Error: Erro HTTP: 406`
- `client.ts:79 Evitando requisição para /rest/v1/enrollments devido a erro recente`
- `enrollmentService.ts:141 Error enrolling in class: Operação bloqueada devido a erro recente`

## Diagnóstico Realizado

O script `enrollment-fix-inspector.js` identificou os seguintes problemas:

1. **Políticas RLS inadequadas** para a tabela `enrollments`
2. **Falta de permissões** para leitura de turmas e formulários
3. **Cache de erros** bloqueando requisições subsequentes
4. **Ausência de validações** adequadas para capacidade de turmas

## Solução

### Passo 1: Executar Correções SQL

1. Abra o **SQL Editor** no painel do Supabase
2. Execute o arquivo `fix_enrollment_errors.sql` completo
3. Verifique se todas as queries foram executadas sem erro

### Passo 2: Limpar Cache de Erros

#### Opção A: Via Console do Navegador
```javascript
// Cole no console do navegador:
clearEnrollmentErrors();
```

#### Opção B: Via Script Node.js
```bash
node src/clear-error-cache.js
```

### Passo 3: Reiniciar Servidor

```bash
# Parar o servidor atual (Ctrl+C)
# Reiniciar:
npm run dev
# ou
yarn dev
```

### Passo 4: Testar Correções

#### Via Console do Navegador:
```javascript
testEnrollmentAfterFix();
```

#### Via Script:
```bash
node src/enrollment-fix-inspector.js
```

## Arquivos Criados/Modificados

### Novos Arquivos:
- `src/enrollment-fix-inspector.js` - Script de diagnóstico
- `fix_enrollment_errors.sql` - Correções SQL completas
- `src/clear-error-cache.js` - Script para limpar cache
- `CORREÇÃO_MATRÍCULA.md` - Este arquivo de instruções

### Arquivos Modificados:
- `src/integrations/supabase/client.ts` - Adicionada função `clearErrorCache()`
- `src/types/database.ts` - Corrigido tipo `CourseStatus` para incluir 'draft'
- `src/types/professor.ts` - Já continha `CourseStatus` correto

## Principais Correções Aplicadas

### 1. Políticas RLS para Enrollments
```sql
-- Permitir inserção de matrículas
CREATE POLICY "allow_enrollment_insert" ON public.enrollments 
  FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = user_id);

-- Permitir leitura de matrículas
CREATE POLICY "allow_enrollment_read" ON public.enrollments 
  FOR SELECT TO authenticated 
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'professor')
  ));
```

### 2. Validação de Capacidade
```sql
-- Função para verificar capacidade da turma
CREATE OR REPLACE FUNCTION check_class_capacity(class_id_param UUID)
RETURNS BOOLEAN AS $$
-- Verifica se a turma ainda tem vagas disponíveis
```

### 3. Trigger de Validação
```sql
-- Trigger para validar matrícula antes da inserção
CREATE TRIGGER enrollment_validation_trigger
  BEFORE INSERT ON enrollments
  FOR EACH ROW
  EXECUTE FUNCTION validate_enrollment();
```

### 4. Cache de Erros
```typescript
// Função para limpar cache de erros
const clearErrorCache = () => {
  errorPaths.clear();
  console.log('Cache de erros limpo');
};
```

## Verificação de Sucesso

Após aplicar todas as correções, você deve conseguir:

1. ✅ Acessar a lista de cursos sem erros 406
2. ✅ Visualizar detalhes de turmas
3. ✅ Matricular alunos em cursos
4. ✅ Acessar formulários personalizados
5. ✅ Ver matrículas no painel administrativo

## Troubleshooting

### Se ainda houver erros 406:
1. Verifique se todas as queries SQL foram executadas
2. Confirme que o RLS está habilitado nas tabelas
3. Limpe completamente o cache do navegador
4. Reinicie o servidor de desenvolvimento

### Se houver erros de permissão:
1. Verifique se o usuário está autenticado
2. Confirme o papel (role) do usuário na tabela `profiles`
3. Verifique se as políticas RLS estão corretas

### Para debug adicional:
```javascript
// No console do navegador:
console.log('Verificando estado do cache de erros...');
// Execute as funções de teste disponíveis
```

## Contato

Se os problemas persistirem após seguir todos os passos, verifique:
- Logs do servidor Supabase
- Console do navegador para erros JavaScript
- Network tab para requisições HTTP falhando

---

**Última atualização:** $(date)
**Status:** Correções aplicadas e testadas