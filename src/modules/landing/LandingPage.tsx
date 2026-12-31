import React from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Stack,
  Chip
} from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import GroupsIcon from '@mui/icons-material/Groups';
import BoltIcon from '@mui/icons-material/Bolt';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import VideocamIcon from '@mui/icons-material/Videocam';
import ShareIcon from '@mui/icons-material/Share';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import { PUBLIC_DOMAIN } from '../../config/apiConfig';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const recursos = [
    {
      icone: <ZoomInIcon color="primary" fontSize="large" />,
      titulo: 'Calendário Mobile com Zoom & 15/30/60 min',
      texto:
        'Visualização vertical da semana no celular, Zoom no Dia (100% a 200%), horários quebrados (09:30, 10:15), início/fim livres, bloqueios e reagendamento em 1 clique.'
    },
    {
      icone: <WhatsAppIcon sx={{ color: '#16A34A' }} fontSize="large" />,
      titulo: 'WhatsApp Híbrido + Confirmação em 1 Toque',
      texto:
        'Envie lembretes grátis (0% risco de ban) ou pela API Oficial da Meta. Seu cliente confirma presença ou desmarca pelo link curto com o nome da sua agenda.'
    },
    {
      icone: <EventAvailableIcon color="primary" fontSize="large" />,
      titulo: 'Google Agenda (Gmail), Microsoft Teams & Apple',
      texto:
        'Ative em 1 clique nas configurações para sincronizar sua agenda com Google Calendar, Microsoft Teams / Outlook e iPhone — inclusive botões para o cliente salvar a consulta.'
    },
    {
      icone: <ConfirmationNumberIcon color="secondary" fontSize="large" />,
      titulo: 'Individual, Pacotes, Retorno R$ 0 & Recorrência',
      texto:
        'Baixa e estorno automático de pacotes, modalidade Retorno sem inflar o faturamento, agendamentos repetidos (ex.: Ter e Qui) e Relatório Mensal CSV/PDF.'
    },
    {
      icone: <NotificationsActiveIcon color="warning" fontSize="large" />,
      titulo: 'Lista de Espera Inteligente (Recupere Cancelamentos)',
      texto:
        'Quando alguém desmarca, o sistema aponta automaticamente quem está na fila naquele dia/horário para você oferecer a vaga em 1 clique no WhatsApp.'
    },
    {
      icone: <GroupsIcon color="secondary" fontSize="large" />,
      titulo: 'PF (Autônomo) até Clínicas PJ Multi-Profissionais',
      texto:
        'Gerencie 1, 3, 10 ou infinitas agendas independentes na mesma empresa, com cores próprias, mini página "Sobre" e horários de funcionamento Seg–Dom.'
    },
    {
      icone: <VideocamIcon color="primary" fontSize="large" />,
      titulo: 'Atendimento Presencial & Online (Meet, Teams, Zoom)',
      texto:
        'Detecta automaticamente Google Meet, Microsoft Teams, Zoom ou WhatsApp Vídeo e entrega o botão da sala direto no lembrete e na confirmação.'
    },
    {
      icone: <WifiOffIcon color="primary" fontSize="large" />,
      titulo: 'App PWA Instalável, Offline e Sync Automático',
      texto:
        'Funciona no celular como aplicativo mesmo sem sinal de internet (quadras, consultórios, subsolo) e sincroniza automaticamente ao reconectar.'
    },
    {
      icone: <BoltIcon color="warning" fontSize="large" />,
      titulo: 'A partir de R$ 19,90/mês · Cartão ou PIX',
      texto:
        'Teste 7 dias grátis sem cartão. Sem taxas por agendamento e sem cobrança por mensagem manual. Custa menos que 1 falta no mês!'
    }
  ];

  return (
    <Box sx={{ bgcolor: 'background.default', pb: 8 }}>
      {/* Hero */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 55%, #0284C7 100%)',
          color: '#FFFFFF',
          py: { xs: 7, md: 10 },
          px: 2
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label="7 Dias Grátis sem Cartão · Agenda Pública Opcional · Cartão ou PIX · PF & PJ"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', mb: 2, fontWeight: 600 }}
              />
              <Typography variant="h3" sx={{ fontWeight: 900, mb: 2, lineHeight: 1.15 }}>
                Sua agenda profissional no controle — com agenda pública opcional 24h.
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.92, fontWeight: 400, mb: 4 }}>
                Gerencie atendimentos, pacotes, retornos, lista de espera, Google Agenda / Microsoft
                Teams e lembretes no WhatsApp — e, <strong>quando você quiser</strong>, ative sua
                agenda pública compartilhável para que o cliente já registre o horário sozinho
                enquanto você trabalha. A partir de <strong>R$ 19,90/mês</strong> (ou R$ 14,92/mês
                no anual).
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button
                  variant="contained"
                  size="large"
                  sx={{ bgcolor: '#FFFFFF', color: '#0F766E', '&:hover': { bgcolor: '#F0FDFA' } }}
                  onClick={() => navigate('/entrar?modo=cadastro')}
                >
                  Testar 7 Dias Grátis (Sem Cartão)
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  sx={{ borderColor: '#FFFFFF', color: '#FFFFFF' }}
                  onClick={() => navigate('/assinatura')}
                >
                  Ver Planos (Cartão e PIX)
                </Button>
              </Stack>
            </Grid>

            <Grid item xs={12} md={5}>
              <Card sx={{ bgcolor: '#FFFFFF', color: 'text.primary', p: 1 }}>
                <CardContent>
                  <Typography variant="subtitle2" color="primary" fontWeight={700} gutterBottom>
                    EXEMPLO DE LEMBRETE NO WHATSAPP
                  </Typography>
                  <Box
                    sx={{
                      bgcolor: '#DCFCE7',
                      p: 2,
                      borderRadius: 2,
                      fontSize: 13.5,
                      lineHeight: 1.55,
                      whiteSpace: 'pre-line',
                      color: '#14532D'
                    }}
                  >
                    {`🗓️ Olá, Marina! Lembrete do seu horário com Studio Movimento:\n📌 Serviço: Pilates Individual\n📅 Data: quinta-feira às 09:30\n🎟️ Pacote: Plano 10 Sessões (4/10 usadas · 6 restantes)\n\n🔗 Confirme sua presença, salve na agenda ou desmarque:\nhttps://${PUBLIC_DOMAIN}/confirmacao/studio-movimento/k9x4m2p7\n\n✨ Agendamento organizado com Nesse Horário — https://${PUBLIC_DOMAIN}`}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Destaque: Agenda Pública Compartilhável */}
      <Container maxWidth="lg" sx={{ mt: 6 }}>
        <Card
          sx={{
            borderRadius: 3,
            border: '1px solid #99F6E4',
            background: 'linear-gradient(135deg, #F0FDFA 0%, #FFFFFF 55%, #F0F9FF 100%)',
            boxShadow: '0 10px 30px rgba(15, 118, 110, 0.08)',
            overflow: 'hidden'
          }}
        >
          <CardContent sx={{ p: { xs: 3, md: 5 } }}>
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={7}>
                <Chip
                  icon={<ShareIcon />}
                  label="AGENDA PÚBLICA COMPARTILHÁVEL · 100% OPCIONAL"
                  color="primary"
                  variant="outlined"
                  sx={{ fontWeight: 700, mb: 2, bgcolor: '#FFFFFF' }}
                />
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5, lineHeight: 1.2 }}>
                  Agenda privada ou compartilhada: você decide quando ativar
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2.5 }}>
                  Prefere manter a agenda fechada e marcar cada atendimento manualmente? Sem
                  problema — você usa o Nesse Horário no modo privado. E,{' '}
                  <strong>quando sentir segurança ou necessidade</strong>, pode ativar sua agenda
                  pública em 1 clique e compartilhar o link no Instagram ou WhatsApp: enquanto você
                  trabalha, o próprio cliente escolhe uma vaga livre e já deixa o horário registrado
                  para você.
                </Typography>

                <Stack spacing={1.25} sx={{ mb: 3 }}>
                  <Stack direction="row" spacing={1.2} alignItems="flex-start">
                    <CheckCircleOutlineIcon color="primary" fontSize="small" sx={{ mt: 0.3 }} />
                    <Typography variant="body2" color="text.primary">
                      <strong>Você liga e desliga quando quiser:</strong> um botão simples nas
                      configurações alterna entre <em>agenda 100% privada</em> e{' '}
                      <em>link público compartilhável</em>.
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1.2} alignItems="flex-start">
                    <CheckCircleOutlineIcon color="primary" fontSize="small" sx={{ mt: 0.3 }} />
                    <Typography variant="body2" color="text.primary">
                      <strong>Privacidade total e zero choque de horários:</strong> o cliente vê
                      apenas horários livres (nunca nomes ou dados de outros clientes), respeitando
                      sua duração, bloqueios e profissionais — com Lista de Espera se o dia lotar.
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1.2} alignItems="flex-start">
                    <CheckCircleOutlineIcon color="primary" fontSize="small" sx={{ mt: 0.3 }} />
                    <Typography variant="body2" color="text.primary">
                      <strong>Praticidade sem baixar app:</strong> quando ativada, basta colocar o
                      link na bio do Instagram ou no WhatsApp para o cliente agendar em segundos,
                      no modo presencial ou online.
                    </Typography>
                  </Stack>
                </Stack>

                <Button
                  variant="contained"
                  size="large"
                  color="primary"
                  onClick={() => navigate('/entrar?modo=cadastro')}
                >
                  Testar 7 Dias Grátis (No Seu Ritmo)
                </Button>
              </Grid>

              <Grid item xs={12} md={5}>
                <Card
                  variant="outlined"
                  sx={{
                    bgcolor: '#FFFFFF',
                    borderRadius: 2.5,
                    borderColor: '#CBD5E1',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)'
                  }}
                >
                  <Box
                    sx={{
                      bgcolor: '#F8FAFC',
                      px: 2,
                      py: 1.25,
                      borderBottom: '1px solid #E2E8F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: 'monospace',
                        color: '#0F766E',
                        fontWeight: 700,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      🔒 {PUBLIC_DOMAIN}/agendar/studio-movimento
                    </Typography>
                    <Chip label="Opcional · Liga/Desliga" size="small" color="success" sx={{ fontWeight: 700 }} />
                  </Box>

                  <CardContent sx={{ p: 2.5 }}>
                    <Typography variant="subtitle1" fontWeight={800} gutterBottom>
                      Studio Movimento — Escolha seu horário
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                      Serviço: <strong>Pilates Individual (50 min)</strong> · Presencial ou Online
                    </Typography>

                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
                      {['09:00', '10:00', '14:30', '16:00', '17:30'].map((hora) => {
                        const selecionado = hora === '10:00';
                        return (
                          <Chip
                            key={hora}
                            icon={<AccessTimeIcon fontSize="small" />}
                            label={selecionado ? `${hora} ✓` : hora}
                            color={selecionado ? 'primary' : 'default'}
                            variant={selecionado ? 'filled' : 'outlined'}
                            sx={{ fontWeight: 700 }}
                          />
                        );
                      })}
                    </Stack>

                    <Box
                      sx={{
                        bgcolor: '#ECFDF5',
                        border: '1px solid #A7F3D0',
                        borderRadius: 2,
                        p: 1.5
                      }}
                    >
                      <Typography variant="caption" sx={{ color: '#065F46', fontWeight: 700, display: 'block' }}>
                        ⚡ Novo agendamento registrado automaticamente!
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#047857' }}>
                        Marina reservou quinta às 10:00 enquanto você estava em atendimento — sua
                        agenda já foi atualizada em tempo real.
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Container>

      {/* Benefícios */}
      <Container maxWidth="lg" sx={{ mt: 7 }}>
        <Typography variant="h4" textAlign="center" gutterBottom>
          Tudo que você precisa para lotar sua agenda e parar de perder horários
        </Typography>
        <Typography variant="body1" color="text.secondary" textAlign="center" sx={{ mb: 5 }}>
          Do profissional autônomo (CPF) a clínicas e estúdios multi-profissionais (CNPJ) — simples no celular e completo na gestão.
        </Typography>

        <Grid container spacing={3}>
          {recursos.map((item) => (
            <Grid item xs={12} sm={6} md={4} key={item.titulo}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ mb: 1.5 }}>{item.icone}</Box>
                  <Typography variant="h6" gutterBottom>
                    {item.titulo}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.texto}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* CTA Final */}
        <Card
          sx={{
            mt: 7,
            p: { xs: 3, md: 5 },
            textAlign: 'center',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            color: '#FFFFFF'
          }}
        >
          <Typography variant="h4" gutterBottom>
            Comece em 2 minutos e teste 7 dias grátis sem cartão
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.85, mb: 3, maxWidth: 640, mx: 'auto' }}>
            Cadastre seus serviços, valor padrão e horários Seg–Dom, sincronize com Google Agenda ou
            Teams e escolha se prefere manter sua agenda privada ou compartilhar o link público para
            seus clientes reservarem sozinhos enquanto você trabalha.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
            <Button
              variant="contained"
              size="large"
              color="primary"
              onClick={() => navigate('/entrar?modo=cadastro')}
            >
              Criar Minha Agenda Grátis (7 Dias)
            </Button>
            <Button
              variant="outlined"
              size="large"
              sx={{ borderColor: 'rgba(255,255,255,0.5)', color: '#FFFFFF' }}
              onClick={() => navigate('/assinatura')}
            >
              Comparar Planos PF e PJ
            </Button>
          </Stack>
        </Card>
        {/* Rodapé Institucional + Conformidade LGPD */}
        <Box
          component="footer"
          sx={{
            mt: 6,
            pt: 3,
            borderTop: '1px solid #E2E8F0',
            textAlign: 'center'
          }}
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            justifyContent="center"
            alignItems="center"
            sx={{ mb: 1 }}
          >
            <Button size="small" color="inherit" onClick={() => navigate('/privacidade')}>
              🔒 Política de Privacidade (LGPD)
            </Button>
            <Button size="small" color="inherit" onClick={() => navigate('/termos')}>
              📄 Termos de Uso
            </Button>
            <Button size="small" color="inherit" onClick={() => navigate('/privacidade#canal-dpo')}>
              📩 Canal Oficial DPO / LGPD
            </Button>
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block">
            © {new Date().getFullYear()} Nesse Horário · Dados protegidos em conformidade com a LGPD (Lei nº 13.709/2018).
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};
