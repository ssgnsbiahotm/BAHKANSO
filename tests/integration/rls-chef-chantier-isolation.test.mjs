import { test, beforeAll, afterAll } from 'vitest';
import { expect } from 'vitest';
import { adminClient, signInAs, authedClient, createTestUser } from './setup.mjs';

// Chef de chantier rattaché au site A : il ne doit PAS pouvoir lire les
// dépenses du site B (isolation site via RLS sur expenses).
let siteA;
let siteB;
let chefA;
let expenseB;

beforeAll(async () => {
  // Créer 2 sites distincts
  const { data: sA } = await adminClient
    .from('sites')
    .insert({ name: 'Site A Chef Chantier Test' })
    .select()
    .single();
  siteA = sA;
  const { data: sB } = await adminClient
    .from('sites')
    .insert({ name: 'Site B Chef Chantier Test' })
    .select()
    .single();
  siteB = sB;

  // Créer un chef_chantier rattaché au site A
  chefA = await createTestUser('chef-siteA-iso@test.local', 'Test1234!', 'chef_chantier', siteA.id);

  // Créer une dépense sur le site B (via admin, contourne RLS)
  const { data: eB } = await adminClient
    .from('expenses')
    .insert({
      reference: 'DEP-B-CHEF-001',
      amount: 700,
      currency: 'XOF',
      status: 'brouillon',
      site_id: siteB.id,
      created_by: chefA.appUser.id,
    })
    .select()
    .single();
  expenseB = eB;
});

afterAll(async () => {
  if (expenseB) {
    await adminClient.from('expenses').delete().eq('id', expenseB.id);
  }
  if (chefA?.appUser) {
    await adminClient.from('app_users').delete().eq('id', chefA.appUser.id);
  }
  if (chefA?.authUser) {
    await adminClient.auth.admin.deleteUser(chefA.authUser.id);
  }
  if (siteA) {
    await adminClient.from('sites').delete().eq('id', siteA.id);
  }
  if (siteB) {
    await adminClient.from('sites').delete().eq('id', siteB.id);
  }
});

test('chef_chantier du site A ne peut PAS SELECT les expenses du site B (RLS)', async () => {
  const token = await signInAs('chef-siteA-iso@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { data, error } = await client
    .from('expenses')
    .select('id')
    .eq('site_id', siteB.id);
  // RLS filtre les lignes : 0 dépense du site B visible pour le chef du site A
  expect(error).toBeNull();
  expect(data).toHaveLength(0);
});

test('chef_chantier du site A ne peut PAS SELECT les expenses du site B (sans filtre site_id)', async () => {
  const token = await signInAs('chef-siteA-iso@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { data, error } = await client.from('expenses').select('id');
  // Même sans filtre explicite, RLS masque les lignes du site B
  expect(error).toBeNull();
  const siteBIds = (data || []).map((r) => r.id);
  expect(siteBIds).not.toContain(expenseB.id);
});
