import React, { useState } from 'react';
import { Container, Card, CardContent, Typography, TextField, Button, Stack, Alert } from '@mui/material';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AutenticacaoService } from '../../services/AutenticacaoService';

export const RedefinirSenhaPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    if (novaSenha.length < 6) {
      setErro('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmar) {
      setErro('As senhas não conferem.');
      return;
    }
    setCarregando(true);
    try {
      const msg = await AutenticacaoService.redefinirSenha(token, novaSenha);
      setSucesso(msg);
      window.setTimeout(() => navigate('/entrar'), 2000);
    } catch (err: any) {
      setErro(err?.message || 'Erro ao redefinir senha.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            Definir Nova Senha
          </Typography>
          {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}
          {sucesso && <Alert severity="success" sx={{ mb: 2 }}>{sucesso}</Alert>}
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            <TextField
              label="Nova Senha"
              type="password"
              required
              fullWidth
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
            />
            <TextField
              label="Confirmar Nova Senha"
              type="password"
              required
              fullWidth
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
            />
            <Button type="submit" variant="contained" size="large" disabled={carregando || !token}>
              {carregando ? 'Salvando...' : 'Redefinir Senha'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
};
