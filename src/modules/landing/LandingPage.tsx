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
import EventBusyIcon from '@mui/icons-material/EventBusy';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import BoltIcon from '@mui/icons-material/Bolt';
import { useNavigate } from 'react-router-dom';
import { PUBLIC_DOMAIN } from '../../config/apiConfig';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const recursos = [
    {
      icone: <ConfirmationNumberIcon color="primary" fontSize="large" />,
      titulo: 'Atendimento Individual ou por Pacotes',
      texto:
        'Controle sessões avulsas e pacotes (4, 8, 10 sessões) com baixa automática de créditos, barra de progresso e alerta de renovação.'
    },
    {
      icone: <WhatsAppIcon sx={{ color: '#16A34A' }} fontSize="large" />,
      titulo: 'WhatsApp Manual (0% Risco de Bloqueio)',
      texto:
        'Envie confirmações e lembretes com 1 clique pelo seu WhatsApp oficial sem bots ou APIs não-oficiais que banem seu número.'
    },
    {
      icone: <EventBusyIcon color="secondary" fontSize="large" />,
      titulo: 'Desmarcação Autônoma pelo Cliente',
      texto:
        'Cada lembrete inclui um link exclusivo para o cliente consultar ou desmarcar dentro da sua regra de antecedência — devolvendo o crédito ao pacote.'
    },
    {
      icone: <WifiOffIcon color="primary" fontSize="large" />,
      titulo: 'PWA Instalável, Offline e Sync Automático',
      texto:
        'Funciona no celular como aplicativo mesmo sem sinal de internet (quadras, clínicas, subsolo) e sincroniza automaticamente ao reconectar.'
    },
    {
      icone: <BusinessCenterIcon color="secondary" fontSize="large" />,
      titulo: 'Para Pessoa Física (CPF) e Jurídica (CNPJ)',
      texto:
        'De personal trainers, psicólogos e esteticistas autônomos a clínicas, estúdios e empresas com múltiplos serviços.'
    },
    {
      icone: <BoltIcon color="warning" fontSize="large" />,
      titulo: 'Preço Imbatível — Menos que 1 Falta',
      texto:
        'Planos a partir de R$ 19,90/mês (ou R$ 14,92/mês no anual) sem taxas ocultas por agendamento ou por mensagem.'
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
                label="7 Dias Grátis · PWA Offline-First · PF & PJ · WhatsApp Anti-Ban"
                sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', mb: 2, fontWeight: 600 }}
              />
              <Typography variant="h3" sx={{ fontWeight: 900, mb: 2, lineHeight: 1.15 }}>
                Sua agenda profissional, controle de pacotes e lembretes no WhatsApp.
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.92, fontWeight: 400, mb: 4 }}>
                Organize atendimentos individuais ou por pacote, permita que o cliente desmarque
                com facilidade e envie lembretes manuais sem risco de bloqueio — a partir de{' '}
                <strong>R$ 19,90/mês</strong>.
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
                  Ver Planos (PF e PJ)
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
                    {`🗓️ Olá, Marina! Lembrete do seu horário com Studio Movimento:\n📌 Serviço: Pilates Individual\n📅 Data: quinta-feira às 15:00\n🎟️ Pacote: Plano 10 Sessões (4/10 usadas · 6 restantes)\n\n🔗 Precisa consultar ou desmarcar?\nhttps://${PUBLIC_DOMAIN}/r/8f92c1...\n\n✨ Agendamento organizado com Nesse Horário — https://${PUBLIC_DOMAIN}`}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Benefícios */}
      <Container maxWidth="lg" sx={{ mt: 7 }}>
        <Typography variant="h4" textAlign="center" gutterBottom>
          Tudo que você precisa para parar de perder horários e controlar pacotes
        </Typography>
        <Typography variant="body1" color="text.secondary" textAlign="center" sx={{ mb: 5 }}>
          Feito para profissionais autônomos (PF) e empresas (PJ) que querem simplicidade e lucro.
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
            bgcolor: '#F0FDFA',
            border: '1px solid #99F6E4'
          }}
        >
          <Typography variant="h5" gutterBottom>
            Comece hoje mesmo por menos de R$ 0,50/dia no plano anual
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Pagamento seguro via Stripe (Cartão ou PIX). Cancele quando quiser, sem fidelidade.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/entrar?modo=cadastro')}
          >
            Criar Conta de Proprietário da Agenda
          </Button>
        </Card>
      </Container>
    </Box>
  );
};
