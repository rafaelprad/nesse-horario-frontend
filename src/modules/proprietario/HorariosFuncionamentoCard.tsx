import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { AgendaService, HorarioDiaConfig, ProprietarioConfig } from '../../services/AgendaService';

const DIAS_ORDEM: Array<{ chave: string; label: string; curto: string }> = [
  { chave: 'seg', label: 'Segunda-feira', curto: 'Seg' },
  { chave: 'ter', label: 'Terça-feira', curto: 'Ter' },
  { chave: 'qua', label: 'Quarta-feira', curto: 'Qua' },
  { chave: 'qui', label: 'Quinta-feira', curto: 'Qui' },
  { chave: 'sex', label: 'Sexta-feira', curto: 'Sex' },
  { chave: 'sab', label: 'Sábado', curto: 'Sáb' },
  { chave: 'dom', label: 'Domingo', curto: 'Dom' }
];

const HORARIO_PADRAO: Record<string, HorarioDiaConfig> = {
  seg: { ativo: true, inicio: '08:00', fim: '18:00' },
  ter: { ativo: true, inicio: '08:00', fim: '18:00' },
  qua: { ativo: true, inicio: '08:00', fim: '18:00' },
  qui: { ativo: true, inicio: '08:00', fim: '18:00' },
  sex: { ativo: true, inicio: '08:00', fim: '18:00' },
  sab: { ativo: false, inicio: '08:00', fim: '12:00' },
  dom: { ativo: false, inicio: '08:00', fim: '12:00' }
};

function normalizarMapa(raw?: Record<string, HorarioDiaConfig>): Record<string, HorarioDiaConfig> {
  const mapa: Record<string, HorarioDiaConfig> = {};
  for (const d of DIAS_ORDEM) {
    const item = raw?.[d.chave] || HORARIO_PADRAO[d.chave];
    mapa[d.chave] = {
      ativo: Boolean(item.ativo),
      inicio: item.inicio || '08:00',
      fim: item.fim || '18:00'
    };
  }
  return mapa;
}

interface HorariosFuncionamentoCardProps {
  config: ProprietarioConfig;
  onAtualizarConfigLocal: (nova: ProprietarioConfig) => void;
  onAviso: (aviso: { tipo: 'success' | 'error' | 'info'; texto: string }) => void;
}

export const HorariosFuncionamentoCard: React.FC<HorariosFuncionamentoCardProps> = ({
  config,
  onAtualizarConfigLocal,
  onAviso
}) => {
  const [grade, setGrade] = useState<Record<string, HorarioDiaConfig>>(() =>
    normalizarMapa(config.horarioFuncionamento)
  );
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setGrade(normalizarMapa(config.horarioFuncionamento));
  }, [config.horarioFuncionamento]);

  const atualizarDia = (chave: string, patch: Partial<HorarioDiaConfig>) => {
    setGrade((prev) => ({
      ...prev,
      [chave]: { ...prev[chave], ...patch }
    }));
  };

  const aplicarPreset = (tipo: 'comercial' | 'estendido' | 'copiar_seg') => {
    if (tipo === 'comercial') {
      setGrade({
        seg: { ativo: true, inicio: '08:00', fim: '18:00' },
        ter: { ativo: true, inicio: '08:00', fim: '18:00' },
        qua: { ativo: true, inicio: '08:00', fim: '18:00' },
        qui: { ativo: true, inicio: '08:00', fim: '18:00' },
        sex: { ativo: true, inicio: '08:00', fim: '18:00' },
        sab: { ativo: false, inicio: '08:00', fim: '13:00' },
        dom: { ativo: false, inicio: '08:00', fim: '12:00' }
      });
      return;
    }
    if (tipo === 'estendido') {
      setGrade({
        seg: { ativo: true, inicio: '08:00', fim: '20:00' },
        ter: { ativo: true, inicio: '08:00', fim: '20:00' },
        qua: { ativo: true, inicio: '08:00', fim: '20:00' },
        qui: { ativo: true, inicio: '08:00', fim: '20:00' },
        sex: { ativo: true, inicio: '08:00', fim: '20:00' },
        sab: { ativo: true, inicio: '08:00', fim: '14:00' },
        dom: { ativo: false, inicio: '08:00', fim: '12:00' }
      });
      return;
    }
    const baseSeg = grade.seg;
    setGrade((prev) => ({
      ...prev,
      ter: { ...baseSeg },
      qua: { ...baseSeg },
      qui: { ...baseSeg },
      sex: { ...baseSeg }
    }));
  };

  const diaInvalido = DIAS_ORDEM.find((d) => {
    const item = grade[d.chave];
    return item.ativo && item.fim <= item.inicio;
  });

  const handleSalvar = async () => {
    if (diaInvalido) {
      onAviso({
        tipo: 'error',
        texto: `Em ${diaInvalido.label}, o horário de fechamento precisa ser maior que o de abertura.`
      });
      return;
    }
    setSalvando(true);
    try {
      const atualizado = await AgendaService.atualizarConfiguracao({
        horarioFuncionamento: grade
      });
      onAtualizarConfigLocal(atualizado);
      onAviso({
        tipo: 'success',
        texto: '✅ Horários de funcionamento (Seg–Dom) salvos! Sua página pública já reflete a nova grade.'
      });
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao salvar horários de funcionamento.' });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card sx={{ borderTop: '4px solid #0F766E' }}>
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <ScheduleIcon color="primary" />
              <Typography variant="h6">Horários de Funcionamento (Seg–Dom)</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Defina os dias e horários em que sua agenda fica aberta para clientes agendarem no link público{' '}
              <strong>/agendar/{config.slugPublico}</strong>.
            </Typography>
          </Box>

          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            <Chip
              size="small"
              variant="outlined"
              label="Seg–Sex 08:00–18:00"
              onClick={() => aplicarPreset('comercial')}
            />
            <Chip
              size="small"
              variant="outlined"
              label="Seg–Sex 08:00–20:00 + Sáb 08:00–14:00"
              onClick={() => aplicarPreset('estendido')}
            />
            <Chip
              size="small"
              variant="outlined"
              color="primary"
              label="Copiar Segunda para Seg–Sex"
              onClick={() => aplicarPreset('copiar_seg')}
            />
          </Stack>

          <Stack spacing={1}>
            {DIAS_ORDEM.map((d) => {
              const item = grade[d.chave];
              const erroHorario = item.ativo && item.fim <= item.inicio;
              return (
                <Box
                  key={d.chave}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    border: erroHorario ? '1px solid #DC2626' : '1px solid #E2E8F0',
                    bgcolor: item.ativo ? '#FFFFFF' : '#F8FAFC',
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'stretch', sm: 'center' },
                    justifyContent: 'space-between',
                    gap: 1.25
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 185 }}>
                    <Switch
                      size="small"
                      checked={item.ativo}
                      color="primary"
                      onChange={(e) => atualizarDia(d.chave, { ativo: e.target.checked })}
                    />
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      color={item.ativo ? 'text.primary' : 'text.secondary'}
                    >
                      {d.label}
                    </Typography>
                  </Stack>

                  {item.ativo ? (
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, maxWidth: { sm: 320 } }}>
                      <TextField
                        size="small"
                        type="time"
                        label="Abre"
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        value={item.inicio}
                        onChange={(e) => atualizarDia(d.chave, { inicio: e.target.value })}
                      />
                      <Typography variant="body2" color="text.secondary">
                        até
                      </Typography>
                      <TextField
                        size="small"
                        type="time"
                        label="Fecha"
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        error={erroHorario}
                        value={item.fim}
                        onChange={(e) => atualizarDia(d.chave, { fim: e.target.value })}
                      />
                    </Stack>
                  ) : (
                    <Chip size="small" label="Fechado" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }} />
                  )}
                </Box>
              );
            })}
          </Stack>

          {diaInvalido && (
            <Alert severity="error">
              Em <strong>{diaInvalido.label}</strong>, o horário de fechamento deve ser posterior ao de abertura.
            </Alert>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button variant="contained" disabled={salvando || Boolean(diaInvalido)} onClick={handleSalvar}>
              {salvando ? 'Salvando...' : 'Salvar Horários de Funcionamento'}
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
};
