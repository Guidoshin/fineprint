// AI Connect's window, sign-in and error lines in Italian. The SDK ships five languages and lets a site word its own.

import type { AiConnectProviderProps, FailureMessages, ModuleMessages, PickerMessages } from '@tensorpass/aiconnect-react';

const messages: PickerMessages = {
  dir: 'ltr',
  title: 'Collega la tua AI', close: 'Chiudi', back: 'Indietro', help: 'Come funziona',
  aboutTitle: 'La tua AI, su questo sito',
  aboutPoints: [
    'I tuoi account AI restano nell’estensione AI Wallet, sul tuo computer.',
    'Questo sito chiede le risposte al wallet e non vede né le tue chiavi né le altre conversazioni.',
    'Scegli tu l’account per ogni sito e puoi disattivare un sito dal wallet in qualsiasi momento.',
  ],
  checking: 'Cerco {wallet}',
  connectTitle: 'Usa qui la tua AI', connectText: '{wallet} risponde a questo sito con l’abbonamento AI che paghi già.',
  connectButton: 'Collega {wallet}',
  waitingTitle: 'Continua in {wallet}', waitingText: 'La sua finestra è aperta. Questa pagina prosegue da sola.',
  installTitle: 'Usa qui il tuo abbonamento ChatGPT, Claude o Gemini',
  installText: (browser?: string) => `Aggiungi AI Wallet a ${browser ?? 'questo browser'} e questo sito risponde con `
    + 'l’abbonamento AI che paghi già: ChatGPT, Claude, Gemini, Grok e altri.',
  addToBrowser: (browser: string) => `Aggiungi a ${browser}`,
  installButton: 'Installa AI Wallet',
  safariAlreadyAdded: 'L’hai già aggiunto? Fai clic su AI Wallet nella barra di Safari e scegli di consentirlo sempre '
    + 'su ogni sito web.',
  phone: {
    appTitle: 'Usa la tua AI su questo dispositivo',
    appText: 'L’app TensorPass tiene i tuoi account AI su questo dispositivo e risponde ai siti che approvi. '
      + 'Installala, poi consenti AI Wallet in Safari per usare qui la tua AI.',
    appButton: 'Scarica l’app TensorPass',
    switchTitle: 'Continua in Safari o in AI Wallet',
    switchText: 'AI Wallet risponde ai siti in Safari e nella sua app. Apri questa pagina in una delle due.',
    appOnlyTitle: 'Continua in AI Wallet',
    appOnlyText: 'AI Wallet risponde ai siti nella sua app. Apri lì questa pagina.',
    safariButton: 'Apri in Safari', appBrowserButton: 'Apri in AI Wallet',
  },
  android: {
    title: 'Usa la tua AI su questo telefono',
    text: 'Questo sito risponde tramite l’app TensorPass di questo telefono, con i tuoi account AI.',
    button: 'Usa TensorPass',
    blockedTitle: 'Consenti a questo sito di raggiungere l’app TensorPass',
    blockedText: 'Questo browser impedisce al sito di raggiungere le app di questo telefono. In Chrome tocca Altro, poi '
      + 'le impostazioni del sito, poi Autorizzazioni, e consenti le app sul dispositivo. Il pulsante Usa TensorPass '
      + 'torna qui quando il sito è autorizzato.',
    allowLine: 'Quando il browser chiede se questo sito può accedere ad altre app e servizi del dispositivo, tocca '
      + 'Consenti.',
  },
  refusals: {
    declined: {
      title: 'Hai rifiutato questo sito',
      text: 'Per usare qui la tua AI, collegala di nuovo e approva il sito in {wallet}.', action: 'Collega di nuovo',
    },
    closed: {
      title: 'La finestra di {wallet} è stata chiusa',
      text: 'Riaprila per finire di collegare questo sito.', action: 'Apri {wallet}',
    },
    interrupted: {
      title: '{wallet} si è fermato prima della fine',
      text: 'Riaprilo per finire di collegare questo sito.', action: 'Apri {wallet}',
    },
    failed: { title: '{wallet} non è riuscito a collegarsi', text: '', action: 'Riprova' },
  },
};

const webMessages: NonNullable<AiConnectProviderProps['webMessages']> = {
  offerTitle: 'Oppure usa un account qui', signInWith: 'Accedi con {account}',
  signingInTitle: 'Continua nella finestra di {account}',
  signingInText: 'Accedi in quella finestra. Questa pagina prosegue da sola.',
  cancel: 'Annulla',
  answers: { tensorpass: 'Risponde il tuo piano TensorPass', openrouter: 'Risponde il tuo account OpenRouter' },
  storedText: 'Questo sito conserva il tuo accesso in questo browser, e gli script del sito possono leggerlo. '
    + 'L’estensione AI Wallet tiene i suoi account fuori dalla portata dei siti.',
  signOut: 'Esci',
  failures: {
    declined: 'Hai annullato l’accesso a {account}.',
    failed: '{account} non ha completato l’accesso. Riprova.',
    expired: 'L’accesso a {account} ha richiesto troppo tempo. Riprova.',
  },
  activeKey: {
    text: 'Sei uscito da questo sito. La tua chiave {account} funziona finché non la elimini.',
    link: 'Elimina la chiave su {account}',
  },
  plan: {
    title: 'Il tuo account TensorPass non ha ancora un piano',
    text: 'Scegli un piano per avere qui la risposta. La tua domanda resta salvata e riceve risposta quando il piano è '
      + 'attivo.',
    weekTitle: 'Hai usato le risposte gratuite di questa settimana',
    weekText: 'Scegli un piano per avere qui la risposta. La tua domanda resta salvata e riceve risposta quando il '
      + 'piano è attivo. Le risposte gratuite tornano lunedì.',
    choose: 'Scegli {plan}', perMonth: '{price} al mese',
    waiting: 'Completa nella scheda di TensorPass. Questa chat risponde quando il piano è attivo.',
    failed: 'TensorPass non ha inviato i suoi piani. Riprova.',
  },
  free: {
    intro: 'Questo sito risponde gratis alle tue prime domande, senza accesso.',
    left: 'Risposte gratuite rimaste su questo sito: {count}', leftOne: '1 risposta gratuita rimasta su questo sito',
    title: 'Continua la conversazione',
    used: 'Hai usato le risposte gratuite di questo sito. Accedi con TensorPass per averne 5 a settimana su ogni sito '
      + 'che lo usa.',
    busy: 'Per oggi le risposte gratuite di questo sito sono in pausa. Accedi con TensorPass per averne 5 a settimana '
      + 'su ogni sito che lo usa.',
    refused: 'Qui le risposte gratuite non sono disponibili. Accedi con TensorPass per averne 5 a settimana su ogni '
      + 'sito che lo usa.',
    continueWith: 'Continua con TensorPass', ownAi: 'Oppure usa la tua AI',
  },
};

const failureMessages: FailureMessages = {
  codes: {
    plan_inactive: 'Il tuo piano TensorPass non è attivo. Scegli un piano in {wallet} per continuare a usarlo.',
    plan_budget_spent: 'Il tuo piano TensorPass ha esaurito il budget del mese. Passa a un piano più grande in {wallet} '
      + 'o aspetta il mese prossimo.',
    plan_level_not_included: 'Il tuo piano TensorPass non include questo livello di intelligenza. Scegline un altro in '
      + '{wallet} o passa a un piano più grande.',
    free_used: 'Hai usato le risposte gratuite di questo sito. Accedi per continuare.',
    free_busy: 'Per oggi le risposte gratuite di questo sito sono in pausa. Accedi per continuare.',
    free_refused: 'Qui le risposte gratuite non sono disponibili. Accedi per continuare.',
    free_week_used: 'Hai usato le risposte gratuite di questa settimana. Scegli un piano TensorPass per continuare.',
    account_signed_out: '{account} ti ha disconnesso. Accedi di nuovo a {account} in {wallet}, poi riprova.',
    account_key_invalid: 'La tua chiave API di {account} è stata rifiutata. Sostituiscila in {wallet}, poi riprova.',
    account_no_credit: 'Il tuo account {account} non ha più credito. Aggiungine su {account} o scegli un altro account '
      + 'in {wallet}.',
    account_limit: '{account} ha raggiunto per ora il limite di utilizzo. Riprova più tardi o scegli un altro account '
      + 'in {wallet}.',
    conversation_too_long: 'Questa conversazione è più lunga di quanto {account} possa leggere. Iniziane una nuova o '
      + 'invia meno file.',
    provider_down: '{account} al momento non risponde. Riprova tra poco.',
    provider_unreachable: 'Non riesco a raggiungere {account}. Controlla la connessione a internet, poi riprova.',
    model_unavailable: '{account} non offre questo modello. Scegli un altro modello per questo sito in {wallet}.',
    provider_refused: '{account} non ha potuto rispondere a questa domanda. Riprova o scegli un altro account in '
      + '{wallet}.',
    answer_interrupted: 'La risposta si è fermata prima della fine. Chiedi di nuovo per averla intera.',
    site_busy: 'Questo sito sta facendo troppe domande insieme. Aspetta un momento, poi riprova.',
    site_daily_limit: 'Questo sito ha usato tutta l’AI consentita per oggi. Alza il limite giornaliero nelle '
      + 'impostazioni di {wallet} o riprova domani.',
    site_dictation_limit: 'Questo sito ha usato i minuti di dettatura di oggi. Scrivi la domanda o alza il limite nelle '
      + 'impostazioni di {wallet}.',
    wallet_locked: '{wallet} è bloccato. Sbloccalo, poi riprova.',
    wallet_not_set_up: '{wallet} non è ancora configurato. Aprilo per configurarlo, poi riprova.',
    no_account: '{wallet} non ha ancora un account AI. Aggiungine uno in {wallet}, poi riprova.',
    account_removed: 'L’account che rispondeva è stato rimosso da {wallet}. Chiedi di nuovo per usarne un altro.',
    site_not_connected: 'Questo sito non è ancora collegato alla tua AI. Collegalo, poi riprova.',
    approval_needed: '{wallet} ha bisogno della tua approvazione per questo sito. Fai clic su Collega la tua AI per '
      + 'approvarlo.',
    site_declined: 'Hai rifiutato questo sito in {wallet}. Collegalo di nuovo per approvarlo.',
    wallet_window_closed: 'La finestra di {wallet} si è chiusa prima della fine. Collega di nuovo per completare.',
    wallet_stopped: '{wallet} si è fermato prima della fine. Riprova.',
    answer_stopped: 'La risposta è stata fermata in {wallet}. Chiedi di nuovo quando vuoi.',
    wallet_updated: '{wallet} è stato aggiornato. Ricarica questa pagina per continuare a usarlo.',
    wallet_error: '{wallet} non ha potuto rispondere. Riprova tra poco.',
    dictation_unavailable: '{account} non accetta la dettatura. Scrivi la domanda o scegli in {wallet} un account che '
      + 'la supporta.',
    site_tools_failed: 'Gli strumenti di questo sito non rispondono. Riprova tra poco.',
    tool_images_unsupported: '{account} non può vedere le immagini degli strumenti di questo sito. In {wallet} scegli '
      + 'un modello che legge le immagini, poi riprova.',
  },
  local: {
    approval_needed: 'TensorPass ha bisogno della tua approvazione per questo sito. Tocca la notifica di TensorPass per '
      + 'approvarlo.',
    wallet_window_closed: 'TensorPass si è chiuso prima della fine. Tocca di nuovo Usa TensorPass per completare.',
    wallet_stopped: 'TensorPass ha smesso di rispondere su questo telefono. Aprilo, poi riprova.',
  },
  web: {
    plan_inactive: 'Il tuo piano TensorPass non è attivo. Scegli un piano per continuare a usarlo.',
    plan_budget_spent: 'Il tuo piano TensorPass ha esaurito il budget del mese. Passa a un piano più grande o aspetta il '
      + 'mese prossimo.',
    plan_level_not_included: 'Il tuo piano TensorPass non include questo livello di intelligenza. Passa a un piano più '
      + 'grande per usarlo.',
    account_signed_out: '{account} ti ha disconnesso. Collega di nuovo la tua AI per accedere.',
    account_no_credit: 'Il tuo account {account} non ha più credito. Aggiungine su '
      + 'https://openrouter.ai/settings/credits o esci per collegare un altro account.',
    account_limit: '{account} ha raggiunto per ora il limite di utilizzo. Riprova più tardi.',
    model_unavailable: '{account} non offre il modello che usa questo sito. Collega un altro account o riprova più '
      + 'tardi.',
    provider_refused: '{account} non ha potuto rispondere a questa domanda. Riprova tra poco.',
    dictation_unavailable: '{account} non accetta la dettatura. Scrivi la domanda.',
    tool_images_unsupported: '{account} non può vedere le immagini degli strumenti di questo sito. Fai una domanda che '
      + 'non richiede immagini.',
  },
  generic: 'Qualcosa è andato storto. Riprova tra poco.',
};

// The button's label lives with the chat's words. The site draws its own chat, so the label is all it needs, and the
// provider fills in the rest.
const moduleMessages = { connect: 'Collega la tua AI' } as ModuleMessages;

export const AI_CONNECT_IT = { messages, webMessages, failureMessages, moduleMessages };
