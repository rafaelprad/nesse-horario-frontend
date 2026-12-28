import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  pt: {
    translation: {
      brand: 'Nesse Horário',
      tagline: 'Agenda online, controle de pacotes e lembretes no WhatsApp sem risco de bloqueio.',
      nav: {
        inicio: 'Início',
        painel: 'Minha Agenda',
        planos: 'Planos',
        admin: 'Admin SaaS',
        entrar: 'Entrar',
        sair: 'Sair'
      },
      status: {
        online: 'Online',
        offline: 'Modo Offline',
        sincronizando: 'Sincronizando...'
      }
    }
  },
  en: {
    translation: {
      brand: 'Nesse Horário',
      tagline: 'Online scheduling, session packages and ban-free manual WhatsApp reminders.',
      nav: {
        inicio: 'Home',
        painel: 'My Schedule',
        planos: 'Plans',
        admin: 'SaaS Admin',
        entrar: 'Sign In',
        sair: 'Sign Out'
      },
      status: {
        online: 'Online',
        offline: 'Offline Mode',
        sincronizando: 'Syncing...'
      }
    }
  },
  es: {
    translation: {
      brand: 'Nesse Horário',
      tagline: 'Agenda online, control de paquetes y recordatorios manuales en WhatsApp sin bloqueo.',
      nav: {
        inicio: 'Inicio',
        painel: 'Mi Agenda',
        planos: 'Planes',
        admin: 'Admin SaaS',
        entrar: 'Ingresar',
        sair: 'Salir'
      },
      status: {
        online: 'En línea',
        offline: 'Modo Sin Conexión',
        sincronizando: 'Sincronizando...'
      }
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'pt',
    interpolation: { escapeValue: false }
  });

export default i18n;
