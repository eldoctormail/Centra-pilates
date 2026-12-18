# Capturas de la app de alumnas (Centra)

Comparación de la app de alumnas con la referencia; las capturas de Centra llevan datos ficticios, en formato argentino (es-AR, pesos, hora de Buenos Aires), a tamaño iPhone 16 Pro (402×874 pt).
Son de Chrome de escritorio emulando un iPhone, no de la app nativa.

Vienen de `docs/referencia-momence/` del original. Cada imagen es **izquierda: fotograma del vídeo de referencia (app Momence), tal cual · derecha: captura de Centra**. En los fotogramas se difuminaron el nombre, el correo y el teléfono de la cuenta que aparece (g01 y g02). La mitad de Centra reemplaza a la de Tentare (marca, pesos, es-AR, Mercado Pago).

Para rehacerlas (build con el env de `ci.yml` y `NEXT_PUBLIC_LOCALE=es-AR`, `NEXT_PUBLIC_MONEDA=ARS`, `NEXT_PUBLIC_ZONA_HORARIA=America/Argentina/Buenos_Aires`, sin `NEXT_PUBLIC_APP_CAPA_GLOBAL`):

```sh
CAPTURAS=/tmp/capturas E2E_USA_BUILD=1 npx playwright test e2e/referencia-momence.spec.ts
```

| Imagen | Pantalla |
|---|---|
| `g01-cuenta` | `/app/cuenta` |
| `g02-info-personal` | `/app/cuenta/datos` |
| `g03-bandeja` | `/app/bandeja` |
| `g04-feed` | `/app/feed` |
| `g05-inicio` | `/app/inicio` |
| `g07-hoja-estudios` | selector de estudio en `/app/inicio` |
| `g08-amigas` | `/portal/<slug>/amigas` |
| `g09-mis-bonos` | `/portal/<slug>/bonos` (Mi plan) |
| `g10-metodos-pago` | `/portal/<slug>/perfil/pago` |
| `g11-asistencia` | `/app/cuenta/asistencia` |
| `g13-feed-detalle` | Comunidad del estudio |
| `e01-inicio` | `/portal/<slug>` |
| `e02-clases` | `/portal/<slug>/reservar` |
| `e03-membresias` | `/portal/<slug>/comprar` |
| `e04-a-la-carta` | `/portal/<slug>/ondemand` |
| `e05-tarjeta-regalo` | `/portal/<slug>/regalo` |
| `e07-detalle-clase` | detalle de una clase |
| `e08-mensajes` | `/portal/<slug>/mensajes` |
| `e12-hoja-compra` | hoja de compra (Mercado Pago) |
| `e13-hoja-reserva` | hoja de reserva |
| `e18-regalo-importes` | importes de la tarjeta regalo |
