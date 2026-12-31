import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Chip
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../config/apiConfig';
import { AutenticacaoService } from '../../services/AutenticacaoService';

interface Props {
  onAviso: (aviso: { tipo: 'success' | 'error'; texto: string } | null) => void;
}

export const PrivacidadeLgpdCard: React.FC<Props> = ({ onAviso }) => {
  const navigate = useNavigate();
  const [exportando, setExportando] = useState(false);
  const [modalExcluirAberto, setModalExcluirAberto] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [excluindo, setExcluindo] = useState(false);
  const [erroModal, setErroModal] = useState('');

  const handleExportarDados = async () => {
    onAviso(null);
    setExportando(true);
    try {
      const dados = await apiFetch('/api/lgpd/exportar-dados');
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meus-dados-lgpd-nesse-horario-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onAviso({
        tipo: 'success',
        texto: 'Arquivo JSON com todos os seus dados (Portabilidade LGPD — Art. 18, V) baixado com sucesso!'
      });
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Não foi possível exportar seus dados agora.' });
    } finally {
      setExportando(false);
    }
  };

  const handleExcluirConta = async () => {
    setErroModal('');
    if (!senhaAtual) {
      setErroModal('Informe sua senha atual para confirmar a exclusão.');
      return;
    }
    if (confirmacao.trim().toUpperCase() !== 'EXCLUIR') {
      setErroModal('Digite exatamente a palavra EXCLUIR no campo de confirmação.');
      return;
    }

    setExcluindo(true);
    try {
      await apiFetch('/api/lgpd/excluir-conta', {
        method: 'POST',
        body: JSON.stringify({ senhaAtual, confirmacao: confirmacao.trim().toUpperCase() })
      });
      AutenticacaoService.limparSessao();
      setModalExcluirAberto(false);
      navigate('/?contaExcluida=1', { replace: true });
    } catch (err: any) {
      setErroModal(err?.message || 'Erro ao excluir conta.');
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <>
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            gap={1}
            mb={1.5}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <ShieldOutlinedIcon color="primary" />
              <Typography variant="h6">Privacidade &amp; Direitos LGPD</Typography>
            </Stack>
            <Chip size="small" color="success" variant="outlined" label="Lei nº 13.709/2018 (LGPD)" />
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Seus dados e os da sua agenda são protegidos com isolamento por conta, criptografia em trânsito (HTTPS) e
            senhas em hash seguro. Você pode exercer seus direitos de acesso, portabilidade e eliminação (Art. 18 da
            LGPD) a qualquer momento abaixo ou abrir um protocolo direto no <strong>Canal Oficial do Encarregado (DPO)</strong>.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flexWrap="wrap" useFlexGap>
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              disabled={exportando}
              onClick={handleExportarDados}
            >
              {exportando ? 'Gerando arquivo...' : 'Exportar Meus Dados (JSON)'}
            </Button>
            <Button variant="text" onClick={() => navigate('/privacidade')}>
              Política de Privacidade
            </Button>
            <Button variant="text" onClick={() => navigate('/privacidade#canal-dpo')}>
              Canal Oficial DPO
            </Button>
            <Button variant="text" onClick={() => navigate('/termos')}>
              Termos de Uso
            </Button>
          </Stack>

          <Divider sx={{ my: 2.5 }} />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            gap={1.5}
          >
            <Typography variant="body2" color="text.secondary">
              <strong>Direito de Eliminação (Art. 18, VI):</strong> apaga definitivamente sua conta, agenda, clientes e
              agendamentos e cancela automaticamente qualquer assinatura recorrente no Stripe.
            </Typography>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteForeverIcon />}
              onClick={() => {
                setErroModal('');
                setSenhaAtual('');
                setConfirmacao('');
                setModalExcluirAberto(true);
              }}
              sx={{ flexShrink: 0 }}
            >
              Excluir Minha Conta
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Dialog open={modalExcluirAberto} onClose={() => !excluindo && setModalExcluirAberto(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Excluir Conta e Dados Definitivamente (LGPD)</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="warning">
              Esta ação é <strong>irreversível</strong>: sua conta, agenda, clientes, pacotes e agendamentos serão
              eliminados permanentemente e qualquer assinatura ativa será cancelada. Recomendamos exportar seus dados em
              JSON antes de prosseguir.
            </Alert>
            {erroModal && <Alert severity="error">{erroModal}</Alert>}
            <TextField
              label="Sua senha atual"
              type="password"
              fullWidth
              required
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
            />
            <TextField
              label='Digite "EXCLUIR" para confirmar'
              fullWidth
              required
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={excluindo} onClick={() => setModalExcluirAberto(false)}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" disabled={excluindo} onClick={handleExcluirConta}>
            {excluindo ? 'Excluindo...' : 'Confirmar Exclusão Definitiva'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
