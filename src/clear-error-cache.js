// Script para limpar cache de erros e testar correções
// Este script deve ser executado no console do navegador

// Função para limpar cache de erros
function clearErrors() {
  try {
    console.log('🧹 Limpando cache de erros...');
    
    // Limpar localStorage e sessionStorage relacionados a erros
    const keysToRemove = [];
    
    // Verificar localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.includes('error') || key.includes('cache') || key.includes('throttle') || key.includes('supabase'))) {
        keysToRemove.push(key);
      }
    }
    
    // Remover chaves relacionadas a erros
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    
    console.log(`🧹 Removidas ${keysToRemove.length} entradas de cache local`);
    
    // Tentar limpar o cache de erros do cliente Supabase se disponível
    if (typeof window !== 'undefined' && window.clearErrorCache) {
      window.clearErrorCache();
      console.log('✅ Cache de erros do Supabase limpo!');
    }
    
    console.log('✅ Limpeza de cache concluída!');
    console.log('🔄 Recomendado: Recarregue a página para aplicar as mudanças');
    
  } catch (error) {
    console.error('❌ Erro ao limpar cache:', error);
  }
}

// Função para testar se as correções funcionaram
function testEnrollmentAfterFix() {
  console.log('🧪 Para testar o fluxo de matrícula após correções:');
  console.log('\n📝 Passos para verificar se as correções funcionaram:');
  console.log('1. Execute o arquivo fix_enrollment_errors.sql no Supabase');
  console.log('2. Reinicie o servidor de desenvolvimento');
  console.log('3. Limpe o cache do navegador (Ctrl+Shift+R)');
  console.log('4. Tente fazer uma matrícula novamente');
  console.log('\n🔍 Se ainda houver erros 406:');
  console.log('- Verifique se as políticas RLS foram aplicadas corretamente');
  console.log('- Confirme se o usuário tem permissões adequadas');
  console.log('- Execute clearErrors() no console do navegador');
}

// Executar limpeza e teste
if (typeof window !== 'undefined') {
  // Browser environment
  window.clearEnrollmentErrors = clearErrors;
  window.testEnrollmentAfterFix = testEnrollmentAfterFix;
  
  console.log('🔧 Funções disponíveis no console:');
  console.log('- clearEnrollmentErrors(): Limpar cache de erros');
  console.log('- testEnrollmentAfterFix(): Testar correções');
  
} else {
  // Node.js environment
  console.log('🔧 Script de limpeza de cache de erros');
  console.log('\n📋 Instruções:');
  console.log('1. Execute o arquivo fix_enrollment_errors.sql no Supabase');
  console.log('2. Abra o console do navegador (F12)');
  console.log('3. Cole e execute: clearEnrollmentErrors()');
  console.log('4. Recarregue a página');
  console.log('5. Teste o fluxo de matrícula');
  
  testEnrollmentAfterFix();
}

// Para compatibilidade com CommonJS
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { clearErrors, testEnrollmentAfterFix };
}