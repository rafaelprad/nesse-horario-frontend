import React from 'react';
import { Container, Card, CardContent, Typography, Stack, Divider, Button, Box, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { PUBLIC_DOMAIN } from '../../config/apiConfig';

export const TermosUsoPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
            <Chip color="primary" size="small" label="Termos de Uso · Versão 1.0" />
            <Button size="small" variant="outlined" onClick={() => navigate(-1)}>
              ← Voltar
            </Button>
          </Stack>

          <Typography variant="h4" fontWeight={800} gutterBottom>
            Termos de Uso
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Última atualização: Dezembro de 2026 · Plataforma <strong>Nesse Horário</strong> ({PUBLIC_DOMAIN})
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Stack spacing={3}>
            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                1. Objeto e Aceitação
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Estes Termos regem o acesso e o uso da plataforma SaaS <strong>Nesse Horário</strong>, destinada à
                gestão de agendamentos com hora marcada, controle de pacotes de sessões, retornos, lista de espera,
                integração de calendário (<code>.ics</code>) e envio assistido ou oficial de lembretes via WhatsApp para
                profissionais autônomos (PF) e empresas/clínicas (PJ). Ao criar sua conta, você declara ter lido e
                concordado com estes Termos e com a nossa Política de Privacidade.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                2. Período de Avaliação Gratuita (7 Dias), Planos e Pagamento
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • Novos cadastros recebem <strong>7 (sete) dias de avaliação gratuita</strong> sem exigência de cartão
                de crédito.<br />• Após o período de avaliação, o uso contínuo requer assinatura de um dos planos
                vigentes (Autônomo PF ou planos PJ multi-profissionais), cobrados via <strong>Stripe</strong> por Cartão
                de Crédito ou PIX.<br />• <strong>Cancelamento justo e transparente:</strong> você pode cancelar sua
                assinatura a qualquer momento diretamente na aba <em>Assinatura</em> do aplicativo (ao fim do ciclo pago
                ou imediatamente), sem multas ou fidelidade oculta.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                3. Responsabilidades do Proprietário da Agenda (LGPD e Uso Adequado)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • O Proprietário da Agenda é o <strong>Controlador</strong> dos dados de seus clientes/pacientes
                inseridos na plataforma e compromete-se a coletá-los e utilizá-los para finalidades legítimas de
                atendimento e agendamento, respeitando a LGPD (Lei nº 13.709/2018) e as políticas do WhatsApp.<br />• É
                proibido utilizar a plataforma para disparo de spam, conteúdos ilícitos ou tentativa de violação de
                segurança.<br />• O Proprietário é responsável pela guarda de sua senha e pela exatidão das informações
                exibidas em sua página pública de agendamento.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                4. Disponibilidade, Modo Offline (PWA) e Limitação de Responsabilidade
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Empregamos infraestrutura em nuvem de alta disponibilidade e arquitetura Offline-First (PWA) para que sua
                agenda continue acessível mesmo em oscilações de internet, sincronizando alterações assim que a conexão
                retornar. O Nesse Horário não se responsabiliza por indisponibilidades de serviços de terceiros (como
                operadoras de telefonia, WhatsApp, Google ou Stripe) nem por faltas ou compromissos comerciais firmados
                entre o profissional e seus clientes finais.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                5. Encerramento, Portabilidade e Foro
              </Typography>
              <Typography variant="body2" color="text.secondary">
                A qualquer momento você pode exportar integralmente seus dados em JSON ou excluir sua conta de forma
                definitiva no painel de Configurações (seção Privacidade &amp; LGPD). Estes Termos são regidos pelas
                leis da República Federativa do Brasil, ficando eleito o foro do domicílio do usuário ou o da comarca da
                sede da plataforma, conforme aplicável pelo Código de Defesa do Consumidor.
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 3 }} />
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <Button variant="outlined" onClick={() => navigate('/privacidade')}>
              Ler Política de Privacidade (LGPD)
            </Button>
            <Button variant="contained" onClick={() => navigate('/')}>
              Ir para a Página Inicial
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
};
