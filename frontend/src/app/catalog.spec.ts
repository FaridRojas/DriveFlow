import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { Api } from './api';
import { Catalog } from './catalog';

async function openCatalog(section: string) {
  const api = {
    all: vi.fn(async () => []),
    call: vi.fn(async () => ({ items: [], total: 0 })),
  };
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: Api, useValue: api }],
  });
  const fixture = TestBed.createComponent(Catalog);
  const catalog = fixture.componentInstance;
  catalog.type = section;
  fixture.detectChanges();
  await fixture.whenStable();
  const root: HTMLElement = fixture.nativeElement;
  function fill(label: string, value: string) {
    const field = Array.from(root.querySelectorAll('label')).find((element) =>
      element.textContent.trim().startsWith(label),
    );
    const input = field!.querySelector('input,select') as HTMLInputElement | HTMLSelectElement;
    input.value = value;
    input.dispatchEvent(new Event(input.tagName === 'INPUT' ? 'input' : 'change'));
  }
  async function submit() {
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }
  return { api, catalog, fixture, fill, submit };
}

describe('Campos numéricos de los catálogos', () => {
  it.each([0, 12500])('envía %i km como número al crear un vehículo', async (km) => {
    const { api, fill, submit } = await openCatalog('vehicles');
    fill('Placa', 'QA0001');
    fill('Modelo', 'Compacto');
    fill('Transmisión', 'MANUAL');
    fill('Kilometraje', String(km));
    await submit();
    expect(api.call).toHaveBeenCalledWith('vehicles', 'POST', {
      plate: 'QA0001',
      model: 'Compacto',
      transmission: 'MANUAL',
      odometerKm: km,
    });
  });

  it('envía únicamente el kilometraje editado como entero', async () => {
    const { api, catalog, fixture, fill, submit } = await openCatalog('vehicles');
    catalog.edit({
      id: 'v',
      plate: 'QA0001',
      model: 'Compacto',
      transmission: 'MANUAL',
      odometerKm: 0,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fill('Kilometraje', '100');
    await submit();
    expect(api.call).toHaveBeenCalledWith('vehicles/v', 'PATCH', { odometerKm: 100 });
  });

  it.each(['', '-1', '2.5', '2147483648'])(
    'rechaza el kilometraje «%s» sin enviarlo',
    async (km) => {
      const { api, catalog, fill, submit } = await openCatalog('vehicles');
      fill('Kilometraje', km);
      await submit();
      expect(api.call).not.toHaveBeenCalledWith('vehicles', 'POST', expect.anything());
      expect(catalog.message).toContain('Kilometraje');
    },
  );

  it('mantiene las horas y el valor del curso como números', async () => {
    const { api, fill, submit } = await openCatalog('courses');
    fill('Código', 'A2');
    fill('Curso', 'Conducción');
    fill('Horas prácticas', '10');
    fill('Horas teóricas', '0');
    fill('Tarifa COP', '120000');
    await submit();
    expect(api.call).toHaveBeenCalledWith('courses', 'POST', {
      code: 'A2',
      name: 'Conducción',
      practiceHours: 10,
      theoryHours: 0,
      feeCop: 120000,
    });
  });

  it.each([
    ['windows', 'Semanas', 'repeatWeeks'],
    ['theory-sessions', 'Plazas', 'capacity'],
  ])('envía las cantidades de %s como números', async (section, label, key) => {
    const { api, fill, submit } = await openCatalog(section);
    fill(label, '3');
    await submit();
    expect(api.call).toHaveBeenCalledWith(section, 'POST', expect.objectContaining({ [key]: 3 }));
  });

  it('permite omitir las semanas para una jornada sin repetición', async () => {
    const { api, fill, submit } = await openCatalog('windows');
    fill('Inicio', '2027-01-05T08:00');
    fill('Fin', '2027-01-05T10:00');
    fill('Semanas', '');
    await submit();
    expect(api.call).toHaveBeenCalledWith('windows', 'POST', {
      startsAt: '2027-01-05T08:00:00-05:00',
      endsAt: '2027-01-05T10:00:00-05:00',
    });
  });
});
