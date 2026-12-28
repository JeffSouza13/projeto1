insert into public.platform_permissions (key, name, description)
values
  ('clients.view', 'Consultar clientes', 'Permite visualizar clientes da plataforma.'),
  ('clients.create', 'Cadastrar clientes', 'Permite cadastrar novos clientes.'),
  ('clients.update', 'Editar clientes', 'Permite editar dados de clientes.'),
  ('systems.view', 'Consultar sistemas', 'Permite visualizar Sistemas Filhos.'),
  ('systems.create', 'Criar sistemas', 'Permite criar Sistemas Filhos.'),
  ('systems.update', 'Editar sistemas', 'Permite editar e suspender Sistemas Filhos.'),
  ('staff.manage', 'Gerenciar funcionários', 'Permite convidar e administrar funcionários.')
on conflict (key) do update set
  name = excluded.name,
  description = excluded.description;
