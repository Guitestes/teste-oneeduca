// Script de teste para verificar se a criação de solicitações está funcionando
// Execute este script no console do navegador após fazer login como aluno

// Função para testar criação de solicitação
async function testRequestCreation() {
  try {
    console.log('Testando criação de solicitação...');
    
    // Importar o serviço (assumindo que está disponível globalmente)
    const { createRequest } = window.requestService || {};
    
    if (!createRequest) {
      console.error('Serviço de solicitações não encontrado');
      return;
    }
    
    // Dados de teste
    const testRequestData = {
      request_type: 'Teste',
      subject: 'Solicitação de teste',
      description: 'Esta é uma solicitação de teste para verificar se o sistema está funcionando corretamente.'
    };
    
    // Tentar criar a solicitação
    const result = await createRequest(testRequestData);
    
    console.log('Solicitação criada com sucesso:', result);
    return result;
    
  } catch (error) {
    console.error('Erro ao criar solicitação:', error);
    throw error;
  }
}

// Função para testar busca de solicitações do usuário
async function testGetUserRequests() {
  try {
    console.log('Testando busca de solicitações do usuário...');
    
    // Obter usuário atual
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.error('Usuário não autenticado');
      return;
    }
    
    // Buscar solicitações do usuário
    const { data, error } = await supabase
      .from('administrative_requests')
      .select('*')
      .eq('user_id', user.id);
    
    if (error) {
      console.error('Erro ao buscar solicitações:', error);
      throw error;
    }
    
    console.log('Solicitações do usuário:', data);
    return data;
    
  } catch (error) {
    console.error('Erro ao buscar solicitações:', error);
    throw error;
  }
}

// Função para testar se admin pode ver todas as solicitações
async function testAdminGetAllRequests() {
  try {
    console.log('Testando busca de todas as solicitações (admin)...');
    
    // Buscar todas as solicitações
    const { data, error } = await supabase
      .from('administrative_requests')
      .select('*, user:profiles!user_id(name, email)');
    
    if (error) {
      console.error('Erro ao buscar todas as solicitações:', error);
      throw error;
    }
    
    console.log('Todas as solicitações:', data);
    return data;
    
  } catch (error) {
    console.error('Erro ao buscar todas as solicitações:', error);
    throw error;
  }
}

// Executar testes
console.log('Scripts de teste carregados. Execute as funções:');
console.log('- testRequestCreation() - para testar criação');
console.log('- testGetUserRequests() - para testar busca do usuário');
console.log('- testAdminGetAllRequests() - para testar busca admin');

// Exportar funções para uso global
if (typeof window !== 'undefined') {
  window.testRequestCreation = testRequestCreation;
  window.testGetUserRequests = testGetUserRequests;
  window.testAdminGetAllRequests = testAdminGetAllRequests;
}