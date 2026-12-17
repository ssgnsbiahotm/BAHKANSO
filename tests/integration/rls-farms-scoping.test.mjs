import { test, beforeAll, afterAll } from 'vitest';
import { expect } from 'vitest';
import {
  adminClient,
  signInAs,
  authedClient,
  createTestUser,
} from './setup.mjs';

let farmA;
let farmB;
let siteA;
let siteB;
let gestionnaireA;
let adminGlobal;
let docA;
let docB;
let docNone;

beforeAll(async () => {
  // Deux exploitations distinctes
  const { data: fA } = await adminClient
    .from('farms')
    .insert({ name: 'Ferme A Test' })
    .select()
    .single();
  farmA = fA;
  const { data: fB } = await adminClient
    .from('farms')
    .insert({ name: 'Ferme B Test' })
    .select()
    .single();
  farmB = fB;

  // Un site par exploitation
  const { data: sA } = await adminClient
    .from('sites')
    .insert({ name: 'Site A Test', farm_id: farmA.id })
    .select()
    .single();
  siteA = sA;
  const { data: sB } = await adminClient
    .from('sites')
    .insert({ name: 'Site B Test', farm_id: farmB.id })
    .select()
    .single();
  siteB = sB;

  // Gestionnaire rattaché au site A (donc à la ferme A via user_farms)
  gestionnaireA = await createTestUser(
    'gestionnaire-farms@test.local',
    'Test1234!',
    'gestionnaire',
    siteA.id
  );

  // Administrateur global
  adminGlobal = await createTestUser(
    'admin-farms@test.local',
    'Test1234!',
    'administrateur',
    siteA.id
  );

  // docA : attribué à la ferme A (visible du gestionnaire)
  const { data: dA } = await adminClient
    .from('documents')
    .insert({
      reference: `DOC-A-${Date.now()}`,
      name: 'Justificatif ferme A',
      type: 'facture',
      status: 'ajouté',
      site_id: siteA.id,
      farm_id: farmA.id,
      uploaded_by: gestionnaireA.appUser.id,
    })
    .select()
    .single();
  docA = dA;

  // docB : attribué à la ferme B (lisible publiquement via documents_select_public_linked)
  const { data: dB } = await adminClient
    .from('documents')
    .insert({
      reference: `DOC-B-${Date.now()}`,
      name: 'Justificatif ferme B',
      type: 'facture',
      status: 'ajouté',
      site_id: siteB.id,
      farm_id: farmB.id,
      uploaded_by: gestionnaireA.appUser.id,
    })
    .select()
    .single();
  docB = dB;

  // docNone : site étranger (site B) et non attribué (farm_id NULL) →
  // invisible au gestionnaire (ni son site, ni sa ferme, ni public-linked)
  const { data: dN } = await adminClient
    .from('documents')
    .insert({
      reference: `DOC-NONE-${Date.now()}`,
      name: 'Justificatif non attribué',
      type: 'facture',
      status: 'ajouté',
      site_id: siteB.id,
      farm_id: null,
      uploaded_by: gestionnaireA.appUser.id,
    })
    .select()
    .single();
  docNone = dN;
});

afterAll(async () => {
  // Nettoyage dans l'ordre inverse des FK
  for (const d of [docA, docB, docNone]) {
    if (d) {
      await adminClient.from('documents').delete().eq('id', d.id);
    }
  }
  for (const u of [gestionnaireA, adminGlobal]) {
    if (u?.appUser) {
      await adminClient.from('app_users').delete().eq('id', u.appUser.id);
    }
    if (u?.authUser) {
      await adminClient.auth.admin.deleteUser(u.authUser.id);
    }
  }
  if (siteA) {
    await adminClient.from('sites').delete().eq('id', siteA.id);
  }
  if (siteB) {
    await adminClient.from('sites').delete().eq('id', siteB.id);
  }
  if (farmA) {
    await adminClient.from('farms').delete().eq('id', farmA.id);
  }
  if (farmB) {
    await adminClient.from('farms').delete().eq('id', farmB.id);
  }
});

test('gestionnaire voit ses documents de ferme et pas les non-attribués', async () => {
  const token = await signInAs('gestionnaire-farms@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { data, error } = await client.from('documents').select('id, farm_id');
  expect(error).toBeNull();
  const ids = (data || []).map((d) => d.id);
  expect(ids).toContain(docA.id);
  expect(ids).not.toContain(docNone.id);
  // Aucun document renvoyé ne doit être non attribué (farm_id NULL)
  for (const d of data || []) {
    expect(d.farm_id).not.toBeNull();
  }
});

test('administrateur voit tous les documents (toutes fermes)', async () => {
  const token = await signInAs('admin-farms@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { data, error } = await client.from('documents').select('id, farm_id');
  expect(error).toBeNull();
  const ids = (data || []).map((d) => d.id);
  expect(ids).toContain(docA.id);
  expect(ids).toContain(docB.id);
});

test('document lié à un site de ferme X porte farm_id = ferme X (cohérence)', async () => {
  const { data: afterA, error: errA } = await adminClient
    .from('documents')
    .select('farm_id')
    .eq('id', docA.id)
    .single();
  expect(errA).toBeNull();
  expect(afterA.farm_id).toBe(farmA.id);

  const { data: afterB, error: errB } = await adminClient
    .from('documents')
    .select('farm_id')
    .eq('id', docB.id)
    .single();
  expect(errB).toBeNull();
  expect(afterB.farm_id).toBe(farmB.id);
});

test('gestionnaire ne peut pas INSERT un document lié à une ferme étrangère', async () => {
  const reference = `DOC-REJECT-${Date.now()}`;
  const token = await signInAs('gestionnaire-farms@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { error } = await client.from('documents').insert({
    reference,
    name: 'Tentative ferme B interdite',
    type: 'facture',
    status: 'ajouté',
    site_id: siteB.id, // site étranger
    farm_id: farmB.id, // ferme étrangère
    uploaded_by: gestionnaireA.appUser.id,
  });
  expect(error).not.toBeNull();
  // Le document n'a pas été créé côté admin
  const { data: check } = await adminClient
    .from('documents')
    .select('id')
    .eq('reference', reference);
  expect(check).toHaveLength(0);
});

test('user_farms interdit l auto-élargissement (INSERT non admin refusé)', async () => {
  const token = await signInAs('gestionnaire-farms@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { error } = await client.from('user_farms').insert({
    user_id: gestionnaireA.appUser.id,
    farm_id: farmB.id, // ferme à laquelle le gestionnaire n'appartient pas
  });
  expect(error).not.toBeNull();
});

test('current_user_farm_id() cohérent avec user_farms après backfill', async () => {
  const token = await signInAs('gestionnaire-farms@test.local', 'Test1234!');
  const client = await authedClient(token);
  const { data, error } = await client.rpc('current_user_farm_id');
  expect(error).toBeNull();
  expect(data).toBe(farmA.id);
});
