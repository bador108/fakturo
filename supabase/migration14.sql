-- Odkaz pro účetní: tajný token, přes který účetní stáhne exporty (jen čtení)
alter table users add column if not exists accountant_token text unique;
