import React, { useState } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  TextField,
  Button,
  Stack,
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  Box,
  CircularProgress,
  FormControlLabel,
  Checkbox,
  Link as MuiLink
} from '@mui/material';
import { useNavigate, useSearchParams, Link as RouterLink } from 'react-router-dom';
import { AutenticacaoService } from '../../services/AutenticacaoService';
import { TurnstileWidget } from '../../components/TurnstileWidget';

export const AutenticarPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const modoInicial = searchParams.get('modo') === 'cadastro' ? 1 : 0;

  const [aba, setAba] = useState<number>(modoInicial);
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');
  const [carregando, setCarregando] = useState<boolean>(false);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileResetKey, setTurnstileResetKey] = useState<number>(0);

  // Login
  const [emailLogin, setEmailLogin] = useState('');
  const [senhaLogin, setSenhaLogin] = useState('');

  // Cadastro (EXCLUSIVAMENTE Proprietário PF ou PJ - nunca exibe administrador)
  const [tipoPessoa, setTipoPessoa] = useState<'PF' | 'PJ'>('PF');
  const [nome, setNome] = useState('');
  const [nomeNegocio, setNomeNegocio] = useState('');
  const [documento, setDocumento] = useState('');
  const [categoria, setCategoria] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [emailCadastro, setEmailCadastro] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');
  const [aceiteLgpd, setAceiteLgpd] = useState<boolean>(false);

  // Recuperação
  const [emailRecuperacao, setEmailRecuperacao] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const user = await AutenticacaoService.login({
        email: emailLogin,
        senha: senhaLogin,
        turnstileToken
      });
      if (user.perfil === 'administrador') {
        navigate('/admin');
      } else {
        navigate('/painel');
      }
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível entrar.');
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setCarregando(false);
    }
  };

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!aceiteLgpd) {
      setErro('Para criar sua conta, marque que leu e concorda com os Termos de Uso e a Política de Privacidade (LGPD).');
      return;
    }
    setCarregando(true);
    try {
      await AutenticacaoService.cadastrar({
        nome,
        email: emailCadastro,
        senha: senhaCadastro,
        telefone: whatsapp,
        tipoPessoa,
        documento,
        nomeNegocio: nomeNegocio || nome,
        categoria: categoria || 'Atendimento com Hora Marcada',
        whatsapp,
        turnstileToken,
        aceiteLgpd: true
      });
      // Com avaliação gratuita de 7 dias ativa automaticamente, vai direto para a agenda
      navigate('/painel');
    } catch (err: any) {
      setErro(err?.message || 'Erro ao criar conta.');
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setCarregando(false);
    }
  };

  const handleRecuperar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setSucesso('');
    setCarregando(true);
    try {
      const msg = await AutenticacaoService.recuperarSenha(emailRecuperacao, turnstileToken);
      setSucesso(msg);
    } catch (err: any) {
      setErro(err?.message || 'Erro ao enviar instruções.');
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Typography variant="h5" gutterBottom textAlign="center">
            Nesse Horário
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mb: 2 }}>
            Acesse sua agenda ou crie sua conta de Proprietário (Pessoa Física ou Jurídica)
          </Typography>

          <Tabs
            value={aba}
            onChange={(_e, v) => {
              setAba(v);
              setErro('');
              setSucesso('');
            }}
            centered
            sx={{ mb: 3 }}
          >
            <Tab label="Entrar" />
            <Tab label="Criar Conta" />
            <Tab label="Recuperar Senha" />
          </Tabs>

          {erro && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {erro}
            </Alert>
          )}
          {sucesso && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {sucesso}
            </Alert>
          )}

          {aba === 0 && (
            <Box component="form" onSubmit={handleLogin}>
              <Stack spacing={2}>
                <TextField
                  label="E-mail"
                  type="email"
                  required
                  fullWidth
                  value={emailLogin}
                  onChange={(e) => setEmailLogin(e.target.value)}
                />
                <TextField
                  label="Senha"
                  type="password"
                  required
                  fullWidth
                  value={senhaLogin}
                  onChange={(e) => setSenhaLogin(e.target.value)}
                />
                <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={aceiteLgpd}
                      onChange={(e) => setAceiteLgpd(e.target.checked)}
                      color="primary"
                    />
                  }
                  label={
                    <Typography variant="caption" color="text.secondary">
                      Li e concordo com os{' '}
                      <MuiLink component={RouterLink} to="/termos" target="_blank" rel="noopener noreferrer" underline="hover">
                        Termos de Uso
                      </MuiLink>{' '}
                      e a{' '}
                      <MuiLink component={RouterLink} to="/privacidade" target="_blank" rel="noopener noreferrer" underline="hover">
                        Política de Privacidade (LGPD)
                      </MuiLink>
                      .
                    </Typography>
                  }
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={carregando || !aceiteLgpd}
                  startIcon={carregando ? <CircularProgress size={18} color="inherit" /> : undefined}
                >
                  {carregando ? 'Entrando...' : 'Entrar na Minha Agenda'}
                </Button>
              </Stack>
            </Box>
          )}

          {aba === 1 && (
            <Box component="form" onSubmit={handleCadastro}>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                    Tipo de Proprietário da Agenda
                  </Typography>
                  <ToggleButtonGroup
                    exclusive
                    fullWidth
                    color="primary"
                    value={tipoPessoa}
                    onChange={(_e, val) => val && setTipoPessoa(val)}
                  >
                    <ToggleButton value="PF">Pessoa Física (CPF)</ToggleButton>
                    <ToggleButton value="PJ">Pessoa Jurídica (CNPJ)</ToggleButton>
                  </ToggleButtonGroup>
                </Box>

                <TextField
                  label="Seu Nome Completo"
                  required
                  fullWidth
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
                <TextField
                  label={tipoPessoa === 'PJ' ? 'Nome da Empresa / Clínica / Estúdio' : 'Nome Profissional na Agenda'}
                  required
                  fullWidth
                  value={nomeNegocio}
                  onChange={(e) => setNomeNegocio(e.target.value)}
                />
                <TextField
                  label={tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF'}
                  fullWidth
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                />
                <TextField
                  label="Segmento (ex.: Personal, Tênis, Psicologia, Estética)"
                  fullWidth
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                />
                <TextField
                  label="WhatsApp (com DDD)"
                  required
                  fullWidth
                  placeholder="11999998888"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
                <TextField
                  label="E-mail de Acesso"
                  type="email"
                  required
                  fullWidth
                  value={emailCadastro}
                  onChange={(e) => setEmailCadastro(e.target.value)}
                />
                <TextField
                  label="Senha (mín. 6 caracteres)"
                  type="password"
                  required
                  fullWidth
                  value={senhaCadastro}
                  onChange={(e) => setSenhaCadastro(e.target.value)}
                />
                <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={aceiteLgpd}
                      onChange={(e) => setAceiteLgpd(e.target.checked)}
                      color="primary"
                    />
                  }
                  label={
                    <Typography variant="caption" color="text.secondary">
                      Li e concordo com os{' '}
                      <MuiLink component={RouterLink} to="/termos" target="_blank" rel="noopener noreferrer" underline="hover">
                        Termos de Uso
                      </MuiLink>{' '}
                      e a{' '}
                      <MuiLink component={RouterLink} to="/privacidade" target="_blank" rel="noopener noreferrer" underline="hover">
                        Política de Privacidade (LGPD)
                      </MuiLink>
                      .
                    </Typography>
                  }
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={carregando || !aceiteLgpd}
                  startIcon={carregando ? <CircularProgress size={18} color="inherit" /> : undefined}
                >
                  {carregando ? 'Criando agenda...' : 'Criar Minha Agenda'}
                </Button>
              </Stack>
            </Box>
          )}

          {aba === 2 && (
            <Box component="form" onSubmit={handleRecuperar}>
              <Stack spacing={2}>
                <TextField
                  label="E-mail cadastrado"
                  type="email"
                  required
                  fullWidth
                  value={emailRecuperacao}
                  onChange={(e) => setEmailRecuperacao(e.target.value)}
                />
                <TurnstileWidget onVerify={setTurnstileToken} resetKey={turnstileResetKey} />
                <Button type="submit" variant="contained" size="large" disabled={carregando}>
                  {carregando ? 'Enviando...' : 'Enviar Link de Recuperação'}
                </Button>
              </Stack>
            </Box>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};
