-- Schema foundation for a future authenticated Supabase repository.
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table public.company_memberships (
  company_id uuid references public.companies on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create index company_memberships_user_idx on public.company_memberships (user_id);
alter table public.companies enable row level security;
alter table public.company_memberships enable row level security;
create policy read_own_membership on public.company_memberships for select to authenticated
  using (user_id = (select auth.uid()));
create policy read_member_company on public.companies for select to authenticated
  using (exists (select 1 from public.company_memberships m where m.company_id = companies.id));

-- Each business FK includes company_id so references cannot cross workspaces.
do $$
declare relation_name text;
begin
  foreach relation_name in array array[
    'projects', 'material_categories', 'materials', 'requirements', 'suppliers',
    'purchases', 'purchase_lines', 'deliveries', 'delivery_lines', 'invoices',
    'invoice_lines', 'payments', 'payment_allocations', 'documents', 'document_links',
    'activity_events'
  ] loop
    execute format('create table public.%I (
      company_id uuid not null references public.companies,
      id uuid not null default gen_random_uuid(),
      created_at timestamptz not null default now(),
      primary key (company_id, id)
    )', relation_name);
    execute format('alter table public.%I enable row level security', relation_name);
    execute format('create policy member_read on public.%I for select to authenticated
      using (exists (select 1 from public.company_memberships m where m.company_id = %I.company_id))',
      relation_name, relation_name);
  end loop;
end $$;

-- Write policies are intentionally absent until authenticated transaction RPCs
-- implement membership roles, over-delivery and over-allocation checks.
alter table public.projects
  add column name text not null check (length(trim(name)) > 0),
  add column location text not null default '',
  add column status text not null check (status in ('active','completed','planned')),
  add column budget_amd bigint not null default 0 check (budget_amd >= 0);

alter table public.material_categories
  add column name text not null,
  add unique (company_id, name);

alter table public.materials
  add column category_id uuid not null,
  add column name text not null,
  add column unit text not null check (unit in ('bag','piece','ton','m','m2','m3','kg','set')),
  add column specification text not null default '',
  add foreign key (company_id, category_id) references public.material_categories;

alter table public.requirements
  add column project_id uuid not null,
  add column material_id uuid not null,
  add column quantity numeric(15,3) not null check (quantity > 0),
  add column required_on date,
  add unique (company_id, project_id, material_id),
  add foreign key (company_id, project_id) references public.projects,
  add foreign key (company_id, material_id) references public.materials;

alter table public.suppliers
  add column name text not null,
  add column location text not null default '',
  add column contact text not null default '',
  add column phone text not null default '',
  add column email text not null default '';

alter table public.purchases
  add column project_id uuid not null,
  add column supplier_id uuid not null,
  add column ordered_on date not null,
  add column expected_on date,
  add column tax_bps integer not null check (tax_bps between 0 and 10000),
  add column discount_bps integer not null check (discount_bps between 0 and 10000),
  add check (expected_on is null or expected_on >= ordered_on),
  add unique (company_id, id, project_id, supplier_id),
  add foreign key (company_id, project_id) references public.projects,
  add foreign key (company_id, supplier_id) references public.suppliers;

alter table public.purchase_lines
  add column purchase_id uuid not null,
  add column material_id uuid not null,
  add column quantity numeric(15,3) not null check (quantity > 0),
  add column unit_price_amd bigint not null check (unit_price_amd >= 0),
  add unique (company_id, id, purchase_id),
  add foreign key (company_id, purchase_id) references public.purchases,
  add foreign key (company_id, material_id) references public.materials;

alter table public.deliveries
  add column purchase_id uuid not null,
  add column delivered_on date not null,
  add unique (company_id, id, purchase_id),
  add foreign key (company_id, purchase_id) references public.purchases;

alter table public.delivery_lines
  add column delivery_id uuid not null,
  add column purchase_id uuid not null,
  add column purchase_line_id uuid not null,
  add column quantity numeric(15,3) not null check (quantity > 0),
  add unique (company_id, delivery_id, purchase_line_id),
  add foreign key (company_id, delivery_id, purchase_id) references public.deliveries (company_id, id, purchase_id),
  add foreign key (company_id, purchase_line_id, purchase_id) references public.purchase_lines (company_id, id, purchase_id);

alter table public.invoices
  add column supplier_id uuid not null,
  add column number text not null check (length(trim(number)) > 0),
  add column issued_on date not null,
  add unique (company_id, id, supplier_id),
  add foreign key (company_id, supplier_id) references public.suppliers;
create unique index invoice_number_by_supplier on public.invoices (company_id, supplier_id, lower(trim(number)));

alter table public.invoice_lines
  add column invoice_id uuid not null,
  add column supplier_id uuid not null,
  add column project_id uuid not null,
  add column purchase_id uuid,
  add column material_id uuid,
  add column amount_amd bigint not null check (amount_amd > 0),
  add foreign key (company_id, invoice_id, supplier_id) references public.invoices (company_id, id, supplier_id),
  add foreign key (company_id, purchase_id, project_id, supplier_id) references public.purchases (company_id, id, project_id, supplier_id),
  add foreign key (company_id, project_id) references public.projects,
  add foreign key (company_id, material_id) references public.materials;

alter table public.payments
  add column supplier_id uuid not null,
  add column reference text not null default '',
  add column paid_on date not null,
  add unique (company_id, id, supplier_id),
  add foreign key (company_id, supplier_id) references public.suppliers;

alter table public.payment_allocations
  add column payment_id uuid not null,
  add column invoice_id uuid not null,
  add column supplier_id uuid not null,
  add column amount_amd bigint not null check (amount_amd > 0),
  add unique (company_id, payment_id, invoice_id),
  add foreign key (company_id, payment_id, supplier_id) references public.payments (company_id, id, supplier_id),
  add foreign key (company_id, invoice_id, supplier_id) references public.invoices (company_id, id, supplier_id);

alter table public.documents
  add column original_name text not null,
  add column mime_type text not null,
  add column object_path text not null unique,
  add column type text not null check (type in ('estimate','specification','photo','certificate','quotation','order','invoice','delivery','contract','receipt','other')),
  add column status text not null check (status in ('review','linked')),
  add check (split_part(object_path, '/', 1) = company_id::text);

alter table public.document_links
  add column document_id uuid not null,
  add column project_id uuid,
  add column material_id uuid,
  add column supplier_id uuid,
  add column purchase_id uuid,
  add column invoice_id uuid,
  add column payment_id uuid,
  add check (num_nonnulls(project_id, material_id, supplier_id, purchase_id, invoice_id, payment_id) = 1),
  add unique nulls not distinct (company_id, document_id, project_id, material_id, supplier_id, purchase_id, invoice_id, payment_id),
  add foreign key (company_id, document_id) references public.documents,
  add foreign key (company_id, project_id) references public.projects,
  add foreign key (company_id, material_id) references public.materials,
  add foreign key (company_id, supplier_id) references public.suppliers,
  add foreign key (company_id, purchase_id) references public.purchases,
  add foreign key (company_id, invoice_id) references public.invoices,
  add foreign key (company_id, payment_id) references public.payments;

alter table public.activity_events
  add column actor_id uuid references auth.users,
  add column kind text not null,
  add column label text not null,
  add column references_json jsonb not null default '[]';

insert into storage.buckets (id,name,public) values ('workspace-documents','workspace-documents',false);
create policy member_original_read on storage.objects for select to authenticated using (
  bucket_id = 'workspace-documents'
  and exists (select 1 from public.documents d where d.object_path = objects.name)
);
