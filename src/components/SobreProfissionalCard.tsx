import React from 'react';
import { Box, Typography, Stack, Avatar, Chip, Button, Divider } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';
import VerifiedIcon from '@mui/icons-material/Verified';

export interface SobreProfissionalData {
  titulo?: string | null;
  bio?: string | null;
  especialidades?: string[];
  fotoUrl?: string | null;
  instagram?: string | null;
  site?: string | null;
}

interface SobreProfissionalCardProps {
  nomeNegocio: string;
  tipoPessoa?: 'PF' | 'PJ';
  categoria?: string | null;
  endereco?: string | null;
  sobre?: SobreProfissionalData | null;
  onAgendarClick?: () => void;
}

function normalizarUrl(url: string): string {
  const limpo = url.trim();
  if (/^https?:\/\//i.test(limpo)) return limpo;
  return `https://${limpo}`;
}

function normalizarInstagram(insta: string): { label: string; href: string } {
  const limpo = insta.trim();
  if (/^https?:\/\//i.test(limpo)) {
    return { label: 'Instagram', href: limpo };
  }
  const handle = limpo.replace(/^@/, '');
  return { label: `@${handle}`, href: `https://instagram.com/${handle}` };
}

export const SobreProfissionalCard: React.FC<SobreProfissionalCardProps> = ({
  nomeNegocio,
  tipoPessoa,
  categoria,
  endereco,
  sobre,
  onAgendarClick
}) => {
  const iniciais = (nomeNegocio || 'NH')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const temConteudoSobre = Boolean(
    sobre?.titulo ||
      sobre?.bio ||
      (sobre?.especialidades && sobre.especialidades.length > 0) ||
      sobre?.instagram ||
      sobre?.site
  );

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Avatar
          src={sobre?.fotoUrl || undefined}
          alt={nomeNegocio}
          sx={{
            width: 72,
            height: 72,
            bgcolor: 'primary.main',
            fontSize: 24,
            fontWeight: 800
          }}
        >
          {iniciais}
        </Avatar>
        <Box>
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
            <Typography variant="h6" fontWeight={800}>
              {nomeNegocio}
            </Typography>
            <VerifiedIcon color="primary" fontSize="small" />
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" mt={0.5} flexWrap="wrap" useFlexGap>
            {categoria && <Chip size="small" label={categoria} color="primary" variant="outlined" />}
            {tipoPessoa && (
              <Chip
                size="small"
                label={tipoPessoa === 'PJ' ? 'Empresa / Clínica (PJ)' : 'Profissional Autônomo (PF)'}
              />
            )}
          </Stack>
        </Box>
      </Stack>

      {sobre?.titulo && (
        <Typography variant="subtitle1" fontWeight={700} color="primary.dark">
          {sobre.titulo}
        </Typography>
      )}

      {sobre?.bio ? (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}
        >
          {sobre.bio}
        </Typography>
      ) : !temConteudoSobre ? (
        <Typography variant="body2" color="text.secondary">
          Atendimento profissional com hora marcada organizado pelo Nesse Horário.
        </Typography>
      ) : null}

      {sobre?.especialidades && sobre.especialidades.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" gutterBottom>
            ESPECIALIDADES & DIFERENCIAIS
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {sobre.especialidades.map((esp) => (
              <Chip key={esp} size="small" label={esp} sx={{ bgcolor: '#F0FDFA', color: '#0F766E', fontWeight: 600 }} />
            ))}
          </Stack>
        </Box>
      )}

      {(endereco || sobre?.instagram || sobre?.site) && (
        <>
          <Divider />
          <Stack spacing={1}>
            {endereco && (
              <Stack direction="row" spacing={1} alignItems="center">
                <LocationOnIcon fontSize="small" color="action" />
                <Typography variant="body2" color="text.secondary">
                  {endereco}
                </Typography>
              </Stack>
            )}
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              {sobre?.instagram && (() => {
                const ig = normalizarInstagram(sobre.instagram);
                return (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<InstagramIcon />}
                    href={ig.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {ig.label}
                  </Button>
                );
              })()}
              {sobre?.site && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<LanguageIcon />}
                  href={normalizarUrl(sobre.site)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Site / Portfólio
                </Button>
              )}
            </Stack>
          </Stack>
        </>
      )}

      {onAgendarClick && (
        <Button variant="contained" size="large" onClick={onAgendarClick}>
          Agendar Horário com {nomeNegocio}
        </Button>
      )}
    </Stack>
  );
};
