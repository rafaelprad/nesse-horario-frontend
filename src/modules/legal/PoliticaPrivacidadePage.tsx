import React, { useState } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Stack,
  Divider,
  Button,
  Box,
  Chip,
  TextField,
  MenuItem,
  Alert
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { apiFetch, PUBLIC_DOMAIN } from '../../config/apiConfig';
import { TurnstileWidget } from '../../components/TurnstileWidget';

export const PoliticaPrivacidadePage: React.FC = () => {
  const navigate = useNavigate();
  const [nomeSolicitante, setNomeSolicitante] = useState('');
  const [contatoRetorno, setContatoRetorno] = useState('');
  const [tipoSolicitacao, setTipoSolicitacao] = useState('acesso_dados');
  const [mensagem, setMensagem] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [erroDpo, setErroDpo] = useState('');
  const [sucessoDpo, setSucessoDpo] = useState('');

  const handleEnviarSolicitacaoDpo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroDpo('');
    setSucessoDpo('');
    setEnviando(true);
    try {
      const res = await apiFetch<{ sucesso: boolean; protocolo: string; mensagem: string }>(
        '/api/publico/lgpd/solicitacao',
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({
            nomeSolicitante,
            contatoRetorno,
            tipoSolicitacao,
            mensagem,
            turnstileToken
          })
        }
      );
      setSucessoDpo(res.mensagem);
      setNomeSolicitante('');
      setContatoRetorno('');
      setMensagem('');
      setTurnstileResetKey((k) => k + 1);
    } catch (err: any) {
      setErroDpo(err?.message || 'Não foi possível enviar sua solicitação.');
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
            <Chip color="primary" size="small" label="LGPD — Lei nº 13.709/2018 · Versão 1.0" />
            <Button size="small" variant="outlined" onClick={() => navigate(-1)}>
              ← Voltar
            </Button>
          </Stack>

          <Typography variant="h4" fontWeight={800} gutterBottom>
            Política de Privacidade
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Última atualização: Dezembro de 2026 · Plataforma <strong>Nesse Horário</strong> ({PUBLIC_DOMAIN})
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Stack spacing={3}>
            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                1. Compromisso com a LGPD e Papéis no Tratamento (Art. 5º)
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                O <strong>Nesse Horário</strong> trata dados pessoais em estrita conformidade com a Lei Geral de
                Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <strong>Como Controlador:</strong> tratamos os dados cadastrais, de acesso e faturamento dos{' '}
                <em>Proprietários de Agenda</em> (profissionais autônomos PF e empresas/clínicas PJ) que criam conta na
                plataforma.<br />• <strong>Como Operador:</strong> para os dados de clientes/pacientes inseridos nas
                agendas ou enviados pelas páginas públicas de agendamento (<code>/agendar/...</code>), o profissional ou
                clínica titular da agenda atua como <strong>Controlador</strong>, e o Nesse Horário atua como{' '}
                <strong>Operador</strong>, processando os dados estritamente para viabilizar agendamentos, controle de
                pacotes, lista de espera e lembretes.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                2. Quais Dados Pessoais Coletamos
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <strong>Proprietários da Agenda (PF/PJ):</strong> nome completo, e-mail, senha (armazenada
                exclusivamente em hash criptográfico <code>bcrypt</code>), telefone/WhatsApp, CPF ou CNPJ (opcional),
                nome do negócio, horários de atendimento, serviços e histórico de assinatura.<br />•{' '}
                <strong>Clientes / Pacientes Agendados:</strong> nome, telefone/WhatsApp, e-mail (opcional), nome do
                responsável legal (opcional, para atendimento de crianças ou dependentes, observado o Art. 14 da LGPD) e
                informações de data/horário do atendimento.<br />• <strong>Métricas Técnicas Anônimas:</strong> para
                melhoria de desempenho e medição de campanhas, registramos páginas visitadas e parâmetros UTM associados
                apenas a identificadores criptografados (<code>SHA-256</code>), sem armazenar endereço IP em texto puro e
                sem utilizar cookies de anúncios de terceiros.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                3. Finalidades e Bases Legais (Art. 7º da LGPD)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <strong>Execução de contrato (Art. 7º, V):</strong> criar e manter sua agenda online, sincronizar no
                modo offline (PWA), controlar pacotes/retornos, confirmar/desmarcar reservas e processar assinaturas.<br />
                • <strong>Cumprimento de obrigação legal/regulatória (Art. 7º, II):</strong> emissão de registros fiscais,
                prevenção a fraudes e guarda de comprovantes de consentimento.<br />•{' '}
                <strong>Consentimento (Art. 7º, I):</strong> aceite no cadastro, opção de medição analítica e integração
                voluntária com calendários externos (<code>.ics</code>) ou WhatsApp.<br />•{' '}
                <strong>Legítimo interesse (Art. 7º, IX):</strong> segurança da aplicação, proteção anti-bot (Cloudflare
                Turnstile) e melhoria contínua de estabilidade.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                4. Armazenamento Local (PWA Offline) e Cookies
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Não utilizamos cookies de rastreamento publicitário de terceiros. Utilizamos armazenamento local do
                navegador (<code>localStorage</code> e <code>IndexedDB</code>) para: (a) manter sua sessão autenticada e
                suas agendas disponíveis mesmo sem internet (PWA Offline-First); e (b) registrar sua preferência de
                privacidade. Você pode escolher <strong>&quot;Apenas Essenciais&quot;</strong> no aviso de privacidade a
                qualquer momento para desativar a medição anônima de acessos.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                5. Compartilhamento e Suboperadores de Infraestrutura
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Jamais vendemos ou alugamos dados pessoais. Compartilhamos apenas o estritamente necessário com provedores
                de infraestrutura em nuvem com alto padrão de segurança: <strong>Amazon Web Services (AWS)</strong>{' '}
                (API), <strong>Neon PostgreSQL</strong> (banco de dados criptografado), <strong>Vercel</strong>{' '}
                (hospedagem web), <strong>Cloudflare</strong> (DNS, proteção DDoS e Turnstile anti-bot),{' '}
                <strong>Stripe</strong> (processamento seguro de pagamentos via Cartão/PIX — não armazenamos dados de
                cartão em nossos servidores), provedor de e-mail transacional e <strong>Meta WhatsApp Cloud API</strong>{' '}
                (somente quando habilitado pelo proprietário).
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                6. Segurança da Informação e Retenção
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Adotamos criptografia em trânsito (HTTPS/TLS), senhas com hash <code>bcrypt</code>, isolamento lógico
                rigoroso por tenant (<code>id_proprietario</code>), proteção contra força bruta (rate limit) e exposição
                mínima de dados em links públicos de confirmação (apenas o primeiro nome do cliente). Mantemos os dados
                enquanto a conta estiver ativa ou pelo prazo legal aplicável.
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                7. Seus Direitos como Titular (Art. 18 da LGPD) e Canal do Encarregado (DPO)
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Você pode exercer a qualquer momento seus direitos de confirmação, acesso, correção, portabilidade e
                eliminação diretamente no painel do proprietário (aba <strong>Serviços &amp; Config → Privacidade &amp; LGPD</strong>):
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                • <strong>Exportação imediata (Portabilidade — Art. 18, V):</strong> baixe todos os seus dados em
                formato JSON estruturado em 1 clique.<br />•{' '}
                <strong>Exclusão definitiva da conta (Eliminação — Art. 18, VI):</strong> solicite a remoção definitiva
                da sua conta, agenda e dados vinculados (com cancelamento automático de assinatura recorrente no Stripe).
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Encarregado pelo Tratamento de Dados Pessoais (DPO — Art. 41):</strong><br />
                Utilize o <strong>Canal Oficial de Solicitações LGPD</strong> abaixo para registrar qualquer pedido com
                geração imediata de número de protocolo e atendimento direto pelo responsável pela plataforma. Para
                solicitações de clientes/pacientes sobre dados cadastrados em uma agenda específica, você também pode
                acionar diretamente o profissional ou clínica responsável (Controlador).
              </Typography>
            </Box>

            <Box
              id="canal-dpo"
              sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2.5, bgcolor: '#F8FAFC', border: '1px solid #CBD5E1' }}
            >
              <Typography variant="h6" fontWeight={700} gutterBottom>
                📩 Canal Oficial do Encarregado de Dados (DPO / LGPD)
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Envie solicitações de acesso, correção, eliminação ou dúvidas sobre seus dados pessoais. Você receberá
                um protocolo imediato e retornaremos pelo WhatsApp ou e-mail informado.
              </Typography>

              {erroDpo && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {erroDpo}
                </Alert>
              )}
              {sucessoDpo && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {sucessoDpo}
                </Alert>
              )}

              <Stack component="form" spacing={2} onSubmit={handleEnviarSolicitacaoDpo}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Seu nome completo"
                    required
                    fullWidth
                    size="small"
                    value={nomeSolicitante}
                    onChange={(e) => setNomeSolicitante(e.target.value)}
                  />
                  <TextField
                    label="WhatsApp ou e-mail para retorno"
                    required
                    fullWidth
                    size="small"
                    placeholder="Ex.: (11) 99999-8888 ou seu@email.com"
                    value={contatoRetorno}
                    onChange={(e) => setContatoRetorno(e.target.value)}
                  />
                </Stack>
                <TextField
                  select
                  label="Tipo de solicitação (Art. 18 LGPD)"
                  fullWidth
                  size="small"
                  value={tipoSolicitacao}
                  onChange={(e) => setTipoSolicitacao(e.target.value)}
                >
                  <MenuItem value="acesso_dados">Confirmação e Acesso aos Dados</MenuItem>
                  <MenuItem value="correcao">Correção de Dados Incompletos ou Inexatos</MenuItem>
                  <MenuItem value="eliminacao">Eliminação / Anonimização de Dados</MenuItem>
                  <MenuItem value="revogacao_consentimento">Revogação de Consentimento</MenuItem>
                  <MenuItem value="duvida_geral">Dúvida Geral sobre Privacidade / LGPD</MenuItem>
                </TextField>
                <TextField
                  label="Descreva sua solicitação"
                  required
                  fullWidth
                  multiline
                  minRows={3}
                  placeholder="Informe o máximo de detalhes (ex.: agenda/profissional envolvido ou e-mail da conta) para agilizar o atendimento."
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                />
                <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />
                <Box>
                  <Button type="submit" variant="contained" disabled={enviando}>
                    {enviando ? 'Registrando protocolo...' : 'Enviar Solicitação ao DPO'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </Stack>

          <Divider sx={{ my: 3 }} />
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <Button variant="outlined" onClick={() => navigate('/termos')}>
              Ler Termos de Uso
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
