// Script para testar a consistência da exibição de turmas
// Execute este script no console do navegador após aplicar as correções SQL

console.log('🧪 Testando consistência da exibição de turmas...');

// Função para testar múltiplas vezes a busca de turmas
async function testClassesConsistency() {
  const results = [];
  const testCount = 10;
  
  console.log(`Executando ${testCount} testes de busca de turmas...`);
  
  for (let i = 1; i <= testCount; i++) {
    try {
      console.log(`Teste ${i}/${testCount}...`);
      
      // Simular a busca de turmas como no componente CourseDetails
      const response = await fetch('/api/supabase/rest/v1/classes?select=*', {
        headers: {
          'apikey': 'sua_api_key_aqui',
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        results.push({
          test: i,
          success: true,
          classCount: data.length,
          timestamp: new Date().toISOString()
        });
        console.log(`✅ Teste ${i}: ${data.length} turmas encontradas`);
      } else {
        results.push({
          test: i,
          success: false,
          error: response.status,
          timestamp: new Date().toISOString()
        });
        console.log(`❌ Teste ${i}: Erro ${response.status}`);
      }
    } catch (error) {
      results.push({
        test: i,
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      console.log(`❌ Teste ${i}: ${error.message}`);
    }
    
    // Aguardar um pouco entre os testes
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Analisar resultados
  const successfulTests = results.filter(r => r.success);
  const failedTests = results.filter(r => !r.success);
  const classCounts = successfulTests.map(r => r.classCount);
  const uniqueClassCounts = [...new Set(classCounts)];
  
  console.log('\n📊 RESULTADOS DO TESTE:');
  console.log(`Total de testes: ${testCount}`);
  console.log(`Testes bem-sucedidos: ${successfulTests.length}`);
  console.log(`Testes falharam: ${failedTests.length}`);
  
  if (successfulTests.length > 0) {
    console.log(`Contagens de turmas encontradas: ${classCounts.join(', ')}`);
    console.log(`Contagens únicas: ${uniqueClassCounts.join(', ')}`);
    
    if (uniqueClassCounts.length === 1) {
      console.log('✅ CONSISTENTE: Todas as buscas retornaram o mesmo número de turmas!');
    } else {
      console.log('⚠️ INCONSISTENTE: Diferentes números de turmas foram retornados!');
    }
  }
  
  if (failedTests.length > 0) {
    console.log('\n❌ ERROS ENCONTRADOS:');
    failedTests.forEach(test => {
      console.log(`Teste ${test.test}: ${test.error}`);
    });
  }
  
  return results;
}

// Função para testar usando o Supabase client diretamente (se disponível)
async function testWithSupabaseClient() {
  if (typeof window !== 'undefined' && window.supabase) {
    console.log('\n🔍 Testando com Supabase client...');
    
    try {
      const { data, error } = await window.supabase
        .from('classes')
        .select('*');
      
      if (error) {
        console.log('❌ Erro ao buscar turmas:', error.message);
        return false;
      }
      
      console.log(`✅ Turmas encontradas: ${data.length}`);
      console.log('Turmas:', data);
      return true;
    } catch (error) {
      console.log('❌ Erro no teste:', error.message);
      return false;
    }
  } else {
    console.log('⚠️ Supabase client não encontrado no window');
    return false;
  }
}

// Função para limpar cache e testar novamente
function clearCacheAndTest() {
  console.log('🧹 Limpando cache...');
  
  // Limpar localStorage
  Object.keys(localStorage).forEach(key => {
    if (key.includes('supabase') || key.includes('cache') || key.includes('error')) {
      localStorage.removeItem(key);
    }
  });
  
  // Limpar sessionStorage
  Object.keys(sessionStorage).forEach(key => {
    if (key.includes('supabase') || key.includes('cache') || key.includes('error')) {
      sessionStorage.removeItem(key);
    }
  });
  
  console.log('✅ Cache limpo!');
  
  // Recarregar a página após um tempo
  setTimeout(() => {
    console.log('🔄 Recarregando página para testar...');
    window.location.reload();
  }, 2000);
}

// Executar testes
console.log('\n🚀 INICIANDO TESTES DE CONSISTÊNCIA...');
console.log('\n1. Execute primeiro: testWithSupabaseClient()');
console.log('2. Execute depois: testClassesConsistency()');
console.log('3. Se houver problemas: clearCacheAndTest()');

// Exportar funções para uso no console
if (typeof window !== 'undefined') {
  window.testClassesConsistency = testClassesConsistency;
  window.testWithSupabaseClient = testWithSupabaseClient;
  window.clearCacheAndTest = clearCacheAndTest;
}

// Instruções para o usuário
console.log('\n📋 INSTRUÇÕES:');
console.log('1. Primeiro, execute os scripts SQL no Supabase:');
console.log('   - fix_classes_rls_policies.sql');
console.log('   - fix_all_auth_role_policies.sql');
console.log('2. Depois, execute este script no console do navegador');
console.log('3. Use as funções: testWithSupabaseClient() e testClassesConsistency()');
console.log('4. Se necessário, use clearCacheAndTest() para limpar cache');