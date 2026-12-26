import { describe, expect, it } from 'vitest';
import { app, createPet, registerUser, request } from './helpers';

describe('PUT/PATCH/DELETE /api/pets/:id', () => {
  it('impede que um usuário edite o pet de outro', async () => {
    const dono = await registerUser();
    const intruso = await registerUser();
    const pet = await createPet(dono);

    const res = await request(app)
      .patch(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${intruso.token}`)
      .send({ name: 'Sequestrado' });

    expect(res.status).toBe(403);

    const depois = await request(app)
      .get(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${dono.token}`);
    expect(depois.body.name).toBe('Rex');
  });

  it('impede que um usuário exclua o pet de outro', async () => {
    const dono = await registerUser();
    const intruso = await registerUser();
    const pet = await createPet(dono);

    const res = await request(app)
      .delete(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${intruso.token}`);

    expect(res.status).toBe(403);

    const depois = await request(app)
      .get(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${dono.token}`);
    expect(depois.status).toBe(200);
  });

  it('aceita PATCH com um campo só, sem exigir o objeto inteiro', async () => {
    const dono = await registerUser();
    const pet = await createPet(dono);

    const res = await request(app)
      .patch(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${dono.token}`)
      .send({ name: 'Rex Atualizado' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Rex Atualizado');
    expect(res.body.breed).toBe('Vira-lata');
  });

  it('exige autenticação', async () => {
    const dono = await registerUser();
    const pet = await createPet(dono);

    const res = await request(app).patch(`/api/pets/${pet.id}`).send({ name: 'X' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/pets', () => {
  it('lista e conta só os pets de quem pede', async () => {
    const dono = await registerUser();
    const outro = await registerUser();
    const pet = await createPet(dono);
    await createPet(outro);

    const res = await request(app)
      .get('/api/pets')
      .set('Authorization', `Bearer ${dono.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.map((item: { id: string }) => item.id)).toEqual([pet.id]);
    expect(res.body.total).toBe(1);
    expect(JSON.stringify(res.body)).not.toContain(outro.email);
  });

  it('ignora userId de outra pessoa na query', async () => {
    const dono = await registerUser();
    const intruso = await registerUser();
    await createPet(dono);

    const res = await request(app)
      .get('/api/pets')
      .query({ userId: dono.id })
      .set('Authorization', `Bearer ${intruso.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

describe('GET /api/pets/:id', () => {
  it('não entrega o pet nem o contato do dono a outra pessoa', async () => {
    const dono = await registerUser();
    const intruso = await registerUser();
    const pet = await createPet(dono);

    const res = await request(app)
      .get(`/api/pets/${pet.id}`)
      .set('Authorization', `Bearer ${intruso.token}`);

    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain(dono.email);
  });

  it('devolve 404 quando o pet não existe', async () => {
    const usuario = await registerUser();

    const res = await request(app)
      .get('/api/pets/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${usuario.token}`);

    expect(res.status).toBe(404);
  });
});

describe('GET /api/pets/user/:userId', () => {
  it('impede que um usuário liste os pets de outro', async () => {
    const dono = await registerUser();
    const intruso = await registerUser();
    await createPet(dono);

    const res = await request(app)
      .get(`/api/pets/user/${dono.id}`)
      .set('Authorization', `Bearer ${intruso.token}`);

    expect(res.status).toBe(403);
  });
});
