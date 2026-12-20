import { home } from './api';
describe('Navegación por perfil', () => {
  it.each([
    ['STUDENT', '/alumno/inicio'],
    ['ADMIN', '/admin/agenda'],
    ['INSTRUCTOR', '/instructor/agenda'],
  ])('%s', (role, path) => expect(home(role)).toBe(path));
});
