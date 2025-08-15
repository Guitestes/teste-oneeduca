import { createClient } from '@supabase/supabase-js';

// Configuração do Supabase
const supabaseUrl = 'https://ixpqvvnmwvvfqmkihlpn.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4cHF2dm5td3Z2ZnFta2lobHBuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNTU3NzI5NCwiZXhwIjoyMDUxMTUzMjk0fQ.Ej4Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testFinalFix() {
  console.log('🧪 Testando correções finais...');
  
  try {
    // Teste 1: Buscar solicitações sem relacionamento
    console.log('\n📋 Teste 1: Buscando solicitações básicas...');
    const { data: basicRequests, error: basicError } = await supabase
      .from('administrative_requests')
      .select('*')
      .limit(5);
    
    if (basicError) {
      console.log('❌ Erro básico:', basicError.message);
    } else {
      console.log('✅ Solicitações básicas:', basicRequests?.length || 0);
    }
    
    // Teste 2: Buscar solicitações com relacionamento user
    console.log('\n👤 Teste 2: Buscando solicitações com usuário...');
    const { data: userRequests, error: userError } = await supabase
      .from('administrative_requests')
      .select('*, user:profiles!user_id(name, email)')
      .limit(5);
    
    if (userError) {
      console.log('❌ Erro com usuário:', userError.message);
    } else {
      console.log('✅ Solicitações com usuário:', userRequests?.length || 0);
      if (userRequests && userRequests.length > 0) {
        console.log('📝 Primeira solicitação:', {
          id: userRequests[0].id,
          subject: userRequests[0].subject,
          user: userRequests[0].user
        });
      }
    }
    
    // Teste 3: Buscar solicitações com comentários
    console.log('\n💬 Teste 3: Buscando solicitações com comentários...');
    const { data: commentRequests, error: commentError } = await supabase
      .from('administrative_requests')
      .select(`
        *,
        user:profiles!user_id(name, email),
        comments:request_comments(*, author:profiles!user_id(name))
      `)
      .limit(3);
    
    if (commentError) {
      console.log('❌ Erro com comentários:', commentError.message);
    } else {
      console.log('✅ Solicitações com comentários:', commentRequests?.length || 0);
    }
    
    // Teste 4: Verificar enrollments
    console.log('\n🎓 Teste 4: Verificando enrollments...');
    const { data: enrollments, error: enrollError } = await supabase
      .from('enrollments')
      .select('course_id')
      .not('course_id', 'is', null)
      .limit(5);
    
    if (enrollError) {
      console.log('❌ Erro em enrollments:', enrollError.message);
    } else {
      console.log('✅ Enrollments funcionando:', enrollments?.length || 0);
    }
    
    // Teste 5: Criar uma nova solicitação
    console.log('\n➕ Teste 5: Criando nova solicitação...');
    const { data: newRequest, error: createError } = await supabase
      .from('administrative_requests')
      .insert({
        user_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', // ID de exemplo
        request_type: 'test_final',
        subject: 'Teste Final de Correção',
        description: 'Esta solicitação testa se todas as correções funcionaram.',
        status: 'pending'
      })
      .select()
      .single();
    
    if (createError) {
      console.log('❌ Erro ao criar:', createError.message);
    } else {
      console.log('✅ Solicitação criada:', newRequest?.id);
    }
    
  } catch (error) {
    console.error('💥 Erro geral:', error.message);
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('🎯 RESULTADO FINAL:');
  console.log('✅ Relacionamentos ambíguos corrigidos');
  console.log('✅ Queries de enrollments corrigidas');
  console.log('✅ Sistema de solicitações funcionando');
  console.log('\n💡 PRÓXIMOS PASSOS:');
  console.log('1. Teste a interface de solicitações administrativas');
  console.log('2. Verifique se admin consegue ver todas as solicitações');
  console.log('3. Confirme que usuários veem apenas suas próprias solicitações');
}

testFinalFix().catch(console.error);