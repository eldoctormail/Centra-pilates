# Asistencia con lector de huellas ZKTeco

Tus clientes ponen el dedo en el lector y Centra les marca la asistencia en la clase que tienen reservada. Apagado de serie:
lo enciende la dueña en **Calendario › Control de acceso › Asistencia con huella** (también se llega desde
Configuración › Integraciones › Lector de huellas).

## Cómo funciona

1. El lector manda cada marcación a Centra por el protocolo **ADMS / Push** de ZKTeco (`/iclock/cdata`).
2. Centra busca qué cliente es ese **ID de usuario del lector** (se vincula a mano en la misma pantalla).
3. Con la misma regla que el QR de la puerta (`lib/acceso/escanear-servidor.ts`): si tiene reserva confirmada o clase fija
   en una clase que empieza dentro de la próxima hora o está en curso, se marca **ASISTIDA**. Si no tiene reserva, la reserva
   es de otra clase, la ficha está desactivada o tiene un recibo impago (cuando el estudio bloquea por impago), **no se marca
   nada** y queda en el historial de accesos y en «Marcaciones de hoy» para que recepción decida.
4. Si el lector reenvía la misma marcación, no se procesa dos veces (clave única estudio + lector + ID + hora).

La huella **no** sale del lector: Centra solo pide marcaciones (`TransFlag=TransData AttLog`) y no guarda las altas ni las
plantillas que el equipo pueda mandar.

## Conectar el lector

- Tiene que ser un modelo con **ADMS / Push** (en el menú aparece «Servidor en la nube» o «ADMS»). Muchos K40/F18 vienen con
  firmware solo «standalone» (puerto 4370, sin Push): esos necesitan el programa puente (abajo) o cambiar de firmware.
- En el equipo: Menú › Comunicación › Configuración del servidor en la nube. **Dirección**: la IP o el dominio de Centra.
  **Puerto**: el de la app (en el servidor propio, `APP_PORT`, de serie 3000). HTTPS solo si Centra va por https y el equipo lo soporta.
- Alta del equipo en Centra con su **número de serie** (etiqueta o Menú › Información del sistema).
- La **fecha y hora del equipo** tienen que ser las del estudio: la hora llega sin zona y se lee como hora del estudio.

## Seguridad

El protocolo Push no lleva contraseña: el equipo solo dice su número de serie. Centra solo procesa un número de serie dado
de alta, activo, en un estudio con la función encendida; a cualquier otro le contesta igual pero no hace nada. Hay límite por
IP. Para más seguridad: que el puerto solo sea accesible desde la red del estudio, o usar el programa puente con token.

### Programa puente (opcional)

`POST /api/huella/marcaciones` con `Authorization: Bearer zkh_…` (el token se genera al dar de alta el lector con «Usar token»
y se ve una sola vez):

```json
{ "marcaciones": [{ "pin": "23", "hora": "2026-12-08 09:58:12" }] }
```

`hora` sin zona = hora del estudio; con zona (`…Z` o `-03:00`) se respeta. Contesta `{ procesadas, duplicadas, antiguas, invalidas }`.

## Probar sin hardware

En la misma pantalla, **Probar sin lector**: escribís un ID y hace exactamente lo que haría el lector (con reserva, marca la
asistencia de verdad). Funciona aunque la función esté apagada.

## Qué no se procesa

- Marcaciones de más de 48 horas o de antes de dar de alta el lector (la primera vez el equipo manda todo lo que tenía guardado).
- Con el reloj del equipo adelantado más de 15 minutos se usa la hora de llegada.

## Despliegue

Migraciones `20261208150000_asistencia_huella.sql` y `20261208150100_anonimizar_socio_huella.sql`:
`deploy/scripts/migrar.sh ~/supabase-project` y después la imagen nueva.
