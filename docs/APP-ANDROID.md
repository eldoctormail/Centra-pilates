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

⚠️ Solo anda **con el celular en la misma wifi que el servidor**: una IP
`192.168.x.x` no se ve desde datos móviles ni desde otra red. Si cambia la IP del
servidor, hay que volver a correr el workflow con la nueva.

Una versión nueva se instala encima de la anterior (cada build sube el número).

### Lo que todavía no anda en Android

- **Avisos push**: en Android van por Firebase (FCM), que no está montado (ni
  `google-services.json` en la app ni el envío en el servidor, que solo sabe
  APNs). La app los muestra como «no disponibles» en vez de colgarse
  (`registrarPushNativo`, `PUSH_SIN_FCM`).
- Los plugins propios de iOS (widget de próxima clase, avisos locales, bloqueo
  con Face ID) no existen en Android: las funciones devuelven «no disponible».
- Enlaces que abren la app desde un correo (App Links): hacen falta dominio y
  `assetlinks.json`.

## Para Google Play (cuando haya dominio)

1. Dominio con HTTPS apuntando al servidor (`deploy/README.md`, «Pasar a dominio»).
2. Correr el workflow con `https://tu-dominio` (o fijarlo en la variable
   `CENTRA_URL_APP_ANDROID`).
3. Elegir el id definitivo antes de la primera subida (hoy `ar.centra.app`,
   `android/app/build.gradle` o `-PcentraAppId=…`): en Play no se cambia nunca.
4. Clave de firma (keystore) guardada fuera del repo y un job de `bundleRelease`
   que firme el `.aab`. Sin esa clave no se puede actualizar la app nunca más.
5. FCM para los avisos.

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
