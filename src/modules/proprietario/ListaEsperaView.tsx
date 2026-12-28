import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  AgendaService,
  ClienteItem,
  ListaEsperaItem,
  ProfissionalItem,
  ServicoItem
} from '../../services/AgendaService';
import { montarLinkWhatsappListaEspera } from '../../services/whatsappService';

const DIAS_PREF = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
  { key: 'dom', label: 'Dom' }
];

const PERIODO_LABEL: Record<string, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
  qualquer: 'Qualquer período'
};

interface ListaEsperaViewProps {
  itens: ListaEsperaItem[];
  profissionais: ProfissionalItem[];
  clientes: ClienteItem[];
  servicos: ServicoItem[];
  nomeNegocio: string;
  slugPublico?: string | null;
  onRecarregar: () => Promise<void>;
  onEncaixarNaAgenda: (item: ListaEsperaItem) => void;
  onAviso: (aviso: { tipo: 'success' | 'error' | 'info'; texto: string }) => void;
}

export const ListaEsperaView: React.FC<ListaEsperaViewProps> = ({
  itens,
  profissionais,
  clientes,
  servicos,
  nomeNegocio,
  slugPublico,
  onRecarregar,
  onEncaixarNaAgenda,
  onAviso
}) => {
  const [filtroProf, setFiltroProf] = useState<string>('');
  const [filtroStatus, setFiltroStatus] = useState<string>('ativos');
  const [modalAberto, setModalAberto] = useState(false);

  // Form
  const [idProfissional, setIdProfissional] = useState(profissionais[0]?.id || '');
  const [idCliente, setIdCliente] = useState('');
  const [nomeCliente, setNomeCliente] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [idServico, setIdServico] = useState('');
  const [diasPref, setDiasPref] = useState<string[]>(['seg', 'qua', 'sex']);
  const [periodo, setPeriodo] = useState<'manha' | 'tarde' | 'noite' | 'qualquer'>('tarde');
  const [horaIni, setHoraIni] = useState('');
  const [horaFim, setHoraFim] = useState('');
  const [dataDesejada, setDataDesejada] = useState('');
  const [formato, setFormato] = useState<'presencial' | 'online' | 'qualquer'>('qualquer');
  const [obs, setObs] = useState('');

  const itensFiltrados = itens.filter((i) => {
    if (filtroProf && i.idProfissional !== filtroProf) return false;
    if (filtroStatus === 'ativos') return i.status === 'aguardando' || i.status === 'contatado';
    if (filtroStatus !== 'todos' && i.status !== filtroStatus) return false;
    return true;
  });

  const resumirPreferencia = (item: ListaEsperaItem): string => {
    const diasStr =
      item.diasPreferencia && item.diasPreferencia.length > 0
        ? item.diasPreferencia.map((d) => d.toUpperCase()).join(', ')
        : 'Qualquer dia';
    const faixaStr =
      item.horarioPreferenciaInicio || item.horarioPreferenciaFim
        ? `${item.horarioPreferenciaInicio || '07:00'}–${item.horarioPreferenciaFim || '21:00'}`
        : PERIODO_LABEL[item.periodoPreferencia] || 'Qualquer horário';
    return `${diasStr} · ${faixaStr}`;
  };

  const handleSalvar = async () => {
    try {
      await AgendaService.criarListaEspera({
        idProfissional: idProfissional || profissionais[0]?.id || undefined,
        idCliente: idCliente || undefined,
        idServico: idServico || undefined,
        nomeCliente: !idCliente ? nomeCliente : undefined,
        responsavel: !idCliente && responsavel ? responsavel : undefined,
        whatsapp: !idCliente ? whatsapp : undefined,
        diasPreferencia: diasPref,
        periodoPreferencia: periodo,
        horarioPreferenciaInicio: horaIni || undefined,
        horarioPreferenciaFim: horaFim || undefined,
        dataDesejada: dataDesejada || undefined,
        formatoPreferencia: formato,
        observacoes: obs || undefined
      });
      setModalAberto(false);
      setIdCliente('');
      setNomeCliente('');
      setResponsavel('');
      setWhatsapp('');
      setObs('');
      onAviso({ tipo: 'success', texto: 'Cliente adicionado à lista de espera com previsibilidade de horários!' });
      await onRecarregar();
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao adicionar na lista de espera.' });
    }
  };

  const handleOferecerVagaWhatsapp = async (item: ListaEsperaItem) => {
    const link = montarLinkWhatsappListaEspera({
      nomeCliente: item.nomeCliente,
      responsavelCliente: item.responsavel,
      telefoneCliente: item.whatsapp,
      nomeNegocio,
      nomeProfissional: item.profissional?.nome || null,
      slugPublico,
      preferenciaResumo: resumirPreferencia(item)
    });
    window.open(link.url, '_blank', 'noopener,noreferrer');
    if (item.status === 'aguardando') {
      try {
        await AgendaService.atualizarListaEspera(item.id, { status: 'contatado' });
        await onRecarregar();
      } catch {
        // silencioso
      }
    }
  };

  const handleRemover = async (id: string) => {
    try {
      await AgendaService.removerListaEspera(id);
      onAviso({ tipo: 'success', texto: 'Registro removido da lista de espera.' });
      await onRecarregar();
    } catch (err: any) {
      onAviso({ tipo: 'error', texto: err?.message || 'Erro ao remover.' });
    }
  };

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={1.5}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          <ToggleButtonGroup
            size="small"
            exclusive
            color="primary"
            value={filtroStatus}
            onChange={(_e, v) => v && setFiltroStatus(v)}
          >
            <ToggleButton value="ativos">Aguardando / Contatados</ToggleButton>
            <ToggleButton value="todos">Todos</ToggleButton>
          </ToggleButtonGroup>

          {profissionais.length > 1 && (
            <TextField
              select
              size="small"
              label="Agenda do Profissional"
              sx={{ minWidth: 190 }}
              value={filtroProf}
              onChange={(e) => setFiltroProf(e.target.value)}
            >
              <MenuItem value="">Todos os Profissionais</MenuItem>
              {profissionais.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.nome}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Stack>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            if (!idProfissional && profissionais[0]) setIdProfissional(profissionais[0].id);
            setModalAberto(true);
          }}
        >
          Adicionar à Lista de Espera
        </Button>
      </Stack>

      {itensFiltrados.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 5 }}>
            <Typography color="text.secondary" gutterBottom>
              Nenhum cliente na lista de espera para o filtro selecionado.
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
              Os clientes também podem entrar sozinhos pela aba &quot;Lista de Espera&quot; no seu link público!
            </Typography>
            <Button variant="outlined" onClick={() => setModalAberto(true)}>
              Cadastrar 1º Cliente na Fila
            </Button>
          </CardContent>
        </Card>
      ) : (
        itensFiltrados.map((item) => (
          <Card
            key={item.id}
            sx={{
              borderLeft: `6px solid ${item.profissional?.corHex || '#0284C7'}`,
              opacity: item.status === 'agendado' || item.status === 'desistiu' ? 0.65 : 1
            }}
          >
            <CardContent>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                justifyContent="space-between"
                alignItems={{ md: 'center' }}
                spacing={2}
              >
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap mb={0.5}>
                    <Typography variant="h6">{item.nomeCliente}</Typography>
                    {item.profissional?.nome && (
                      <Chip
                        size="small"
                        label={`👤 ${item.profissional.nome}`}
                        sx={{ bgcolor: `${item.profissional.corHex}1F`, fontWeight: 700 }}
                      />
                    )}
                    <Chip
                      size="small"
                      color={
                        item.status === 'aguardando'
                          ? 'warning'
                          : item.status === 'contatado'
                          ? 'info'
                          : item.status === 'agendado'
                          ? 'success'
                          : 'default'
                      }
                      label={item.status}
                    />
                  </Stack>

                  {item.responsavel && (
                    <Typography variant="body2" color="primary.dark" fontWeight={600}>
                      Responsável: {item.responsavel}
                    </Typography>
                  )}

                  <Typography variant="body2" color="text.secondary">
                    🕒 Preferência: <strong>{resumirPreferencia(item)}</strong>
                    {item.dataDesejada ? ` · Data alvo: ${item.dataDesejada}` : ''}
                    {item.formatoPreferencia !== 'qualquer'
                      ? ` · ${item.formatoPreferencia === 'online' ? '💻 Online' : '🏢 Presencial'}`
                      : ''}
                  </Typography>

                  {item.servico?.nome && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Serviço: {item.servico.nome}
                    </Typography>
                  )}
                  {item.observacoes && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Obs.: {item.observacoes}
                    </Typography>
                  )}
                </Box>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    size="small"
                    variant="contained"
                    sx={{ bgcolor: '#16A34A', '&:hover': { bgcolor: '#15803D' } }}
                    startIcon={<WhatsAppIcon />}
                    onClick={() => handleOferecerVagaWhatsapp(item)}
                  >
                    Oferecer Vaga
                  </Button>
                  {item.status !== 'agendado' && (
                    <Button
                      size="small"
                      variant="outlined"
                      color="primary"
                      startIcon={<EventAvailableIcon />}
                      onClick={() => onEncaixarNaAgenda(item)}
                    >
                      Encaixar na Agenda
                    </Button>
                  )}
                  <Button
                    size="small"
                    color="error"
                    startIcon={<DeleteOutlineIcon />}
                    onClick={() => handleRemover(item.id)}
                  >
                    Remover
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))
      )}

      {/* MODAL ADICIONAR À LISTA DE ESPERA */}
      <Dialog open={modalAberto} onClose={() => setModalAberto(false)} fullWidth maxWidth="sm">
        <DialogTitle>Adicionar à Lista de Espera</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {profissionais.length > 0 && (
              <TextField
                select
                label="Agenda do Profissional"
                fullWidth
                value={idProfissional}
                onChange={(e) => setIdProfissional(e.target.value)}
              >
                {profissionais.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.nome} {p.especialidade ? `(${p.especialidade})` : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              select
              label="Cliente Cadastrado (ou deixe vazio para novo)"
              fullWidth
              value={idCliente}
              onChange={(e) => setIdCliente(e.target.value)}
            >
              <MenuItem value="">+ Novo interessado</MenuItem>
              {clientes.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nome} ({c.whatsapp})
                </MenuItem>
              ))}
            </TextField>

            {!idCliente && (
              <>
                <TextField
                  label="Nome do Cliente"
                  required
                  fullWidth
                  value={nomeCliente}
                  onChange={(e) => setNomeCliente(e.target.value)}
                />
                <TextField
                  label="Responsável (opcional)"
                  fullWidth
                  value={responsavel}
                  onChange={(e) => setResponsavel(e.target.value)}
                />
                <TextField
                  label="WhatsApp (com DDD)"
                  required
                  fullWidth
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
              </>
            )}

            <TextField
              select
              label="Serviço desejado (opcional)"
              fullWidth
              value={idServico}
              onChange={(e) => setIdServico(e.target.value)}
            >
              <MenuItem value="">Qualquer serviço</MenuItem>
              {servicos.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.nome}
                </MenuItem>
              ))}
            </TextField>

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Dias da semana de preferência:
              </Typography>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {DIAS_PREF.map((d) => {
                  const ativo = diasPref.includes(d.key);
                  return (
                    <Chip
                      key={d.key}
                      label={d.label}
                      size="small"
                      clickable
                      color={ativo ? 'primary' : 'default'}
                      onClick={() =>
                        setDiasPref((prev) =>
                          prev.includes(d.key) ? prev.filter((x) => x !== d.key) : [...prev, d.key]
                        )
                      }
                    />
                  );
                })}
              </Stack>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                select
                label="Período de Preferência"
                fullWidth
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value as 'manha' | 'tarde' | 'noite' | 'qualquer')}
              >
                <MenuItem value="qualquer">Qualquer período</MenuItem>
                <MenuItem value="manha">Manhã (07h–12h)</MenuItem>
                <MenuItem value="tarde">Tarde (12h–18h)</MenuItem>
                <MenuItem value="noite">Noite (18h–21h)</MenuItem>
              </TextField>
              <TextField
                select
                label="Formato Preferido"
                fullWidth
                value={formato}
                onChange={(e) => setFormato(e.target.value as 'presencial' | 'online' | 'qualquer')}
              >
                <MenuItem value="qualquer">Tanto faz</MenuItem>
                <MenuItem value="presencial">🏢 Presencial</MenuItem>
                <MenuItem value="online">💻 Online</MenuItem>
              </TextField>
            </Stack>

            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Horário preferencial início"
                type="time"
                InputLabelProps={{ shrink: true }}
                fullWidth
                value={horaIni}
                onChange={(e) => setHoraIni(e.target.value)}
              />
              <TextField
                label="Horário preferencial fim"
                type="time"
                InputLabelProps={{ shrink: true }}
                fullWidth
                value={horaFim}
                onChange={(e) => setHoraFim(e.target.value)}
              />
            </Stack>

            <TextField
              label="Data específica desejada (opcional)"
              type="date"
              InputLabelProps={{ shrink: true }}
              fullWidth
              value={dataDesejada}
              onChange={(e) => setDataDesejada(e.target.value)}
            />

            <TextField
              label="Observações (opcional)"
              fullWidth
              multiline
              rows={2}
              value={obs}
              onChange={(e) => setObs(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalAberto(false)}>Fechar</Button>
          <Button variant="contained" onClick={handleSalvar}>
            Salvar na Lista de Espera
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
