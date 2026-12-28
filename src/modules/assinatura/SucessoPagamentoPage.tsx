import React, { useEffect, useState, useCallback } from 'react';
import { Container, Card, CardContent, Typography, CircularProgress, Button, Alert, Stack } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AssinaturaService } from '../../services/AssinaturaService';

export const SucessoPagamentoPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('session_id') || '';

  const [carregando, setCarregando] = useState(true);
  const [confirmado, setConfirmado] = useState(false);
  const [aguardandoPix, setAguardandoPix] = useState(false);
  const [erro, setErro] = useState('');

  const verificar = useCallback(() => {
    if (!sessionId) {
      setCarregando(false);
      setErro('Sessão de pagamento não encontrada.');
      return;
    }

    setCarregando(true);
    setErro('');
    AssinaturaService.verificarSessaoStripe(sessionId)
      .then((res) => {
        setConfirmado(Boolean(res.pago));
        setAguardandoPix(Boolean(res.aguardandoPix));
      })
      .catch((err: any) => {
        setErro(err?.message || 'Não foi possível validar o pagamento.');
      })
      .finally(() => setCarregando(false));
  }, [sessionId]);

  useEffect(() => {
    verificar();
  }, [verificar]);

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          {carregando ? (
            <Stack alignItems="center" spacing={2}>
              <CircularProgress />
              <Typography>Confirmando seu pagamento...</Typography>
            </Stack>
          ) : confirmado ? (
            <Stack alignItems="center" spacing={2}>
              <CheckCircleOutlineIcon color="success" sx={{ fontSize: 64 }} />
              <Typography variant="h5">Assinatura Ativada com Sucesso!</Typography>
              <Typography color="text.secondary">
                Sua agenda profissional no Nesse Horário já está pronta para uso online e offline.
              </Typography>
              <Button variant="contained" size="large" onClick={() => navigate('/painel')}>
                Acessar Minha Agenda
              </Button>
            </Stack>
          ) : aguardandoPix ? (
            <Stack spacing={2}>
              <Alert severity="info">
                <strong>Aguardando compensação do PIX:</strong> assim que o pagamento do QR Code PIX
                for confirmado (geralmente em poucos segundos), sua assinatura será liberada automaticamente.
              </Alert>
              <Button variant="contained" onClick={verificar}>
                Verificar Confirmação Agora
              </Button>
              <Button variant="outlined" onClick={() => navigate('/assinatura')}>
                Voltar para Planos
              </Button>
            </Stack>
          ) : (
            <Stack spacing={2}>
              <Alert severity="warning">
                {erro || 'Pagamento ainda em processamento. Assim que confirmado sua conta será liberada.'}
              </Alert>
              <Button variant="contained" onClick={verificar}>
                Tentar Verificar Novamente
              </Button>
              <Button variant="outlined" onClick={() => navigate('/assinatura')}>
                Voltar para Planos
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};
