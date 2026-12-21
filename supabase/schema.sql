-- Schema Supabase completo per OkToEat
-- I profili familiari, le allergie e le foto restano esclusivamente sul dispositivo (GDPR Art. 9).

-- ============================================================
-- 1. LISTA SPESA CONDIVISA (accesso blindato solo tramite RPC)
-- ============================================================
create table if not exists public.shared_shopping_items (
  id text primary key,
  family_code text not null,
  name text not null,
  barcode text,
  checked boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_shared_shopping_family_code
  on public.shared_shopping_items (family_code);

alter table public.shared_shopping_items enable row level security;

drop policy if exists "Allow anon shopping sync by family_code" on public.shared_shopping_items;
revoke all on public.shared_shopping_items from anon, authenticated;

create or replace function public.get_shopping_items(p_family_code text)
returns table (
  id text,
  family_code text,
  name text,
  barcode text,
  checked boolean,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_family_code is null or p_family_code !~ '^OKTO-[A-Z0-9]{4,8}$' then
    raise exception 'Invalid family code';
  end if;

  return query
    select s.id, s.family_code, s.name, s.barcode, s.checked, s.updated_at
    from public.shared_shopping_items s
    where s.family_code = p_family_code
    order by s.checked asc, s.updated_at desc
    limit 250;
end;
$$;

create or replace function public.upsert_shopping_items(
  p_family_code text,
  p_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_id text;
  v_name text;
  v_barcode text;
  v_checked boolean;
  v_updated_at timestamptz;
begin
  if p_family_code is null or p_family_code !~ '^OKTO-[A-Z0-9]{4,8}$' then
    raise exception 'Invalid family code';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Invalid items payload';
  end if;

  if jsonb_array_length(p_items) > 250 then
    raise exception 'Too many items';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_id := left(coalesce(v_item->>'id', ''), 80);
    v_name := left(trim(coalesce(v_item->>'name', '')), 200);
    v_barcode := nullif(left(trim(coalesce(v_item->>'barcode', '')), 32), '');
    v_checked := coalesce((v_item->>'checked')::boolean, false);
    v_updated_at := coalesce(nullif(v_item->>'updated_at', '')::timestamptz, now());

    if v_id = '' or v_name = '' then
      continue;
    end if;

    insert into public.shared_shopping_items (id, family_code, name, barcode, checked, updated_at)
    values (v_id, p_family_code, v_name, v_barcode, v_checked, v_updated_at)
    on conflict (id) do update
      set name = excluded.name,
          barcode = excluded.barcode,
          checked = excluded.checked,
          updated_at = excluded.updated_at
      where public.shared_shopping_items.family_code = p_family_code;
  end loop;
end;
$$;

create or replace function public.delete_shopping_item(
  p_family_code text,
  p_item_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_family_code is null or p_family_code !~ '^OKTO-[A-Z0-9]{4,8}$' then
    raise exception 'Invalid family code';
  end if;

  delete from public.shared_shopping_items
  where family_code = p_family_code
    and id = p_item_id;
end;
$$;

revoke all on function public.get_shopping_items(text) from public;
revoke all on function public.upsert_shopping_items(text, jsonb) from public;
revoke all on function public.delete_shopping_item(text, text) from public;

grant execute on function public.get_shopping_items(text) to anon, authenticated;
grant execute on function public.upsert_shopping_items(text, jsonb) to anon, authenticated;
grant execute on function public.delete_shopping_item(text, text) to anon, authenticated;

-- ============================================================
-- 2. CATALOGO RICETTE CLOUD (sola lettura per l'app)
-- ============================================================
create table if not exists public.recipes (
  id text primary key,
  category text not null check (category in ('breakfast', 'first', 'second', 'quick', 'dessert')),
  prep_minutes integer not null default 20,
  servings integer not null default 2,
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium')),
  icon text not null default 'restaurant-outline',
  accent_color text not null default '#3B5BDB',
  title_it text not null,
  title_en text not null,
  subtitle_it text not null,
  subtitle_en text not null,
  image_url text,
  allergens text[] not null default '{}',
  traces text[] not null default '{}',
  ingredients jsonb not null default '[]'::jsonb,
  steps_it text[] not null default '{}',
  steps_en text[] not null default '{}',
  substitutions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_recipes_category on public.recipes (category);

alter table public.recipes enable row level security;

drop policy if exists "Public read recipes" on public.recipes;
create policy "Public read recipes"
  on public.recipes
  for select
  to anon, authenticated
  using (true);

insert into public.recipes (
  id, category, prep_minutes, servings, difficulty, icon, accent_color,
  title_it, title_en, subtitle_it, subtitle_en, image_url,
  allergens, traces, ingredients, steps_it, steps_en, substitutions
) values
(
  'risotto-zafferano', 'first', 25, 2, 'easy', 'flame-outline', '#F59F00',
  'Risotto cremoso allo zafferano', 'Creamy saffron risotto',
  'Naturalmente senza glutine, mantecato con burro o olio EVO.',
  'Naturally gluten-free, finished with butter or extra virgin olive oil.',
  null,
  array['milk', 'lactose'], array['celery'],
  '[
    {"name":{"it":"Riso Carnaroli","en":"Carnaroli rice"},"quantity":{"it":"180 g","en":"180 g"}},
    {"name":{"it":"Brodo vegetale caldo","en":"Hot vegetable broth"},"quantity":{"it":"650 ml","en":"650 ml"}},
    {"name":{"it":"Zafferano","en":"Saffron"},"quantity":{"it":"1 bustina","en":"1 pinch"}},
    {"name":{"it":"Cipolla dorata","en":"Yellow onion"},"quantity":{"it":"1/2","en":"1/2"}},
    {"name":{"it":"Burro","en":"Butter"},"quantity":{"it":"25 g","en":"25 g"},"allergenIds":["milk","lactose"]},
    {"name":{"it":"Parmigiano grattugiato","en":"Grated Parmesan"},"quantity":{"it":"30 g","en":"30 g"},"allergenIds":["milk"]}
  ]'::jsonb,
  array['Trita la cipolla e falla appassire con olio EVO.','Tosta il riso 2 minuti mescolando.','Aggiungi il brodo caldo un mestolo alla volta per 16 minuti.','Unisci lo zafferano sciolto nel brodo a 3 minuti dalla fine.','Manteca a fuoco spento con burro freddo e parmigiano.'],
  array['Finely chop and soften the onion in olive oil.','Toast the rice for 2 minutes while stirring.','Add hot broth gradually for 16 minutes.','Stir in dissolved saffron 3 minutes before the end.','Finish off the heat with cold butter and Parmesan.'],
  '[
    {"allergenId":"lactose","tip":{"it":"Usa burro senza lattosio o olio EVO; il Parmigiano stagionato 30+ mesi è naturalmente privo di lattosio.","en":"Use lactose-free butter or olive oil; 30+ month Parmesan is naturally lactose-free."}},
    {"allergenId":"milk","tip":{"it":"Manteca con 2 cucchiai di olio EVO freddo e lievito alimentare.","en":"Finish with 2 tbsp cold olive oil and nutritional yeast."}}
  ]'::jsonb
),
(
  'bowl-quinoa-avocado', 'quick', 15, 2, 'easy', 'leaf-outline', '#0CA678',
  'Bowl mediterranea quinoa e avocado', 'Mediterranean quinoa & avocado bowl',
  'Piatto unico fresco, leggero e privo dei 14 allergeni principali.',
  'Fresh one-bowl meal free from all top 14 allergens.',
  null,
  array[]::text[], array[]::text[],
  '[
    {"name":{"it":"Quinoa","en":"Quinoa"},"quantity":{"it":"140 g","en":"140 g"}},
    {"name":{"it":"Avocado maturo","en":"Ripe avocado"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Pomodorini datterini","en":"Cherry tomatoes"},"quantity":{"it":"150 g","en":"150 g"}},
    {"name":{"it":"Ceci cotti","en":"Cooked chickpeas"},"quantity":{"it":"160 g","en":"160 g"}},
    {"name":{"it":"Olio EVO, limone e origano","en":"Olive oil, lemon & oregano"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Sciacqua la quinoa e cuocila in acqua bollente per 12 minuti.','Scola e lascia intiepidire.','Taglia avocado e pomodorini.','Componi le bowl con ceci, verdure e condisci con olio e limone.'],
  array['Rinse quinoa and simmer for 12 minutes.','Drain and let cool slightly.','Dice avocado and halve cherry tomatoes.','Assemble bowls with chickpeas and dress with olive oil and lemon.'],
  '[]'::jsonb
),
(
  'salmone-limone-patate', 'second', 25, 2, 'easy', 'fish-outline', '#1098AD',
  'Salmone al forno con limone e patate', 'Baked lemon salmon with potatoes',
  'Senza glutine e senza latticini, tutto in una sola teglia.',
  'Gluten-free and dairy-free sheet-pan dinner.',
  null,
  array['fish'], array[]::text[],
  '[
    {"name":{"it":"Filetti di salmone","en":"Salmon fillets"},"quantity":{"it":"300 g","en":"300 g"},"allergenIds":["fish"]},
    {"name":{"it":"Patate novelle","en":"Baby potatoes"},"quantity":{"it":"350 g","en":"350 g"}},
    {"name":{"it":"Limone bio","en":"Organic lemon"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Rosmarino e olio EVO","en":"Rosemary & olive oil"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Taglia le patate a spicchi sottili e infornale a 200 °C per 12 minuti.','Aggiungi i filetti di salmone con fettine di limone.','Cuoci altri 12 minuti finché il salmone è tenero.'],
  array['Slice potatoes thinly and roast at 200 °C for 12 minutes.','Add salmon fillets topped with lemon slices.','Bake 12 more minutes until tender.'],
  '[]'::jsonb
),
(
  'pollo-curry-cocco', 'second', 25, 2, 'easy', 'restaurant-outline', '#E8590C',
  'Pollo al curry e latte di cocco', 'Coconut curry chicken',
  'Cremoso senza panna né burro, servito con riso basmati.',
  'Creamy dairy-free curry served with basmati rice.',
  null,
  array[]::text[], array['mustard'],
  '[
    {"name":{"it":"Petto di pollo a bocconcini","en":"Diced chicken breast"},"quantity":{"it":"300 g","en":"300 g"}},
    {"name":{"it":"Latte di cocco","en":"Coconut milk"},"quantity":{"it":"200 ml","en":"200 ml"}},
    {"name":{"it":"Curry dolce","en":"Mild curry powder"},"quantity":{"it":"2 cucchiaini","en":"2 tsp"}},
    {"name":{"it":"Riso basmati","en":"Basmati rice"},"quantity":{"it":"140 g","en":"140 g"}}
  ]'::jsonb,
  array['Cuoci il riso basmati per assorbimento.','Rosola il pollo in padella con olio e scalogno.','Aggiungi il curry e mescola 1 minuto.','Versa il latte di cocco e cuoci 12 minuti a fuoco dolce.'],
  array['Cook basmati rice.','Brown chicken with olive oil and shallot.','Stir in curry powder for 1 minute.','Pour in coconut milk and simmer gently for 12 minutes.'],
  '[{"allergenId":"mustard","tip":{"it":"Usa curcuma, cumino e coriandolo puri se sei allergico alla senape.","en":"Use pure turmeric, cumin, and coriander if allergic to mustard."}}]'::jsonb
),
(
  'pasta-pesto-zucchine', 'first', 20, 2, 'easy', 'nutrition-outline', '#0CA678',
  'Pasta al pesto cremoso di zucchine', 'Pasta with creamy zucchini pesto',
  'Senza latte né frutta a guscio: cremosità 100% vegetale.',
  'Dairy-free and nut-free silky green sauce.',
  null,
  array['gluten'], array[]::text[],
  '[
    {"name":{"it":"Pasta di grano duro","en":"Durum wheat pasta"},"quantity":{"it":"180 g","en":"180 g"},"allergenIds":["gluten"]},
    {"name":{"it":"Zucchine","en":"Zucchinis"},"quantity":{"it":"2","en":"2"}},
    {"name":{"it":"Basilico fresco","en":"Fresh basil"},"quantity":{"it":"1 mazzetto","en":"1 bunch"}},
    {"name":{"it":"Olio EVO e scorza di limone","en":"Olive oil & lemon zest"},"quantity":{"it":"3 cucchiai","en":"3 tbsp"}}
  ]'::jsonb,
  array['Salta le zucchine a rondelle 8 minuti con olio e sale.','Cuoci la pasta al dente tenendo un mestolo d’acqua.','Frulla zucchine, basilico, olio e poca acqua di cottura.','Manteca la pasta e completa con scorza di limone.'],
  array['Sauté sliced zucchinis for 8 minutes.','Cook pasta al dente reserving some water.','Blend zucchinis, basil, olive oil, and pasta water.','Toss pasta with sauce and lemon zest.'],
  '[{"allergenId":"gluten","tip":{"it":"Usa pasta certificata senza glutine di mais e riso.","en":"Swap for certified gluten-free corn and rice pasta."}}]'::jsonb
),
(
  'pancake-senza-lattosio', 'breakfast', 15, 2, 'easy', 'cafe-outline', '#3B5BDB',
  'Pancake soffici con bevanda di riso', 'Fluffy rice-milk pancakes',
  'Colazione veloce senza latte né lattosio.',
  'Quick 15-minute dairy-free breakfast pancakes.',
  null,
  array['gluten', 'eggs'], array[]::text[],
  '[
    {"name":{"it":"Farina tipo 0","en":"Wheat flour"},"quantity":{"it":"120 g","en":"120 g"},"allergenIds":["gluten"]},
    {"name":{"it":"Uova","en":"Eggs"},"quantity":{"it":"2","en":"2"},"allergenIds":["eggs"]},
    {"name":{"it":"Bevanda di riso","en":"Rice drink"},"quantity":{"it":"150 ml","en":"150 ml"}},
    {"name":{"it":"Lievito per dolci","en":"Baking powder"},"quantity":{"it":"1 cucchiaino","en":"1 tsp"}}
  ]'::jsonb,
  array['Sbatti uova e bevanda di riso.','Incorpora farina e lievito setacciati.','Cuoci un mestolino per volta in padella antiaderente 2 minuti per lato.'],
  array['Whisk eggs and rice drink.','Sift in flour and baking powder.','Cook small ladles in a non-stick pan 2 minutes per side.'],
  '[
    {"allergenId":"gluten","tip":{"it":"Usa 120 g di farina di riso o mix gluten-free.","en":"Use 120 g rice flour or gluten-free blend."}},
    {"allergenId":"eggs","tip":{"it":"Sostituisci con 1 banana matura schiacciata + 1 cucchiaio d’olio.","en":"Swap eggs for 1 mashed ripe banana + 1 tbsp oil."}}
  ]'::jsonb
),
(
  'porridge-avena-frutti', 'breakfast', 10, 1, 'easy', 'sunny-outline', '#D6336C',
  'Porridge tiepido ai frutti di bosco', 'Warm berry oat porridge',
  'Senza latte e senza uova, pronto in 10 minuti.',
  'Dairy-free, egg-free quick morning bowl.',
  null,
  array[]::text[], array['gluten', 'tree_nuts'],
  '[
    {"name":{"it":"Fiocchi d’avena certificati senza glutine","en":"Certified GF rolled oats"},"quantity":{"it":"50 g","en":"50 g"}},
    {"name":{"it":"Acqua o bevanda di riso","en":"Water or rice drink"},"quantity":{"it":"220 ml","en":"220 ml"}},
    {"name":{"it":"Frutti di bosco","en":"Mixed berries"},"quantity":{"it":"80 g","en":"80 g"}}
  ]'::jsonb,
  array['Cuoci fiocchi d’avena e liquido per 6 minuti a fuoco dolce.','Mescola finché diventa cremoso.','Completa con frutti di bosco e cannella.'],
  array['Simmer oats and liquid for 6 minutes.','Stir until creamy.','Top with berries and cinnamon.'],
  '[{"allergenId":"gluten","tip":{"it":"Controlla la spiga barrata sull’avena o usa fiocchi di grano saraceno.","en":"Use certified GF oats or buckwheat flakes."}}]'::jsonb
),
(
  'frittata-zucchine-menta', 'quick', 15, 2, 'easy', 'timer-outline', '#F59F00',
  'Frittata morbida zucchine e menta', 'Soft zucchini & mint frittata',
  'Salva-cena senza glutine e senza latticini.',
  'Quick gluten-free and dairy-free dinner.',
  null,
  array['eggs'], array[]::text[],
  '[
    {"name":{"it":"Uova","en":"Eggs"},"quantity":{"it":"4","en":"4"},"allergenIds":["eggs"]},
    {"name":{"it":"Zucchine","en":"Zucchinis"},"quantity":{"it":"2","en":"2"}},
    {"name":{"it":"Menta fresca","en":"Fresh mint"},"quantity":{"it":"8 foglie","en":"8 leaves"}}
  ]'::jsonb,
  array['Salta le zucchine sottili 5 minuti in padella.','Sbatti le uova con sale, pepe e menta.','Versa in padella, copri e cuoci 4 minuti, poi gira e completa 2 minuti.'],
  array['Sauté thin zucchini slices for 5 minutes.','Beat eggs with salt, pepper, and mint.','Pour over zucchinis, cover 4 minutes, flip and finish 2 minutes.'],
  '[]'::jsonb
),
(
  'polpette-lenticchie-rosse', 'second', 30, 2, 'medium', 'sparkles-outline', '#E8590C',
  'Polpette di lenticchie rosse al forno', 'Baked red lentil patties',
  '100% vegetali, senza uova, lattosio e glutine.',
  'Plant-based, egg-free, dairy-free, and gluten-free.',
  null,
  array[]::text[], array[]::text[],
  '[
    {"name":{"it":"Lenticchie rosse decorticate","en":"Split red lentils"},"quantity":{"it":"180 g","en":"180 g"}},
    {"name":{"it":"Carota","en":"Carrot"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Farina di ceci","en":"Chickpea flour"},"quantity":{"it":"2 cucchiai","en":"2 tbsp"}}
  ]'::jsonb,
  array['Cuoci le lenticchie in poca acqua 12 minuti finché asciutte.','Schiaccia con carota grattugiata, farina di ceci e paprika.','Forma polpette e inforna a 190 °C per 18 minuti.'],
  array['Simmer lentils 12 minutes until dry.','Mash with grated carrot, chickpea flour, and paprika.','Shape patties and bake at 190 °C for 18 minutes.'],
  '[]'::jsonb
),
(
  'torta-acqua-limone', 'dessert', 40, 6, 'easy', 'ice-cream-outline', '#AE3EC9',
  'Torta soffice al limone all’acqua', 'Soft water-based lemon cake',
  'Senza latte, burro e uova: soffice e profumata.',
  'Milk-free, butter-free, and egg-free lemon cake.',
  null,
  array['gluten'], array[]::text[],
  '[
    {"name":{"it":"Farina tipo 0","en":"Wheat flour"},"quantity":{"it":"250 g","en":"250 g"},"allergenIds":["gluten"]},
    {"name":{"it":"Acqua","en":"Water"},"quantity":{"it":"230 ml","en":"230 ml"}},
    {"name":{"it":"Zucchero","en":"Sugar"},"quantity":{"it":"130 g","en":"130 g"}},
    {"name":{"it":"Olio di girasole","en":"Sunflower oil"},"quantity":{"it":"70 ml","en":"70 ml"}},
    {"name":{"it":"Limone bio e lievito","en":"Organic lemon & baking powder"},"quantity":{"it":"1 + 16 g","en":"1 + 16 g"}}
  ]'::jsonb,
  array['Mescola acqua, olio, zucchero, succo e scorza di limone.','Incorpora farina e lievito setacciati.','Cuoci in stampo da 20 cm a 180 °C per 35 minuti.'],
  array['Whisk water, oil, sugar, lemon juice, and zest.','Fold in flour and baking powder.','Bake in a 20 cm tin at 180 °C for 35 minutes.'],
  '[{"allergenId":"gluten","tip":{"it":"Sostituisci con 250 g di mix senza glutine per torte.","en":"Swap for 250 g gluten-free cake flour blend."}}]'::jsonb
),
(
  'pasta-ceci-tradizione', 'first', 25, 2, 'easy', 'heart-outline', '#3B5BDB',
  'Pasta e ceci cremosa al rosmarino', 'Creamy rosemary pasta e ceci',
  'Comfort food senza latticini né uova.',
  'Dairy-free, egg-free Italian comfort classic.',
  null,
  array['gluten'], array['celery'],
  '[
    {"name":{"it":"Ditalini","en":"Short pasta"},"quantity":{"it":"150 g","en":"150 g"},"allergenIds":["gluten"]},
    {"name":{"it":"Ceci cotti","en":"Cooked chickpeas"},"quantity":{"it":"240 g","en":"240 g"}},
    {"name":{"it":"Passata di pomodoro","en":"Tomato passata"},"quantity":{"it":"100 ml","en":"100 ml"}},
    {"name":{"it":"Rosmarino, aglio e olio EVO","en":"Rosemary, garlic & olive oil"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Profuma l’olio con aglio e rosmarino.','Cuoci ceci e passata con acqua calda 8 minuti e frulla un terzo dei ceci.','Cala la pasta direttamente in pentola fino a cottura cremosa.'],
  array['Infuse olive oil with garlic and rosemary.','Simmer chickpeas and passata 8 minutes, blending a third.','Cook pasta directly in the pot until creamy.'],
  '[{"allergenId":"gluten","tip":{"it":"Usa pasta corta senza glutine o riso originario.","en":"Use gluten-free short pasta or rice."}}]'::jsonb
),
(
  'mousse-cioccolato-avocado', 'dessert', 10, 2, 'easy', 'star-outline', '#495057',
  'Crema al cacao fondente e banana', 'Dark cocoa & banana mousse',
  'Dessert al cucchiaio in 10 minuti privo dei 14 allergeni.',
  '10-minute spoon dessert free from top 14 allergens.',
  null,
  array[]::text[], array['soy', 'tree_nuts'],
  '[
    {"name":{"it":"Avocado maturo","en":"Ripe avocado"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Banana matura","en":"Ripe banana"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Cacao amaro","en":"Cocoa powder"},"quantity":{"it":"25 g","en":"25 g"}},
    {"name":{"it":"Sciroppo d’acero","en":"Maple syrup"},"quantity":{"it":"2 cucchiai","en":"2 tbsp"}}
  ]'::jsonb,
  array['Frulla avocado, banana, cacao e sciroppo d’acero fino a ottenere una mousse lucida.','Raffredda 15 minuti in frigo prima di servire.'],
  array['Blend avocado, banana, cocoa, and maple syrup until silky.','Chill 15 minutes before serving.'],
  '[]'::jsonb
),
(
  'vellutata-zucca-patate', 'first', 25, 2, 'easy', 'flame-outline', '#E8590C',
  'Vellutata di zucca, patate e rosmarino', 'Creamy pumpkin & potato soup',
  'Naturalmente senza glutine, senza lattosio e 100% vegetale.',
  'Naturally gluten-free, dairy-free, and plant-based.',
  null,
  array[]::text[], array[]::text[],
  '[
    {"name":{"it":"Zucca pulita a cubetti","en":"Diced pumpkin"},"quantity":{"it":"400 g","en":"400 g"}},
    {"name":{"it":"Patate","en":"Potatoes"},"quantity":{"it":"180 g","en":"180 g"}},
    {"name":{"it":"Cipolla bionda","en":"Yellow onion"},"quantity":{"it":"1/2","en":"1/2"}},
    {"name":{"it":"Olio EVO e rosmarino","en":"Olive oil & rosemary"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Soffriggi dolcemente la cipolla con olio EVO.','Aggiungi zucca e patate a cubetti, copri con acqua calda e cuoci 20 minuti.','Frulla a immersione fino a renderla vellutata e servi con olio a crudo e rosmarino.'],
  array['Soften onion in olive oil.','Add diced pumpkin and potatoes, cover with hot water and simmer 20 minutes.','Blend smooth and drizzle with olive oil and rosemary.'],
  '[]'::jsonb
),
(
  'pollo-limone-erbe', 'second', 20, 2, 'easy', 'restaurant-outline', '#F59F00',
  'Straccetti di pollo al limone e timo', 'Lemon & thyme chicken strips',
  'Secondo leggero pronto in 20 minuti senza glutine né latticini.',
  'Light 20-minute gluten-free and dairy-free main.',
  null,
  array[]::text[], array[]::text[],
  '[
    {"name":{"it":"Petto di pollo a straccetti","en":"Chicken breast strips"},"quantity":{"it":"320 g","en":"320 g"}},
    {"name":{"it":"Limone (succo e scorza)","en":"Lemon juice & zest"},"quantity":{"it":"1","en":"1"}},
    {"name":{"it":"Fecola di patate o amido di mais","en":"Cornstarch"},"quantity":{"it":"1 cucchiaio","en":"1 tbsp"}},
    {"name":{"it":"Timo, olio EVO e sale","en":"Thyme, olive oil & salt"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Infarina leggermente gli straccetti nell’amido di mais.','Rosolali in padella con olio EVO per 5 minuti a fuoco vivace.','Sfuma con succo di limone e poca acqua calda, cuoci 3 minuti fino a creare una salsina cremosa.'],
  array['Lightly dust chicken strips with cornstarch.','Sear in olive oil for 5 minutes.','Deglaze with lemon juice and a splash of hot water until glossy.'],
  '[]'::jsonb
),
(
  'riso-venere-verdure', 'quick', 25, 2, 'easy', 'leaf-outline', '#1098AD',
  'Riso Venere saltato con zucchine e carote', 'Black rice stir-fry with veggies',
  'Naturalmente privo dei 14 allergeni, ottimo anche freddo.',
  'Naturally free from all top 14 allergens, great warm or cold.',
  null,
  array[]::text[], array[]::text[],
  '[
    {"name":{"it":"Riso Venere integrale","en":"Italian black rice"},"quantity":{"it":"160 g","en":"160 g"}},
    {"name":{"it":"Zucchine","en":"Zucchinis"},"quantity":{"it":"2","en":"2"}},
    {"name":{"it":"Carote","en":"Carrots"},"quantity":{"it":"2","en":"2"}},
    {"name":{"it":"Olio EVO, basilico e limone","en":"Olive oil, basil & lemon"},"quantity":{"it":"q.b.","en":"to taste"}}
  ]'::jsonb,
  array['Lessa il riso Venere in acqua salata secondo i tempi in confezione.','Taglia zucchine e carote a dadini e saltale 8 minuti in padella con olio EVO.','Unisci il riso scolato, mescola 2 minuti e profuma con basilico e scorza di limone.'],
  array['Boil black rice in salted water until tender.','Dice zucchinis and carrots and sauté for 8 minutes.','Toss drained rice with veggies, basil, and lemon zest.'],
  '[]'::jsonb
)
on conflict (id) do nothing;
