import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { getByLabelText, getByText } from '@testing-library/dom';

const html = `
  <form id="city-form">
    <label for="city-input">Ciudad</label>
    <input id="city-input" name="city" />
    <button type="submit">Buscar</button>
  </form>
  <section id="result" class="result hidden">
    <span id="city-name"></span>
    <span id="temperature"></span>
    <span id="wind-speed"></span>
    <span id="wind-direction"></span>
    <span id="time"></span>
  </section>
  <div id="message" class="message"></div>
`;

describe('Aplicación de clima', () => {
  beforeEach(async () => {
    document.body.innerHTML = html;
    vi.resetModules();
    global.fetch = vi.fn();
    await import('./script.js');
  });

  it('muestra un error cuando el campo de ciudad está vacío', async () => {
    const form = document.getElementById('city-form');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getByText(document.body, /Ingresa el nombre de una ciudad/i)).toBeTruthy();
  });

  it('consulta la API y muestra el resultado cuando la ciudad existe', async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ latitude: 40.4168, longitude: -3.7038 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: {
            temperature: 20.5,
            windspeed: 10.7,
            winddirection: 180,
            time: '2026-07-28T12:00',
          },
        }),
      });

    const cityInput = getByLabelText(document.body, /ciudad/i);
    await userEvent.type(cityInput, 'Madrid');
    await userEvent.click(getByText(document.body, /buscar/i));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getByText(document.body, /Clima cargado correctamente/i)).toBeTruthy();
    expect(document.getElementById('city-name').textContent).toBe('Madrid');
    expect(document.getElementById('temperature').textContent).toBe('20.5');
    expect(document.getElementById('wind-speed').textContent).toBe('10.7');
    expect(document.getElementById('wind-direction').textContent).toBe('180');
    expect(document.getElementById('time').textContent).toBe('2026-07-28T12:00');
    expect(document.getElementById('result').classList.contains('hidden')).toBe(false);
  });

  it('muestra error cuando la geocodificación no devuelve resultados', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [] }),
    });

    const cityInput = getByLabelText(document.body, /ciudad/i);
    await userEvent.type(cityInput, 'CiudadInventada');
    await userEvent.click(getByText(document.body, /buscar/i));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getByText(document.body, /No se encontró la ciudad/i)).toBeTruthy();
    expect(document.getElementById('result').classList.contains('hidden')).toBe(true);
  });

  it('muestra error genérico cuando fetch lanza una excepción', async () => {
    fetch.mockRejectedValueOnce(new Error('fallo de red'));

    const cityInput = getByLabelText(document.body, /ciudad/i);
    await userEvent.type(cityInput, 'Lima');
    await userEvent.click(getByText(document.body, /buscar/i));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getByText(document.body, /Ocurrió un error al obtener el clima/i)).toBeTruthy();
    expect(document.getElementById('result').classList.contains('hidden')).toBe(true);
  });

  it('codifica correctamente el nombre de la ciudad en la URL de geocodificación', async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ latitude: 51.5074, longitude: -0.1278 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: {
            temperature: 16,
            windspeed: 5,
            winddirection: 90,
            time: '2026-07-28T12:00',
          },
        }),
      });

    const cityInput = getByLabelText(document.body, /ciudad/i);
    await userEvent.type(cityInput, 'Nueva York');
    await userEvent.click(getByText(document.body, /buscar/i));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetch.mock.calls[0][0]).toContain('name=Nueva%20York');
  });
});
