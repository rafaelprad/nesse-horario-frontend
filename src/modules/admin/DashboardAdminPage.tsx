import React, { useEffect, useState } from 'react';
import { Container, Typography, Grid, Card, CardContent, Chip, Stack, Alert, Box } from '@mui/material';
import { apiFetch } from '../../config/apiConfig';

interface AdminMetricas {
  metricas: {
    totalUsuarios: number;
    proprietariosPF: number;
    proprietariosPJ: number;
    totalProprietarios: number;
    assinaturasAtivas: number;
    mrrEstimadoBrl: number;
    totalAgendamentos: number;
  };
  saudeServicos: {
    database: string;
    stripeConfigurado: boolean;
    turnstileConfigurado: boolean;
    emailConfigurado: boolean;
    whatsappOficialConfigurado?: boolean;
  };
  proprietariosRecentes: Array<{
    id: string;
    nomeNegocio: string;
    tipoPessoa: 'PF' | 'PJ';
    slugPublico: string;
    categoria: string | null;
    createdAt: string;
  }>;
}

export const DashboardAdminPage: React.FC = () => {
  const [dados, setDados] = useState<AdminMetricas | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    apiFetch<AdminMetricas>('/api/admin/metricas')
      .then((res) => setDados(res))
      .catch((err: any) => setErro(err?.message || 'Erro ao carregar governança SaaS.'));
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Governança SaaS — Nesse Horário
      </Typography>

      {erro && <Alert severity="error" sx={{ mb: 3 }}>{erro}</Alert>}

      {dados && (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">MRR Estimado (BRL)</Typography>
                  <Typography variant="h4" color="success.main">
                    R$ {dados.metricas.mrrEstimadoBrl.toFixed(2).replace('.', ',')}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Assinaturas Ativas</Typography>
                  <Typography variant="h4" color="primary">{dados.metricas.assinaturasAtivas}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Proprietários PF / PJ</Typography>
                  <Typography variant="h5" fontWeight={800}>
                    {dados.metricas.proprietariosPF} PF · {dados.metricas.proprietariosPJ} PJ
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Total Agendamentos</Typography>
                  <Typography variant="h4">{dados.metricas.totalAgendamentos}</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Saúde dos Serviços</Typography>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Chip
                  color={dados.saudeServicos.database === 'online' ? 'success' : 'error'}
                  label={`Banco de Dados: ${dados.saudeServicos.database}`}
                />
                <Chip
                  color={dados.saudeServicos.stripeConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.stripeConfigurado ? 'Stripe: Ativo' : 'Stripe: Pendente'}
                />
                <Chip
                  color={dados.saudeServicos.turnstileConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.turnstileConfigurado ? 'Turnstile: Ativo' : 'Turnstile: Local'}
                />
                <Chip
                  color={dados.saudeServicos.emailConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.emailConfigurado ? 'E-mail: Ativo' : 'E-mail: Log Local'}
                />
                <Chip
                  color={dados.saudeServicos.whatsappOficialConfigurado ? 'success' : 'default'}
                  label={
                    dados.saudeServicos.whatsappOficialConfigurado
                      ? 'WhatsApp Oficial Meta: Ativo'
                      : 'WhatsApp: Modo Manual (R$ 0)'
                  }
                />
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Agendas Recentes</Typography>
              <Stack spacing={1}>
                {dados.proprietariosRecentes.map((p) => (
                  <Box
                    key={p.id}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Box>
                      <Typography fontWeight={700}>{p.nomeNegocio}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        /agendar/{p.slugPublico} · {p.categoria || 'Geral'}
                      </Typography>
                    </Box>
                    <Chip size="small" label={p.tipoPessoa} color={p.tipoPessoa === 'PJ' ? 'primary' : 'default'} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}
    </Container>
  );
};
