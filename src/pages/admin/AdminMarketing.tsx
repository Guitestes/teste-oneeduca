
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Mail, 
  TrendingUp, 
  Target, 
  BarChart3, 
  PlusCircle,
  UserPlus,
  MessageSquare,
  Calendar,
  DollarSign
} from 'lucide-react';

const AdminMarketing: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Gestão de Marketing</h1>
          <p className="text-muted-foreground">
            CRM, campanhas de email e análise de performance
          </p>
        </div>
        <div className="flex gap-2">
          <Button>
            <PlusCircle className="h-4 w-4 mr-2" />
            Nova Campanha
          </Button>
          <Button variant="outline">
            <UserPlus className="h-4 w-4 mr-2" />
            Novo Lead
          </Button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,234</div>
            <p className="text-xs text-muted-foreground">
              +12% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23.5%</div>
            <p className="text-xs text-muted-foreground">
              +2.3% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campanhas Ativas</CardTitle>
            <Mail className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              3 campanhas agendadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROI Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">340%</div>
            <p className="text-xs text-muted-foreground">
              +15% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs do Módulo */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="leads">Leads/CRM</TabsTrigger>
          <TabsTrigger value="campaigns">Campanhas</TabsTrigger>
          <TabsTrigger value="email">Email Marketing</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="settings">Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pipeline de Vendas */}
            <Card>
              <CardHeader>
                <CardTitle>Pipeline de Vendas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Novos Leads</span>
                    <Badge variant="secondary">342</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Contactados</span>
                    <Badge variant="secondary">156</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Qualificados</span>
                    <Badge variant="secondary">89</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Convertidos</span>
                    <Badge variant="default">23</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Campanhas Recentes */}
            <Card>
              <CardHeader>
                <CardTitle>Campanhas Recentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">Newsletter Janeiro</p>
                      <p className="text-sm text-muted-foreground">Email • Enviada</p>
                    </div>
                    <Badge variant="default">98% entrega</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">Google Ads - Curso React</p>
                      <p className="text-sm text-muted-foreground">PPC • Ativa</p>
                    </div>
                    <Badge variant="secondary">45 leads</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">Facebook - Webinar</p>
                      <p className="text-sm text-muted-foreground">Social • Agendada</p>
                    </div>
                    <Badge variant="outline">Em breve</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Gráfico de Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Performance das Campanhas - Últimos 30 dias</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                <BarChart3 className="h-8 w-8 mr-2" />
                Gráfico de performance será implementado aqui
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leads" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Leads (CRM)</CardTitle>
              <p className="text-sm text-muted-foreground">
                Gerencie seus leads e acompanhe o pipeline de vendas
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <Users className="h-8 w-8 mr-2" />
                Componente de CRM será implementado aqui
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Campanhas de Marketing</CardTitle>
              <p className="text-sm text-muted-foreground">
                Gerencie campanhas multicanal para captação de alunos
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <TrendingUp className="h-8 w-8 mr-2" />
                Gerenciador de campanhas será implementado aqui
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Email Marketing</CardTitle>
              <p className="text-sm text-muted-foreground">
                Crie newsletters, templates e campanhas de email
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <Mail className="h-8 w-8 mr-2" />
                Sistema de email marketing será implementado aqui
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Analytics e Relatórios</CardTitle>
              <p className="text-sm text-muted-foreground">
                Analise performance de campanhas e ROI
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <BarChart3 className="h-8 w-8 mr-2" />
                Dashboard de analytics será implementado aqui
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Marketing</CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure integrações e parâmetros do sistema
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Integrações de Email</h4>
                    <p className="text-sm text-muted-foreground">
                      Configure provedores de email como SendGrid, Mailchimp
                    </p>
                    <Button variant="outline" size="sm">Configurar</Button>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Analytics</h4>
                    <p className="text-sm text-muted-foreground">
                      Conecte Google Analytics, Facebook Pixel
                    </p>
                    <Button variant="outline" size="sm">Configurar</Button>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Automações</h4>
                    <p className="text-sm text-muted-foreground">
                      Configure fluxos automáticos de nutrição
                    </p>
                    <Button variant="outline" size="sm">Configurar</Button>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">LGPD</h4>
                    <p className="text-sm text-muted-foreground">
                      Configurações de consentimento e privacidade
                    </p>
                    <Button variant="outline" size="sm">Configurar</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminMarketing;
