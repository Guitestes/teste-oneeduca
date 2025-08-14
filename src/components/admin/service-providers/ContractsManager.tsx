import { useState, useEffect } from 'react';
import { serviceProviderService } from '@/services/serviceProviderService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export const ContractsManager = ({ providerId }) => {
  const [contracts, setContracts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [evaluationScore, setEvaluationScore] = useState<number | undefined>(undefined);
  const [evaluationComments, setEvaluationComments] = useState<string>('');

  const fetchContracts = async () => {
    setIsLoading(true);
    const data = await serviceProviderService.getContractsForProvider(providerId);
    setContracts(data);
    setIsLoading(false);
  };

  useEffect(() => {
    if (providerId) {
      fetchContracts();
    }
  }, [providerId]);

  const handleEdit = (contract: any) => {
    setEditingContractId(contract.id);
    setEvaluationScore(contract.evaluation_score);
    setEvaluationComments(contract.evaluation_comments || '');
  };

  const handleCancel = () => {
    setEditingContractId(null);
  };

  const handleSaveEvaluation = async () => {
    if (!editingContractId) return;
    const success = await serviceProviderService.updateContractEvaluation(editingContractId, {
      evaluation_score: evaluationScore,
      evaluation_comments: evaluationComments,
    });
    if (success) {
      setEditingContractId(null);
      fetchContracts();
    }
  };

  if (isLoading) return <p>Loading contracts...</p>;

  return (
    <div className="mt-6">
      <h3 className="text-2xl font-bold tracking-tight mb-4">Contratos</h3>
      <div className="space-y-4">
        {contracts.map(contract => (
          <Card key={contract.id}>
            <CardHeader>
              <CardTitle>{contract.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">{contract.description}</p>
              {editingContractId === contract.id ? (
                <div className="p-4 border rounded-lg space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Nota de Avaliação (1-5)</Label>
                      <Select
                        value={String(evaluationScore || '')}
                        onValueChange={(val) => setEvaluationScore(Number(val))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma nota" />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label>Comentários da Avaliação</Label>
                    <Textarea
                      value={evaluationComments}
                      onChange={(e) => setEvaluationComments(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSaveEvaluation}>Salvar Avaliação</Button>
                    <Button variant="outline" onClick={handleCancel}>Cancelar</Button>
                  </div>
                </div>
              ) : (
                <div>
                  <p><strong>Avaliação:</strong> {contract.evaluation_score || 'N/A'}</p>
                  <p><strong>Comentários:</strong> {contract.evaluation_comments || 'N/A'}</p>
                  <Button variant="link" onClick={() => handleEdit(contract)}>Editar Avaliação</Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {contracts.length === 0 && <p>Nenhum contrato encontrado para este fornecedor.</p>}
      </div>
    </div>
  );
};

export default ContractsManager;
