/* Collegamento al database Supabase (Fase 3).
   url: il "Project URL" del progetto. key: la chiave "publishable".
   Queste due sono fatte per stare in una pagina pubblica: i dati sono protetti dalle regole (RLS) del database.
   NON mettere mai qui la chiave "secret" / "service_role" né la password del database.
   Se restano vuote, l'app funziona come prima, solo su questo dispositivo. */
window.CSC_CONFIG = {
  url: "https://bgbbtwywzjmnvwpddset.supabase.co",
  key: "sb_publishable_IHkZPnVqP-L0UZZmJak_NA_EiuZYZ8S"
};
