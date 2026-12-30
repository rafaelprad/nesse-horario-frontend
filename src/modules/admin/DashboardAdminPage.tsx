import React, { useCallback, useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Stack,
  Alert,
  Box,
  TextField,
  Button
} from '@mui/material';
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
    stripeWebhookConfigurado?: boolean;
    turnstileConfigurado: boolean;
    emailConfigurado: boolean;
    emailProvider?: string;
    whatsappOficialConfigurado?: boolean;
    adminSenhaPadraoEmRisco?: boolean;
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
  const [aviso, setAviso] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null);

  const [emailTeste, setEmailTeste] = useState('');
  const [testandoEmail, setTestandoEmail] = useState(false);

  const [novaSenhaAdmin, setNovaSenhaAdmin] = useState('');
  const [alterandoSenha, setAlterandoSenha] = useState(false);

  const carregar = useCallback(() => {
    apiFetch<AdminMetricas>('/api/admin/metricas')
      .then((res) => setDados(res))
      .catch((err: any) => setErro(err?.message || 'Erro ao carregar governança SaaS.'));
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleTestarEmail = async () => {
    setAviso(null);
    setTestandoEmail(true);
    try {
      const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/admin/testar-email', {
        method: 'POST',
        body: JSON.stringify({ email: emailTeste || undefined })
      });
      setAviso({ tipo: 'success', texto: res.mensagem });
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao testar envio de e-mail.' });
    } finally {
      setTestandoEmail(false);
    }
  };

  const handleAlterarSenhaAdmin = async () => {
    if (novaSenhaAdmin.length < 8) {
      setAviso({ tipo: 'error', texto: 'Informe uma nova senha forte com pelo menos 8 caracteres.' });
      return;
    }
    setAviso(null);
    setAlterandoSenha(true);
    try {
      const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/admin/alterar-senha', {
        method: 'POST',
        body: JSON.stringify({ novaSenha: novaSenhaAdmin })
      });
      setNovaSenhaAdmin('');
      setAviso({ tipo: 'success', texto: res.mensagem });
      carregar();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao alterar senha do administrador.' });
    } finally {
      setAlterandoSenha(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Governança SaaS — Nesse Horário
      </Typography>

      {erro && <Alert severity="error" sx={{ mb: 3 }}>{erro}</Alert>}
      {aviso && (
        <Alert severity={aviso.tipo} sx={{ mb: 3 }} onClose={() => setAviso(null)}>
          {aviso.texto}
        </Alert>
      )}

      {dados && (
        <>
          {dados.saudeServicos.adminSenhaPadraoEmRisco && (
            <Alert severity="error" sx={{ mb: 3 }}>
              <strong>Atenção de Segurança (Produção):</strong> a conta padrão{' '}
              <code>admin@nessehorario.com.br</code> ainda está usando a senha inicial da seed. Altere abaixo agora mesmo.
            </Alert>
          )}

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
              <Typography variant="h6" gutterBottom>Saúde dos Serviços em Produção</Typography>
              <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                <Chip
                  color={dados.saudeServicos.database === 'online' ? 'success' : 'error'}
                  label={`Banco de Dados: ${dados.saudeServicos.database}`}
                />
                <Chip
                  color={dados.saudeServicos.stripeConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.stripeConfigurado ? 'Stripe API: Ativo' : 'Stripe API: Pendente'}
                />
                <Chip
                  color={dados.saudeServicos.stripeWebhookConfigurado ? 'success' : 'warning'}
                  label={
                    dados.saudeServicos.stripeWebhookConfigurado
                      ? 'Stripe Webhook: Ativo'
                      : 'Stripe Webhook: Pendente'
                  }
                />
                <Chip
                  color={dados.saudeServicos.turnstileConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.turnstileConfigurado ? 'Turnstile: Ativo' : 'Turnstile: Local'}
                />
                <Chip
                  color={dados.saudeServicos.emailConfigurado ? 'success' : 'warning'}
                  label={`E-mail: ${dados.saudeServicos.emailProvider || (dados.saudeServicos.emailConfigurado ? 'Ativo' : 'Log Local')}`}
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

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    📧 Teste Rápido de E-mail (SPF/DKIM / Resend / SMTP)
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Dispara 1 e-mail transacional real pelo servidor de produção para validar recuperação de senha.
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <TextField
                      size="small"
                      label="E-mail de destino (ou vazio para o seu)"
                      fullWidth
                      value={emailTeste}
                      onChange={(e) => setEmailTeste(e.target.value)}
                    />
                    <Button
                      variant="contained"
                      disabled={testandoEmail}
                      onClick={handleTestarEmail}
                      sx={{ flexShrink: 0 }}
                    >
                      {testandoEmail ? 'Enviando...' : 'Testar Envio'}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    🔐 Alterar Senha do Administrador
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Rotacione a senha da sua conta administradora diretamente com hash bcrypt seguro.
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <TextField
                      size="small"
                      type="password"
                      label="Nova senha forte (mín. 8 caracteres)"
                      fullWidth
                      value={novaSenhaAdmin}
                      onChange={(e) => setNovaSenhaAdmin(e.target.value)}
                    />
                    <Button
                      variant="contained"
                      color="warning"
                      disabled={alterandoSenha || novaSenhaAdmin.length < 8}
                      onClick={handleAlterarSenhaAdmin}
                      sx={{ flexShrink: 0 }}
                    >
                      {alterandoSenha ? 'Salvando...' : 'Atualizar Senha'}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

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
