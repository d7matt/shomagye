-- 0005_auto_profile_creation.sql

-- Function to handle new user profile creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  -- Only insert if the necessary metadata is present to avoid constraint violations
  -- We check for full_name, school_id, and role
  if (new.raw_user_meta_data->>'full_name' is not null AND
      new.raw_user_meta_data->>'school_id' is not null AND
      new.raw_user_meta_data->>'role' is not null) then
    insert into public.profiles (id, full_name, school_id, role)
    values (
      new.id,
      new.raw_user_meta_data->>'full_name',
      (new.raw_user_meta_data->>'school_id')::uuid,
      (new.raw_user_meta_data->>'role')
    );
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Trigger to call the function after a user is created
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
