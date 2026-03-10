-- Trigger para criar perfil automaticamente ao cadastrar usuário (Magic Link, Email, etc)
-- Rode este script no Editor SQL do Supabase

-- 1. Cria a função que será chamada pelo trigger
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

-- 2. Cria o trigger na tabela auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
