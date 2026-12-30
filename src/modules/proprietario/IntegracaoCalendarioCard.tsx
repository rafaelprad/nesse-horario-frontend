import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { AgendaService, ProfissionalItem, ProprietarioConfig } from '../../services/AgendaService';
import { montarUrlFeedIcal } from '../../services/calendarLinks';

interface IntegracaoCalendarioCardProps {
  config: ProprietarioConfig;
  profissionais: ProfissionalItem[];
  onAtualizarConfigLocal: (novaConfig: ProprietarioConfig) => void;
  onAviso: (aviso: { tipo: 'success' | 'error' | 'info'; texto: string }) => void;
}

export const IntegracaoCalendarioCard: React.FC<IntegracaoCalendarioCardProps> = ({
  config,
  profissionais,
  onAtualizarConfigLocal,
  onAviso
}) => {
  const [salvando, setSalvando] = useState(false);
  const [abaGuia, setAbaGuia] = useState(0);
  const [profSelecionadoId, setProfSelecionadoId] = useState('');

  const ativo = Boolean(config.calendarioIcalAtivo);
  const incluirBloqueios = config.calendarioIcalIncluirBloqueios !== false;
  const token = config.calendarioIcalToken || '';

  const links = token ? montarUrlFeedIcal(token, profSelecionadoId || undefined) : null;

  const handleToggleAtivo = async (novoValor: boolean) => {
    setSalvando(true);
    try {
      const atualizado = await AgendaService.atualizarConfiguracao({
        calendarioIcalAtivo: novoValor
      });
      onAtualizarConfigLocal(atualizado);
      onAviso({
        tipo: 'success',
        texto: novoValor
          ? '✅ Sincronização com Google Agenda, Microsoft Teams e Outlook ativada! Use os botões ou copie o link abaixo.'
          : 'Sincronização externa de calendário desativada com segurança.'
      });
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar integração de calendário.' });
    } finally {
      setSalvando(false);
    }
  };

  const handleToggleBloqueios = async (novoValor: boolean) => {
    setSalvando(true);
    try {
      const atualizado = await AgendaService.atualizarConfiguracao({
        calendarioIcalIncluirBloqueios: novoValor
      });
      onAtualizarConfigLocal(atualizado);
      onAviso({
        tipo: 'success',
        texto: novoValor
          ? 'Horários bloqueados serão enviados para o calendário externo.'
          : 'Apenas agendamentos serão enviados (bloqueios ocultados no calendário externo).'
      });
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar opção de bloqueios.' });
    } finally {
      setSalvando(false);
    }
  };

  const handleRegenerarToken = async () => {
    setSalvando(true);
    try {
      const atualizado = await AgendaService.regenerarTokenCalendarioIcal();
      onAtualizarConfigLocal(atualizado);
      onAviso({
        tipo: 'info',
        texto: '🔄 Novo link secreto gerado! O link antigo foi revogado; atualize no Google Agenda ou Outlook/Teams.'
      });
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao gerar novo link de calendário.' });
    } finally {
      setSalvando(false);
    }
  };

  const copiarLink = () => {
    if (!links) return;
    navigator.clipboard.writeText(links.httpsUrl);
    onAviso({
      tipo: 'success',
      texto: '📋 Link da agenda copiado! Agora basta colar no Google Agenda, Outlook/Teams ou iPhone.'
    });
  };

  return (
    <Card sx={{ borderTop: '4px solid #0284C7' }}>
      <CardContent>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            gap={1}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <EventAvailableIcon color="primary" />
                <Typography variant="h6">
                  Integração com Google Agenda (Gmail), Microsoft Teams e Outlook
                </Typography>
                <Chip
                  size="small"
                  color={ativo ? 'success' : 'default'}
                  label={ativo ? 'Sincronização Ativa' : 'Desativada'}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Ative a opção abaixo para ver automaticamente seus agendamentos do <strong>Nesse Horário</strong>{' '}
                dentro do <strong>Google Agenda (Gmail)</strong>, <strong>Microsoft Teams / Outlook</strong> ou{' '}
                <strong>Apple Calendar (iPhone/Mac)</strong> — 100% gratuito e sem precisar instalar nada.
              </Typography>
            </Box>
          </Stack>

          {/* Chave principal por marcação */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: '1px solid #CBD5E1',
              bgcolor: ativo ? '#F0F9FF' : '#F8FAFC'
            }}
          >
            <FormControlLabel
              control={
                <Switch
                  checked={ativo}
                  disabled={salvando}
                  color="primary"
                  onChange={(e) => handleToggleAtivo(e.target.checked)}
                />
              }
              label={
                <Box>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Ativar sincronização automática da agenda (Google / Teams / Outlook / Apple)
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Gera um link privado exclusivo da sua agenda. Se você desmarcar depois, o acesso externo é bloqueado na hora.
                  </Typography>
                </Box>
              }
            />

            {ativo && (
              <Box sx={{ mt: 1, pl: { xs: 0, sm: 4 } }}>
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={incluirBloqueios}
                      disabled={salvando}
                      onChange={(e) => handleToggleBloqueios(e.target.checked)}
                    />
                  }
                  label={
                    <Typography variant="body2">
                      Incluir também meus horários bloqueados no calendário externo
                    </Typography>
                  }
                />
              </Box>
            )}
          </Box>

          {/* Área ativa: Seletor de profissional + Botões diretos + Link + Passo a passo */}
          {ativo && links && (
            <Stack spacing={2}>
              {profissionais.length > 1 && (
                <TextField
                  select
                  size="small"
                  label="Qual agenda deseja sincronizar?"
                  value={profSelecionadoId}
                  onChange={(e) => setProfSelecionadoId(e.target.value)}
                  helperText="Em contas PJ, cada profissional pode assinar apenas a sua própria agenda ou a agenda completa da empresa."
                >
                  <MenuItem value="">Toda a empresa (todos os profissionais)</MenuItem>
                  {profissionais.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      Somente agenda de: {p.nome} {p.especialidade ? `(${p.especialidade})` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              {/* Passo 1: Atalhos rápidos de 1 clique */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  1. Escolha onde deseja conectar (1 clique):
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    variant="contained"
                    size="small"
                    endIcon={<OpenInNewIcon />}
                    href={links.googleSubscribeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ bgcolor: '#1A73E8', '&:hover': { bgcolor: '#1557B0' } }}
                  >
                    📅 Conectar no Google Agenda (Gmail)
                  </Button>
                  <Button
                    variant="contained"
                    size="small"
                    endIcon={<OpenInNewIcon />}
                    href={links.outlookTeamsCorpSubscribeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ bgcolor: '#4F46E5', '&:hover': { bgcolor: '#4338CA' } }}
                  >
                    💼 Conectar no Microsoft Teams / Outlook 365
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    endIcon={<OpenInNewIcon />}
                    href={links.outlookPessoalSubscribeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    📧 Outlook Pessoal (Hotmail/Live)
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    href={links.webcalUrl}
                  >
                    🍎 iPhone / Mac (Apple)
                  </Button>
                </Stack>
              </Box>

              {/* Passo 2: Link para copiar caso faça manualmente */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  2. Ou copie seu link secreto da agenda (para colar manualmente):
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    value={links.httpsUrl}
                    InputProps={{ readOnly: true }}
                  />
                  <Button
                    variant="contained"
                    startIcon={<ContentCopyIcon />}
                    onClick={copiarLink}
                    sx={{ flexShrink: 0 }}
                  >
                    Copiar Link
                  </Button>
                  <Button
                    variant="outlined"
                    color="warning"
                    startIcon={<AutorenewIcon />}
                    disabled={salvando}
                    onClick={handleRegenerarToken}
                    sx={{ flexShrink: 0 }}
                  >
                    Novo Link
                  </Button>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  Mantenha este link privado (ele exibe seus agendamentos). Se compartilhar sem querer, clique em{' '}
                  <strong>Novo Link</strong> para revogar o anterior imediatamente.
                </Typography>
              </Box>

              <Divider />

              {/* Passo a passo visual por aplicativo */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  📖 Instruções passo a passo (super fácil):
                </Typography>
                <Tabs
                  value={abaGuia}
                  onChange={(_e, v) => setAbaGuia(v)}
                  variant="scrollable"
                  scrollButtons="auto"
                  sx={{ borderBottom: '1px solid #E2E8F0', mb: 1.5 }}
                >
                  <Tab label="Google Agenda (Gmail)" />
                  <Tab label="Microsoft Teams / Outlook" />
                  <Tab label="iPhone / Mac (Apple)" />
                </Tabs>

                {abaGuia === 0 && (
                  <Stack spacing={0.75} sx={{ bgcolor: '#F8FAFC', p: 2, borderRadius: 2 }}>
                    <Typography variant="body2">
                      <strong>Jeito rápido (no computador):</strong> clique no botão azul{' '}
                      <strong>&quot;Conectar no Google Agenda (Gmail)&quot;</strong> acima e depois confirme clicando em{' '}
                      <strong>&quot;Adicionar&quot;</strong>.
                    </Typography>
                    <Typography variant="body2">
                      <strong>Jeito manual (computador ou navegador do celular):</strong>
                    </Typography>
                    <Typography variant="body2" sx={{ pl: 1.5 }}>
                      1. Clique em <strong>Copiar Link</strong> acima.<br />
                      2. Abra <strong>calendar.google.com</strong> logado no seu Gmail.<br />
                      3. No menu lateral esquerdo, clique no sinal <strong>+</strong> ao lado de{' '}
                      <strong>&quot;Outras agendas&quot;</strong> → escolha <strong>&quot;Do URL&quot;</strong>.<br />
                      4. Cole o link copiado e clique em <strong>&quot;Adicionar agenda&quot;</strong>.<br />
                      5. Pronto! A agenda aparecerá automaticamente no Google Agenda do computador e no app do celular.
                    </Typography>
                  </Stack>
                )}

                {abaGuia === 1 && (
                  <Stack spacing={0.75} sx={{ bgcolor: '#F8FAFC', p: 2, borderRadius: 2 }}>
                    <Typography variant="body2">
                      <strong>Como funciona no Teams:</strong> o calendário do <strong>Microsoft Teams</strong> é o mesmo do{' '}
                      <strong>Outlook</strong> da sua conta Microsoft. Ao assinar no Outlook, seus horários aparecem automaticamente no Teams!
                    </Typography>
                    <Typography variant="body2" sx={{ pl: 1.5 }}>
                      1. Clique em <strong>&quot;Conectar no Microsoft Teams / Outlook 365&quot;</strong> (conta corporativa/escolar) ou{' '}
                      <strong>&quot;Outlook Pessoal&quot;</strong> (Hotmail/Outlook.com) acima.<br />
                      2. *(Ou manualmente)*: abra o Outlook → clique no ícone de <strong>Calendário</strong> →{' '}
                      <strong>&quot;Adicionar calendário&quot;</strong> → <strong>&quot;Assinar da Web&quot;</strong>.<br />
                      3. Cole o link copiado, dê o nome <strong>&quot;Nesse Horário&quot;</strong> e clique em{' '}
                      <strong>&quot;Importar&quot;</strong>.<br />
                      4. Em instantes, seus agendamentos (incluindo links de reunião online) aparecerão no Outlook e no Microsoft Teams.
                    </Typography>
                  </Stack>
                )}

                {abaGuia === 2 && (
                  <Stack spacing={0.75} sx={{ bgcolor: '#F8FAFC', p: 2, borderRadius: 2 }}>
                    <Typography variant="body2" sx={{ pl: 1.5 }}>
                      1. No iPhone, iPad ou Mac, toque no botão <strong>&quot;iPhone / Mac (Apple)&quot;</strong> acima e confirme{' '}
                      <strong>&quot;Assinar&quot;</strong>.<br />
                      2. *(Ou manualmente no iPhone)*: copie o link acima → abra <strong>Ajustes → Apps → Calendário → Contas → Adicionar Conta → Outra → Adicionar Calendário Assinado</strong>.<br />
                      3. Cole o link, toque em <strong>Seguinte</strong> e depois em <strong>Salvar</strong>.
                    </Typography>
                  </Stack>
                )}
              </Box>

              <Alert severity="info">
                <strong>Dica importante:</strong> Google Agenda e Outlook atualizam assinaturas de calendário automaticamente
                de tempos em tempos (geralmente entre 15 min e algumas horas). Se quiser lançar um agendamento específico
                <strong> na hora exata</strong>, abra o agendamento no painel e clique em{' '}
                <strong>Google Agenda</strong> ou <strong>Outlook / Teams</strong>.
              </Alert>
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};
