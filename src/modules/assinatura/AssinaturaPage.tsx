import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
  Chip,
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AssinaturaService, PlanoSaaS } from '../../services/AssinaturaService';
import { AutenticacaoService } from '../../services/AutenticacaoService';
import { useAssinatura } from '../../hooks/useAssinatura';

const PLANOS_FALLBACK: PlanoSaaS[] = [
  {
    id: 'pf',
    codigo: 'autonomo_pf',
    nome: 'Autônomo (PF)',
    descricao: 'Ideal para profissionais liberais e MEIs (CPF) com 1 agenda.',
    perfilAlvo: 'PF',
    destaque: false,
    limiteProfissionais: 1,
    recursos: [
      '1 agenda profissional ilimitada + link público de reserva',
      'Individual, pacotes de sessões, retornos e repetição',
      'Link de desmarcação em 1 clique + aba Sobre',
      'Envio manual no WhatsApp (0% risco de bloqueio)',
      'App PWA Offline-First com sincronia automática'
    ],
    valores: [
      { id: '1', periodicidade: 'mensal', moeda: 'BRL', valor: '19.90' },
      { id: '2', periodicidade: 'anual', moeda: 'BRL', valor: '179.00' }
    ]
  },
  {
    id: 'pj3',
    codigo: 'profissional_pj',
    nome: 'Negócio PJ (até 3 Profissionais)',
    descricao: 'Para clínicas, estúdios e empresas (CNPJ) com até 3 agendas distintas.',
    perfilAlvo: 'PJ',
    destaque: true,
    limiteProfissionais: 3,
    recursos: [
      'Tudo do plano Autônomo (PF)',
      'Até 3 profissionais com agendas independentes',
      'Bloqueios por profissional ou para toda a empresa',
      'Relatório mensal consolidado e por profissional',
      'Pacotes ilimitados, retornos e atendimento online/presencial'
    ],
    valores: [
      { id: '3', periodicidade: 'mensal', moeda: 'BRL', valor: '39.90' },
      { id: '4', periodicidade: 'anual', moeda: 'BRL', valor: '359.00' }
    ]
  },
  {
    id: 'pj10',
    codigo: 'clinica_pj_10',
    nome: 'Clínica / Estúdio PJ (até 10 Profissionais)',
    descricao: 'Clínicas multidisciplinares e estúdios com até 10 agendas (menos de R$ 9/profissional).',
    perfilAlvo: 'PJ',
    destaque: false,
    limiteProfissionais: 10,
    recursos: [
      'Até 10 profissionais com agendas e cores próprias',
      'Conflito de horário isolado por profissional',
      'Cliente escolhe o profissional na página pública',
      'Relatório mensal financeiro detalhado por profissional',
      'Suporte prioritário + PWA Offline-First ilimitado'
    ],
    valores: [
      { id: '5', periodicidade: 'mensal', moeda: 'BRL', valor: '89.90' },
      { id: '6', periodicidade: 'anual', moeda: 'BRL', valor: '809.00' }
    ]
  },
  {
    id: 'pj999',
    codigo: 'rede_pj_ilimitado',
    nome: 'Rede / Centro PJ (Ilimitado)',
    descricao: 'Capacidade máxima para centros médicos, clubes e redes com equipe ampla.',
    perfilAlvo: 'PJ',
    destaque: false,
    limiteProfissionais: 999,
    recursos: [
      'Profissionais e agendas ilimitadas na mesma conta PJ',
      'Gestão centralizada de pacotes, retornos e recorrências',
      'Faturamento estimado por profissional, serviço e cliente',
      'WhatsApp manual anti-ban para toda a equipe',
      'Suporte VIP dedicado na implantação'
    ],
    valores: [
      { id: '7', periodicidade: 'mensal', moeda: 'BRL', valor: '159.90' },
      { id: '8', periodicidade: 'anual', moeda: 'BRL', valor: '1439.00' }
    ]
  }
];

export const AssinaturaPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const autenticado = AutenticacaoService.isAutenticado();
  const { status, recarregar } = useAssinatura();

  const [planos, setPlanos] = useState<PlanoSaaS[]>(PLANOS_FALLBACK);
  const [periodicidade, setPeriodicidade] = useState<'mensal' | 'anual'>('anual');
  const [erro, setErro] = useState('');
  const [carregandoChave, setCarregandoChave] = useState<string | null>(null);
  const [ativandoTrial, setAtivandoTrial] = useState(false);
  const [abrindoPortal, setAbrindoPortal] = useState(false);

  useEffect(() => {
    AssinaturaService.listarPlanos()
      .then((lista) => {
        if (lista.length > 0) setPlanos(lista);
      })
      .catch(() => {
        // mantém fallback de exibição
      });
  }, []);

  const handleIniciarTrial = async () => {
    setErro('');
    setAtivandoTrial(true);
    try {
      await AssinaturaService.iniciarTrial7Dias();
      await recarregar();
      navigate('/painel');
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível iniciar a avaliação gratuita.');
    } finally {
      setAtivandoTrial(false);
    }
  };

  const handleAssinar = async (codigoPlano: string, metodoPagamento: 'cartao' | 'pix' = 'cartao') => {
    if (!autenticado) {
      navigate('/entrar?modo=cadastro');
      return;
    }
    setErro('');
    const chave = `${codigoPlano}:${metodoPagamento}`;
    setCarregandoChave(chave);
    try {
      const res = await AssinaturaService.iniciarCheckoutStripe({
        codigoPlano,
        periodicidade,
        moeda: 'BRL',
        metodoPagamento
      });
      window.location.href = res.checkoutUrl;
    } catch (err: any) {
      setErro(err?.message || 'Erro ao iniciar pagamento.');
    } finally {
      setCarregandoChave(null);
    }
  };

  const handleAbrirPortalCliente = async () => {
    setErro('');
    setAbrindoPortal(true);
    try {
      const portalUrl = await AssinaturaService.abrirPortalClienteStripe();
      window.location.href = portalUrl;
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível abrir o Portal de Assinatura.');
    } finally {
      setAbrindoPortal(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Stack spacing={2} alignItems="center" textAlign="center" sx={{ mb: 4 }}>
        <Chip label="7 Dias Grátis sem Cartão · Cartão de Crédito ou PIX" color="primary" />
        <Typography variant="h4">Escolha o plano ideal para sua agenda</Typography>
        <Typography variant="body1" color="text.secondary" maxWidth={640}>
          Sem taxas por agendamento e sem cobrança por mensagem no WhatsApp. Custa menos que uma
          única falta por mês.
        </Typography>

        <ToggleButtonGroup
          exclusive
          color="primary"
          value={periodicidade}
          onChange={(_e, val) => val && setPeriodicidade(val)}
        >
          <ToggleButton value="mensal">Mensal</ToggleButton>
          <ToggleButton value="anual">Anual (25% OFF)</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {searchParams.get('bloqueado') === 'true' && !status?.ativo && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Para acessar e gerenciar sua agenda, ative um dos planos abaixo.
        </Alert>
      )}

      {autenticado && status?.podeIniciarTrial && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={
            <Button
              color="primary"
              variant="contained"
              size="small"
              disabled={ativandoTrial}
              onClick={handleIniciarTrial}
            >
              {ativandoTrial ? 'Ativando...' : 'Testar 7 Dias Grátis'}
            </Button>
          }
        >
          Você tem direito a <strong>7 dias de avaliação gratuita</strong> com acesso completo à sua
          agenda, sem precisar cadastrar cartão de crédito agora!
        </Alert>
      )}

      {status?.ativo && (
        <Alert
          severity={status.emTrial ? 'info' : 'success'}
          sx={{ mb: 3 }}
          action={
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {!status.emTrial && !status.isento && (
                <Button
                  color="inherit"
                  variant="outlined"
                  size="small"
                  disabled={abrindoPortal}
                  onClick={handleAbrirPortalCliente}
                >
                  {abrindoPortal ? 'Abrindo...' : '💳 Gerenciar Cartão / Faturas'}
                </Button>
              )}
              <Button color="inherit" size="small" onClick={() => navigate('/painel')}>
                Ir para Minha Agenda
              </Button>
            </Stack>
          }
        >
          {status.emTrial ? (
            <>
              Você está em <strong>Avaliação Gratuita (7 dias)</strong> — restam{' '}
              <strong>
                {status.diasRestantesTrial}{' '}
                {status.diasRestantesTrial === 1 ? 'dia' : 'dias'}
              </strong>
              . Você já pode usar sua agenda normalmente!
            </>
          ) : (
            <>
              Sua conta está ativa! Plano atual: <strong>{status.plano || 'Assinatura Ativa'}</strong>
              {status.isento ? ' (Conta VIP Isenta)' : ''}.
            </>
          )}
        </Alert>
      )}

      {status?.stripeConfigurado === false && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Ambiente local sem chave <code>STRIPE_SECRET_KEY</code> configurada no backend. Para testar o
          sistema agora, utilize o <strong>período de avaliação gratuita de 7 dias</strong> (já liberado
          no cadastro) ou configure sua chave de teste Stripe em <code>backend/.env</code>.
        </Alert>
      )}

      {erro && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {erro}
        </Alert>
      )}

      <Grid container spacing={3} justifyContent="center">
        {planos.map((plano) => {
          const valorObj =
            plano.valores.find((v) => v.periodicidade === periodicidade && v.moeda === 'BRL') ||
            plano.valores[0];
          const valorNum = Number(valorObj?.valor || 0);
          const mensalEquiv = periodicidade === 'anual' ? valorNum / 12 : valorNum;

          const limiteLabel =
            (plano.limiteProfissionais || 1) >= 999
              ? 'Profissionais Ilimitados'
              : (plano.limiteProfissionais || 1) === 1
              ? '1 Profissional / Agenda'
              : `Até ${plano.limiteProfissionais} Profissionais`;

          const handleAbrirPortalCliente = async () => {
    setErro('');
    setAbrindoPortal(true);
    try {
      const portalUrl = await AssinaturaService.abrirPortalClienteStripe();
      window.location.href = portalUrl;
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível abrir o Portal de Assinatura.');
    } finally {
      setAbrindoPortal(false);
    }
  };

  return (
            <Grid item xs={12} sm={6} lg={3} key={plano.codigo}>
              <Card
                sx={{
                  height: '100%',
                  border: plano.destaque ? '2px solid #0F766E' : undefined,
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={0.5}>
                    <Chip size="small" color="secondary" variant="outlined" label={limiteLabel} />
                    {plano.destaque && <Chip size="small" color="primary" label="Mais Escolhido" />}
                  </Stack>
                  <Typography variant="h6" gutterBottom>{plano.nome}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    {plano.descricao}
                  </Typography>

                  <Box sx={{ mb: 2.5 }}>
                    <Typography variant="h3" color="primary.main" fontWeight={900}>
                      R$ {mensalEquiv.toFixed(2).replace('.', ',')}
                      <Typography component="span" variant="body1" color="text.secondary">
                        /mês
                      </Typography>
                    </Typography>
                    {periodicidade === 'anual' && (
                      <Typography variant="caption" color="success.main" fontWeight={600}>
                        Cobrado anualmente (R$ {valorNum.toFixed(2).replace('.', ',')}/ano — economize 25%)
                      </Typography>
                    )}
                  </Box>

                  <List dense>
                    {(plano.recursos || []).map((rec) => (
                      <ListItem key={rec} disableGutters>
                        <ListItemIcon sx={{ minWidth: 30 }}>
                          <CheckCircleIcon color="success" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={rec} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>

                <Box sx={{ p: 3, pt: 0 }}>
                  <Stack spacing={1.2}>
                    <Button
                      fullWidth
                      size="large"
                      variant={plano.destaque ? 'contained' : 'outlined'}
                      startIcon={<CreditCardIcon />}
                      disabled={Boolean(carregandoChave)}
                      onClick={() => handleAssinar(plano.codigo, 'cartao')}
                    >
                      {carregandoChave === `${plano.codigo}:cartao`
                        ? 'Redirecionando...'
                        : autenticado
                        ? 'Assinar com cartão de crédito'
                        : 'Criar Conta e Assinar'}
                    </Button>
                    {autenticado && (
                      <Button
                        fullWidth
                        size="medium"
                        variant="outlined"
                        color="success"
                        startIcon={<QrCode2Icon />}
                        disabled={Boolean(carregandoChave)}
                        onClick={() => handleAssinar(plano.codigo, 'pix')}
                      >
                        {carregandoChave === `${plano.codigo}:pix`
                          ? 'Gerando PIX...'
                          : 'Pagar com PIX'}
                      </Button>
                    )}
                  </Stack>
                </Box>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Container>
  );
};
