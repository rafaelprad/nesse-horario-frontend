import React, { useEffect, useState } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Stack,
  TextField,
  Button,
  Chip,
  Alert,
  MenuItem,
  Box,
  Divider,
  Tabs,
  Tab,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch, PUBLIC_DOMAIN } from '../../config/apiConfig';
import { TurnstileWidget } from '../../components/TurnstileWidget';
import { SobreProfissionalCard, SobreProfissionalData } from '../../components/SobreProfissionalCard';

interface AgendaPublicaResponse {
  agenda: {
    nomeNegocio: string;
    tipoPessoa?: 'PF' | 'PJ';
    categoria: string;
    endereco: string | null;
    antecedenciaCancelamentoHoras: number;
    sobre?: SobreProfissionalData | null;
  };
  servicos: Array<{
    id: string;
    nome: string;
    duracaoMin: number;
    valorIndividual: string;
    formatoPadrao?: 'presencial' | 'online' | 'ambos';
  }>;
  profissionais?: Array<{
    id: string;
    nome: string;
    especialidade: string | null;
    corHex: string;
  }>;
  idProfissionalSelecionado?: string | null;
  horariosDisponiveis: string[];
}

export const AgendamentoPublicoPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [aba, setAba] = useState<number>(searchParams.get('aba') === 'sobre' ? 2 : 0);
  const [data, setData] = useState<string>(new Date().toISOString().slice(0, 10));
  const [info, setInfo] = useState<AgendaPublicaResponse | null>(null);
  const [horarioSelecionado, setHorarioSelecionado] = useState<string>('');
  const [idServico, setIdServico] = useState<string>('');
  const [idProfissional, setIdProfissional] = useState<string>('');
  const [formatoAtendimento, setFormatoAtendimento] = useState<'presencial' | 'online'>('presencial');
  const [nome, setNome] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [erro, setErro] = useState('');
  const [tokenConfirmado, setTokenConfirmado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Lista de Espera Pública
  const [esperaDias, setEsperaDias] = useState<string[]>(['seg', 'qua', 'sex']);
  const [esperaPeriodo, setEsperaPeriodo] = useState<'manha' | 'tarde' | 'noite' | 'qualquer'>('tarde');
  const [esperaHoraIni, setEsperaHoraIni] = useState('');
  const [esperaHoraFim, setEsperaHoraFim] = useState('');
  const [esperaSucesso, setEsperaSucesso] = useState('');

  useEffect(() => {
    if (!slug) return;
    setErro('');
    const profQuery = idProfissional ? `&idProfissional=${encodeURIComponent(idProfissional)}` : '';
    const srvQuery = idServico ? `&idServico=${encodeURIComponent(idServico)}` : '';
    apiFetch<AgendaPublicaResponse>(
      `/api/publico/agenda/${encodeURIComponent(slug)}?data=${encodeURIComponent(data)}${profQuery}${srvQuery}`,
      { skipAuth: true }
    )
      .then((res) => {
        setInfo(res);
        if (res.servicos.length > 0 && !idServico) {
          setIdServico(res.servicos[0].id);
        }
        if (res.idProfissionalSelecionado && !idProfissional) {
          setIdProfissional(res.idProfissionalSelecionado);
        }
      })
      .catch((err: any) => setErro(err?.message || 'Agenda indisponível.'));
  }, [slug, data, idServico, idProfissional]);

  const handleReservar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !horarioSelecionado) return;
    setErro('');
    setEnviando(true);
    try {
      const res = await apiFetch<{ reserva: { tokenPublico: string } }>(
        `/api/publico/agendar/${encodeURIComponent(slug)}`,
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({
            nome,
            responsavel: responsavel || undefined,
            whatsapp,
            email: email || undefined,
            idServico: idServico || undefined,
            idProfissional: idProfissional || undefined,
            formatoAtendimento,
            data,
            horario: horarioSelecionado,
            turnstileToken
          })
        }
      );
      setTokenConfirmado(res.reserva.tokenPublico);
    } catch (err: any) {
      setErro(err?.message || 'Erro ao confirmar reserva.');
      setResetKey((k) => k + 1);
    } finally {
      setEnviando(false);
    }
  };

  const handleEntrarListaEspera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setErro('');
    setEsperaSucesso('');
    setEnviando(true);
    try {
      const res = await apiFetch<{ mensagem: string }>(
        `/api/publico/lista-espera/${encodeURIComponent(slug)}`,
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({
            nome,
            responsavel: responsavel || undefined,
            whatsapp,
            idProfissional: idProfissional || undefined,
            idServico: idServico || undefined,
            diasPreferencia: esperaDias,
            periodoPreferencia: esperaPeriodo,
            horarioPreferenciaInicio: esperaHoraIni || undefined,
            horarioPreferenciaFim: esperaHoraFim || undefined,
            dataDesejada: data || undefined,
            formatoPreferencia: formatoAtendimento,
            turnstileToken
          })
        }
      );
      setEsperaSucesso(res.mensagem);
    } catch (err: any) {
      setErro(err?.message || 'Erro ao entrar na lista de espera.');
      setResetKey((k) => k + 1);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="h5">{info?.agenda.nomeNegocio || 'Agendamento Online'}</Typography>
            {info?.agenda.categoria && (
              <Typography variant="body2" color="text.secondary">
                {info.agenda.categoria}
              </Typography>
            )}
          </Box>

          <Tabs value={aba} onChange={(_e, v) => setAba(v)} sx={{ mb: 3 }} variant="scrollable" scrollButtons="auto">
            <Tab label="Agendar Horário" />
            <Tab label="Lista de Espera" />
            <Tab label="Sobre" />
          </Tabs>

          {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}

          {aba === 2 && info ? (
            <SobreProfissionalCard
              nomeNegocio={info.agenda.nomeNegocio}
              tipoPessoa={info.agenda.tipoPessoa}
              categoria={info.agenda.categoria}
              endereco={info.agenda.endereco}
              sobre={info.agenda.sobre}
              onAgendarClick={() => setAba(0)}
            />
          ) : aba === 1 ? (
            <Stack component="form" spacing={2} onSubmit={handleEntrarListaEspera}>
              <Typography variant="body2" color="text.secondary">
                Não encontrou o dia ou horário ideal? Informe sua preferência para a agenda do profissional
                e avisaremos pelo WhatsApp assim que surgir uma vaga!
              </Typography>

              {esperaSucesso && <Alert severity="success">{esperaSucesso}</Alert>}

              {info && info.profissionais && info.profissionais.length > 1 && (
                <TextField
                  select
                  label="Profissional Desejado"
                  fullWidth
                  value={idProfissional}
                  onChange={(e) => setIdProfissional(e.target.value)}
                >
                  {info.profissionais.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.nome} {p.especialidade ? `— ${p.especialidade}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              <Box>
                <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                  Quais dias da semana você prefere?
                </Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {[
                    { k: 'seg', l: 'Seg' },
                    { k: 'ter', l: 'Ter' },
                    { k: 'qua', l: 'Qua' },
                    { k: 'qui', l: 'Qui' },
                    { k: 'sex', l: 'Sex' },
                    { k: 'sab', l: 'Sáb' }
                  ].map((d) => (
                    <Chip
                      key={d.k}
                      size="small"
                      clickable
                      label={d.l}
                      color={esperaDias.includes(d.k) ? 'primary' : 'default'}
                      onClick={() =>
                        setEsperaDias((prev) =>
                          prev.includes(d.k) ? prev.filter((x) => x !== d.k) : [...prev, d.k]
                        )
                      }
                    />
                  ))}
                </Stack>
              </Box>

              <TextField
                select
                label="Período de Preferência"
                fullWidth
                value={esperaPeriodo}
                onChange={(e) =>
                  setEsperaPeriodo(e.target.value as 'manha' | 'tarde' | 'noite' | 'qualquer')
                }
              >
                <MenuItem value="qualquer">Qualquer período</MenuItem>
                <MenuItem value="manha">Manhã (07h–12h)</MenuItem>
                <MenuItem value="tarde">Tarde (12h–18h)</MenuItem>
                <MenuItem value="noite">Noite (18h–21h)</MenuItem>
              </TextField>

              <Stack direction="row" spacing={1.5}>
                <TextField
                  label="Horário ideal início"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  value={esperaHoraIni}
                  onChange={(e) => setEsperaHoraIni(e.target.value)}
                />
                <TextField
                  label="Horário ideal fim"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  value={esperaHoraFim}
                  onChange={(e) => setEsperaHoraFim(e.target.value)}
                />
              </Stack>

              <TextField
                label="Nome de quem será atendido"
                required
                fullWidth
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
              <TextField
                label="Responsável (opcional)"
                fullWidth
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
              />
              <TextField
                label="Seu WhatsApp (com DDD)"
                required
                fullWidth
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />

              <TurnstileWidget onVerify={setTurnstileToken} resetKey={resetKey} />

              <Typography variant="caption" color="text.secondary">
                🔒 <strong>LGPD:</strong> seus dados (e de eventual responsável legal) serão usados exclusivamente por{' '}
                <strong>{info?.agenda.nomeNegocio || 'este profissional'}</strong> para avisar sobre vagas na
                lista de espera.{' '}
                <Button
                  size="small"
                  sx={{ p: 0, minWidth: 'auto', textTransform: 'none', verticalAlign: 'baseline' }}
                  onClick={() => navigate('/privacidade')}
                >
                  Política de Privacidade
                </Button>
                .
              </Typography>

              <Button type="submit" variant="contained" size="large" disabled={enviando}>
                {enviando ? 'Registrando...' : 'Entrar na Lista de Espera'}
              </Button>
            </Stack>
          ) : tokenConfirmado ? (
            <Stack spacing={2} textAlign="center">
              <Typography variant="h5" color="success.main">
                Horário Confirmado!
              </Typography>
              <Typography color="text.secondary">
                Guarde o link abaixo caso precise consultar ou desmarcar seu atendimento:
              </Typography>
              <Button
                variant="contained"
                onClick={() =>
                  navigate(
                    slug ? `/confirmacao/${encodeURIComponent(slug)}/${tokenConfirmado}` : `/r/${tokenConfirmado}`
                  )
                }
              >
                Abrir Confirmação / Opção de Desmarcar
              </Button>
            </Stack>
          ) : (
            <Stack component="form" spacing={2.5} onSubmit={handleReservar}>
              {info && info.profissionais && info.profissionais.length > 1 && (
                <TextField
                  select
                  label="Escolha o Profissional"
                  fullWidth
                  value={idProfissional}
                  onChange={(e) => {
                    setIdProfissional(e.target.value);
                    setHorarioSelecionado('');
                  }}
                >
                  {info.profissionais.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.nome} {p.especialidade ? `— ${p.especialidade}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              {info && info.servicos.length > 0 && (
                <>
                  <TextField
                    select
                    label="Escolha o Serviço"
                    fullWidth
                    value={idServico}
                    onChange={(e) => {
                      const novoId = e.target.value;
                      setIdServico(novoId);
                      const srv = info.servicos.find((x) => x.id === novoId);
                      if (srv?.formatoPadrao === 'online') setFormatoAtendimento('online');
                      else if (srv?.formatoPadrao === 'presencial') setFormatoAtendimento('presencial');
                    }}
                  >
                    {info.servicos.map((s) => (
                      <MenuItem key={s.id} value={s.id}>
                        {s.nome} ({s.duracaoMin} min · R$ {Number(s.valorIndividual).toFixed(2).replace('.', ',')})
                      </MenuItem>
                    ))}
                  </TextField>

                  {(() => {
                    const srvAtual = info.servicos.find((s) => s.id === idServico);
                    if (srvAtual?.formatoPadrao === 'ambos') {
                      return (
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Como prefere este atendimento?
                          </Typography>
                          <ToggleButtonGroup
                            exclusive
                            fullWidth
                            size="small"
                            color="primary"
                            value={formatoAtendimento}
                            onChange={(_e, v) => v && setFormatoAtendimento(v)}
                          >
                            <ToggleButton value="presencial">🏢 Presencial</ToggleButton>
                            <ToggleButton value="online">💻 Online</ToggleButton>
                          </ToggleButtonGroup>
                        </Box>
                      );
                    }
                    if (srvAtual?.formatoPadrao) {
                      return (
                        <Chip
                          size="small"
                          color={srvAtual.formatoPadrao === 'online' ? 'primary' : 'default'}
                          label={
                            srvAtual.formatoPadrao === 'online'
                              ? '💻 Este serviço é realizado Online'
                              : '🏢 Este serviço é realizado Presencialmente'
                          }
                          sx={{ alignSelf: 'flex-start' }}
                        />
                      );
                    }
                    return null;
                  })()}
                </>
              )}

              <TextField
                label="Escolha a Data"
                type="date"
                InputLabelProps={{ shrink: true }}
                fullWidth
                value={data}
                onChange={(e) => {
                  setData(e.target.value);
                  setHorarioSelecionado('');
                }}
              />

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Horários Disponíveis
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {(info?.horariosDisponiveis || []).length === 0 ? (
                    <Stack spacing={1}>
                      <Typography variant="body2" color="text.secondary">
                        Nenhum horário livre nesta data. Tente outro dia ou entre na lista de espera.
                      </Typography>
                      <Button size="small" variant="outlined" onClick={() => setAba(1)} sx={{ alignSelf: 'flex-start' }}>
                        Entrar na Lista de Espera deste Profissional
                      </Button>
                    </Stack>
                  ) : (
                    info?.horariosDisponiveis.map((h) => (
                      <Chip
                        key={h}
                        label={h}
                        clickable
                        color={horarioSelecionado === h ? 'primary' : 'default'}
                        onClick={() => setHorarioSelecionado(h)}
                      />
                    ))
                  )}
                </Stack>
              </Box>

              <TextField
                label="Nome de quem será atendido"
                required
                fullWidth
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
              <TextField
                label="Responsável (opcional — caso seja para filho ou dependente)"
                fullWidth
                value={responsavel}
                onChange={(e) => setResponsavel(e.target.value)}
              />
              <TextField
                label="WhatsApp para lembrete (com DDD)"
                required
                fullWidth
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
              <TextField
                label="E-mail (opcional)"
                type="email"
                fullWidth
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <TurnstileWidget onVerify={setTurnstileToken} resetKey={resetKey} />

              <Typography variant="caption" color="text.secondary">
                🔒 <strong>LGPD:</strong> ao confirmar, você autoriza o uso dos dados informados (inclusive do
                responsável legal, quando aplicável) exclusivamente por{' '}
                <strong>{info?.agenda.nomeNegocio || 'este profissional'}</strong> para confirmar e lembrar seu
                atendimento.{' '}
                <Button
                  size="small"
                  sx={{ p: 0, minWidth: 'auto', textTransform: 'none', verticalAlign: 'baseline' }}
                  onClick={() => navigate('/privacidade')}
                >
                  Política de Privacidade
                </Button>
                .
              </Typography>

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={enviando || !horarioSelecionado}
              >
                {enviando ? 'Reservando...' : 'Confirmar Horário'}
              </Button>
            </Stack>
          )}

          {/* Motor Orgânico PLG */}
          <Divider sx={{ my: 3 }} />
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
              Agendamento organizado com <strong>Nesse Horário</strong> ({PUBLIC_DOMAIN})
            </Typography>
            <Button size="small" onClick={() => navigate('/entrar?modo=cadastro')}>
              Também atende com hora marcada? Crie sua agenda →
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};
