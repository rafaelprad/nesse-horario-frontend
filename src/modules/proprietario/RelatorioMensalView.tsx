import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Stack,
  TextField,
  Button,
  Chip,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { AgendaService, ProfissionalItem, RelatorioMensalData } from '../../services/AgendaService';
import { MenuItem } from '@mui/material';

function formatarBrl(valor: number): string {
  return `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;
}

interface RelatorioMensalViewProps {
  profissionais?: ProfissionalItem[];
}

export const RelatorioMensalView: React.FC<RelatorioMensalViewProps> = ({ profissionais = [] }) => {
  const agora = new Date();
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`;

  const [mes, setMes] = useState<string>(mesAtual);
  const [idProfissional, setIdProfissional] = useState<string>('');
  const [relatorio, setRelatorio] = useState<RelatorioMensalData | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string>('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const dados = await AgendaService.obterRelatorioMensal(mes, idProfissional || undefined);
      setRelatorio(dados);
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível carregar o relatório mensal.');
    } finally {
      setCarregando(false);
    }
  }, [mes, idProfissional]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const exportarCsv = () => {
    if (!relatorio) return;
    const linhas: string[] = [
      `Relatorio Mensal Nesse Horario;${relatorio.nomeNegocio};Mes ${relatorio.mesReferencia}`,
      '',
      'RESUMO FINANCEIRO',
      `Valor Estimado Esperado no Mes;${relatorio.resumoFinanceiro.valorEstimadoEsperadoMes.toFixed(2)}`,
      `Valor Ja Realizado (Concluidos);${relatorio.resumoFinanceiro.valorRealizado.toFixed(2)}`,
      `Valor A Realizar (Confirmados);${relatorio.resumoFinanceiro.valorARealizar.toFixed(2)}`,
      `Perdas por Cancelamentos e Faltas;${relatorio.resumoFinanceiro.valorPerdidoCancelados.toFixed(2)}`,
      `Potencial Renovacao de Pacotes;${relatorio.resumoFinanceiro.potencialRenovacaoPacotes.toFixed(2)}`,
      `Ticket Medio;${relatorio.resumoFinanceiro.ticketMedio.toFixed(2)}`,
      '',
      'DETALHAMENTO POR CLIENTE',
      'Cliente;Responsavel;Sessoes Ativas;Modalidades;Valor Realizado;Valor Estimado'
    ];

    for (const c of relatorio.porCliente) {
      linhas.push(
        `"${c.nome}";"${c.responsavel || ''}";${c.sessoesAtivas};"${c.modalidades.join(', ')}";${c.valorRealizado.toFixed(2)};${c.valorEsperado.toFixed(2)}`
      );
    }

    const csvContent = `\uFEFF${linhas.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-nesse-horario-${relatorio.mesReferencia}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack spacing={3}>
      {/* Barra de Controle */}
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={2}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <TrendingUpIcon color="primary" />
                <Typography variant="h6">Relatório Mensal & Previsão de Faturamento</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Acompanhe o valor estimado esperado do mês (avulsos + valor proporcional de pacotes),
                desempenho por cliente/serviço e renovações próximas.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
              {profissionais.length > 1 && (
                <TextField
                  select
                  label="Profissional"
                  size="small"
                  sx={{ minWidth: 180 }}
                  value={idProfissional}
                  onChange={(e) => setIdProfissional(e.target.value)}
                >
                  <MenuItem value="">Todos os Profissionais</MenuItem>
                  {profissionais.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.nome}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              <TextField
                label="Mês de Referência"
                type="month"
                size="small"
                InputLabelProps={{ shrink: true }}
                value={mes}
                onChange={(e) => setMes(e.target.value)}
              />
              <Button
                variant="outlined"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={exportarCsv}
                disabled={!relatorio}
              >
                Exportar CSV
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={<PrintIcon />}
                onClick={() => window.print()}
                disabled={!relatorio}
              >
                Imprimir / PDF
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {carregando && <LinearProgress />}
      {erro && <Alert severity="error">{erro}</Alert>}

      {relatorio && (
        <>
          {/* KPIs Financeiros */}
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ bgcolor: '#F0FDFA', border: '1.5px solid #0F766E' }}>
                <CardContent>
                  <Typography variant="caption" color="primary.dark" fontWeight={700}>
                    VALOR ESTIMADO ESPERADO ({relatorio.mesReferencia})
                  </Typography>
                  <Typography variant="h4" color="primary.main" fontWeight={900} sx={{ my: 0.5 }}>
                    {formatarBrl(relatorio.resumoFinanceiro.valorEstimadoEsperadoMes)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Ticket médio: {formatarBrl(relatorio.resumoFinanceiro.ticketMedio)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    JÁ REALIZADO (CONCLUÍDOS)
                  </Typography>
                  <Typography variant="h4" color="success.main" fontWeight={800} sx={{ my: 0.5 }}>
                    {formatarBrl(relatorio.resumoFinanceiro.valorRealizado)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {relatorio.resumoOperacional.qtdConcluidos} sessão(ões) concluída(s)
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    A REALIZAR (CONFIRMADOS)
                  </Typography>
                  <Typography variant="h4" color="secondary.main" fontWeight={800} sx={{ my: 0.5 }}>
                    {formatarBrl(relatorio.resumoFinanceiro.valorARealizar)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {relatorio.resumoOperacional.qtdConfirmados} horário(s) futuro(s)
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    POTENCIAL RENOVAÇÃO PACOTES
                  </Typography>
                  <Typography variant="h4" color="warning.main" fontWeight={800} sx={{ my: 0.5 }}>
                    {formatarBrl(relatorio.resumoFinanceiro.potencialRenovacaoPacotes)}
                  </Typography>
                  <Typography variant="caption" color="error.main">
                    Cancel./Faltas no mês: {formatarBrl(relatorio.resumoFinanceiro.valorPerdidoCancelados)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Resumo Operacional */}
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                Indicadores Operacionais do Mês
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip label={`Ativos no mês: ${relatorio.resumoOperacional.totalAtivos}`} color="primary" />
                <Chip label={`Individuais: ${relatorio.resumoOperacional.qtdIndividuaisAtivos}`} />
                <Chip label={`Sessões de Pacote: ${relatorio.resumoOperacional.qtdPacotesAtivosSessoes}`} color="secondary" />
                <Chip
                  label={`🔄 Retornos (inclusos): ${relatorio.resumoOperacional.qtdRetornosAtivos ?? 0}`}
                  color="info"
                  variant="outlined"
                />
                <Chip label={`🔁 Recorrentes: ${relatorio.resumoOperacional.qtdRecorrentes}`} variant="outlined" />
                <Chip
                  label={`Comparecimento: ${relatorio.resumoOperacional.taxaComparecimento}%`}
                  color="success"
                  variant="outlined"
                />
                <Chip
                  label={`Cancelados: ${relatorio.resumoOperacional.qtdCancelados} · Faltas: ${relatorio.resumoOperacional.qtdFaltas}`}
                  color="error"
                  variant="outlined"
                />
              </Stack>
            </CardContent>
          </Card>

          {/* Detalhamento por Profissional (Multi-Agendas PJ) */}
          {relatorio.porProfissional && relatorio.porProfissional.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Faturamento Estimado por Profissional / Agenda
                </Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Profissional</strong></TableCell>
                        <TableCell align="right"><strong>Sessões Ativas</strong></TableCell>
                        <TableCell align="right"><strong>Concluídas</strong></TableCell>
                        <TableCell align="right"><strong>Já Realizado</strong></TableCell>
                        <TableCell align="right"><strong>Estimado no Mês</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {relatorio.porProfissional.map((p) => (
                        <TableRow key={p.idProfissional}>
                          <TableCell><strong>{p.nome}</strong></TableCell>
                          <TableCell align="right">{p.sessoesAtivas}</TableCell>
                          <TableCell align="right">{p.concluidos}</TableCell>
                          <TableCell align="right">{formatarBrl(p.valorRealizado)}</TableCell>
                          <TableCell align="right"><strong>{formatarBrl(p.valorEsperado)}</strong></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}

          {/* Detalhamento por Serviço */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Faturamento Estimado por Serviço
              </Typography>
              {relatorio.porServico.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Nenhum atendimento ativo registrado neste mês.
                </Typography>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Serviço</strong></TableCell>
                        <TableCell align="right"><strong>Sessões Ativas</strong></TableCell>
                        <TableCell align="right"><strong>Concluídas</strong></TableCell>
                        <TableCell align="right"><strong>Já Realizado</strong></TableCell>
                        <TableCell align="right"><strong>Estimado no Mês</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {relatorio.porServico.map((s) => (
                        <TableRow key={s.nome}>
                          <TableCell>{s.nome}</TableCell>
                          <TableCell align="right">{s.sessoesAtivas}</TableCell>
                          <TableCell align="right">{s.concluidos}</TableCell>
                          <TableCell align="right">{formatarBrl(s.valorRealizado)}</TableCell>
                          <TableCell align="right"><strong>{formatarBrl(s.valorEsperado)}</strong></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>

          {/* Detalhamento por Cliente */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Previsão por Cliente
              </Typography>
              {relatorio.porCliente.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Nenhum cliente com sessões ativas neste mês.
                </Typography>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Cliente</strong></TableCell>
                        <TableCell><strong>Responsável</strong></TableCell>
                        <TableCell><strong>Modalidade</strong></TableCell>
                        <TableCell align="right"><strong>Sessões</strong></TableCell>
                        <TableCell align="right"><strong>Realizado</strong></TableCell>
                        <TableCell align="right"><strong>Estimado</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {relatorio.porCliente.map((c) => (
                        <TableRow key={c.idCliente}>
                          <TableCell>{c.nome}</TableCell>
                          <TableCell>{c.responsavel || '—'}</TableCell>
                          <TableCell>{c.modalidades.join(' / ')}</TableCell>
                          <TableCell align="right">{c.sessoesAtivas}</TableCell>
                          <TableCell align="right">{formatarBrl(c.valorRealizado)}</TableCell>
                          <TableCell align="right"><strong>{formatarBrl(c.valorEsperado)}</strong></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>

          {/* Oportunidades de Renovação de Pacotes */}
          {relatorio.pacotesParaRenovar.length > 0 && (
            <Card sx={{ border: '1px solid #F59E0B', bgcolor: '#FFFBEB' }}>
              <CardContent>
                <Typography variant="h6" color="warning.dark" gutterBottom>
                  🔔 Pacotes Próximos da Renovação (≤ 2 sessões restantes)
                </Typography>
                <Stack spacing={1}>
                  {relatorio.pacotesParaRenovar.map((p) => (
                    <Box
                      key={p.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#FFFFFF',
                        border: '1px solid #FDE68A',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1
                      }}
                    >
                      <Box>
                        <Typography fontWeight={700}>
                          {p.cliente} {p.responsavel ? `(Resp.: ${p.responsavel})` : ''} — {p.titulo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Restam {p.sessoesRestantes} de {p.totalSessoes} sessões
                        </Typography>
                      </Box>
                      <Chip
                        color="warning"
                        label={`Renovação est.: ${formatarBrl(p.valorRenovacaoEstimado)}`}
                      />
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </Stack>
  );
};
