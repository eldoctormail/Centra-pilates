# App de Android de Centra

La app de Android es la misma carcasa de Capacitor que la de iOS
(`capacitor.config.ts`, `docs/APP-IOS.md`): no lleva una copia de la web, abre
`/app` de tu servidor. Lo único empaquetado es la página de «Sin conexión»
(`movil/www`).

## Qué hay hoy: una APK de PRUEBA

- La compila GitHub: `.github/workflows/app-android.yml` (Actions › **App de
  Android**). No hace falta Android Studio.
- Apunta a `CENTRA_URL_APP`: lo que escribas al correrla a mano, si no la
  variable de repositorio `CENTRA_URL_APP_ANDROID`, si no
  `http://192.168.68.124:3000`.
- Con una dirección `http://` deja pasar tráfico sin cifrar (`server.cleartext`).
  Eso es SOLO para probar en la red de casa: una app publicada va por HTTPS.
- Es una build *debug*: se instala a mano, no sirve para Google Play.

### Bajarla e instalarla en el celular

1. En GitHub: **Actions › App de Android › Run workflow**. En «Dirección del
   servidor» poné la de tu servidor (por ejemplo `http://192.168.68.124:3000`)
   o dejala vacía para usar la de serie. Tarda unos 10 minutos.
2. Desde el celular, abrí
   `https://github.com/eldoctormail/centra-pilates/releases/download/android-prueba/centra-prueba.apk`
   (también está en **Releases › App de Android (prueba)**, o como `.zip` en
   Artifacts al pie del run).
3. Android avisa que el archivo puede ser dañino: «Descargar igual».
4. Abrilo. La primera vez pide permiso para «instalar apps desconocidas» desde
   el navegador: activalo y volvé.
5. Play Protect puede decir que no conoce la app: «Más detalles › Instalar de
   todas formas».

La primera vez que se abre pide la **dirección del servidor**, con el puerto
(por ejemplo `http://192.168.0.10:3000`; viene escrita la de compilación). Se
guarda en el celular. Si un día no conecta, la pantalla de «Sin conexión» tiene
«Cambiar servidor»: no hace falta recompilar cuando cambia la IP. Si conecta a
un servidor equivocado, Ajustes › Apps › Centra › Almacenamiento › Borrar datos
la deja como recién instalada. Esto existe SOLO en la APK de prueba
(`ServidorPlugin.java`, `BuildConfig.DEBUG`): la de la tienda abre siempre la
dirección con la que se compiló.

⚠️ Solo anda **con el celular en la misma wifi que el servidor**: una IP
`192.168.x.x` no se ve desde datos móviles ni desde otra red. Y tiene que ser la
IP de la máquina en la wifi, no la de Docker (`172.17.x.x`/`172.18.x.x` son la
red interna de Docker y el celular no las ve).

Una versión nueva se instala encima de la anterior (cada build sube el número).

### Avisos push (Firebase)

Los avisos de Android van por Firebase Cloud Messaging. Se encienden con dos
piezas, y sin ellas la app anda igual pero dice «avisos no disponibles»:

1. **Proyecto de Firebase** (gratis): en https://console.firebase.google.com
   «Crear un proyecto» (Analytics no hace falta).
2. **La app de Android dentro del proyecto**: ícono de Android, nombre del
   paquete `ar.centra.app`, «Registrar app» y bajar `google-services.json`.
   Ese archivo NO va al repo (es público): se pega entero en GitHub, en
   Settings › Secrets and variables › Actions › New repository secret, con el
   nombre `GOOGLE_SERVICES_JSON`. El workflow lo escribe antes de compilar y la
   APK sale con avisos (`BuildConfig.CON_FCM`).
3. **La clave del servidor**: en Firebase, ⚙ Configuración del proyecto ›
   Cuentas de servicio › «Generar nueva clave privada». Baja un JSON. En el
   servidor, en una línea: `base64 -i clave.json` (Mac) y el resultado va en
   `deploy/.env` como `FCM_SERVICE_ACCOUNT=…`. Después
   `docker compose -f deploy/docker-compose.yml up -d app`. Guardá ese JSON
   fuera del repo: es una llave.
4. Volver a correr el workflow «App de Android», reinstalar la APK y, en la
   app, encender los avisos en Perfil.

El celular se guarda como `fcm://ar.centra.app/<token>` en `push_subscription`
y usa el mismo canal que web e iOS (`lib/notifications/fcm.ts`). Sin la clave,
el envío a Android se saltea y lo dice en el historial del aviso.

### Lo que todavía no anda en Android


- El widget de próxima clase, Siri y entrar con Apple no existen en Android. El
  botón «con Apple» se enseña SOLO en iOS (`esAppIOS` / `useAppIOS`, lib/nativo/).
- Las «próximas clases sin conexión» SÍ están: `ProximaClasePlugin.java` (mismo
  nombre y métodos que el de iOS) las guarda en `SharedPreferences`, y la página
  «Sin conexión» las enseña sin red. Caducan a los 14 días, como en iOS, y se
  borran al cerrar sesión.
- El bloqueo de la app SÍ está: `BloqueoPlugin.java` (mismo nombre y métodos que
  el de iOS) con `BiometricPrompt` (huella o rostro, y si no, el PIN/patrón del
  celular). Se enciende en Perfil → Preferencias; solo aparece si el celular
  tiene bloqueo de pantalla. En Android 13 o más, la vista previa de «Recientes»
  va en blanco mientras está encendido.
- El «Aviso 15 minutos antes de tu clase» SÍ está: `AvisosLocalesPlugin.java`
  (mismo nombre y métodos que el de iOS) con `AlarmManager` + `AvisoClaseReceiver`.
  Usa el permiso de avisos que ya dio la alumna. Android borra las alarmas al
  reiniciar el celular o al actualizar la app: `ReprogramarAvisosReceiver` las
  vuelve a poner con los avisos guardados (y la app, en cada apertura). Sin permiso de
  alarmas exactas (Play lo reserva a apps de alarma) puede llegar unos minutos
  tarde con el celular en reposo.
- «Continuar con Google» vuelve a la app por `<applicationId>://auth/vuelta`
  (intent-filter en `AndroidManifest.xml`). Para que ande, esa dirección
  (`ar.centra.app://auth/vuelta`) tiene que estar en las «Redirect URLs» de
  Supabase y Google tiene que estar configurado como proveedor.
- Enlaces que abren la app desde un correo (App Links): hacen falta dominio y
  `assetlinks.json`.
- Firma de la APK de prueba: `android/app/debug.keystore` (versionada, clave de
  pruebas con contraseña `android`). Así cada APK nueva se instala encima de la
  anterior. La primera con esta clave pide desinstalar la vieja UNA vez. No sirve
  para Google Play: esa va con su propia clave, fuera del repo.
- Botón Atrás: primero cierra la hoja o el modal abierto, después vuelve de
  página y, sin página anterior, manda la app al fondo (`lib/nativo/boton-atras.ts`).
- Sin copia de seguridad de Google (`allowBackup="false"`): no se lleva la sesión
  a otro celular.
- Cámara: el permiso `CAMERA` está en el manifiesto para leer QR (pase de la
  clase, `/app/codigo`). Con la APK por `http://IP` la cámara igual no anda:
  Android solo la da en páginas `https://` (o `localhost`). La pantalla lo dice
  («solo funciona con la dirección segura») en vez de «sin permiso».

## Para Google Play (cuando haya dominio)

1. Dominio con HTTPS apuntando al servidor (`deploy/README.md`, «Pasar a dominio»).
2. Correr el workflow con `https://tu-dominio` (o fijarlo en la variable
   `CENTRA_URL_APP_ANDROID`).
3. Elegir el id definitivo antes de la primera subida (hoy `ar.centra.app`,
   `android/app/build.gradle` o `-PcentraAppId=…`): en Play no se cambia nunca.
4. Clave de firma (keystore) guardada fuera del repo y un job de `bundleRelease`
   que firme el `.aab`. Sin esa clave no se puede actualizar la app nunca más.
5. Avisos: los mismos de la APK de prueba (sección «Avisos push»), con el
   `google-services.json` del id definitivo.

## Íconos

`node scripts/iconos-android.mjs` regenera íconos y pantalla de carga desde
`movil/marca/isotipo-centra.png`. Los PNG se versionan: solo hace falta correrlo
si cambia la marca.

## A mano, con Android Studio

```bash
npm ci
CENTRA_URL_APP=http://192.168.68.124:3000 node scripts/preparar-android.mjs
npx cap open android   # o: cd android && ./gradlew assembleDebug
```
